import { box3Transform, frustumIntersectsBox } from '@egret/engine/world3d';

// Leave a margin on both sides of every edge for depth and transform rounding.
const PAD = 0.025;

function blocker({ x, y, z, w, h, d }) {
  const axis = h < d && h < w ? 1 : w < d ? 0 : 2;
  const center = [x, y, z], half = [w / 2, h / 2, d / 2];
  return {
    axis, plane: center[axis], half: half[axis],
    min: center.map((v, i) => v - half[i] + PAD),
    max: center.map((v, i) => v + half[i] - PAD),
  };
}

// Project the full box onto the wall's middle plane. On either side of the eye
// each projected extremum is at one of the two depth endpoints. Keep anything
// crossing an edge, an opening or a plane inside the camera's near clip.
function covered(box, eye, near, walls) {
  for (const wall of walls) {
    const { axis, plane } = wall;
    const origin = eye[12 + axis], delta = plane - origin;
    if (Math.abs(delta) <= near + wall.half) continue;
    if (delta > 0 ? box[axis] <= plane : box[axis + 3] >= plane) continue;
    const a = delta / (box[axis] - origin), b = delta / (box[axis + 3] - origin);
    let inside = true;
    for (let i = 0; i < 3; i++) {
      if (i === axis) continue;
      const start = eye[12 + i], lo = box[i] - start, hi = box[i + 3] - start;
      if (start + Math.min(a * lo, b * lo) <= wall.min[i] || start + Math.max(a * hi, b * hi) >= wall.max[i]) {
        inside = false;
        break;
      }
    }
    if (inside) return true;
  }
  return false;
}

/** Immutable world-space placements of station props. One batch can straddle
 * the view even when only a single placement is in the picture. */
export function cullStationBatches(nodes, boxes) {
  // Only the actual solid wall segments and roofs in buildScenery can occlude.
  // Imported props do not necessarily fill their placement slots.
  const walls = boxes.filter(b => b.kind === 'plant' || b.kind === 'office' || b.kind === 'roof').map(blocker);
  const batches = [];
  for (const mesh of nodes) {
    if (!mesh.isInstanced || mesh.castShadow || mesh.instanceColors || mesh.beforeRender ||
        !mesh.frustumCulled || mesh.material.isTransparent || !mesh.layers) continue;
    batches.push(mesh);
    const matrices = mesh.instanceMatrices, layers = mesh.layers;
    const bounds = Array.from({ length: mesh.count }, (_, i) => {
      const box = box3Transform(new Float32Array(6), mesh.geometry.boundingBox, matrices.subarray(16 * i));
      for (let k = 0; k < 3; k++) { box[k] -= PAD; box[k + 3] += PAD; }
      return box;
    });
    // The depth proxy keeps its complete placement stream even when a caster
    // is offscreen. Only the colour stream is repacked for each camera.
    const proxy = mesh.children.find(child => child.castShadow && child.instanceMatrices === matrices);
    if (proxy) proxy.beforeRender = undefined;
    mesh.instanceMatrices = matrices.slice();
    const order = Int32Array.from(bounds, (_, i) => i);
    mesh.beforeRender = camera => {
      // Oblique mirror projections still cull against their own frustum.
      // For a normal camera, exclude walls inside the sphere containing its near plane.
      const p = camera.projectionMatrix;
      const near = camera.projectionKind === 'perspective' && !camera.customProjection
        ? camera.near * Math.sqrt(1 + 1 / (p[0] * p[0]) + 1 / (p[5] * p[5])) : Infinity;
      let count = 0, changed = false;
      for (let i = 0; i < bounds.length; i++) {
        const box = bounds[i];
        if (!frustumIntersectsBox(camera.frustum, box) ||
            (near < Infinity && covered(box, camera.matrixWorld, near, walls))) continue;
        if (order[count] !== i) {
          order[count] = i;
          for (let k = 0; k < 16; k++) mesh.instanceMatrices[16 * count + k] = matrices[16 * i + k];
          changed = true;
        }
        count++;
      }
      if (changed) mesh.instanceVersion++;
      mesh.count = count;
      mesh.layers = count ? layers : 0;
    };
  }
  return batches;
}
