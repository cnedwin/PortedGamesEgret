import { Attribute3D, Geometry3D } from '@egret/engine/world3d';

const mirrors = new WeakMap(), casters = new WeakMap();

// Wet asphalt is a rough, rippled reflector. It can use the depth lattice's
// connectivity but not its averaged, untextured positions. Point each corner
// back to an actual GLB vertex, retaining its normal, tangent and UV together.
export function registerMirrorIndex(source, depth, representatives, faces) {
  if (source.groups.length || source.drawCount < 12000 || faces.length * 2 > source.drawCount) return;
  // Keep this sparse pass compact. Mirror-only objects otherwise pull the
  // full surface into GPU memory even if no colour pass has needed it.
  if (source.morphTargets.length) return;
  for (const attr of source.attributes.values()) if (attr.dynamic) return;
  const mirror = new Geometry3D();
  const count = representatives.length;
  for (const [name, attr] of source.attributes) {
    const {data, itemSize, normalized} = attr;
    const packed = new data.constructor((count + 2) * itemSize);
    for (let i = 0; i < count; i++) {
      const start = representatives[i] * itemSize;
      for (let k = 0; k < itemSize; k++) packed[i * itemSize + k] = data[start + k];
    }
    // Two unindexed corners keep the original box and culling sphere, even
    // when the chosen surface vertices do not include every extremum.
    if (name === 'position') packed.set(source.boundingBox, count * 3);
    mirror.setAttribute(name, new Attribute3D(packed, itemSize, normalized));
  }
  mirror.setIndex(faces);
  mirrors.set(depth, {mirror, position: source.getAttribute('position')});
  depth.onDispose(() => mirror.dispose());
}

export function registerMirrorCaster(mesh, proxy) {
  casters.set(mesh, proxy);
}

// Apply after the normal per-camera placement/LOD hooks, including the far
// half of a split instance group. Restore the exact hooks and meshes after
// this synchronous pass, even on device loss or a failed draw.
export function createMirrorDetail(scene) {
  const slots = [];
  let used = 0;
  function prepare(mesh) {
    if (mesh.kind !== 'mesh') return;
    const proxy = casters.get(mesh) ?? casters.get(mesh.parent);
    if (!proxy || proxy === mesh) return;
    const entry = mirrors.get(proxy.geometry);
    if (!entry || entry.mirror.isDisposed || entry.position !== mesh.geometry.getAttribute('position')) return;
    const {mirror} = entry;
    const item = slots[used] ??= { select(camera) {
      item.before.call(item.mesh, camera);
      item.mesh.geometry = item.mirror;
    }};
    used++;
    item.mesh = mesh;
    item.mirror = mirror;
    item.source = mesh.geometry;
    item.before = mesh.beforeRender;
    if (item.before) mesh.beforeRender = item.select;
    else mesh.geometry = mirror;
  }
  function restore() {
    while (used) {
      const item = slots[--used];
      item.mesh.beforeRender = item.before;
      item.mesh.geometry = item.source;
      item.mesh = item.mirror = item.source = item.before = undefined;
    }
  }
  // Egret only requests a swap when the reflection target actually redraws.
  return () => {
    try {
      scene.traverse(prepare);
      return restore;
    } catch (error) {
      restore();
      throw error;
    }
  };
}
