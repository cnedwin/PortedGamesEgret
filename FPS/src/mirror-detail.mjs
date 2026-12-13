import { Geometry3D } from '@egret/engine/world3d';

const mirrors = new WeakMap(), casters = new WeakMap();

// Wet asphalt is a rough, rippled reflector. It can use the depth lattice's
// connectivity but not its averaged, untextured positions. Point each corner
// back to an actual GLB vertex, retaining its normal, tangent and UV together.
export function registerMirrorIndex(source, depth, clusters, faces) {
  if (source.groups.length || source.drawCount < 12000 || faces.length * 2 > source.drawCount) return;
  const mirror = new Geometry3D();
  for (const [name, attr] of source.attributes) mirror.setAttribute(name, attr);
  const indices = source.vertexCount <= 65535 ? new Uint16Array(faces.length) : new Uint32Array(faces.length);
  for (let i = 0; i < faces.length; i++) indices[i] = clusters[faces[i]][5];
  mirror.setIndex(indices);
  mirrors.set(depth, mirror);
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
    const mirror = mirrors.get(proxy.geometry);
    if (!mirror || mirror.isDisposed || mirror.getAttribute('position') !== mesh.geometry.getAttribute('position')) return;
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
  return draw => {
    try {
      scene.traverse(prepare);
      return draw();
    } finally {
      while (used) {
        const item = slots[--used];
        item.mesh.beforeRender = item.before;
        item.mesh.geometry = item.source;
        item.mesh = item.mirror = item.source = item.before = undefined;
      }
    }
  };
}
