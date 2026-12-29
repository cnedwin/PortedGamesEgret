import assert from 'node:assert/strict';
import test from 'node:test';
import { createDuel } from '../src/sim/duel.mjs';
await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { Mesh3D, Scene3D, Water3D, createPerspectiveCamera3D } = await import('@egret/engine/world3d');
const { buildDeck, createDuelView, deckPasses, prepareDeckPrograms } = await import('../src/view/duel.mjs');

function meshes(scene) {
  const entries = [];
  scene.traverse(node => {
    if (node instanceof Mesh3D) entries.push(node);
  });
  return entries;
}

test('sliced boarding retains both fencers and prepares their actual shadow, water and colour draws', async () => {
  const scene = new Scene3D();
  const work = buildDeck(scene);
  assert.equal(scene.children.length, 0);
  let next, steps = 0;
  do {
    next = work.next();
    steps++;
  } while (!next.done);
  assert.ok(steps > 20);
  const list = meshes(scene);
  assert.ok(list.length > 30);
  let programs;
  await prepareDeckPrograms({ preparePrograms(requests) { programs = requests; } }, scene);
  const pieces = [];
  for (const work of deckPasses({ preparePrograms(one) {
    assert.equal(one.length, 1);
    pieces.push(one[0]);
    return Promise.resolve();
  } }, scene)) await work;
  assert.deepEqual(pieces, programs);
  const colors = programs.filter(r => !r.pass);
  assert.equal(colors.length, list.length);
  assert.ok(list.every(m => colors.some(r => r.mesh === m && r.material === m.materialAt(0) && r.fog && r.environment)));
  assert.ok(colors.some(r => r.mesh instanceof Water3D && r.softDepth && r.transmission));
  assert.ok(list.filter(m => m.castShadow).every(m => programs.some(r => r.pass === 'shadow' && r.mesh === m)));
  const direct = new Scene3D();
  const view = createDuelView(direct);
  const counts = entries => entries.map(m => m.geometry.getAttribute('position').count);
  assert.deepEqual(counts(list), counts(meshes(direct)));
  const camera = createPerspectiveCamera3D();
  next.value.update(createDuel(), camera);
  assert.deepEqual(meshes(scene).map(m => m.id), list.map(m => m.id));
  view.dispose();
  next.value.dispose();
  assert.equal(scene.children.length, 0);
});

test('partial sunset work resumes with unchanged clouds and lighting on all six faces', async () => {
  const { skyRows, seaSky } = await import('../src/view/sea-sky.mjs');
  const rows = skyRows(128, true);
  assert.equal(rows.next().done, false);
  let part;
  do { part = rows.next(); } while (!part.done);
  assert.deepEqual(part.value.faces, seaSky(128, true).faces);
  assert.notDeepEqual(part.value.faces[0].data, seaSky(128).faces[0].data);
});

test('the same deck and both head materials survive late full portrait delivery', async () => {
  const { setPortrait, setCompanions } = await import('../src/view/sculpt.mjs');
  const low = () => new Uint8Array(320 * 160 * 4);
  const high = () => new Uint8Array(1774 * 887 * 4);
  for (const apply of [setPortrait, setCompanions]) apply(low(), 320, 160, true);
  const scene = new Scene3D();
  const deck = createDuelView(scene, 1);
  const heads = meshes(scene).filter(node => node.name === 'Head');
  const maps = heads.map(node => node.materialAt(0).map);
  assert.equal(new Set(maps).size, 2);
  assert.ok(maps.every(map => map.source.width === 320));
  for (const apply of [setPortrait, setCompanions]) {
    apply(high(), 1774, 887);
    apply(low(), 320, 160, true);
  }
  heads.forEach((node, i) => {
    assert.equal(node.materialAt(0).map, maps[i]);
    assert.equal(maps[i].source.width, 1774);
  });
  deck.dispose();
});

test('resident orders, broadside, blade and first phrase are the original audio samples', async () => {
  const { readFileSync } = await import('node:fs');
  const { opening } = await import('../src/opening-cues.mjs');
  for (const key of ['zh-post', 'en-post', 'battery', 'steel']) {
    const original = readFileSync(new URL('../assets/' + key + '.m4a', import.meta.url));
    assert.deepEqual(Buffer.from(opening[key], 'base64'), original);
  }
});

test('the buffered battle opening contains the exact first packets of the full score', async () => {
  const { readFileSync } = await import('node:fs');
  function packets(track) {
    const bytes = readFileSync(new URL('../assets/' + track + '.m4a', import.meta.url));
    const start = bytes.indexOf('mdat');
    assert.ok(start > 4);
    return bytes.subarray(start + 4, start - 4 + bytes.readUInt32BE(start - 4));
  }
  const intro = packets('strait-lead');
  assert.ok(intro.length > 120000);
  assert.deepEqual(packets('strait').subarray(0, intro.length), intro);
});

test('score pickup reads only the missing packets, rejoins all twelve seconds and accepts a whole-file host', async () => {
  const { readFileSync } = await import('node:fs');
  const { opening, tail } = await import('../src/opening-cues.mjs');
  const { extendIntro, cueBytes } = await import('../src/score-opening.mjs');
  const intro = Buffer.from(cueBytes(opening['strait-intro']));
  const lead = readFileSync(new URL('../assets/strait-lead.m4a', import.meta.url));
  assert.equal(tail.start, intro.indexOf('mdat') + 4);
  assert.ok(intro.length < 56000 && intro.length > 46000);
  const start = lead.indexOf('mdat') + 4 + intro.length - tail.start;
  const read = async (_, { headers }) => {
    assert.equal(headers.Range, 'bytes=' + start + '-');
    return new Response(lead.subarray(start), { status: 206,
      headers: { 'Content-Range': 'bytes ' + start + '-' + (lead.length - 1) + '/' + lead.length } });
  };
  assert.deepEqual(Buffer.from(await extendIntro('score', read)), lead);
  assert.deepEqual(Buffer.from(await extendIntro('score', () => new Response(lead))), lead);
  await assert.rejects(extendIntro('score', () => new Response(lead, { status: 206 })), /range/);
  await assert.rejects(extendIntro('score', async (...args) => {
    const { headers } = await read(...args);
    return new Response(lead.subarray(start + 1), { status: 206, headers });
  }), /Incomplete/);
});
