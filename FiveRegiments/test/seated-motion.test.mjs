import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { composeSeatedMotion, MAX_LOWER_ART_RADIANS, FANTASY_ART_SOURCES,
  REACTION_ART_SOURCES, SEAT_TRANSITION_SOURCES } from '../tools/compose-seated-motion.mjs';

const bones = ['pelvis', 'spine_01', 'thigh_l', 'calf_r', 'ball_l'];
const rotation = (axis, radians) => {
  const q = [0, 0, 0, Math.cos(radians / 2)];
  q[axis] = Math.sin(radians / 2);
  return q;
};
const rest = Object.fromEntries(bones.map((name, i) => [name, rotation(i % 3, .03 * i)]));
const pelvisRest = [.12, .83, -.06];
const dot = (a, b) => a.reduce((n, x, k) => n + x * b[k], 0);
const between = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(dot(a, b) / (Math.hypot(...a) * Math.hypot(...b)))));
const fixture = (name, clips, fps = 30) => {
  const entries = [];
  let frames = 0;
  for (const [clip, rows] of Object.entries(clips)) {
    entries.push({ name: clip, start: frames, frames: rows.length, fps, loop: false });
    frames += rows.length;
  }
  const quatBytes = frames * bones.length * 8;
  const hipBytes = frames * 12;
  const bin = Buffer.alloc(quatBytes + hipBytes);
  let f = 0;
  for (const rows of Object.values(clips)) for (const row of rows) {
    bones.forEach((bone, i) => (row[bone] ?? rest[bone]).forEach((v, k) =>
      bin.writeInt16LE(Math.round(v * 32767), (f * bones.length * 4 + i * 4 + k) * 2)));
    // The composition must ignore imported location channels, even if present.
    [8, 9, 10].forEach((v, k) => bin.writeFloatLE(v, quatBytes + f * 12 + k * 4));
    f++;
  }
  return { name, index: { bones, clips: entries, rest, quatBytes, hipBytes, source: { pelvisRest } }, bin };
};
const authored = () => fixture('display', {
  Cheer: [
    { spine_01: rotation(2, -.2) },
    { spine_01: rotation(2, .5) },
    { spine_01: rotation(2, .3) }
  ],
  Spellcasting: [
    { spine_01: rotation(1, .3) },
    { spine_01: rotation(1, -.2) },
    { spine_01: rotation(1, .1) }
  ]
});
const seated = (moving = true) => fixture('seated', {
  mount_horse_idle: [
    { thigh_l: rotation(0, .8), calf_r: rotation(1, .5), ball_l: rotation(2, -.5) },
    { thigh_l: rotation(0, moving ? .88 : .8), calf_r: rotation(1, .5), ball_l: rotation(2, -.5) },
    { thigh_l: rotation(0, moving ? 1.4 : .8), calf_r: rotation(1, .5), ball_l: rotation(2, -.5) }
  ]
}, 20);
const row = (motion, clipName, frame, bone) => {
  const clip = motion.index.clips.find(c => c.name === clipName);
  const at = ((clip.start + frame) * motion.index.bones.length + motion.index.bones.indexOf(bone)) * 8;
  return Array.from({ length: 4 }, (_, i) => motion.bin.readInt16LE(at + i * 2) / 32767);
};

test('composes a dedicated seated display asset from independent licensed-neutral art channels', () => {
  const upper = authored(), lower = seated();
  const before = Buffer.from(lower.bin);
  const result = composeSeatedMotion([upper, lower], ['Cheer', 'Spellcasting']);
  assert.deepEqual(result.index.clips.map(c => c.name), ['seat:idle', 'seat:Cheer', 'seat:Spellcasting']);
  assert.equal(result.index.clips[0].fps, 20);
  assert.equal(result.index.clips[1].fps, 30);
  for (const clip of result.index.clips) {
    // Original seated-local delta starts at authored model rest, not a second absolute seated pose.
    for (const bone of ['pelvis', 'thigh_l', 'calf_r', 'ball_l']) {
      assert(between(row(result, clip.name, 0, bone), rest[bone]) < .0002);
    }
    assert(between(row(result, clip.name, 1, 'thigh_l'), rest.thigh_l) > .05);
    assert(between(row(result, clip.name, 2, 'thigh_l'), rest.thigh_l) <= MAX_LOWER_ART_RADIANS + .0002);
    assert(between(row(result, clip.name, 2, 'calf_r'), rest.calf_r) < .0002);
    for (let frame = 0; frame < clip.frames; frame++) for (let k = 0; k < 3; k++) {
      assert.equal(result.bin.readFloatLE(result.index.quatBytes + (clip.start + frame) * 12 + k * 4), Math.fround(pelvisRest[k]));
    }
  }
  for (const name of ['Cheer', 'Spellcasting']) for (let i = 0; i < 3; i++) {
    assert(between(row(result, 'seat:' + name, i, 'spine_01'), row(upper, name, i, 'spine_01')) < .0002);
  }
  assert.equal(new Set(result.index.source.clips.map(c => c.outputSha256)).size, 3);
  assert.deepEqual(lower.bin, before);
  assert.equal(result.bin.length, result.index.quatBytes + result.index.hipBytes);
});

test('does not fabricate a seated movement from an unchanging lower art source', () => {
  assert.throws(() => composeSeatedMotion([authored(), seated(false)], ['Cheer']), /seated.*static/i);
});

test('refuses duplicate or unknown sources, malformed payload, or an incompatible target rest', () => {
  const upper = authored(), lower = seated();
  assert.throws(() => composeSeatedMotion([upper, lower], ['Cheer', 'Cheer']), /duplicate/i);
  assert.throws(() => composeSeatedMotion([upper, lower], ['Missing']), /missing/i);
  assert.throws(() => composeSeatedMotion([upper, { ...lower, bin: lower.bin.subarray(1) }], ['Cheer']), /byte/i);
  const changed = { ...lower, index: { ...lower.index, rest: { ...rest, thigh_l: [0, 0, 0, 1] } } };
  assert.throws(() => composeSeatedMotion([upper, changed], ['Cheer']), /rest/i);
});

const read = path => readFileSync(new URL('../assets/motion/' + path, import.meta.url));
const json = path => JSON.parse(read(path));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

test('all five actual mixed-license seated libraries are independently reproducible display assets', () => {
  const manifest = json('seated/SOURCE.json');
  const expectedNames = ['seat:idle', ...[...FANTASY_ART_SOURCES, ...REACTION_ART_SOURCES,
    ...SEAT_TRANSITION_SOURCES].map(name => 'seat:' + name)];
  assert.equal(expectedNames.length, 31);
  assert.deepEqual(manifest.clips, expectedNames);
  assert.equal(manifest.license, 'Mixed source terms; use within this project, no standalone raw source redistribution');
  for (const input of manifest.inputs) {
    const source = json(input.name + '/SOURCE.json');
    assert.equal(input.license, source.license);
    assert.equal(input.licenseSha256, hash(read(input.name + '/' + input.licenseFile)));
    assert.equal(input.manifestSha256, hash(Buffer.from(JSON.stringify(source))));
  }
  for (const role of ['yulin', 'tiger', 'vanguard', 'plume', 'archer']) {
    const libraries = ['stylized', 'independent', 'reaction-art'].map(name => ({
      name, index: json(name + '/' + role + '.json'), bin: read(name + '/' + role + '.bin')
    }));
    const generated = composeSeatedMotion(libraries);
    const saved = { index: json('seated/' + role + '.json'), bin: read('seated/' + role + '.bin') };
    assert.deepEqual(saved.index, generated.index);
    assert.deepEqual(saved.bin, generated.bin);
    assert.deepEqual(saved.index.clips.map(clip => clip.name), expectedNames);
    assert.equal(new Set(saved.index.source.clips.map(c => c.upperRotationSha256)).size, 31);
    assert.equal(new Set(saved.index.source.clips.map(c => c.outputSha256)).size, 31);
    const target = manifest.targets.find(t => t.role === role);
    assert.equal(target.outputSha256, hash(saved.bin));
    assert.equal(target.bytes, saved.bin.length);
    for (const clip of saved.index.clips) {
      const proof = saved.index.source.clips.find(c => c.name === clip.name);
      assert.equal(proof.lowerSource, SEAT_TRANSITION_SOURCES.includes(proof.upperSource) ? proof.upperSource : 'mount_horse_idle');
      let actualVariation = 0;
      for (let frame = 0; frame < clip.frames; frame++) {
        for (const bone of saved.index.bones) {
          const q = row(saved, clip.name, frame, bone), authoredRest = saved.index.rest[bone];
          assert(q.every(Number.isFinite) && Math.abs(Math.hypot(...q) - 1) < .0001);
          const amount = between(q, authoredRest);
          if (bone === 'pelvis') assert(amount < .0002, 'original pelvis orientation');
          if (/^(thigh|calf|foot|ball)_/.test(bone)) {
            if (frame === 0) assert(amount < .0002, 'seated-local motion starts at original rest');
            assert(amount <= MAX_LOWER_ART_RADIANS + .0002, 'bounded lower art');
            actualVariation = Math.max(actualVariation, amount);
          }
        }
        for (let k = 0; k < 3; k++) {
          assert.equal(saved.bin.readFloatLE(saved.index.quatBytes + (clip.start + frame) * 12 + k * 4),
            Math.fround(saved.index.source.pelvisRest[k]));
        }
      }
      assert(actualVariation > .001, 'a genuine changing lower art source, not a static pose');
    }
  }
});
