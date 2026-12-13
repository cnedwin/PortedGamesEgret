import { registerMirrorCaster, registerMirrorIndex } from './mirror-detail.mjs';
import {
  Attribute3D, Geometry3D, InstancedMesh3D, Mesh3D, createUnlitMaterial3D,
} from '@egret/engine/world3d';

// Only depth silhouettes and rough reflections use this reduction.
// The authored geometry and its material attributes are never modified.
const cache = new WeakMap();
// Shadow atlas tiles are capped at 1024². Reserve the densest lattice
// for large objects and characters; small stationary props occupy very few texels.
function shadowCells(mesh) {
  if (!mesh.isInstanced) return 32;
  const m = mesh.instanceMatrices, bounds = mesh.geometry.boundingBox;
  const dx = bounds[3] - bounds[0], dy = bounds[4] - bounds[1], dz = bounds[5] - bounds[2];
  let span = 0;
  for (let i = 0; i < 16 * mesh.count; i += 16) {
    span = Math.max(span, dx * Math.hypot(m[i], m[i+1], m[i+2]),
      dy * Math.hypot(m[i+4], m[i+5], m[i+6]), dz * Math.hypot(m[i+8], m[i+9], m[i+10]));
  }
  return span <= 1.8 ? 14 : span <= 3.2 ? 20 : span < 6 ? 26 : 32;
}
const pending = new WeakMap(), preparedAt = new WeakMap();
let deferring = false, revision = 0;
// A/B control leaves all visible art and lighting intact; only caster detail
// changes. The explicit per-mount shadow:'full' option does the same.
const fullDepth = globalThis.location && new URL(globalThis.location.href).searchParams.get('modelShadows') === 'full';

function reduce(source, cells) {
  const gridSize = (cells + 1) ** 3;
  const attribute = source.getAttribute('position'), positions = attribute.data;
  const count = attribute.count, bounds = source.boundingBox;
  const span = Math.max(bounds[3] - bounds[0], bounds[4] - bounds[1], bounds[5] - bounds[2]);
  const cell = span / cells;
  if (!(cell > 0) || attribute.itemSize !== 3) return source;
  // At most 33³ cells, so even one-based group indices fit into 16 bits.
  // Preserve the original double-precision sums, in first-occurrence order.
  const groups = new Uint16Array(gridSize), vertex = new Uint16Array(count);
  const clusters = [];
  for (let i = 0; i < count; i++) {
    const offset = i * 3, x = positions[offset], y = positions[offset + 1], z = positions[offset + 2];
    const gx = Math.min(cells, Math.floor((x - bounds[0]) / cell));
    const gy = Math.min(cells, Math.floor((y - bounds[1]) / cell));
    const gz = Math.min(cells, Math.floor((z - bounds[2]) / cell));
    const key = gx + (cells + 1) * (gy + (cells + 1) * gz);
    if (!groups[key]) groups[key] = clusters.push([0, 0, 0, 0, 0, i]);
    const index = groups[key] - 1;
    const cluster = clusters[index];
    cluster[0] += x; cluster[1] += y; cluster[2] += z; cluster[3]++;
    // Keep the source's six outer planes so broad contact/silhouette extents
    // cannot shrink just because a bevel shares a vertex cluster.
    for (let axis = 0; axis < 3; axis++) {
      if (positions[offset + axis] === bounds[axis]) cluster[4] |= 1 << axis;
      if (positions[offset + axis] === bounds[axis + 3]) cluster[4] |= 1 << (axis + 3);
    }
    vertex[i] = index;
  }
  const compact = new Float32Array(clusters.length * 3);
  for (let i = 0; i < clusters.length; i++) {
    const cluster = clusters[i];
    for (let axis = 0; axis < 3; axis++) {
      compact[i * 3 + axis] = cluster[4] & (1 << axis) ? bounds[axis]
        : cluster[4] & (1 << (axis + 3)) ? bounds[axis + 3] : cluster[axis] / cluster[3];
    }
  }
  const sourceIndex = source.index?.data, faces = [], seen = new Set();
  const drawCount = source.drawCount;
  const threshold = span ** 4 * 1e-20;
  for (let i = 0; i < drawCount; i += 3) {
    const a = vertex[sourceIndex ? sourceIndex[i] : i];
    const b = vertex[sourceIndex ? sourceIndex[i + 1] : i + 1];
    const c = vertex[sourceIndex ? sourceIndex[i + 2] : i + 2];
    if (a === b || b === c || c === a) continue;
    const abx = compact[b * 3] - compact[a * 3], aby = compact[b * 3 + 1] - compact[a * 3 + 1], abz = compact[b * 3 + 2] - compact[a * 3 + 2];
    const acx = compact[c * 3] - compact[a * 3], acy = compact[c * 3 + 1] - compact[a * 3 + 1], acz = compact[c * 3 + 2] - compact[a * 3 + 2];
    const nx = aby * acz - abz * acy, ny = abz * acx - abx * acz, nz = abx * acy - aby * acx;
    if (nx * nx + ny * ny + nz * nz <= threshold) continue;
    // Each group index fits one 16-bit code unit. Preserve the first winding.
    const lo = Math.min(a, b, c), hi = Math.max(a, b, c);
    const key = String.fromCharCode(lo, a + b + c - lo - hi, hi);
    if (seen.has(key)) continue;
    seen.add(key);
    faces.push(a, b, c);
  }
  // Very small/open source parts remain valid depth casters too.
  if (!faces.length || faces.length >= drawCount) return source;
  const depth = new Geometry3D().setAttribute('position', new Attribute3D(compact, 3)).setIndex(faces);
  registerMirrorIndex(source, depth, clusters, faces);
  return depth;
}

function entry(source) {
  let found = cache.get(source);
  if (found) return found;
  const material = createUnlitMaterial3D({ color: 0xffffff, side: 'double' });
  material.name = 'Imported model depth silhouette';
  found = { levels: new Map(), material };
  cache.set(source, found);
  source.onDispose(() => {
    for (const geometry of found.levels.values()) if (geometry !== source) geometry.dispose();
    material.dispose();
    cache.delete(source);
  });
  return found;
}

function depthGeometry(source, item, cells) {
  if (!item.levels.has(cells)) item.levels.set(cells, reduce(source, cells));
  return item.levels.get(cells);
}

/** A synchronous build step can mount the proxies without computing any depth geometry. */
export function deferModelShadows(build) {
  const previous = deferring;
  deferring = true;
  try { return build(); }
  finally { deferring = previous; }
}

/** Activate proxies only the first time this scene needs a shadow pass. */
export function prepareModelShadows(scene) {
  if (!revision || preparedAt.get(scene) === revision) return;
  scene.traverse(proxy => {
    const job = pending.get(proxy);
    if (!job || job.source.isDisposed) return;
    proxy.geometry = depthGeometry(job.source, cache.get(job.source), job.cells);
    proxy.visible = true;
    pending.delete(proxy);
  });
  preparedAt.set(scene, revision);
}

/** Native shadow passes gather casters before camera layers are filtered. */
export function addModelShadow(mesh, shadow = true) {
  if (!shadow || shadow === 'full' || fullDepth || mesh.skeleton || mesh.geometry.morphTargets.length || mesh.geometry.topology !== 'triangles') {
    mesh.castShadow = Boolean(shadow);
    return null;
  }
  const source = mesh.geometry, item = entry(source), material = item.material;
  const cells = shadowCells(mesh);
  const geometry = deferring ? source : depthGeometry(source, item, cells);
  const proxy = mesh.isInstanced
    ? new InstancedMesh3D(geometry, material, mesh.capacity)
    : new Mesh3D(geometry, material);
  proxy.name = (mesh.name || 'Imported model') + ' / depth silhouette';
  proxy.layers = 0;
  proxy.pickable = false;
  proxy.castShadow = true;
  proxy.receiveShadow = false;
  proxy.frustumCulled = mesh.frustumCulled;
  if (deferring) {
    // Reserve the complete instance stream now, before per-camera or distance
    // culling changes the visible mesh, but never draw the full mesh as depth.
    proxy.visible = false;
    pending.set(proxy, { source, cells });
    revision++;
  }
  if (mesh.isInstanced) {
    // Share the immutable placement stream. A later caller's matrix/count
    // changes also reach the proxy without copying or allocating each frame.
    proxy.instanceMatrices = mesh.instanceMatrices;
    proxy.count = mesh.count;
    proxy.instanceVersion = mesh.instanceVersion;
    proxy.beforeRender = () => {
      proxy.count = mesh.count;
      proxy.instanceVersion = mesh.instanceVersion;
    };
  }
  registerMirrorCaster(mesh, proxy);
  mesh.castShadow = false;
  mesh.addChild(proxy);
  return proxy;
}
