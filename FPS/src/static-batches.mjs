import { registerMirrorCaster } from './mirror-detail.mjs';
import { InstancedMesh3D, box3Transform, frustumIntersectsBox } from '@egret/engine/world3d';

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

// A recognized Egret ground reflection replaces its near plane with a
// horizontal clip. Other custom projections get only ordinary frustum tests.
export function isGroundReflection(camera) {
  const f = camera.frustum;
  return camera.name === 'reflection-camera' && !!camera.customProjection &&
    camera.projectionKind === 'perspective' && camera.matrixWorld[13] < 0 && f?.[17] > .99999;
}

// Only solid wall segments and roofs in buildScenery can occlude. Imported
// props do not necessarily fill their placement slots. A mirror may only
// use these occluders if its oblique near plane keeps every wall intact.
export function createStationOcclusion(boxes) {
  const walls = boxes.filter(b => b.kind === 'plant' || b.kind === 'office' || b.kind === 'roof').map(blocker);
  let bottom = Infinity, reachX = 0, reachZ = 0;
  for (const wall of walls) {
    bottom = Math.min(bottom, wall.min[1] - PAD);
    reachX = Math.max(reachX, -wall.min[0] + PAD, wall.max[0] + PAD);
    reachZ = Math.max(reachZ, -wall.min[2] + PAD, wall.max[2] + PAD);
  }
  return (camera, box) => {
    if (camera.projectionKind !== 'perspective') return false;
    if (camera.customProjection) {
      if (!isGroundReflection(camera)) return false;
      const f = camera.frustum;
      if (f[17] * bottom + f[19] <= PAD + reachX * Math.abs(f[16]) + reachZ * Math.abs(f[18])) return false;
    }
    const p = camera.projectionMatrix;
    const near = camera.near * Math.sqrt(1 + 1 / (p[0] * p[0]) + 1 / (p[5] * p[5]));
    return covered(box, camera.matrixWorld, near, walls);
  };
}

function paddedBox(local, matrix) {
  const box = box3Transform(new Float32Array(6), local, matrix);
  for (let k = 0; k < 3; k++) { box[k] -= PAD; box[k + 3] += PAD; }
  return box;
}

// The two clipped facades each have one private geometry containing all four
// walls, in panel order. Bound short contiguous runs of complete triangles.
// A run crossing a doorway, wall corner or LOD seam keeps *all* its triangles.
// Native draw groups then select adjacent visible runs without touching any
// vertex or index buffers, or changing the order in which faces are drawn.
const RUN = 2048 * 3;
function facadeRuns(geometry, matrix, occluded) {
  const pos = geometry.getAttribute('position').data, index = geometry.index.data;
  const boxes = [];
  for (let first = 0; first < index.length; first += RUN) {
    const end = Math.min(first + RUN, index.length);
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = first; i < end; i++) {
      const v = index[i] * 3, x = pos[v], y = pos[v + 1], z = pos[v + 2];
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); z0 = Math.min(z0, z);
      x1 = Math.max(x1, x); y1 = Math.max(y1, y); z1 = Math.max(z1, z);
    }
    boxes.push(paddedBox([x0, y0, z0, x1, y1, z1], matrix));
  }
  const visible = new Uint8Array(boxes.length);
  return camera => {
    let changed = false;
    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i];
      const keep = frustumIntersectsBox(camera.frustum, box) && !occluded(camera, box) ? 1 : 0;
      if (visible[i] !== keep) { visible[i] = keep; changed = true; }
    }
    if (changed) {
      geometry.clearGroups();
      let first = -1;
      for (let i = 0; i < visible.length; i++) {
        if (!visible[i]) continue;
        if (first < 0) first = i * RUN;
        // Bridge a single gap when it saves another mobile draw call.
        if (visible[i + 1] || visible[i + 2]) continue;
        geometry.addGroup(first, Math.min((i + 1) * RUN, index.length) - first);
        first = -1;
      }
    }
    return geometry.groups.length > 0;
  };
}

function splitFacade(mesh, far, prepare, isFar, { occluded, layers }) {
  const full = mesh.geometry, material = mesh.material, before = mesh.beforeRender;
  const matrices = mesh.instanceMatrices;
  const closeRuns = facadeRuns(full, matrices, occluded), farRuns = facadeRuns(far, matrices, occluded);
  mesh.material = [material]; // Egret draws geometry groups for material arrays.
  mesh.beforeRender = camera => {
    // Keep the original whole-building visibility and LOD hysteresis. The
    // extra ranges only narrow what that camera was already going to draw.
    before(camera);
    prepare(camera);
    const distant = isFar(matrices, 0, mesh.count);
    mesh.geometry = distant ? far : full;
    if (!mesh.count) return;
    const visible = (distant ? farRuns : closeRuns)(camera);
    mesh.layers = visible ? layers : 0;
    mesh.count = visible ? 1 : 0;
  };
  return () => {
    full.clearGroups();
    far.clearGroups();
    mesh.geometry = full;
    mesh.material = material;
    mesh.beforeRender = before;
    mesh.layers = layers;
    mesh.count = 1;
  };
}

// The culler owns immutable placement IDs. Use those IDs for detail selection
// so clipping an instance cannot transfer its hysteresis to another placement.
const streams = new WeakMap();
export function stationOcclusionFor(mesh) {
  return streams.get(mesh)?.occluded;
}

export function splitStationInstances(mesh, geometry, prepare, isFar) {
  const stream = streams.get(mesh);
  if (!stream) return;
  if (mesh.capacity < 2) {
    if ((mesh.name === 'plant' || mesh.name === 'office') && mesh.geometry.index &&
        !mesh.geometry.groups.length && !Array.isArray(mesh.material))
      return splitFacade(mesh, geometry, prepare, isFar, stream);
    return;
  }
  const far = new InstancedMesh3D(geometry, mesh.material, mesh.capacity);
  far.name = mesh.name + ' / distant';
  far.castShadow = false;
  far.receiveShadow = mesh.receiveShadow;
  far.pickable = false;
  far.count = far.layers = 0;
  mesh.addChild(far);
  stream.split = { far, prepare, isFar, order: new Int32Array(mesh.capacity).fill(-1) };
  return () => {
    stream.split = undefined;
    mesh.removeChild(far);
  };
}

function place(node, order, target, source, matrices) {
  if (order[target] === source) return false;
  order[target] = source;
  for (let k = 0; k < 16; k++) node.instanceMatrices[16 * target + k] = matrices[16 * source + k];
  return true;
}

/** Immutable world-space placements of station props. One batch can straddle
 * the view even when only a single placement is in the picture. */
export function cullStationBatches(nodes, boxes) {
  const occluded = createStationOcclusion(boxes);
  const batches = nodes.filter(mesh => mesh.isInstanced && !mesh.castShadow && !mesh.instanceColors &&
    !mesh.beforeRender && mesh.frustumCulled && !mesh.material.isTransparent && mesh.layers);
  combineCargoColours(batches, occluded);
  for (const cell of batches) {
    // Stop depth proxies from inheriting the colour pass's visible count.
    const proxy = cell.children.find(child => child.castShadow && child.instanceMatrices === cell.instanceMatrices);
    if (proxy) proxy.beforeRender = undefined;
    const combined = streams.get(cell);
    if (combined?.colour) {
      cell.layers = cell.count = 0;
      if (combined.colour.parent !== cell) continue;
    }
    const mesh = combined?.colour ?? cell;
    const matrices = mesh.instanceMatrices, layers = mesh.layers;
    const bounds = Array.from({ length: mesh.count }, (_, i) =>
      paddedBox(mesh.geometry.boundingBox, matrices.subarray(16 * i)));
    // The depth proxy keeps its complete placement stream even when a caster
    // is offscreen. Only the colour stream is repacked for each camera.
    mesh.instanceMatrices = matrices.slice();
    const order = Int32Array.from(bounds, (_, i) => i);
    const stream = { split: undefined, layers, occluded };
    streams.set(mesh, stream);
    mesh.beforeRender = camera => {
      const { split } = stream;
      split?.prepare(camera);
      let count = 0, changed = false, distant = 0, farChanged = false;
      for (let i = 0; i < bounds.length; i++) {
        const box = bounds[i];
        if (!frustumIntersectsBox(camera.frustum, box) || occluded(camera, box)) {
          // A one-placement cell used to reset its LOD hysteresis offscreen.
          if (combined?.single[i]) split?.isFar(matrices, i, 0);
          continue;
        }
        if (split?.isFar(matrices, i)) {
          if (place(split.far, split.order, distant++, i, matrices)) farChanged = true;
        } else if (place(mesh, order, count++, i, matrices)) changed = true;
      }
      if (split) {
        if (farChanged) split.far.instanceVersion++;
        split.far.count = distant;
        split.far.layers = distant ? layers : 0;
      }
      if (changed) mesh.instanceVersion++;
      mesh.count = count;
      mesh.layers = count ? layers : 0;
    };
  }
  return batches;
}

// Keep small spatial cells for the shadow atlas. For colour we already
// test every placement separately and can submit all identical opaque
// instances together, including in the wet-ground reflection.
function combineCargoColours(batches, occluded) {
  const groups = new Map();
  for (const mesh of batches) {
    if ((mesh.name !== 'container' && mesh.name !== 'crate') || mesh.material.alphaMode !== 'opaque' ||
        mesh.material.transmission > 0 || !mesh.parent || mesh.cullDistance !== Infinity ||
        !mesh.visible || !mesh.count || mesh.count !== mesh.capacity || mesh.position.some(x => x !== 0) ||
        mesh.scale.some(x => x !== 1) || mesh.quaternion[3] !== 1) continue;
    if (!groups.has(mesh.geometry)) groups.set(mesh.geometry, []);
    groups.get(mesh.geometry).push(mesh);
  }
  for (const cells of groups.values()) {
    const first = cells[0];
    if (cells.length < 2 || !cells.every(m => m.name === first.name && m.material === first.material &&
      m.layers === first.layers && m.receiveShadow === first.receiveShadow && m.renderOrder === first.renderOrder &&
      m.parent === first.parent)) continue;
    const proxy = first.children.find(n => n.isInstanced && n.castShadow && !n.layers);
    if (!proxy) continue;
    const count = cells.reduce((sum, m) => sum + m.count, 0);
    const colour = new InstancedMesh3D(first.geometry, first.material, count);
    colour.name = first.name;
    colour.receiveShadow = first.receiveShadow;
    colour.castShadow = false;
    colour.renderOrder = first.renderOrder;
    colour.layers = first.layers;
    const combined = { colour, occluded, single: new Uint8Array(count) };
    let offset = 0;
    for (const mesh of cells) {
      colour.instanceMatrices.set(mesh.instanceMatrices, 16 * offset);
      if (mesh.count === 1) combined.single[offset] = 1;
      offset += mesh.count;
      streams.set(mesh, combined);
    }
    registerMirrorCaster(colour, proxy);
    first.addChild(colour);
  }
}

export function stationColourBatch(mesh) {
  return streams.get(mesh)?.colour ?? mesh;
}
