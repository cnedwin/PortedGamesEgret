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
