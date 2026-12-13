import { shadowLattice } from './shadow-lattice.mjs';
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

function latticeInput(source, cells) {
  const attribute = source.getAttribute('position');
  if (attribute.itemSize !== 3) return null;
  return { positions: attribute.data, bounds: source.boundingBox, sourceIndex: source.index?.data,
    drawCount: source.drawCount, cells };
}

function materialize(source, result) {
  if (!result) return source;
  const { compact, faces, representatives } = result;
  const depth = new Geometry3D().setAttribute('position', new Attribute3D(compact, 3)).setIndex(faces);
  registerMirrorIndex(source, depth, representatives, faces);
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
  if (!item.levels.has(cells)) {
    const data = latticeInput(source, cells);
    item.levels.set(cells, materialize(source, data && shadowLattice(data)));
  }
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

// A single dense room mesh can monopolize a whole frame even if the stream
// admits only one task. Keep its preview in the scene until the depth and
// reflection meshes are both ready. Other meshes use the regular cached path.
const WORKER_VERTICES = 50000;
export function canOffloadShadow(model) {
  return !fullDepth && typeof SHADOW_WORKER !== 'undefined' && typeof Worker === 'function' &&
    model.meshes.some(m => m.geometry.vertexCount >= WORKER_VERTICES);
}

export function prepareLargeShadow(group, signal, spawn = () =>
    new Worker(new URL(SHADOW_WORKER, import.meta.url), {type:'module'})) {
  let job;
  group.traverse(node => {
    const candidate = pending.get(node);
    if (candidate && !candidate.source.isDisposed &&
        candidate.source.vertexCount >= WORKER_VERTICES && !cache.get(candidate.source).levels.has(candidate.cells))
      job = candidate;
  });
  if (!job || signal.aborted) return;
  const {source, cells} = job;
  const data = latticeInput(source, cells);
  if (!data) return;
  return new Promise(resolve => {
    let worker, timer;
    const finish = value => {
      signal.removeEventListener('abort', cancel);
      clearTimeout(timer);
      worker?.terminate();
      resolve(value);
    };
    const cancel = () => finish();
    try {
      worker = spawn();
      signal.addEventListener('abort', cancel, {once:true});
      timer = setTimeout(cancel, 4000);
      worker.onerror = event => { event.preventDefault(); cancel(); };
      worker.onmessageerror = cancel;
      // Only install geometry on the next scheduled upload. A timed-out or
      // cancelled worker must never mutate a later scene or revive an asset.
      worker.onmessage = ({data: result}) => finish(() => {
        const item = cache.get(source);
        if (signal.aborted || source.isDisposed || !item || item.levels.has(cells)) return false;
        item.levels.set(cells, materialize(source, result));
        return true;
      });
      // Never transfer a GLB view or its backing store out of the scene.
      data.positions = data.positions.slice();
      data.sourceIndex = data.sourceIndex?.slice();
      const buffers = [data.positions.buffer];
      if (data.sourceIndex) buffers.push(data.sourceIndex.buffer);
      worker.postMessage(data, buffers);
    } catch { cancel(); }
  });
}
