// A signed charter occupies one temporary market bay at the south gate.
// The model belongs to the renderer. The account book remains authoritative.
import { Mesh3D, createGeometry3D, createGeometryBuilder3D, createStandardMaterial3D } from '@egret/engine/world3d';
import { HEX_H } from '../sim/hexgrid.mjs';
import { FOOTPRINTS, landAt } from '../sim/land.mjs';
import { UNIT, tint, vendor } from './city-architecture.mjs';

const DYES = { sell: 0x8e281a, buy: 0x125047, aid: 0x293766, guild: 0x985516 };
const TEAK = 0x63351e,
  INK = 0x342021,
  REED = 0x9b6430,
  LINEN = 0xb99766;
const SIDES = [-1, 1];
const HALF_PI = Math.PI / 2;

// Sag between the ridge and the two bamboo rails. Each bolt has a scalloped end.
// The far and near sides share a profile but need opposite winding.
function clothBolt() {
  const points = [
    [-0.52, 0.74],
    [-0.25, 0.81],
    [-0.08, 0.94],
    [0.19, 0.795],
    [0.54, 0.71]
  ];
  const positions = [],
    indices = [];
  function face(...vertices) {
    const base = positions.length / 3;
    for (const p of vertices) positions.push(...p);
    for (let i = 2; i < vertices.length; i++) indices.push(base, base + i - 1, base + i);
  }
  for (let i = 1; i < points.length; i++) {
    const [a, h] = points[i - 1],
      [z, y] = points[i];
    const v = [
      [-0.5, h, a],
      [-0.5, y, z],
      [0.5, y, z],
      [0.5, h, a]
    ];
    face(...v);
    face(...v.reverse());
  }
  face([-0.5, 0.71, 0.54], [-0.5, 0.634, 0.54], [0, 0.59, 0.54], [0.5, 0.634, 0.54], [0.5, 0.71, 0.54]);
  return createGeometry3D({ positions, indices });
}

function canopy(part, dye, accent) {
  const x = -0.8;
  for (const side of SIDES) {
    for (const z of [-0.417, 0.423]) part(x + side * 0.655, 0.36, z, 0.04, 0.724, 0.04, TEAK);
    part(x + side * 0.655, 0.82, -0.08, 0.04, 0.25, 0.04, TEAK);
    part(x + side * 0.655, 0.713, 0, 0.04, 0.04, 0.89, TEAK);
  }
  part(x, 0.934, -0.08, 1.77, 0.046, 0.046, TEAK);
  part(x, 0.709, 0.539, 1.676, 0.022, 0.022, REED);
  const cloth = clothBolt();
  try {
    for (let i = -3; i <= 3; i++) {
      const color = Math.abs(i) === 2 ? LINEN : i === 0 ? accent : Math.abs(i) === 3 ? tint(dye, 0.82) : dye;
      part(x + i * 0.236, 0, 0, 0.236, 1, 1, color, cloth);
    }
  } finally {
    cloth.dispose();
  }
  // The square hole of a bronze cash coin follows the front slope.
  const slope = [Math.atan(0.085 / 0.35), 0, 0];
  part(x, 0.782, 0.278, 0.262, 0.012, 0.262, 0xb8853e, UNIT.post, slope);
  part(x, 0.791, 0.28, 0.086, 0.012, 0.086, 0x512a1b, UNIT.box, slope);
  // Two red lanterns hang clear of the canopy, above the woven counter.
  for (const sign of SIDES) {
    const px = x + sign * 0.664;
    part(px, 0.506, 0.509, 0.102, 0.15, 0.102, 0xad361f, UNIT.post);
    for (const y of [0.431, 0.59]) part(px, y, 0.509, 0.064, 0.026, 0.064, REED, UNIT.post);
  }
  part(x, 0.103, 0.243, 1.23, 0.204, 0.338, tint(dye, 0.69), UNIT.batter);
  part(x, 0.215, 0.243, 1.29, 0.046, 0.356, REED);
  for (const i of [-1, 0, 1]) {
    part(x + i * 0.36, 0.274, 0.24, 0.315, 0.095, 0.238, TEAK, UNIT.post);
    part(x + i * 0.36, 0.327, 0.24, 0.27, 0.104, 0.206, [0xc97c2b, 0xe9c98a, 0x8caa52][i + 1], UNIT.crown);
  }
}

function wheel(part, z) {
  const r = 0.234,
    x = 0.677,
    y = 0.251;
  for (let i = 0; i < 12; i++) {
    const angle = (Math.PI * i) / 6;
    part(x - r * Math.sin(angle), y + r * Math.cos(angle), z, 0.14, 0.043, 0.056, INK, UNIT.box, [0, 0, angle]);
    if (i < 4) part(x, y, z, r * 2, 0.02, 0.024, REED, UNIT.box, [0, 0, (i * Math.PI) / 4]);
  }
  part(x, y, z, 0.098, 0.112, 0.098, 0xca8f36, UNIT.post, [HALF_PI, 0, 0]);
}

// The charter pays for the cargo. An invited guild brings timber instead,
// while the centre bolt still identifies the original trade.
function cart(part, kind, guild, dye) {
  part(0.677, 0.252, 0, 0.08, 0.08, 0.8, INK);
  part(0.677, 0.322, 0, 1.012, 0.074, 0.58, TEAK);
  for (const sign of SIDES) {
    const z = sign * 0.281;
    for (const y of [0.395, 0.481]) part(0.677, y, z, 1.012, 0.057, 0.047, REED);
    for (const x of [0.222, 1.132]) part(x, 0.44, z, 0.047, 0.287, 0.061, TEAK);
    part(1.193, 0.17, sign * 0.183, 0.996, 0.044, 0.044, TEAK, UNIT.box, [0, 0, -0.29]);
    wheel(part, sign * 0.374);
  }
  if (guild) {
    for (const [y, z] of [
      [0.457, -0.107],
      [0.457, 0.107],
      [0.633, 0]
    ]) {
      part(0.68, y, z, 0.208, 1.15, 0.208, 0x874221, UNIT.post, [0, 0, HALF_PI]);
      for (const side of SIDES) part(0.68 + side * 0.576, y, z, 0.151, 0.01, 0.151, LINEN, UNIT.post, [0, 0, HALF_PI]);
    }
    for (const x of [0.387, 0.962]) {
      part(x, 0.724, 0, 0.033, 0.027, 0.129, INK);
      for (const sign of SIDES) {
        part(x, 0.61, 0.136 * sign, 0.033, 0.269, 0.029, INK, UNIT.box, [-sign * 0.58, 0, 0]);
        part(x, 0.456, 0.216 * sign, 0.033, 0.119, 0.029, INK);
      }
    }
  } else if (kind === 'buy') {
    for (const x of [0.385, 0.674, 0.963]) {
      part(x, 0.497, 0, 0.317, 0.353, 0.546, LINEN, UNIT.crown);
      part(x, 0.67, 0, 0.091, 0.11, 0.105, REED, UNIT.post);
      part(x, 0.666, 0, 0.112, 0.038, 0.116, TEAK, UNIT.post);
    }
  } else {
    for (const x of [0.45, 0.905]) {
      part(x, 0.487, 0, 0.431, 0.256, 0.475, kind === 'sell' ? 0x85451f : LINEN, UNIT.batter);
      part(x, 0.626, 0, 0.435, 0.054, 0.48, dye);
      for (const side of SIDES) part(x + side * 0.132, 0.52, 0, 0.039, 0.288, 0.491, kind === 'sell' ? REED : TEAK);
    }
  }
}

// Local x, z beyond the wall, scale. The approach fans toward the west shoulder
// of these gates. Keep the stall out of the cart tracks and the corner trees.
function marketBay(f) {
  if (f.id === 'henei') return [4.065, 1.46, 1.08];
  if (f.id === 'ye' || f.id === 'chengdu') return [-6.73, 1.38, 0.98];
  if (f.a === 2) {
    if (f.id === 'zitong' || f.id === 'liaoxi') return [2.729, 1.21, 0.745];
    if (f.id === 'taishan' || f.id === 'yunzhong') return [-2.784, 1.13, 0.65];
    return [-2.729, 1.21, 0.745];
  }
  if (f.id === 'kuaiji') return [-5.19, 1.154, 0.684];
  if (['chenliu', 'julu', 'zhongshan', 'hejian', 'ji', 'jinyang', 'hanzhong', 'changsha'].includes(f.id)) return [-4.966, 1.272, 0.84];
  return [-4.065, 1.46, 1.08];
}

function buildCaravan(f, order) {
  const b = createGeometryBuilder3D();
  const part = (x, y, z, w, h, d, color, shape = UNIT.box, rotation = [0, 0, 0]) => b.add(shape, { position: [x, y, z], scale: [w, h, d], color, rotation });
  const guild = !!order.route;
  const accent = DYES[order.kind],
    dye = guild ? DYES.guild : accent;
  // Raised boards stand on the level shoulder between the wall and gate road.
  part(0, -0.108, 0, 3.439, 0.214, 1.508, 0x4c3728, UNIT.batter);
  for (let i = -3; i <= 3; i++) part(0, 0.005, i * 0.209, 3.376, 0.033, 0.203, i % 2 ? 0x805636 : 0x865f3c);
  canopy(part, dye, accent);
  cart(part, order.kind, guild, dye);
  vendor(b, [-0.882, 0.02, -0.069], 1, 0.117);
  vendor(b, [-0.392, 0.02, 0.586], 0, -2.35);
  vendor(b, [1.362, 0.02, 0.487], 2, -1.75);
  // Wide reed hats on the carriers. The stall keeper remains bareheaded.
  for (const [x, z] of [
    [-0.392, 0.586],
    [1.362, 0.487]
  ]) {
    part(x, 0.39, z, 0.32, 0.027, 0.32, REED, UNIT.post);
    part(x, 0.407, z, 0.283, 0.134, 0.283, LINEN, UNIT.crown);
  }
  const mesh = new Mesh3D(b.build(), createStandardMaterial3D({ vertexColors: true, roughness: 0.87, metallic: 0 }));
  mesh.pickable = false;
  mesh.receiveShadow = true;
  mesh.userData = { landscape: 'fair-caravan', city: order.place, kind: order.kind, guild };
  const [x, z, scale] = marketBay(f);
  mesh.setScale(scale, scale, scale);
  const height = f.level ?? landAt(f.x, f.z, {}).height;
  mesh.setPosition(f.x + x, height + 0.083, f.z + f.b * HEX_H + z);
  return mesh;
}

export function createFairCaravan(stage) {
  let mesh = null,
    disposed = false;
  function release() {
    if (!mesh) return;
    mesh.removeFromParent();
    mesh.geometry.dispose();
    mesh.material.dispose();
    mesh = null;
  }
  function update(state, view, hidden = false, postcard = null) {
    if (disposed) return;
    const order = state?.fair?.records?.[0];
    if (
      !order ||
      order.outcome ||
      state.over ||
      state.fair.owner !== state.player ||
      state.nodes[order.place]?.owner !== state.player ||
      !state.factions[state.player]?.alive
    ) {
      release();
      return;
    }
    if (mesh && (order.place !== mesh.userData.city || order.kind !== mesh.userData.kind || !!order.route !== mesh.userData.guild)) release();
    const f = FOOTPRINTS[order.place];
    // Portrait tours back the camera up to fit the complete city. Follow the
    // requested City / Close shot there, and omit the wide Land shot.
    const focused = postcard
      ? postcard.kind === 'tour' && postcard.id === order.place && (postcard.frame === 0 || postcard.frame === 1 || postcard.frame === 3)
      : f && view.d <= 86 && Math.abs(view.x - f.x) <= f.halfX + 4 && Math.abs(view.z - f.z) <= f.halfZ + 4;
    const near = !hidden && f?.kind === 'city' && focused;
    if (near && !mesh) {
      mesh = buildCaravan(f, order);
      mesh.castShadow = stage.app?.quality !== 'low';
      stage.scene.addChild(mesh);
    }
    if (mesh) mesh.visible = near;
  }
  return {
    update,
    dispose() {
      disposed = true;
      release();
    }
  };
}
