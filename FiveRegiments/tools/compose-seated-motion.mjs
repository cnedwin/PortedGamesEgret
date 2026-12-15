// Offline, display-only asset composition. This tool does not import game logic,
// calculate physical movement or supply timing/position data to the simulation.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const MAX_LOWER_ART_RADIANS = .20;
export const FANTASY_ART_SOURCES = Object.freeze([
  'power_charge_buildup', 'absorb_energy', 'cast_shield_barrier', 'ritual_dance_summon',
  'Spellcast_Raise', 'Spellcast_Long', 'Spellcasting', 'cast_dark_summon',
  'activate_rune_stomp', 'cast_wind_blast', 'cast_levitate_rising', 'glide_forward',
  'Cheer', 'time_stop_pose', 'cast_teleport_vanish', 'cast_lightning_bolt',
  'cast_heal_self', 'cast_ice_spike', 'Spellcast_Shoot', 'float_idle',
  'raise_dead_gesture', 'cast_area_explosion', 'cast_fireball'
]);
export const REACTION_ART_SOURCES = Object.freeze(['Hit_A', 'Hit_B', 'Death_A', 'Death_B', 'Dizzy']);
export const SEAT_TRANSITION_SOURCES = Object.freeze(['mount_horse_get_on', 'mount_horse_get_off']);
const SEAT_IDLE = 'mount_horse_idle';
const allSources = [...FANTASY_ART_SOURCES, ...REACTION_ART_SOURCES, ...SEAT_TRANSITION_SOURCES];
const allowed = new Set([...allSources, SEAT_IDLE]);
const lower = name => /^(thigh|calf|foot|ball)_/.test(name);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const canonicalHash = json => sha(Buffer.from(JSON.stringify(json)));
const same = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => v === b[i]);
const dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0);
const finite = (a, count) => Array.isArray(a) && a.length === count && a.every(Number.isFinite);
const normalize = q => {
  const n = Math.hypot(...q);
  assert(Number.isFinite(n) && n > .98 && n < 1.02, 'invalid authored rotation');
  return q.map(v => v / n);
};
const multiply = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
];
const inverseUnit = q => [-q[0], -q[1], -q[2], q[3]];
const angle = q => 2 * Math.acos(Math.min(1, Math.abs(q[3])));
const limit = input => {
  const q = input[3] >= 0 ? input : input.map(v => -v);
  if (angle(q) <= MAX_LOWER_ART_RADIANS) return q;
  const length = Math.hypot(q[0], q[1], q[2]);
  const scale = Math.sin(MAX_LOWER_ART_RADIANS / 2) / length;
  return [q[0] * scale, q[1] * scale, q[2] * scale, Math.cos(MAX_LOWER_ART_RADIANS / 2)];
};
const interpolate = (a, b, weight) => {
  const sign = dot(a, b) < 0 ? -1 : 1;
  const q = a.map((v, i) => v * (1 - weight) + b[i] * weight * sign);
  const n = Math.hypot(...q);
  assert(n > 0 && Number.isFinite(n), 'invalid interpolated art rotation');
  return q.map(v => v / n);
};

function validateLibrary(library, reference) {
  const { index, bin, name } = library;
  const { bones, rest, clips, quatBytes, hipBytes } = index;
  const pelvis = index.source?.pelvisRest;
  assert(typeof name === 'string' && name, 'source library name');
  assert(Array.isArray(bones) && bones.length > 1 && new Set(bones).size === bones.length, 'duplicate or invalid bone names');
  assert(bones.includes('pelvis') && bones.some(lower), 'missing decorative lower-body channels');
  for (const bone of bones) {
    assert(typeof bone === 'string' && finite(rest?.[bone], 4), 'invalid target rest');
    normalize(rest[bone]);
  }
  assert(finite(pelvis, 3), 'invalid target pelvis rest');
  if (reference) {
    assert(same(bones, reference.bones), 'target bone order mismatch');
    assert(same(pelvis, reference.source.pelvisRest), 'target pelvis rest mismatch');
    for (const bone of bones) assert(same(rest[bone], reference.rest[bone]), 'target rest mismatch: ' + bone);
    if (reference.source.targetSha256 || index.source.targetSha256)
      assert.equal(index.source.targetSha256, reference.source.targetSha256, 'target model source mismatch');
  }
  assert(Array.isArray(clips) && clips.length > 0, 'missing authored clips');
  let frames = 0;
  const names = new Set();
  for (const clip of clips) {
    assert(typeof clip.name === 'string' && !names.has(clip.name), 'duplicate clip name');
    names.add(clip.name);
    assert(clip.start === frames && Number.isSafeInteger(clip.frames) && clip.frames >= 2 &&
      clip.frames <= 10000 && Number.isFinite(clip.fps) && clip.fps > 0 && typeof clip.loop === 'boolean', 'invalid clip extent');
    frames += clip.frames;
  }
  assert(Number.isSafeInteger(frames) && quatBytes === frames * bones.length * 8 && hipBytes === frames * 12 &&
    Buffer.isBuffer(bin) && bin.length === quatBytes + hipBytes, 'motion byte size mismatch');
  if (index.source.binSha256) assert.equal(sha(bin), index.source.binSha256, 'authored motion byte fingerprint');
  return { ...library, clips: new Map(clips.map(c => [c.name, c])) };
}

function rotation({ library, clip }, bone, frame) {
  const offset = ((clip.start + frame) * library.index.bones.length + bone) * 8;
  return normalize(Array.from({ length: 4 }, (_, i) => library.bin.readInt16LE(offset + i * 2) / 32767));
}

function clipHash({ library, clip }) {
  const start = clip.start * library.index.bones.length * 8;
  return sha(library.bin.subarray(start, start + clip.frames * library.index.bones.length * 8));
}

function sampledRotation(source, bone, phase) {
  const frame = phase * (source.clip.frames - 1), first = Math.floor(frame);
  return interpolate(rotation(source, bone, first),
    rotation(source, bone, Math.min(source.clip.frames - 1, first + 1)), frame - first);
}

/** Compose only individually reviewed fantastical display source names, without root motion. */
export function composeSeatedMotion(libraries, names = allSources) {
  assert(Array.isArray(libraries) && libraries.length > 0, 'missing art libraries');
  const reference = libraries[0].index;
  const validated = libraries.map(library => validateLibrary(library, reference));
  const sources = new Map();
  for (const library of validated) for (const name of library.clips.keys()) {
    if (!allowed.has(name)) continue;
    assert(!sources.has(name), 'duplicate authored source: ' + name);
    sources.set(name, { library, clip: library.clips.get(name) });
  }
  assert(new Set(names).size === names.length && !names.includes(SEAT_IDLE), 'duplicate requested source');
  const requireSource = name => {
    assert(allowed.has(name) && sources.has(name), 'missing or unapproved source: ' + name);
    return sources.get(name);
  };
  const idle = requireSource(SEAT_IDLE);
  const descriptors = [SEAT_IDLE, ...names].map(name => {
    const upper = requireSource(name);
    return { name: name === SEAT_IDLE ? 'seat:idle' : 'seat:' + name, upper,
      lower: SEAT_TRANSITION_SOURCES.includes(name) ? upper : idle };
  });
  const { bones, rest } = reference, pelvisRest = reference.source.pelvisRest;
  const totalFrames = descriptors.reduce((n, d) => n + d.upper.clip.frames, 0);
  const quatBytes = totalFrames * bones.length * 8, hipBytes = totalFrames * 12;
  const bin = Buffer.alloc(quatBytes + hipBytes), clips = [], provenance = [];
  const upperHashes = new Set(), outputHashes = new Set();
  let start = 0;
  for (const descriptor of descriptors) {
    const upperHash = clipHash(descriptor.upper);
    assert(!upperHashes.has(upperHash), 'duplicate authored rotation payload: ' + descriptor.name);
    upperHashes.add(upperHash);
    const { frames, fps } = descriptor.upper.clip;
    clips.push({ name: descriptor.name, start, frames, fps, loop: descriptor.name === 'seat:idle' && descriptor.upper.clip.loop });
    const firstPose = bones.map((bone, i) => lower(bone) ? rotation(descriptor.lower, i, 0) : null);
    let previous, maxLowerAngle = 0;
    for (let frame = 0; frame < frames; frame++) {
      const phase = frame / (frames - 1);
      const row = bones.map((bone, i) => {
        let q;
        if (bone === 'pelvis') q = normalize(rest[bone]);
        else if (lower(bone)) {
          const delta = limit(normalize(multiply(inverseUnit(firstPose[i]), sampledRotation(descriptor.lower, i, phase))));
          maxLowerAngle = Math.max(maxLowerAngle, angle(delta));
          q = normalize(multiply(normalize(rest[bone]), delta));
        } else q = rotation(descriptor.upper, i, frame);
        return previous && dot(previous[i], q) < 0 ? q.map(v => -v) : q;
      });
      row.forEach((q, i) => q.forEach((v, k) => bin.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767),
        ((start + frame) * bones.length * 4 + i * 4 + k) * 2)));
      pelvisRest.forEach((value, k) => bin.writeFloatLE(value, quatBytes + (start + frame) * 12 + k * 4));
      previous = row;
    }
    assert(maxLowerAngle > .001, 'seated source is static in composed lower art: ' + descriptor.name);
    const output = bin.subarray(start * bones.length * 8, (start + frames) * bones.length * 8);
    const outputHash = sha(output);
    assert(!outputHashes.has(outputHash), 'duplicate composed rotation payload: ' + descriptor.name);
    outputHashes.add(outputHash);
    provenance.push({ name: descriptor.name, upperLibrary: descriptor.upper.library.name,
      upperSource: descriptor.upper.clip.name, upperRotationSha256: upperHash,
      lowerLibrary: descriptor.lower.library.name, lowerSource: descriptor.lower.clip.name,
      lowerRotationSha256: clipHash(descriptor.lower), maxLowerAngle,
      outputSha256: outputHash });
    start += frames;
  }
  assert(start === totalFrames, 'generated frame count mismatch');
  return { index: { bones, clips, quatBytes, hipBytes, rest, source: {
    pelvisRest, rotationPolicy: 'local-display-delta-from-first-source-frame-onto-target-rest',
    rootTranslation: 'constant-target-rest', rootRotation: 'target-rest',
    maxLowerArtRadians: MAX_LOWER_ART_RADIANS,
    inputs: validated.map(({ name, index, bin }) => ({ name, indexSha256: canonicalHash(index), binSha256: sha(bin) })),
    clips: provenance, binSha256: sha(bin)
  } }, bin };
}

async function main() {
  assert.equal(process.argv.length, 2, 'usage: node tools/compose-seated-motion.mjs');
  const root = resolve(fileURLToPath(new URL('..', import.meta.url)), 'assets/motion');
  const names = ['stylized', 'independent', 'reaction-art'];
  const licenseFiles = { stylized: 'LICENSE.txt', independent: 'LICENSE.txt', 'reaction-art': 'LICENSE-CC0.MD' };
  const independentLicense = 'Project use (personal/commercial); no standalone raw redistribution or resale. See original README in LICENSE.txt.';
  const manifests = await Promise.all(names.map(async name => {
    const manifest = JSON.parse(await readFile(join(root, name, 'SOURCE.json'), 'utf8'));
    assert.equal(manifest.license, name === 'independent' ? independentLicense : 'CC0-1.0',
      name + ' requires previously reviewed source terms');
    const licenseFile = licenseFiles[name];
    assert.equal(sha(await readFile(join(root, name, licenseFile))), manifest.licenseSha256, 'source license bytes');
    return { name, source: '../' + name + '/SOURCE.json', manifestSha256: canonicalHash(manifest),
      license: manifest.license, licenseFile, licenseSha256: manifest.licenseSha256 };
  }));
  const roles = ['yulin', 'tiger', 'vanguard', 'plume', 'archer'];
  const produced = [];
  for (const role of roles) {
    const libraries = await Promise.all(names.map(async name => ({
      name, index: JSON.parse(await readFile(join(root, name, role + '.json'), 'utf8')),
      bin: await readFile(join(root, name, role + '.bin'))
    })));
    const result = composeSeatedMotion(libraries);
    produced.push({ role, ...result });
  }
  const out = join(root, 'seated');
  // Nothing is written until all five targets and every source have passed validation.
  await mkdir(out, { recursive: true });
  for (const { role, index, bin } of produced) {
    await writeFile(join(out, role + '.json'), JSON.stringify(index, null, 2) + '\n');
    await writeFile(join(out, role + '.bin'), bin);
    console.log(role, index.clips.length, 'unique seated art clips,', bin.length, 'bytes');
  }
  const manifest = { source: 'Composed licensed authored display rotations; not physical animation or gameplay data',
    license: 'Mixed source terms; use within this project, no standalone raw source redistribution',
    inputs: manifests, maxLowerArtRadians: MAX_LOWER_ART_RADIANS,
    clips: produced[0].index.clips.map(clip => clip.name),
    targets: produced.map(({ role, index, bin }) => ({ role, bytes: bin.length, outputSha256: sha(bin),
      clipRotationHashes: index.source.clips.map(({ name, outputSha256 }) => ({ name, outputSha256 })) })) };
  await writeFile(join(out, 'SOURCE.json'), JSON.stringify(manifest, null, 2) + '\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();
