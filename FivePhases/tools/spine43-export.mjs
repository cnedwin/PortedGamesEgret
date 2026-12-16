#!/usr/bin/env node
// Rebuild the single 4.3 portrait from the game's original rig, atlas and motion clips.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { buildResourceManifest } from '../vendor/contracts/dist/resources/index.js';
import { portraitFromAtlas } from '../src/portrait/atlas.mjs';
import { MOTION_CLIPS } from '../src/portrait/motion-clips.mjs';
import { toSpineAtlas, toSpineSkeleton } from '../src/portrait/spine.mjs';

const { PNG } = createRequire(import.meta.url)('../vendor/egret/third-party/pngjs/lib/png.js');
const gameRoot = new URL('../', import.meta.url);
const output = 'assets/spine-43/';
const rigPath = 'assets/portraits/fire/rig.json';
const atlasPath = 'assets/portraits/fire/atlas.png';
const motionPath = 'src/portrait/motion-clips.mjs';
const pageName = 'fire.png';
const coreVersion = '4.3.13';
const profile = 'web-shared/1';
const gutter = 2;
const pageWidth = 1024;
const maxPixels = 1_048_576;

function place(parts) {
  const placed = [];
  for (const part of [...parts].sort((a, b) => b.rect[3] - a.rect[3])) {
    const w = part.rect[2] + gutter * 2;
    const h = part.rect[3] + gutter * 2;
    const xs = [0, ...placed.map((r) => r.x + r.w)].sort((a, b) => a - b);
    const ys = [0, ...placed.map((r) => r.y + r.h)].sort((a, b) => a - b);
    const position = ys.flatMap((y) => xs.map((x) => ({ x, y }))).find(({ x, y }) =>
      x + w <= pageWidth && placed.every((r) =>
        x + w <= r.x || x >= r.x + r.w || y + h <= r.y || y >= r.y + r.h));
    if (!position) throw new Error(`The atlas has no place for ${part.id}`);
    placed.push({ part, ...position, w, h });
  }
  return placed;
}

function repack(portrait, source) {
  const placed = place(portrait.parts);
  const height = Math.max(...placed.map((r) => r.y + r.h));
  if (pageWidth * height > maxPixels) throw new Error('The packed Spine atlas exceeds 1,048,576 pixels');
  const page = new PNG({ width: pageWidth, height });
  const rects = new Map();
  for (const { part, x, y, w, h } of placed) {
    const [sourceX, sourceY, width, sourceHeight] = part.rect;
    // Preserve the original RGBA and its sampling gutter. Neither sprite scale nor its pivot changes.
    PNG.bitblt(source, page, sourceX - gutter, sourceY - gutter, w, h, x, y);
    rects.set(part.id, [x + gutter, y + gutter, width, sourceHeight]);
  }
  return {
    portrait: {
      ...portrait,
      atlas: { width: page.width, height: page.height },
      parts: portrait.parts.map((part) => ({ ...part, rect: rects.get(part.id) })),
    },
    data: PNG.sync.write(page),
  };
}

function exportSkeleton(portrait) {
  // Reuse the rig's established pivot-to-region math, then rebuild the 4.3 tracks from their authored curves.
  const setup = toSpineSkeleton(portrait);
  const [anchorX, anchorY] = portrait.anchor;
  const root = setup.bones.find((bone) => !bone.parent);
  root.x += portrait.canvas.width / 2 - anchorX;
  root.y += anchorY - portrait.canvas.height;
  const events = {};
  const animations = {};
  for (const [name, clip] of Object.entries(MOTION_CLIPS.fire)) {
    const bones = {};
    for (const [bone, keys] of Object.entries(clip.tracks)) {
      const [lastTime, ...last] = keys.at(-1);
      const frames = lastTime < clip.duration ? [...keys, [clip.duration, ...last]] : keys;
      const tracks = [
        ['translatex', frames.map(([time, x]) => ({ time, value: x }))],
        ['translatey', frames.map(([time, , y]) => ({ time, value: y === 0 ? 0 : -y }))],
        ['rotate', frames.map(([time, , , angle]) => ({ time, value: angle === 0 ? 0 : -angle }))],
      ];
      const moving = tracks.filter(([, timeline]) => timeline.some(({ value }) => value !== 0));
      if (moving.length) bones[bone] = Object.fromEntries(moving);
    }
    const markers = (clip.events ?? []).map(([time, name]) => ({ time, name }));
    for (const { name } of markers) events[name] = {};
    animations[name] = { bones, ...(markers.length ? { events: markers } : {}) };
  }
  return {
    skeleton: {
      hash: 'five-phases-fire-rig',
      spine: '4.3.00',
      x: -anchorX,
      y: anchorY - portrait.canvas.height,
      width: portrait.canvas.width,
      height: portrait.canvas.height,
    },
    bones: setup.bones,
    slots: setup.slots,
    skins: setup.skins,
    events,
    animations,
  };
}

const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const json = (value) => Buffer.from(JSON.stringify(value, null, 2) + '\n', 'utf8');
const file = (id, path, role, mediaType, bytes) => ({
  id: `f_${id}`, path, role, mediaType, sha256: hash(bytes), byteLength: bytes.length,
});
const rigBytes = await readFile(new URL(rigPath, gameRoot));
const atlasBytes = await readFile(new URL(atlasPath, gameRoot));
const motionBytes = await readFile(new URL(motionPath, gameRoot));
const original = PNG.sync.read(atlasBytes);
const rig = portraitFromAtlas('fire', JSON.parse(rigBytes.toString('utf8')), original.width, original.height);
const { portrait, data: png } = repack(rig, original);
const skeleton = json(exportSkeleton(portrait));
const atlas = Buffer.from(toSpineAtlas(portrait, pageName), 'utf8');
const originalAtlas = file('fire_original', atlasPath, 'source', 'image/png', atlasBytes);
const originalRig = file('fire_rig', rigPath, 'source', 'application/json', rigBytes);
const provenance = {
  origin: 'Original Five Phases character, cutout atlas and motion clips',
  rigPath,
  motionPath,
  motionSha256: hash(motionBytes),
};
const entry = (id, resourceKind, importer, artifactFormatVersion, source, artifact, dependencies, settings) => ({
  id, resourceKind, source, artifact, importer: { id: importer, version: '1.0.0' },
  settings, artifactFormatVersion, targetProfile: profile, dependencies, provenance,
});
const result = buildResourceManifest({
  format: 'egret.resource-build/1',
  projectId: 'p_five_phases',
  targetProfile: profile,
  versions: { engineVersion: '7.2.6', resourceFormatVersion: '1.0', toolProtocolVersion: '1.0' },
  entries: [
    entry('e_fire_png', 'image', 'egret.png', 'png/1', originalAtlas,
      file('fire_png', output + pageName, 'asset', 'image/png', png), [], {}),
    entry('e_fire_atlas', 'spine-atlas', 'egret.spine-atlas', 'spine-atlas/4.3-1', originalRig,
      file('fire_atlas', output + 'fire.atlas', 'asset', 'text/plain', atlas), ['e_fire_png'], { coreVersion, pageNames: [pageName] }),
    entry('e_fire', 'spine', 'egret.spine-json', 'spine-json/4.3-1', originalRig,
      file('fire_skeleton', output + 'fire.skeleton.json', 'asset', 'application/json', skeleton), ['e_fire_atlas'], { coreVersion }),
  ],
});
if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
await mkdir(new URL(output, gameRoot), { recursive: true });
for (const [name, bytes] of [[pageName, png], ['fire.atlas', atlas], ['fire.skeleton.json', skeleton], ['fire.manifest.json', json(result.value)]]) {
  await writeFile(new URL(output + name, gameRoot), bytes);
}
console.log(`火行立绘 Spine 4.3 · ${portrait.bones.length} 骨 · ${portrait.parts.length} 槽 · 图集 ${portrait.atlas.width}×${portrait.atlas.height}`);
