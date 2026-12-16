import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../vendor/node-register.mjs';
import { createBonesPlayer, createBonesRig } from '../src/bones-runtime/egret-bones.mjs';
const { createEngine, createAssetType, createAssetRef, createTexture, createImageData2D, createSharedMaterial2D, isTexture } = await import('@egret/engine');
const { createPuppet, sharedSampler } = await import('../src/puppets.mjs');
const { layoutClones } = await import('../src/clone-cache.mjs');
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const load = name => {
  const doc = JSON.parse(read('assets/files/' + name + '.json'));
  assert.equal(doc.format, 'egret.bones/1');
  assert.equal(doc.skeleton.spine, undefined);
  return { rig: createBonesRig(doc, read('assets/files/' + name + '.atlas')), doc };
};

test('all puppets run in Egret Bones and deliver the authored markers once', () => {
  const entries = JSON.parse(read('assets/manifest.json')).entries;
  assert.equal(entries.length, 39);
  assert.doesNotMatch(read('vendor/importmap.json'), /spine|esotericsoftware/i);
  let bones = 0, performances = 0;
  for (const entry of entries.filter(e => e.resourceKind === 'bones')) {
    const name = entry.id.slice(2);
    const { rig, doc } = load(name);
    assert.equal(entry.artifactFormatVersion, doc.format);
    assert.deepEqual(entry.dependencies, [entry.id + '_atlas']);
    assert.equal(rig.pages.length, 1);
    bones += rig.bones.length;
    const player = createBonesPlayer(rig);
    for (const anim of rig.animations) {
      const label = name + '.' + anim.name;
      player.play(anim.name, { loop: false, mix: 0 });
      const events = [];
      for (const dt of [0, anim.duration * .25, anim.duration * .5, anim.duration * .25 + .001, .1]) {
        events.push(...player.update(dt));
        const pose = player.pose();
        assert.equal(pose.draws.length, doc.slots.length, label);
        for (const draw of pose.draws) {
          assert.equal(draw.vertexCount, 4, label);
          assert.equal(draw.blend, 'normal', label);
          assert.ok(draw.positions.every(Number.isFinite), label);
        }
      }
      assert.ok(player.complete, label);
      assert.deepEqual(events.map(e => e.name), (doc.animations[anim.name].events ?? []).map(e => e.name), label);
      performances++;
    }
    player.dispose();
  }
  assert.equal(performances, 97);
  assert.equal(bones, 220);
});

test('aura, ring and staff change without disturbing legs or restarting the base clip', () => {
  for (const [name, clip, item] of [['nezha','move','ring'],['wukong','run','staff']]) {
    const { rig } = load(name);
    const actor = createBonesPlayer(rig);
    actor.play(clip);
    actor.update(.197);
    const before = actor.pose().bones;
    const layers = name === 'nezha' ? [{ animation: 'wrath', weight: .72 }] : [];
    assert.ok(actor.setLayers([...layers, { animation: 'bare' }]));
    const now = actor.pose().bones;
    assert.equal(actor.time, .197);
    assert.ok(now.find(b => b.name === item).scaleX < .03);
    assert.ok(actor.setLayers([...layers, { animation: 'held' }]));
    assert.ok(actor.pose().bones.find(b => b.name === item).scaleX > .99);
    assert.deepEqual(now.filter(b => ![item, 'aura'].includes(b.name)), before.filter(b => ![item, 'aura'].includes(b.name)));
    actor.dispose();
  }
});

test('clone cache fits a single page with non-overlapping cells and supported UV orientation', () => {
  const { rig } = load('wukong');
  const { scale, height, frames } = layoutClones(rig);
  assert.ok(height <= 2048 && scale >= 1.2);
  assert.equal(frames.length, 92);
  for (const [i, cell] of frames.entries()) {
    assert.ok(cell.x + cell.width <= 2048 && cell.y + cell.height <= height);
    for (const earlier of frames.slice(0, i))
      assert.ok(earlier.x + earlier.width <= cell.x || earlier.y + earlier.height <= cell.y);
    for (const { uvs, color } of cell.draws) {
      assert.ok(uvs[2] < uvs[4] && uvs[3] < uvs[1]);
      assert.deepEqual(color, [1, 1, 1, 1]);
    }
  }
});

test('100 live doubles share one exact sample, hold hit-stop and retire independently', async t => {
  const engine = await createEngine({host:{surface:{}, now:()=>performance.now(), close(){},
    setTimeout(fn,ms){const timer=setTimeout(fn,ms);return ()=>clearTimeout(timer);}}});
  t.after(() => engine.dispose());
  const scope = engine.createScope();
  const type = createAssetType('lantern-test-page', isTexture);
  engine.assets.register(type, {
    async load() { return createTexture(createImageData2D({width:4,height:4,pixels:new Uint8Array(64)})); },
    dispose(texture) { texture.dispose(); }
  });
  const lease = scope.use(await engine.assets.acquire(createAssetRef(type, 'cutouts')));
  const material = createSharedMaterial2D({ blend:'normal', filter:'linear', samplingDomain:'page' });
  const { rig } = load('wukong');
  let count = 0;
  const asset = { lease, material, active:new Set(), samplePose:sharedSampler(),
    rig:{ ...rig, pose(options) { count++; return rig.pose(options); } } };
  const actors = Array.from({length:100}, () => createPuppet(asset, {clone:true}));
  const tick = { deltaSeconds:.11 };
  for (const actor of actors) {
    actor.play('attack1');
    assert.deepEqual(actor.advance(tick).map(e => e.name), ['hit']);
    actor.speed(0);
    assert.deepEqual(actor.advance(tick), []);
  }
  assert.equal(count, 1);
  actors[0].speed(1);
  actors[0].play('attack2');
  actors[0].advance({ deltaSeconds:.01 });
  actors[0].play('run');
  actors[0].then('idle');
  actors[0].advance({deltaSeconds:.6});
  assert.equal(actors[0].playing, 'idle');
  assert.equal(actors[1].playing, 'attack1');
  for (const actor of actors) { actor.dispose(); actor.dispose(); }
  assert.equal(asset.active.size, 0);
  scope.dispose();
});
