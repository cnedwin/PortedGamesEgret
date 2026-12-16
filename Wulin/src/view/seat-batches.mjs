// Parts of one seat building are unique and immobile. Flatten each material
// inside its own building, keeping the root transform and ray selection ID.
// Never run this on the shared realm templates or instanced plant geometry.
import {
  InstancedMesh3D, Mesh3D, frustumIntersectsSphere, mergeGeometries3D,
  sphereTransform, transformGeometry3D,
} from '@egret/engine/world3d';

export function batchSeatBuilding(root) {
  if (root instanceof Mesh3D) return root;
  const byMaterial = new Map();
  root.updateWorldMatrices();
  root.traverse(part => {
    if (!(part instanceof Mesh3D)) return;
    let group = byMaterial.get(part.material);
    if (!group) byMaterial.set(part.material, group = []);
    group.push(part);
  });
  // The root is still at the origin. Each child matrix therefore maps from
  // that part's local space into the building's space.
  for (const group of byMaterial.values()) {
    if (group.length < 2) continue;
    const first = group[0];
    const geometries = group.map(part => transformGeometry3D(part.geometry, part.matrixWorld));
    const mesh = new Mesh3D(mergeGeometries3D(geometries), first.material);
    mesh.castShadow = first.castShadow;
    mesh.receiveShadow = first.receiveShadow;
    for (const part of group) part.removeFromParent();
    root.addChild(mesh);
  }
  return root;
}

// The engine culls a whole InstancedMesh3D using its aggregate sphere. The
// distant forest wraps right around the court, so that sphere never leaves
// the camera. Compact only opaque, static plants on the shadow-free preset.
// Higher presets need even off-camera trees in the directional shadow map.
function plantGroup(mesh) {
  const count = mesh.count, matrices = mesh.instanceMatrices.slice(), colors = mesh.instanceColors?.slice();
  const stride = mesh.instanceColorSize, source = mesh.geometry.boundingSphere;
  const spheres = Array.from({length: count}, (_, i) =>
    sphereTransform(new Float32Array(4), source, matrices.subarray(i*16, i*16+16)));
  const active = Uint32Array.from({length: count}, (_, i) => i);
  return frustum => {
    let size = 0, changed = false;
    for (let i = 0; i < count; i++) {
      if (!frustumIntersectsSphere(frustum, spheres[i])) continue;
      if (active[size] !== i) {
        active[size] = i;
        mesh.instanceMatrices.set(matrices.subarray(i*16, i*16+16), size*16);
        if (colors) mesh.instanceColors.set(colors.subarray(i*stride, i*stride+stride), size*stride);
        changed = true;
      }
      size++;
    }
    if (changed || mesh.count !== size) {
      mesh.count = size;
      mesh.instanceVersion++;
    }
  };
}

/** Capture the unmodified matrix streams once, when the garden is planted. */
// With real shadows, a tree outside the picture may still cast onto
// the paving. Only compact non-casters when the sun has a shadow map.
export function plantVisibility(node, preserveCasters=false) {
  const groups = node.children
    .filter(child => child instanceof InstancedMesh3D && (!preserveCasters || !child.castShadow) && child.count > 1 && child.material.alphaMode === 'opaque')
    .map(plantGroup);
  const previous = new Float32Array(24).fill(NaN);
  return frustum => {
    for (let i = 0; i < previous.length; i++) {
      if (previous[i] === frustum[i]) continue;
      previous.set(frustum);
      for (const update of groups) update(frustum);
      return;
    }
  };
}
