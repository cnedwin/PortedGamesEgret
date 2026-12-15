import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createBonesPlayer, createBonesRig } from '../lib/egret-bones/egret-bones.mjs';
import { fitAtlas, collections, outfitIllustration, sourceWear } from '../src/art/avatar-atlas.mjs';
import { rigs, outfitSkeleton, RIG_W, RIG_H } from '../src/art/avatar-rig.mjs';
import { HEROINE_IDS } from '../src/data/cast.mjs';
import { CLOTHES } from '../src/data/items.mjs';
import { pieces } from '../src/sim.mjs';

const looks = [
  'hero', 'hero-tailored', 'hero-hoodie', 'hero-blazer', 'hero-pool', 'hero-pajama', 'hero-lounge', 'hero-sport',
  ...HEROINE_IDS.flatMap(id => [id, id + '-casual', id === 'qingge' ? 'qingge-festival' : id + '-date']),
  'linxia-pool', 'tangmi-pajama', 'bailu-lounge',
];
const specFor = name => ({ id: name.split('-')[0], wear: sourceWear(name) });

test('the four DragonBones runtime modules match the recorded upstream bytes', () => {
  const read = file => readFileSync(new URL('../lib/egret-bones/' + file, import.meta.url));
  const source = JSON.parse(read('source.json'));
  assert.equal(source.repository, 'https://github.com/cnedwin/Egret_rebuild');
  const version = readFileSync(new URL('../vendor/SOURCE.md', import.meta.url), 'utf8');
  assert.match(source.revision, /^[0-9a-f]{40}$/);
  assert.ok(version.includes('commit `' + source.revision + '`'));
  assert.equal(source.license, 'Apache-2.0');
  for (const path of ['bones-player.mjs', 'egret-bones.mjs', 'motionforge/atlas.mjs', 'motionforge/pose.mjs']) {
    assert.equal(createHash('sha256').update(read(path)).digest('hex'), source.files['Wing/public/runtime/' + path], path);
  }
});

test('all 32 illustrated outfits resolve to their own rig and bundled WebP', () => {
  assert.equal(looks.length, 32);
  assert.deepEqual(Object.keys(rigs).sort(), [...looks].sort());
  const packed = new Map();
  for (const [sheet, cells] of Object.entries(collections)) {
    assert.equal(cells.length, 4, sheet);
    for (const name of cells) {
      assert.ok(rigs[name] && !packed.has(name), name);
      packed.set(name, sheet);
    }
  }
  for (const name of looks) {
    const spec = specFor(name);
    assert.equal(outfitIllustration(spec), name);
    const garments = pieces(spec.wear);
    assert.ok(garments.length && garments.every(item => CLOTHES[item.id]), name);
    const file = new URL('../assets/characters/remake/full/' + (packed.get(name) ?? name) + '.webp', import.meta.url);
    assert.equal(readFileSync(file).toString('ascii', 8, 12), 'WEBP', name);
  }
});

// Exercise the production atlas layout without decoding pixels in Node.
const stage = { canvas: (w, h, scale) => ({ width: w * scale, height: h * scale }) };

function checkSkin(doc, layers, items, name) {
  assert.equal(doc.format, 'egret.bones/1');
  assert.deepEqual([doc.skeleton.width, doc.skeleton.height], [RIG_W, RIG_H]);
  assert.deepEqual(doc.slots.map(s => s.name), layers.map(l => l.name), name);
  assert.deepEqual(doc.skins.map(s => s.name), ['default']);
  const used = new Set();
  for (const layer of layers) {
    const slot = layer.name;
    assert.equal(doc._wingBonesMeta.garments[slot], layer.skin);
    assert.ok(layer.skin === 'default' || items.includes(layer.skin), name + ' ' + slot);
    const { type, path, vertices, uvs } = doc.skins[0].attachments[slot][slot];
    assert.equal(type, 'mesh');
    assert.equal(path, slot);
    let index = 0;
    for (let v = 0; v < uvs.length; v += 2) {
      const count = vertices[index++];
      if (!Number.isInteger(count) || count < 1 || count > 4) assert.fail(name + ' influence count at ' + slot);
      let sum = 0;
      for (let i = 0; i < count; i++) {
        const bone = doc.bones[vertices[index++]];
        const x = vertices[index++], y = vertices[index++], weight = vertices[index++];
        if (!bone || !Number.isFinite(x + y) || !(weight > 0)) assert.fail(name + ' invalid weight at ' + slot);
        used.add(bone.name);
        sum += weight;
      }
      if (Math.abs(sum - 1) > 1e-6) assert.fail(name + ' unnormalised weights at ' + slot);
    }
    assert.equal(index, vertices.length, name + ' ' + slot);
  }
  for (const joint of ['hips', 'spine', 'chest', 'head', 'arm0', 'arm1', 'forearm0', 'forearm1',
    'hand0', 'hand1', 'shin0', 'shin1', 'shoe0', 'shoe1']) assert.ok(used.has(joint), name + ' ' + joint);
}

function checkFrame(frame, layers, blink, label) {
  const visible = layers.filter(l => l.name !== 'lids' || blink);
  assert.deepEqual(frame.draws.map(d => d.slot), visible.map(l => l.name), label);
  for (const { slot, binding, triangles, positions: p } of frame.draws) {
    assert.ok(binding, label + ' GPU palette ' + slot);
    // The mesh has counterclockwise winding. A collapsed or inverted
    // triangle would fold the painted surface back over itself.
    for (let i = 0; i < triangles.length; i += 3) {
      const a = 2 * triangles[i], b = 2 * triangles[i + 1], c = 2 * triangles[i + 2];
      const area = (p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a]);
      if (!(area > 0)) assert.fail(label + ' folded mesh ' + slot);
    }
  }
}

test('every fitted skin plays all four motions with weighted joints, blinks and planted feet', () => {
  for (const name of looks) {
    const { rig, layers, pages, items } = fitAtlas(stage, null, name, specFor(name));
    const doc = outfitSkeleton(rig, layers);
    checkSkin(doc, layers, items, name);
    const atlas = pages.map(({ width, height }, i) => [
      'page' + i + '.png', 'size: ' + width + ',' + height,
      ...layers.filter(l => l.page === i).map(l => l.name + '\nbounds: ' + l.region.join(',')),
    ].join('\n')).join('\n\n') + '\n';
    const skeleton = createBonesRig(doc, atlas);
    assert.deepEqual(skeleton.animations.map(a => a.name).sort(), ['greet', 'idle', 'pose', 'walk']);
    const player = createBonesPlayer(skeleton, { gpu: true });
    const joint = (frame, key) => frame.bones.find(b => b.name === key);
    try {
      for (const { name: clip, duration } of skeleton.animations) {
        const label = name + ' ' + clip;
        player.play(clip, { loop: false, mix: 0 });
        const start = player.pose();
        const headY = joint(start, 'head').worldY;
        const samples = { idle: [1, 2.52], walk: [.21, .63], pose: [.33, .96], greet: [.45, .92] };
        let elapsed = 0;
        for (const time of samples[clip]) {
          player.update(time - elapsed);
          elapsed = time;
          const frame = player.pose();
          checkFrame(frame, layers, [2.52, .33, .45].includes(time), label);
          const head = joint(frame, 'head');
          if (clip === 'idle' && time === 1) assert.ok(head.worldY > headY, label);
          if (clip === 'greet' && time === .45) assert.ok(head.worldY < headY - 3, label);
          if (clip === 'pose' && time === .96) assert.ok(head.rotation < -4, label);
          for (const side of [0, 1]) {
            const foot = 'shoe' + side;
            const lift = joint(frame, foot).worldY - joint(start, foot).worldY;
            const raised = clip === 'walk' && side === (time === .21 ? 0 : 1);
            assert.ok(raised ? lift > 7 : Math.abs(lift) < .005, label + ' ' + foot);
          }
        }
        player.update(duration - elapsed + .001);
        assert.ok(player.complete, label);
        checkFrame(player.pose(), layers, false, label);
      }
    } finally {
      player.dispose();
    }
  }
});
