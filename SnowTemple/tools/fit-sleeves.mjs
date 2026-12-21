// Offline fit for the reduced, skinned Snow Temple bodies. Run from a checkout
// containing BASE: node tools/fit-sleeves.mjs [--write]. Check is the default.
// Always start with the untouched export so repeated runs cannot compound a fit.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { BIND, HANDS, JOINTS } from '../src/view/rig.mjs';

const BASE = '6ab17466ae24460aa7be513aae4ce538d86e790e';
const root = new URL('../../', import.meta.url);
const folder = 'SnowTemple/assets/characters/';

// Offsets in mm, in the forearm's outward/forward axes. Each side has a
// pair at the back of the wrist and another at the cut edge. The last two
// factors keep a little fabric clearance around each style of bracer.
const cuts = {
  hero:   { L: [8, 56, 11, 32], R: [2, 54, 5, 32], width: 0.96, depth: 0.82 },
  lu:     { L: [9, 48, 0, 19], R: [12, 36, 4, 8], width: 0.97, depth: 0.80 },
  blade:  { L: [26, 50, 21, 30], R: [28, 43, 24, 21], width: 1, depth: 0.82 },
  shield: { L: [4, 49, 6, 37], R: [9, 49, 9, 37], width: 0.80, depth: 0.75 },
  bow:    { L: [3, 44, 6, 18], R: [4, 46, 7, 19], width: 1.33, depth: 0.92 }
};

// Smooth step and slope along the sleeve, from the elbow towards the hand.
function ramp(at, start, end) {
  const t = Math.max(0, Math.min(1, (at - start) / (end - start)));
  return [t * t * (3 - 2 * t), 6 * t * (1 - t) / (end - start)];
}

// A smooth bend can still fold a long, nearly collinear triangle after
// decimation. Relax only the moved corners along the area gradient, keeping
// coincident UV splits together. Bound both the correction and iteration count.
function protectFaces(indices, before, after) {
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  const cross = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];
  const area = ([a, b, c]) => cross(sub(b, a), sub(c, a));
  const point = (data, i) => [data[i], data[i + 1], data[i + 2]];
  const welds = new Map(), moved = new Map(), faces = [];
  const target = after.slice();
  for (let i = 0; i < before.length; i += 3) {
    const key = point(before, i).join(',');
    if (key === point(after, i).join(',')) continue;
    if (!welds.has(key)) welds.set(key, []);
    welds.get(key).push(i);
    moved.set(i, welds.get(key));
  }
  for (let i = 0; i < indices.length; i += 3) {
    const corners = [3 * indices[i], 3 * indices[i + 1], 3 * indices[i + 2]];
    if (!corners.some(k => moved.has(k))) continue;
    const initial = area(corners.map(k => point(before, k)));
    faces.push({ corners, initial, size: Math.hypot(...initial) });
  }
  for (let pass = 0; pass < 16; pass++) {
    let stable = true;
    for (const { corners, initial, size } of faces) {
      const p = corners.map(k => point(after, k)), face = area(p);
      const folded = dot(face, initial) < 0.15 * size * size;
      if (!folded && Math.hypot(...face) <= 3 * size) continue;
      const axis = folded ? initial : face;
      const normal = axis.map(v => v / Math.hypot(...axis));
      const gradient = corners.map((k, i) => moved.has(k)
        ? cross(sub(p[(i + 1) % 3], p[(i + 2) % 3]), normal) : [0, 0, 0]);
      const delta = ((folded ? 0.21 : 2.6) * size - dot(face, normal))
        / gradient.reduce((sum, g) => sum + dot(g, g), 0);
      for (const [i, corner] of corners.entries()) {
        for (const j of moved.get(corner) ?? []) {
          for (let k = 0; k < 3; k++) after[j + k] += delta * gradient[i][k];
          assert.ok(Math.hypot(...sub(point(after, j), point(target, j))) < 0.004);
        }
      }
      stable = false;
    }
    if (stable) return;
  }
  throw Error('Sleeve triangles did not settle');
}

function fit(bytes, cut, tuck) {
  const length = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + length));
  const [body, hands] = gltf.meshes[0].primitives;
  assert.equal(gltf.materials[hands.material].name, 'original-articulated-hands');
  function stream(index, Type, component, size) {
    const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView];
    assert.equal(a.componentType, component);
    assert.equal(v.byteStride ?? size * Type.BYTES_PER_ELEMENT, size * Type.BYTES_PER_ELEMENT);
    return new Type(bytes.buffer, bytes.byteOffset + 28 + length + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), a.count * size);
  }
  const position = stream(body.attributes.POSITION, Float32Array, 5126, 3);
  const normal = stream(body.attributes.NORMAL, Float32Array, 5126, 3);
  const joints = stream(body.attributes.JOINTS_0, Uint8Array, 5121, 4);
  const weights = stream(body.attributes.WEIGHTS_0, Uint8Array, 5121, 4);
  const palette = gltf.skins[0].joints.map(i => gltf.nodes[i].name);
  const bounds = gltf.accessors[body.attributes.POSITION];
  // The old hands are unreferenced. Keep them and every non-sleeve byte intact.
  const indices = stream(body.indices, Uint16Array, 5123, 1);
  const used = new Set(indices), before = position.slice();
  for (const suffix of ['L', 'R']) {
    const [dx, dz, rimX, rimZ] = cut[suffix].map(mm => mm / 1000);
    const side = HANDS[suffix].side, angle = BIND['arm' + suffix];
    const c = Math.cos(angle), s = Math.sin(angle);
    const [, shoulderX, shoulderY] = JOINTS['arm' + suffix];
    const height = JOINTS.hips[2] + JOINTS.spine[2] + shoulderY;
    const wrist = -JOINTS['fore' + suffix][2] - HANDS[suffix].wrist[1];
    const fore = palette.indexOf('fore' + suffix);
    let count = 0;
    for (const vertex of used) {
      const i = vertex * 3, x = position[i] - shoulderX, y = position[i + 1] - height;
      const at = s * x - c * y - wrist;
      if (position[i] * side < 0.32 || at <= -0.21) continue;
      const j = vertex * 4;
      assert.ok(joints[j] === fore && weights[j] > 128, 'Expected a forearm vertex');
      const [blend, slope] = ramp(at, -0.21, -0.075);
      const [rim, edge] = ramp(at, -0.075, 0.006);
      const u = side * (c * x + s * y) + blend * dx + rim * (rimX - dx);
      const v = position[i + 2] + blend * dz + rim * (rimZ - dz);
      const width = 1 + blend * (cut.width - 1), depth = 1 + rim * (cut.depth - 1);
      // The reduced shield cuffs end at a diagonal cut, up to 67 mm short.
      // Bring those folds towards the opening without flipping the sleeve.
      const [fold, change] = ramp(at, -0.18, -0.067);
      const along = at + tuck * fold * (0.006 - at);
      const stretch = 1 + tuck * (change * (0.006 - at) - fold);
      position[i] = shoulderX + s * (along + wrist) + side * c * u * width;
      position[i + 1] = height - c * (along + wrist) + side * s * u * width;
      position[i + 2] = v * depth;

      // Inverse transpose of the local bend and taper. Preserve the original
      // split normals at UV seams rather than averaging over adjacent faces.
      const du = width * (slope * dx + edge * (rimX - dx)) + u * slope * (cut.width - 1);
      const dv = depth * (slope * dz + edge * (rimZ - dz)) + v * edge * (cut.depth - 1);
      const nu = side * (c * normal[i] + s * normal[i + 1]) / width;
      const nv = normal[i + 2] / depth;
      const axis = (s * normal[i] - c * normal[i + 1] - nu * du - nv * dv) / stretch;
      const norm = Math.hypot(nu, nv, axis);
      normal[i] = (axis * s + side * nu * c) / norm;
      normal[i + 1] = (-axis * c + side * nu * s) / norm;
      normal[i + 2] = nv / norm;
      count++;
    }
    assert.ok(count > 80);
  }
  protectFaces(indices, before, position);
  for (let i = 0; i < position.length; i++)
    assert.ok(position[i] >= bounds.min[i % 3] && position[i] <= bounds.max[i % 3]);
}

const args = process.argv.slice(2);
assert.ok(!args.length || (args.length === 1 && args[0] === '--write'));
const pending = [];
for (const [role, cut] of Object.entries(cuts)) {
  for (const level of ['low', 'mid', 'high']) {
    const path = folder + role + '-' + level + '.glb';
    const source = execFileSync('git', ['cat-file', 'blob', BASE + ':' + path], { cwd: root, maxBuffer: 4 << 20 });
    const file = new URL(path, root), current = readFileSync(file);
    const fitted = Buffer.from(source);
    fit(fitted, cut, role === 'shield' && level === 'low' ? 0.76 : 0);
    if (current.equals(fitted)) continue;
    assert.ok(current.equals(source), 'Unexpected local character edits: ' + path);
    pending.push({ file, fitted });
  }
}
if (args.length) for (const { file, fitted } of pending) writeFileSync(file, fitted);
else assert.equal(pending.length, 0, 'Run the sleeve fit with --write');
console.log('Checked 15 character bodies, fitted ' + pending.length);
