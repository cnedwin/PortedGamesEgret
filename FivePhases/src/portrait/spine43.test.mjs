import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { admitResourceManifest } from '../../vendor/contracts/dist/resources/index.js';
import * as Core from '../../vendor/@esotericsoftware__spine-core/dist/index.js';
import { buildPortrait } from '../view/portrait.mjs';
import { portraitFromAtlas } from './atlas.mjs';
import { MOTION_CLIPS } from './motion-clips.mjs';

const { PNG } = createRequire(import.meta.url)('../../vendor/egret/third-party/pngjs/lib/png.js');
const gameRoot = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, gameRoot));
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const manifest = JSON.parse(read('assets/spine-43/fire.manifest.json'));
const rig = JSON.parse(read('assets/portraits/fire/rig.json'));
const skeleton = JSON.parse(read('assets/spine-43/fire.skeleton.json'));

test('the 4.3 manifest admits a skeleton, one atlas and one byte-bound PNG page', () => {
  assert.equal(admitResourceManifest(manifest).ok, true);
  const entries = new Map(manifest.entries.map((entry) => [entry.id, entry]));
  assert.deepEqual(entries.get('e_fire').dependencies, ['e_fire_atlas']);
  assert.deepEqual(entries.get('e_fire_atlas').dependencies, ['e_fire_png']);
  assert.deepEqual(entries.get('e_fire_atlas').settings.pageNames, ['fire.png']);
  for (const { source, artifact, provenance } of entries.values()) {
    for (const record of [source, artifact]) {
      const bytes = read(record.path);
      assert.equal(bytes.length, record.byteLength, record.path);
      assert.equal(hash(bytes), record.sha256, record.path);
    }
    assert.equal(hash(read(provenance.motionPath)), provenance.motionSha256);
  }
});

test('the repacked atlas retains the original RGBA, gutters and slot order', () => {
  const source = PNG.sync.read(read('assets/portraits/fire/atlas.png'));
  const packed = PNG.sync.read(read('assets/spine-43/fire.png'));
  const atlas = read('assets/spine-43/fire.atlas').toString('utf8');
  const regions = new Map([...atlas.matchAll(/^([a-z][a-z0-9-]*)\n {2}bounds: (\d+(?:,\d+){3})$/gm)]
    .map(([, id, bounds]) => [id, bounds.split(',').map(Number)]));
  const gutter = 2;
  assert(packed.width * packed.height <= 1_048_576);
  assert.equal(regions.size, rig.parts.length);
  assert.deepEqual(skeleton.slots.map((slot) => slot.name), rig.parts.map((part) => part.id));
  for (const { id, rect: [sourceX, sourceY, width, height] } of rig.parts) {
    const [packedX, packedY, packedWidth, packedHeight] = regions.get(id);
    assert.deepEqual([packedWidth, packedHeight], [width, height], id);
    const bytes = (width + 2 * gutter) * 4;
    for (let row = -gutter; row < height + gutter; row++) {
      const a = ((sourceY + row) * source.width + sourceX - gutter) * 4;
      const b = ((packedY + row) * packed.width + packedX - gutter) * 4;
      assert(source.data.subarray(a, a + bytes).equals(packed.data.subarray(b, b + bytes)), `${id} row ${row}`);
    }
  }
});

test('the 4.3 posing and named events retain the visual anchor and original clip timing', () => {
  assert.match(skeleton.skeleton.spine, /^4\.3\.\d+$/);
  assert.deepEqual(skeleton.bones.map((bone) => bone.name), rig.bones.map((bone) => bone.id));
  assert.deepEqual([skeleton.bones[0].x, skeleton.bones[0].y], [0, 0]);
  for (const [name, clip] of Object.entries(MOTION_CLIPS.fire)) {
    const animation = skeleton.animations[name];
    const frames = Object.values(animation.bones).flatMap((tracks) => Object.values(tracks));
    assert.equal(Math.max(...frames.map((keys) => keys.at(-1).time)), clip.duration, name);
    assert.deepEqual(animation.events ?? [], (clip.events ?? []).map(([time, name]) => ({ time, name })));
  }
  const attack = skeleton.animations.attack.bones.root;
  assert.deepEqual(['translatex', 'translatey', 'rotate'].map((name) =>
    attack[name].find(({ time }) => time === 0.18).value), [39, 12, -2.7]);
  const hit = skeleton.animations.hit.bones.root;
  assert.deepEqual(['translatex', 'translatey', 'rotate'].map((name) =>
    hit[name].find(({ time }) => time === 0.055).value), [-24, -7, 3.6]);
});

test('Core and the layered portrait lift the free hand together and reset it on completion or interruption', () => {
  const atlas = new Core.TextureAtlas(read('assets/spine-43/fire.atlas').toString('utf8'));
  const data = new Core.SkeletonJson(new Core.AtlasAttachmentLoader(atlas)).readSkeletonData(skeleton);
  const native = new Core.Skeleton(data);
  const state = new Core.AnimationState(new Core.AnimationStateData(data));
  const events = [];
  state.addListener({ event: (_, marker) => events.push(marker.data.name) });

  // Only the display list is synthetic. Sample the real atlas rig with the normal fallback.
  class Layer {
    children = [];
    addChild(child) { this.children.push(child); }
    setChildIndex(child, index) {
      this.children.splice(this.children.indexOf(child), 1);
      this.children.splice(index, 0, child);
    }
  }
  const png = read('assets/portraits/fire/atlas.png');
  const portrait = portraitFromAtlas('fire', rig, png.readUInt32BE(16), png.readUInt32BE(20));
  const fallback = buildPortrait({ portrait, Sprite: Layer, Bitmap: class {}, scope: { use: (item) => item } });
  const sprites = fallback.holder.children[0].children;
  const byName = new Map(rig.parts.map(({ id }, i) => [id, sprites[i]]));
  const [anchorX, anchorY] = rig.anchor;

  function sample(name, time, previous = 0) {
    if (!previous) state.setAnimation(0, name, false);
    state.update(time - previous);
    state.apply(native);
    native.updateWorldTransform(Core.Physics.pose);
    fallback.sample(name, time);
    for (const [index, slot] of native.drawOrder.appliedPose.entries()) {
      const sprite = byName.get(slot.data.name);
      assert.equal(sprites[index], sprite, `${name} draw order at ${time}`);
      const { x, y } = slot.appliedPose.attachment;
      const center = slot.bone.appliedPose.localToWorld({ x, y });
      assert(Math.hypot(center.x + anchorX - sprite.x, anchorY - center.y - sprite.y) < .001,
        `${name} / ${slot.data.name} at ${time}`);
    }
  }

  const boots = byName.get('boots');
  const hand = byName.get('far-bracer');
  const torso = byName.get('torso');
  const rest = [boots.x, boots.y, boots.rotation];
  for (const [name, peak, duration] of [['gather', .14, 340], ['gatherBurst', .19, 460]]) {
    events.length = 0;
    for (let ms = 1; ms <= duration; ms++) {
      sample(name, ms / 1000, (ms - 1) / 1000);
      assert.deepEqual([boots.x, boots.y, boots.rotation], rest);
      assert(Math.abs(byName.get('sword-hand').rotation) < 15);
    }
    assert.deepEqual(events, []);
    assert(sprites.indexOf(hand) < sprites.indexOf(torso));
    assert.equal(fallback.bones.get('elbow-far').rotation, 0);

    for (const exit of ['idle', 'hit', 'attack']) {
      sample(name, peak);
      assert(sprites.indexOf(hand) > sprites.indexOf(torso));
      assert(hand.rotation < -140);
      assert.deepEqual(events, []);
      sample(exit, exit === 'attack' ? .181 : .05);
      assert(sprites.indexOf(hand) < sprites.indexOf(torso));
      assert.equal(fallback.bones.get('elbow-far').rotation, 0);
      assert.deepEqual(events, exit === 'attack' ? ['windup', 'impact'] : []);
    }
  }
});
