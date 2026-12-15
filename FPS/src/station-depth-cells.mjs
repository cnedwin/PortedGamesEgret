import { Attribute3D, Geometry3D, Mesh3D } from '@egret/engine/world3d';

// The clipped station has many small, distinct meshes. Most cannot be
// auto-instanced with one another and each may be submitted to four tiles.
// Bake only their position-only depth proxies, once, in nearby groups.
// Keep heavily reused parts instanced and leave streamed room mounts alone.
const CELL = 12;
export function collectDepthCell(cells, mesh, proxy, bounds) {
  const geo = proxy.geometry;
  if (!proxy.visible || !bounds.length || bounds.length > 4 || mesh.parent?.kind !== 'scene' ||
      !geo.index || geo.vertexCount > 24000 || geo.attributes.size !== 1 ||
      geo.getAttribute('position')?.itemSize !== 3 || proxy.material.side !== 'double' ||
      proxy.material.alphaMode !== 'opaque' || proxy.material.shader) return false;
  for (let i = 0; i < bounds.length; i++) {
    const box = bounds[i];
    const x = Math.round((box[0] + box[3]) / (2 * CELL));
    const z = Math.round((box[2] + box[5]) / (2 * CELL));
    const key = x + ',' + z;
    let members = cells.get(key);
    if (!members) cells.set(key, members = []);
    members.push({ proxy, offset: i * 16, box });
  }
  return true;
}

export function mountDepthCell(scene, members, camera, reaches) {
  const first = members[0].proxy;
  if (members.length === 1 && first.count === 1) {
    // Already a single mesh in its cell. Keep the original allocation.
    first.beforeRender = active => {
      if (active === camera) first.castShadow = reaches(members[0].box);
    };
    return;
  }
  const starts = new Uint32Array(members.length + 1);
  let vertices = 0, indices = 0, member = 0;
  for (const { proxy } of members) {
    vertices += proxy.geometry.vertexCount;
    indices += proxy.geometry.drawCount;
    starts[++member] = indices;
  }
  const positions = new Float32Array(vertices * 3);
  const faces = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
  let base = 0, at = 0;
  for (const { proxy, offset } of members) {
    const xyz = proxy.geometry.getAttribute('position').data, index = proxy.geometry.index.data;
    // Station instance placements are immutable world transforms. Write exactly
    // the existing depth vertices and triangle order, including isolated parts.
    const m = proxy.instanceMatrices.subarray(offset);
    for (let i = 0; i < xyz.length; i += 3) {
      const x = xyz[i], y = xyz[i + 1], z = xyz[i + 2];
      for (let k = 0; k < 3; k++)
        positions[base * 3 + i + k] = m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k];
    }
    for (let i = 0; i < index.length; i++) faces[at++] = base + index[i];
    base += xyz.length / 3;
  }
  const geometry = new Geometry3D().setAttribute('position', new Attribute3D(positions, 3)).setIndex(faces);
  // World3D selects shadow draw ranges only for a material array. Trim
  // both ends of the index stream, bridging interior gaps in the same
  // draw. No vertex/index uploads, new shadow tiles or split draws.
  const node = new Mesh3D(geometry, [first.material]);
  node.name = 'Station depth cell';
  node.layers = 0;
  node.pickable = node.receiveShadow = false;
  node.castShadow = true;
  let previousStart = -1, previousEnd = -1;
  node.beforeRender = active => {
    if (active !== camera) return;
    let start = 0, end = members.length - 1;
    while (start <= end && !reaches(members[start].box)) start++;
    node.castShadow = start <= end;
    if (!node.castShadow) return;
    while (end > start && !reaches(members[end].box)) end--;
    if (start !== previousStart || end !== previousEnd) {
      geometry.clearGroups().addGroup(starts[start], starts[end + 1] - starts[start]);
      previousStart = start;
      previousEnd = end;
    }
  };
  scene.addChild(node);
  // All static source proxies stay resident for the same lifetime. Leave
  // their geometry in place for the reflection index lookup.
  for (const { proxy } of members) proxy.castShadow = false;
  first.geometry.onDispose(() => geometry.dispose());
}
