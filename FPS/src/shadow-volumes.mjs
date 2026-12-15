import {collectDepthCell, mountDepthCell} from './station-depth-cells.mjs';
import {box3Transform} from '@egret/engine/world3d';
import {stationOcclusionFor} from './static-batches.mjs';

// A prop just outside the picture can still cast a long shadow onto it.
// Follow the whole swept box, not its centre. Distances are conservative
// upper bounds over every corner; the spot projection also grows with depth.
export function shadowTouchesView(frustum, box, light, pad = 1) {
  const spot = light.lightType === 'spot', m = light.matrixWorld;
  // The continuous floor under the entire station is at y = -0.2.
  // Do not follow rays under it, where no receiver is visible.
  const top = box[4] + pad, down = spot ? m[13] - top : m[9];
  let start = 0, end = down > 0 ? Math.max(0, (top + .5) / down) : Infinity;
  for (let k = 0; k < 24; k += 4) {
    const x = frustum[k], y = frustum[k + 1], z = frustum[k + 2], d = frustum[k + 3];
    const support = x * box[x >= 0 ? 3 : 0] + y * box[y >= 0 ? 4 : 1] + z * box[z >= 0 ? 5 : 2] + d + pad;
    // Directional rays run along -Z of the light. For the tower lights,
    // the extreme corner moves away from the bulb as p + t * (p - bulb).
    const slope = spot ? support - (x * m[12] + y * m[13] + z * m[14] + d)
      : -(x * m[8] + y * m[9] + z * m[10]);
    if (slope > 0) start = Math.max(start, -support / slope);
    else if (slope < 0) end = Math.min(end, -support / slope);
    else if (support < 0) return false;
    if (start > end) return false;
  }
  return true;
}

// These two stationary lights only cast into their finite cones. Reject
// boxes whose enclosing sphere cannot reach even the boundary of the cone.
function inCone(box, light) {
  const m = light.matrixWorld;
  const x = (box[0] + box[3]) * .5 - m[12];
  const y = (box[1] + box[4]) * .5 - m[13];
  const z = (box[2] + box[5]) * .5 - m[14];
  const distance = Math.hypot(x, y, z);
  const radius = .5 * Math.hypot(box[3] - box[0], box[4] - box[1], box[5] - box[2]) + 1;
  if (distance <= radius) return true;
  if (light.range > 0 && distance > light.range + radius) return false;
  const depth = -(x * m[8] + y * m[9] + z * m[10]);
  if (depth < -radius) return false;
  const lateral = Math.sqrt(Math.max(0, distance * distance - depth * depth));
  return lateral * Math.cos(light.angle) - depth * Math.sin(light.angle) <= radius;
}

// Unlike the colour pass, hiding a caster itself is never sufficient.
// Enclose its entire path to the floor, expanded beyond the frustum test
// for filtered shadow edges. At a fixed t a spot projection is monotone
// in x and z, and each extreme moves linearly to its farthest endpoint.
function receiverBox(out, box, light) {
  const spot = light.lightType === 'spot', m = light.matrixWorld;
  const margin = 2, top = box[4] + margin, down = spot ? m[13] - top : m[9];
  if (!(down > 0) || top < -.5) return false;
  const end = Math.max(0, (top + .5) / down);
  out[1] = -.5;
  out[4] = top;
  for (let i = 0; i <= 2; i += 2) {
    const lo = box[i] - margin, hi = box[i + 3] + margin;
    out[i] = lo + Math.min(0, end * (spot ? lo - m[12 + i] : -m[8 + i]));
    out[i + 3] = hi + Math.max(0, end * (spot ? hi - m[12 + i] : -m[8 + i]));
  }
  return true;
}

// A skinned actor and each animated lid carry their own world transform.
// Keep the full current pose while its silhouette or projected penumbra
// could be seen, even if the camera itself cannot see the mesh.
export function createObjectShadowTest(camera, sun, towers, occluded) {
  const receiver = new Float64Array(6);
  function reachesView(box, light) {
    return shadowTouchesView(camera.frustum, box, light) &&
      (!occluded || !receiverBox(receiver, box, light) || !occluded(camera, receiver));
  }
  return box => {
    if (reachesView(box, sun)) return true;
    for (const tower of towers) {
      if (inCone(box, tower) && reachesView(box, tower)) return true;
    }
    return false;
  };
}

export function cullStationShadows(batches, camera, sun, towers) {
  for (const tower of towers) tower.updateWorldMatrix();
  const receiver = new Float64Array(6);
  const cells = new Map(), scene = batches[0]?.parent;
  for (const mesh of batches) {
    const proxy = mesh.children.find(child => child.castShadow && child.isInstanced && !child.layers && !child.beforeRender);
    if (!proxy) continue;
    const source = proxy.instanceMatrices;
    const bounds = Array.from({length:proxy.count}, (_, i) =>
      box3Transform(new Float32Array(6), mesh.geometry.boundingBox, source.subarray(i * 16)));
    if (batches.length > 1 && mesh.parent === scene && collectDepthCell(cells, mesh, proxy, bounds)) continue;
    const cones = bounds.map(box => towers.filter(light => inCone(box, light)));
    const order = Int32Array.from(bounds, (_, i) => i);
    const occluded = stationOcclusionFor(mesh);
    function reachesView(box, light) {
      if (!shadowTouchesView(camera.frustum, box, light)) return false;
      // If every placement passed the colour test, no swept superset can
      // hide behind a wall. Leave the mirror's custom projection untouched.
      return mesh.count === bounds.length || !occluded ||
        !receiverBox(receiver, box, light) || !occluded(camera, receiver);
    }
    proxy.instanceMatrices = source.slice();
    proxy.beforeRender = active => {
      if (active !== camera) return; // The water pass never draws shadows.
      let count = 0, changed = false;
      for (let i = 0; i < bounds.length; i++) {
        let keep = reachesView(bounds[i], sun);
        for (let j = 0; !keep && j < cones[i].length; j++)
          keep = reachesView(bounds[i], cones[i][j]);
        if (!keep) continue;
        if (order[count] !== i) {
          order[count] = i;
          for (let j = 0; j < 16; j++) proxy.instanceMatrices[count * 16 + j] = source[i * 16 + j];
          changed = true;
        }
        count++;
      }
      if (changed) proxy.instanceVersion++;
      proxy.count = count;
      proxy.castShadow = count > 0;
    };
  }
  if (cells.size) {
    const reaches = createObjectShadowTest(camera, sun, towers, stationOcclusionFor(batches[0]));
    for (const members of cells.values()) mountDepthCell(scene, members, camera, reaches);
  }
}
