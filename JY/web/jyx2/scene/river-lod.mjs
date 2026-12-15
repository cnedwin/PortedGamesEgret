import {
  InstancedMesh3D, Object3D, colorFromHex, mat4Compose, quatFromAxisAngle,
} from '@egret/engine/world3d';
import { createLodGeometry } from './river-lod-geometry.mjs';
import { mounts } from './river-mounts.mjs';

const architecture = new Set(['house', 'house-red', 'house-white', 'pavilion', 'fence', 'gate', 'terrace']);
const up = [0, 1, 0];

// Distances are in the same world units as the tilted camera. Keep the full
// roof profile at normal zoom, and simplify small ground cover earlier.
function distances(name) {
  if (architecture.has(name) || name === 'mountain') return [31, 48];
  if (name === 'brush' || name.startsWith('flowers-') || name === 'stone') return [20, 35];
  return [26, 42];
}

function makeGroup(name, entries) {
  const n = entries.length;
  const matrix = new Float32Array(16), yaw = new Float32Array(4);
  const tint = new Float32Array(3), scale = new Float32Array(3);
  const transforms = new Float32Array(n * 16), colors = new Float32Array(n * 3);
  const centres = new Float32Array(n * 4);
  const [near, far] = distances(name);
  const height = mounts[name][4] * .5;
  for (let i = 0; i < n; ++i) {
    const { x, y, floor, angle, size, color } = entries[i];
    const axes = typeof size === 'number' ? scale.fill(size) : size;
    quatFromAxisAngle(yaw, up, angle);
    mat4Compose(matrix, [x, floor, y], yaw, axes);
    transforms.set(matrix, i * 16);
    colorFromHex(tint, color);
    colors.set(tint, i * 3);
    // Stable spatial variation breaks up simultaneous changes across a grove.
    const seed = Math.imul(Math.round(x * 64), 73856093) ^ Math.imul(Math.round(y * 64), 19349663);
    const bias = ((seed & 1023) / 1023 - .5) * 2.5;
    centres.set([x, floor + height * axes[1], y, bias], i * 4);
  }
  return { name, near, far, transforms, colors, centres, levels: new Uint8Array(n).fill(3), batches: [] };
}

function classify(group, eye) {
  const { centres, levels, near, far } = group;
  let changed = false;
  for (let i = 0; i < levels.length; ++i) {
    const j = i * 4;
    const x = centres[j] - eye[0], y = centres[j + 1] - eye[1], z = centres[j + 2] - eye[2];
    const d2 = x * x + y * y + z * z;
    const old = levels[i], bias = centres[j + 3];
    // Each boundary has separate approach and retreat distances. A new
    // instance or a camera teleport can select any of the three bands.
    const a = near + bias + (old === 3 ? 0 : old === 0 ? 1.5 : -1.5);
    const b = far + bias + (old === 3 ? 0 : old === 2 ? -2 : 2);
    const level = d2 < a * a ? 0 : d2 < b * b ? 1 : 2;
    if (level !== old) {
      levels[i] = level;
      changed = true;
    }
  }
  return changed;
}

function refill(root, group, source, geometryFor) {
  const { name, batches, levels, transforms, colors } = group;
  for (const mesh of batches) if (mesh) mesh.count = 0;
  for (let i = 0; i < levels.length; ++i) {
    const level = levels[i];
    let mesh = batches[level];
    if (!mesh) {
      const geometry = level === 0 ? source.geometry : geometryFor(name, level);
      mesh = new InstancedMesh3D(geometry, source.material, levels.length);
      mesh.name = name;
      mesh.pickable = false;
      mesh.castShadow = name !== 'terrace' && name !== 'pond' && name !== 'brush' && !name.startsWith('flowers-');
      mesh.instanceColors = new Float32Array(levels.length * 3);
      mesh.count = 0;
      batches[level] = mesh;
      root.addChild(mesh);
    }
    const target = mesh.count++;
    for (let j = 0; j < 16; ++j) mesh.instanceMatrices[16 * target + j] = transforms[16 * i + j];
    for (let j = 0; j < 3; ++j) mesh.instanceColors[3 * target + j] = colors[3 * i + j];
  }
  for (const mesh of batches) {
    if (!mesh) continue;
    mesh.visible = mesh.count !== 0;
    if (mesh.visible) mesh.instanceVersion++;
  }
}

// One cache per scenery kit. The detailed templates own all materials,
// including the shared wind and haze uniforms. Only reduced geometry is ours.
export function createRiverLod(templates) {
  const cache = new Map(), chunks = new Set();
  let disposed = false;
  function geometryFor(name, level) {
    let variants = cache.get(name);
    if (!variants) cache.set(name, variants = []);
    return variants[level] ??= createLodGeometry(name, level);
  }
  function prepare(name) {
    if (disposed || !templates.has(name)) return;
    geometryFor(name, 1);
    geometryFor(name, 2);
  }
  function chunk(placements) {
    if (disposed) throw Error('Cannot add scenery to a disposed world.');
    const root = new Object3D(), groups = [], levels = [0, 0, 0];
    let instances = 0, windInstances = 0, buildings = 0;
    for (const [name, entries] of placements) {
      if (!entries.length) continue;
      groups.push(makeGroup(name, entries));
      instances += entries.length;
      if (templates.get(name).material.shader.key === 'river-wind') windInstances += entries.length;
      if (architecture.has(name)) buildings += entries.length;
    }
    let x = NaN, y = NaN, z = NaN;
    function update(camera) {
      if (!groups.length) return;
      const eye = camera.position;
      if ((x - eye[0]) ** 2 + (y - eye[1]) ** 2 + (z - eye[2]) ** 2 < .04) return;
      [x, y, z] = eye;
      levels.fill(0);
      for (const group of groups) {
        if (classify(group, eye)) refill(root, group, templates.get(group.name), geometryFor);
        for (let i = 0; i < 3; ++i) levels[i] += group.batches[i]?.count ?? 0;
      }
    }
    function dispose() {
      chunks.delete(dispose);
      root.removeFromParent();
      for (const group of groups) for (const mesh of group.batches) mesh?.removeFromParent();
      groups.length = 0;
      levels.fill(0);
    }
    chunks.add(dispose);
    return { root, instances, windInstances, buildings, levels, update, dispose };
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const remove of chunks) remove();
    for (const variants of cache.values()) for (const geometry of variants) geometry?.dispose();
    cache.clear();
  }
  return { prepare, chunk, dispose };
}
