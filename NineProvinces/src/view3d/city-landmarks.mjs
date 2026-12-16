// Original Han-inspired miniatures, not archaeological reconstructions or modern monument models.
// Chang'an high platforms: https://www.chnmus.net/ch/information/media/details.html?id=510167250563336824
// Han/Wei Luoyang context: https://hanweimuseum.cn/
// Explicitly avoid later Tang/Ming silhouettes and pre-dating the 212 Stone City / 223 Yellow Crane Tower.
import { createGeometry3D, createCylinderGeometry3D } from '@egret/engine/world3d';
import { NODES } from '../data/map.mjs';
import { HEX_W, HEX_H } from '../sim/hexgrid.mjs';
import { landAt } from '../sim/land.mjs';
import { routeLine, along } from '../sim/ways.mjs';

import { roofAt, tint, tree, vendor } from './city-architecture.mjs';
export { cityScenery } from './city-scenery.mjs';

// Earth, plaster and tile colours are authored for the map's sun and tonemapping.
// Regional artwork is fixed to geography, leaving standards free to change owners.
const north = {
  region: 'north',
  court: 'office',
  roof: 0x293641,
  gateRoof: 0x313640,
  wall: 0x776959,
  plaster: 0xb89c79,
  paving: 0xa18966,
  ground: 0x786746,
  edging: 0x625747,
  houseRoofs: [0x363942, 0x464445, 0x343e43, 0x534d41],
  houseWalls: [0x9a805e, 0x8e7a60, 0xaf9d7f, 0x947255],
  trees: [0x384e30, 0x56683a, 0x736625],
  cloth: [0x85351b, 0xa87936, 0x365153, 0x8e4f2b],
  bloom: 0x975e55
};
const south = {
  ...north,
  region: 'south',
  court: 'garden',
  roof: 0x1b4441,
  gateRoof: 0x28403e,
  wall: 0x6b7269,
  plaster: 0xc2b699,
  paving: 0x988566,
  ground: 0x706d4f,
  edging: 0x4c5147,
  houseRoofs: [0x223638, 0x374140, 0x304546, 0x364d4a],
  houseWalls: [0xb2a581, 0xb8ad95, 0x9a886f, 0xb7a58a],
  trees: [0x2c5232, 0x3c602d, 0x586331],
  cloth: [0xa04a26, 0x285e62, 0xa97c35, 0x813c32],
  bloom: 0x9f6156
};
const west = {
  ...north,
  region: 'west',
  court: 'frontier',
  roof: 0x543d2e,
  gateRoof: 0x49372d,
  wall: 0x927145,
  plaster: 0xc89d67,
  paving: 0xa08155,
  ground: 0x83623c,
  edging: 0x695134,
  houseRoofs: [0x634530, 0x583c29, 0x644e36, 0x54483a],
  houseWalls: [0xa28557, 0xa0754b, 0xad895b, 0x936840],
  trees: [0x6e7325, 0x4e5624, 0x967634],
  cloth: [0x943820, 0xa08041, 0x315057, 0x714130],
  frontier: true,
  bloom: null
};
const shu = { ...south, region: 'shu', roof: 0x21453d, gateRoof: 0x324638, trees: [0x46662b, 0x48712f, 0x2b4b32], bloom: 0xa25751 };
const coastal = {
  ...south,
  region: 'coast',
  court: 'market',
  roof: 0x243b4a,
  gateRoof: 0x2b3741,
  wall: 0x776d59,
  cloth: [0x935039, 0x425878, 0xb98b51, 0x336c68]
};
const march = { ...north, region: 'march', court: 'frontier', roof: 0x3b3441, gateRoof: 0x3c3437, frontier: true, bloom: null };
const provinces = { yi: shu, yang: coastal, jing: south, jiao: south, liang: west, yong: west, bing: march, you: march, qing: coastal, xu: coastal };
export const CITY_IDENTITIES = {
  changan: {
    ...west,
    id: 'western-capital',
    roof: 0x302833,
    gateRoof: 0x42302a,
    frontier: false,
    landmarks: ['未央宫高台', '长乐宫院', '汉式双阙'],
    palace: 'weiyang',
    harbour: false
  },
  luoyang: {
    ...north,
    id: 'eastern-capital',
    roof: 0x202e35,
    gateRoof: 0x283642,
    landmarks: ['南北双宫', '两宫复道', '宫阙礼制院'],
    palace: 'twin-palaces',
    harbour: false
  },
  jianye: { ...coastal, id: 'river-capital', landmarks: ['江防石垒', '水军船坞', '滨江仓城'], palace: 'river-citadel', harbour: 'naval' },
  xiangyang: {
    ...south,
    id: 'han-crossing',
    roof: 0x253b40,
    gateRoof: 0x304542,
    landmarks: ['汉水双楼', '临江连廊', '水门埠头'],
    palace: 'twin-watch',
    harbour: 'naval'
  },
  xiakou: { ...south, id: 'river-fortress', roof: 0x25404e, landmarks: ['夏口江防望楼', '水军营院'], palace: 'river-watch', harbour: 'naval' },
  guangling: { ...coastal, id: 'canal-market', roof: 0x484332, landmarks: ['广陵粮仓', '漕运商院'], palace: 'granaries', harbour: 'grain' },
  nanhai: { ...south, id: 'maritime-trade', roof: 0x66432d, landmarks: ['南海商仓', '海贸船场'], palace: 'maritime-market', harbour: 'sea' },
  chengdu: { ...shu, id: 'brocade-city', roof: 0x1c352d, landmarks: ['蜀锦作坊', '官署庭院', '锦坊花圃'], palace: 'brocade', harbour: false },
  xuchang: { ...north, id: 'court-city', roof: 0x343347, landmarks: ['官署三院', '许县双阙'], palace: 'court', harbour: false },
  ye: { ...north, id: 'northern-seat', roof: 0x26344a, landmarks: ['邺城台榭', '漳滨仓院'], palace: 'terrace', harbour: false },
  wuwei: { ...west, id: 'hexi-frontier', landmarks: ['河西烽燧链', '边郡戍院'], palace: 'frontier', harbour: false },
  dunhuang: { ...west, id: 'silk-road-frontier', landmarks: ['汉式边燧', '边郡仓院'], palace: 'frontier', harbour: false }
};
export function cityIdentity(id) {
  if (CITY_IDENTITIES[id]) return CITY_IDENTITIES[id];
  const n = NODES[id],
    palette = provinces[n?.prov] ?? north;
  const port = n?.kind === 'port';
  return {
    ...palette,
    id: port ? (n.water === 's' ? 'sea-harbour' : 'river-ferry') : 'regional-' + palette.region,
    landmarks: [],
    palace: n?.kind === 'city' ? palette.court : null,
    harbour: port ? (n.water === 's' ? 'sea' : 'ferry') : false
  };
}

/** Local reservations only. The immutable city boundary and external gate coordinates stay unchanged. */
export function landmarkLayout(f) {
  const hx = (f.a - 0.25) * HEX_W,
    hz = f.b * HEX_H;
  const rect = (kind, x, z, w, d) => ({ kind, x: x * hx, z: z * hz, w: w * hx, d: d * hz });
  const plan = cityIdentity(f.id).palace;
  switch (plan) {
    case 'weiyang':
      return [rect('weiyang', -0.415, -0.25, 0.88, 1.15), rect('changle', 0.48, -0.39, 0.65, 0.79)];
    case 'twin-palaces':
      return [
        rect('north-palace', 0, -0.46, 0.78, 0.77),
        rect('south-palace', 0, 0.47, 0.67, 0.63),
        rect('gallery', -0.437, 0, 0.085, 1.1),
        rect('gallery', 0.437, 0, 0.085, 1.1)
      ];
    case 'river-citadel':
      return [rect('citadel', -0.38, -0.3, 0.85, 0.86), rect('shipyard', 0.45, 0.29, 0.72, 0.95)];
    case 'twin-watch':
      return [rect('river-court', 0, -0.28, 1.26, 0.91)];
    case 'river-watch':
      return [rect('watchtower', -0.44, -0.28, 0.52, 0.78), rect('barracks', 0.4, 0.28, 0.72, 0.82)];
    case 'granaries':
      return [rect('granary', -0.43, -0.3, 0.65, 0.81), rect('trade-court', 0.4, 0.28, 0.71, 0.77)];
    case 'maritime-market':
      return [rect('trade-court', -0.4, -0.24, 0.74, 0.83), rect('shipyard', 0.43, 0.28, 0.68, 0.82)];
    case 'brocade':
      return [rect('brocade', -0.45, 0.24, 0.78, 1.1), rect('court', 0.4, -0.31, 0.78, 1.0)];
    case 'court':
      return [rect('administration', 0, -0.11, 1.04, 1.34)];
    case 'terrace':
      return [rect('terrace', 0, -0.3, 0.88, 0.89), rect('granary', -0.6, 0.47, 0.42, 0.49)];
    default:
      return plan ? [rect(plan, 0, -0.13, f.a === 2 ? 0.84 : 0.81, f.b === 3 ? 0.86 : 0.97)] : [];
  }
}
export const reservedForLandmark = (layout, x, z, padding = 0.2) =>
  layout.some((p) => Math.abs(x - p.x) < p.w / 2 + padding && Math.abs(z - p.z) < p.d / 2 + padding);

const shoreCache = new WeakMap();
// Include both pier corners and the transverse landing: the closest bank may already carry a bridge.
const DOCK_CLEARANCE_SAMPLES = [
  [-0.9, -0.625],
  [-0.9, 0.625],
  [4.3, -0.625],
  [4.3, 0.625],
  [3.39, -2.4],
  [3.39, 2.4],
  [4.21, -2.4],
  [4.21, 2.4]
];
/** A dock is allowed only at a sampled local shore. The hull bow, middle and stern must all lie on real water. */
export function findCityHarbour(f) {
  if (shoreCache.has(f)) return shoreCache.get(f);
  const sample = {},
    candidates = [];
  let first = Infinity;
  for (let radius = 4; radius <= 74 && radius <= first + 8; radius += 2) {
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2,
        dx = Math.cos(angle),
        dz = Math.sin(angle);
      landAt(f.x + dx * radius, f.z + dz * radius, sample);
      if (!sample.water) continue;
      first = Math.min(first, radius);
      let lo = Math.max(0, radius - 2),
        hi = radius;
      for (let k = 0; k < 7; k++) {
        const mid = (lo + hi) / 2;
        landAt(f.x + dx * mid, f.z + dz * mid, sample);
        if (sample.water) hi = mid;
        else lo = mid;
      }
      const x = f.x + dx * hi,
        z = f.z + dz * hi,
        berths = [];
      const clear = DOCK_CLEARANCE_SAMPLES.every(([depth, side]) => landAt(x + dx * depth + dz * side, z + dz * depth - dx * side, sample).road > 2.2);
      if (!clear) continue;
      landAt(x - dx * 0.6, z - dz * 0.6, sample);
      const ground = sample.height;
      // Hold the entire hull clear of the transverse deck at depths 3.39–4.21.
      for (const [depth, side] of [
        [1.97, 1.52],
        [5.68, -1.47],
        [5.68, 1.47]
      ]) {
        const bx = x + dx * depth + dz * side,
          bz = z + dz * depth - dx * side;
        const waters = [-1.25, 0, 1.25].map((d) => ({ ...landAt(bx + dx * d, bz + dz * d, {}) }));
        if (waters.every((p) => p.water && p.road > 1.12)) berths.push({ x: bx, z: bz, level: waters[1].level });
      }
      if (!berths.length) continue;
      landAt(x + dx * 2, z + dz * 2, sample);
      const waterLevel = sample.level;
      if (!sample.water || ground - waterLevel > 3.5) continue;
      candidates.push({ x, z, dx, dz, ground, waterLevel, berths, score: hi + (ground - waterLevel) * 1.4 });
    }
  }
  const result = candidates.sort((a, b) => a.score - b.score)[0] ?? null;
  shoreCache.set(f, result);
  return result;
}

const disc = createCylinderGeometry3D({ radiusTop: 1, radiusBottom: 1, height: 1, radialSegments: 16 });
// Flared bow, narrow keel and deck. Bow-to-stern length is one local unit,
// keeping the real boats inside the three surveyed water samples.
function prismHull() {
  const positions = [];
  const top = [
    [-0.5, 0.3, -0.34],
    [0, 0.38, -0.5],
    [0.5, 0.3, -0.34],
    [0.46, 0.3, 0.31],
    [0, 0.4, 0.5],
    [-0.46, 0.3, 0.31]
  ];
  const keel = top.map(([x, , z]) => [x * 0.54, -0.26, z * 0.79]);
  for (let i = 0; i < top.length; i++) {
    const j = (i + 1) % top.length;
    positions.push(...keel[i], ...top[i], ...top[j], ...keel[i], ...top[j], ...keel[j]);
    positions.push(0, 0.3, 0, ...top[j], ...top[i]);
  }
  return createGeometry3D({ positions, uvs: new Float32Array((positions.length / 3) * 2) });
}
const hull = prismHull();

/** Assemble ceremonial, civic and working compounds in the existing material batches. */
export function buildCityLandmarks(b, f, level, kit, { coarse = false, layout = landmarkLayout(f), style = cityIdentity(f.id) } = {}) {
  const { UNIT, pavilion } = kit;
  const sides = [-1, 1];
  const at = (x, y, z) => [f.x + x, level + y, f.z + z];
  const block = (builder, x, y, z, w, h, d, color, shape = UNIT.box) => builder.add(shape, { position: at(x, y, z), scale: [w, h, d], color });
  const clay = tint(style.wall, 1.065),
    slab = tint(style.wall, 1.232),
    wood = 0x53281a;
  const plant = (x, z, size, blossom = false) => tree(b.body, at(x, 0.12, z), size, (blossom && style.bloom) || style.trees[0], !blossom);
  function hall(x, z, w, d, height, { base = 0.27, tiers = 1, body = style.plaster, ornate = true, roof = style.roof } = {}) {
    block(b.stone, x, base * 0.5, z, w + 0.62, base, d + 0.62, clay, UNIT.batter);
    if (!coarse) block(b.stone, x, base, z, w + 0.57, 0.1, d + 0.57, slab);
    pavilion(b, at(x, base, z), w, d, height, { tiers, body, roof, coarse, ornate, overhang: ornate ? 0.42 : 0.26 });
  }
  function steps(x, z, width, height, count = 5, depth = 0.19) {
    for (let i = 0; i < count; i++) {
      const h = (height * (count - i)) / count;
      block(b.stone, x, h * 0.5, z + i * depth, width, h, depth + 0.02, i % 2 === 0 ? slab : clay);
    }
  }
  function que(x, z, height = 1.6) {
    block(b.stone, x, height * 0.46, z, 0.67, height * 0.92, 0.68, clay, UNIT.batter);
    if (!coarse) {
      block(b.stone, x, 0.24, z, 0.82, 0.45, 0.8, style.wall);
      block(b.stone, x, height * 0.84, z, 0.85, 0.12, 0.84, slab);
      block(b.body, x, height * 0.93, z, 0.74, 0.2, 0.7, wood);
      block(b.body, x, height * 0.58, z + 0.32, 0.15, height * 0.39, 0.06, 0x58432c);
    }
    roofAt(b.roof, at(x, height, z), 1.19, 1.05, 0.39, style.roof, 0, { coarse });
  }
  function gallery(x, z, length, height = 1.1, turn = true) {
    const rot = turn ? Math.PI / 2 : 0;
    const beam = (y, w, h, d, color, offset = 0) => block(b.body, x + (turn ? 0 : offset), y, z + (turn ? offset : 0), turn ? d : w, h, turn ? w : d, color);
    if (coarse) beam(height * 0.5, length, height, 0.51, wood);
    else {
      beam(0.17, length, 0.27, 0.78, clay);
      beam(height - 0.08, length, 0.16, 0.63, wood);
      beam(0.42, length, 0.16, 0.65, 0x5a2c1e);
      const bays = Math.ceil(length / 0.75);
      for (let i = 0; i <= bays; i++) beam(height * 0.5, 0.125, height, 0.57, wood, length * (i / bays - 0.5));
    }
    roofAt(b.roof, at(x, height, z), length + 0.15, 1.03, 0.37, style.gateRoof, rot, { coarse, gable: true });
  }
  function enclosure({ x, z, w, d }) {
    if (coarse) return;
    block(b.body, x, 0.074, z, w, 0.064, d, style.paving);
    for (const side of sides) {
      block(b.stone, x + side * w * 0.5, 0.31, z, 0.13, 0.55, d, clay);
      block(b.body, x + side * w * 0.5, 0.6, z, 0.18, 0.073, d, style.gateRoof);
      block(b.stone, x + side * (w * 0.25 + 0.33), 0.235, z + d * 0.5, w * 0.5 - 0.66, 0.37, 0.15, clay);
      block(b.body, x + side * (w * 0.25 + 0.33), 0.44, z + d * 0.5, w * 0.5 - 0.63, 0.061, 0.19, style.gateRoof);
    }
    block(b.stone, x, 0.32, z - d * 0.5, w, 0.54, 0.16, style.wall);
  }
  function shipyard(x, z, w, d) {
    hall(x, z - d * 0.31, w * 0.67, d * 0.2, 0.63, { base: 0.14, body: 0xb29969, ornate: false });
    for (const side of sides) {
      const px = x + side * w * 0.225,
        pz = z + d * 0.15,
        l = d * 0.51;
      // Dry stocks carry a keel and an open, ribbed hull. Only offshore boats get sails.
      block(b.body, px, 0.2, pz, w * 0.19, 0.18, l, 0x513a2a);
      b.body.add(hull, { position: at(px, 0.45, pz), scale: [w * 0.235, 0.54, l], color: 0x895537 });
      if (coarse) continue;
      vendor(b.body, at(px - side * w * 0.16, 0.106, pz), side === 1 ? 0 : 1, side * 1.49);
      for (const rail of sides) block(b.body, px + rail * w * 0.105, 0.65, pz, 0.11, 0.19, l * 0.7, 0x513828);
      for (let k = -2; k <= 2; k++) block(b.body, px, 0.66, pz + k * l * 0.126, w * 0.204, 0.102, 0.076, 0xae844a);
      block(b.body, px, 0.52, pz + l * 0.43, w * 0.134, 0.42, 0.16, 0x78371d);
      block(b.body, px, 1.39, pz, 0.076, 1.85, 0.076, 0x543b29);
      block(b.body, px, 2.13, pz, w * 0.24, 0.067, 0.061, 0x52362a);
      for (const end of sides) {
        const reach = end * l * 0.378;
        b.body.add(UNIT.box, {
          position: at(px, 1.413, pz + reach * 0.5),
          scale: [0.026, Math.hypot(1.4, reach), 0.026],
          rotation: [-Math.atan2(reach, 1.4), 0, 0],
          color: 0x33281e
        });
        for (const dx of sides) block(b.body, px + dx * w * 0.084, 0.807, pz + end * l * 0.304, 0.061, 0.341, 0.061, 0x673a1f);
        block(b.body, px, 0.992, pz + end * l * 0.304, w * 0.209, 0.058, 0.076, 0x886443);
      }
      block(b.body, px, 0.69, pz, w * 0.141, 0.043, l * 0.498, 0x432a1c);
      block(b.body, px + w * 0.056, 2.17, pz + 0.025, w * 0.16, 0.18, 0.045, 0x9f391c);
    }
  }
  for (const p of layout) {
    const { kind, x, z, w, d } = p;
    if (kind === 'gallery') {
      gallery(x, z, d, 1.39);
      if (!coarse) for (const side of sides) gallery(x * 0.89, side * d * 0.47, Math.abs(x) * 0.21, 1.06, false);
      continue;
    }
    enclosure(p);
    if (kind === 'north-palace' || kind === 'south-palace') {
      const north = kind === 'north-palace',
        base = north ? 1.238 : 0.651;
      const az = z - d * 0.17,
        aw = w * (north ? 0.67 : 0.59),
        ad = d * 0.397;
      hall(x, az, aw, ad, north ? 1.238 : 0.887, { base, tiers: 2, body: 0x62251a });
      if (!coarse) {
        steps(x, az + ad * 0.5 + 0.31, aw * 0.49, base, north ? 6 : 4);
        for (const side of sides) {
          const px = x + side * w * 0.365;
          plant(px, az + d * 0.16, north ? 1.12 : 0.87);
          que(x + side * w * 0.285, z + d * 0.365, north ? 1.85 : 1.29);
          block(b.stone, x + side * aw * 0.364, base + 0.127, az + ad * 0.5 + 0.228, aw * 0.208, 0.075, 0.086, slab);
          for (const rail of sides) block(b.stone, x + side * aw * (0.364 + rail * 0.094), base + 0.142, az + ad * 0.5 + 0.228, 0.085, 0.284, 0.085, slab);
          block(b.body, x + side * w * 0.11, 0.113, z + d * 0.35, 0.078, 0.028, d * 0.3, style.edging);
        }
      }
    } else if (kind === 'weiyang') {
      const az = z - d * 0.15;
      const aw = w * 0.63,
        ad = d * 0.31;
      if (!coarse) {
        for (let i = 0; i < 3; i++)
          block(b.stone, x, 0.26 + i * 0.42, az, w * 0.89 - i * 0.64, 0.5, d * 0.56 - i * 0.49, i === 0 ? style.wall : clay, UNIT.batter);
        for (const side of sides) {
          steps(x + side * aw * 0.26, az + d * 0.24, aw * 0.24, 1.42, 8, 0.2);
          que(x + side * w * 0.31, z + d * 0.37, 2.24);
          plant(x + side * w * 0.399, z + d * 0.185, 1.36);
        }
      }
      hall(x, az, aw, ad, 1.24, { base: 1.43, tiers: 2, body: 0x65281b });
    } else if (kind === 'changle') {
      hall(x, z - d * 0.22, w * 0.62, d * 0.32, 0.9, { base: 0.53, body: 0x672e1d });
      for (const side of sides) {
        gallery(x + side * w * 0.35, z + d * 0.21, d * 0.39, 0.82);
        if (!coarse) plant(x + side * w * 0.165, z + d * 0.21, 0.83);
      }
    } else if (kind === 'administration') {
      hall(x, z - d * 0.276, w * 0.6, d * 0.204, 1.05, { base: 0.73, tiers: 2, body: 0x612218 });
      for (const side of sides) {
        hall(x + side * w * 0.329, z + d * 0.058, w * 0.18, d * 0.27, 0.65, { base: 0.23, ornate: false });
        que(x + side * w * 0.24, z + d * 0.373, 1.94);
        if (!coarse) {
          plant(x + side * w * 0.145, z + d * 0.109, 0.94);
          plant(x + side * w * 0.39, z + d * 0.341, 1.25, true);
        }
      }
      if (!coarse) {
        steps(x, z - d * 0.15, 2.27, 0.74);
        gallery(x, z + d * 0.24, w * 0.316, 0.68, false);
        for (const side of sides) {
          for (let i = 0; i < 4; i++) vendor(b.body, at(x + side * w * 0.063, 0.107, z + d * (0.041 * i + 0.008)), (i + 1) % 3, side * 2.8);
          block(b.stone, x + side * w * 0.111, 0.117, z + d * 0.052, 0.099, 0.039, d * 0.223, slab);
        }
      }
    } else if (kind === 'river-court') {
      const along = z - d * 0.14;
      gallery(x, along, w * 0.49, 1.86, false);
      for (const side of sides) {
        const px = x + side * w * 0.314;
        hall(px, along, w * 0.207, d * 0.258, 0.93, { base: 1.34, tiers: 2, body: 0xb09166 });
        if (!coarse) {
          steps(px, along + d * 0.173, 1.24, 1.34, 7, 0.185);
          plant(px + side * 1.31, z + d * 0.309, 1.13, true);
          plant(px - side * 1.31, z + d * 0.25, 1.2);
          que(x + side * 1.34, z + d * 0.303, 1.37);
        }
      }
    } else if (kind === 'citadel' || kind === 'watchtower' || kind === 'terrace') {
      const citadel = kind === 'citadel',
        terrace = kind === 'terrace';
      const az = z - d * 0.14,
        base = terrace ? 1.1 : 1.37;
      hall(x, az, w * (terrace ? 0.64 : 0.52), d * 0.3, citadel ? 0.89 : 1.06, { base, tiers: citadel ? 3 : 2, body: terrace ? 0x803726 : style.plaster });
      if (!coarse) {
        steps(x, az + d * 0.19, w * 0.32, base, 7);
        for (const side of sides) {
          que(x + side * w * 0.34, z + d * 0.315, 1.76);
          if (citadel || terrace) plant(x + side * w * 0.396, z - d * 0.22, 1.13);
        }
      }
    } else if (kind === 'granary') {
      for (const side of sides) {
        const px = x + side * w * 0.221;
        hall(px, z, w * 0.28, d * 0.59, 0.95, { base: 0.44, body: 0xab823f, ornate: false });
        if (!coarse) for (let k = -1; k <= 1; k++) block(b.body, px + k * w * 0.114, 0.78, z + d * 0.3, 0.067, 1.23, 0.087, 0x56432e);
      }
    } else if (kind === 'brocade') {
      hall(x, z - d * 0.294, w * 0.59, d * 0.204, 0.84, { base: 0.22, ornate: false });
      for (const side of sides) {
        gallery(x + side * w * 0.376, z + d * 0.114, d * 0.51, 0.82);
        if (!coarse) {
          plant(x + side * w * 0.337, z + d * 0.398, 0.99, true);
          plant(x + side * w * 0.4, z - d * 0.31, 1.2, true);
        }
      }
      if (!coarse) {
        vendor(b.body, at(x - w * 0.13, 0.108, z + d * 0.402), 1, 0.51);
        vendor(b.body, at(x - w * 0.07, 0.108, z + d * 0.415), 0, -1.62);
      }
      const silks = [0x234454, 0x792617, 0x49233a, 0x935f24, 0x234f44];
      for (let i = 0; i < silks.length; i++) {
        const px = x + (i - 2) * w * 0.113;
        block(b.body, px, 0.88, z + d * 0.123, w * 0.096, 0.04, d * 0.443, silks[i]);
        if (coarse) continue;
        block(b.body, px, 0.621, z + d * 0.343, w * 0.096, 0.54, 0.043, silks[i]);
        // Alternating brocade borders cast across the loom and down the hanging end.
        for (const sign of sides) {
          block(b.body, px + sign * w * 0.039, 0.903, z + d * 0.123, w * 0.006, 0.009, d * 0.432, 0x986a3c);
          block(b.body, px + sign * w * 0.039, 0.626, z + d * 0.343 + 0.023, w * 0.006, 0.519, 0.009, 0xa17644);
        }
        for (let j = -2; j <= 2; j++) {
          b.body.add(UNIT.box, {
            position: at(px, 0.905, z + d * (0.123 + j * 0.053)),
            scale: [w * 0.021, 0.011, w * 0.021],
            rotation: [0, Math.PI / 4, 0],
            color: j % 2 === 0 ? 0xac8348 : 0x7a5637
          });
        }
        for (const end of sides) {
          block(b.body, px, 0.47, z + d * (0.123 + end * 0.213), 0.067, 0.92, 0.062, 0x604228);
          for (const k of [0, 1]) block(b.body, px, 0.909, z + d * (0.123 + end * (0.17 + k * 0.023)), w * 0.096, 0.02, 0.076, 0xb89459);
        }
      }
    } else if (kind === 'shipyard') {
      shipyard(x, z, w, d);
    } else {
      const major = kind === 'court',
        frontier = kind === 'frontier',
        yard = kind === 'garden' || major;
      const az = z - d * 0.17;
      hall(x, az, w * (major ? 0.61 : 0.59), d * 0.33, major ? 0.99 : 0.79, {
        base: frontier ? 0.71 : major ? 0.51 : 0.34,
        tiers: f.a > 2 || frontier ? 2 : 1,
        body: major ? 0x893524 : style.plaster
      });
      if (!coarse) {
        steps(x, az + d * 0.165 + 0.285, w * 0.299, frontier ? 0.71 : major ? 0.51 : 0.34, 3);
        for (const side of sides) {
          const px = x + side * w * 0.338,
            pz = z + d * 0.28;
          if (yard) {
            plant(px, pz, 1.12, true);
            block(b.body, px, 0.127, pz, 1.06, 0.045, 0.89, 0x556032);
            for (const n of [-1, 1]) b.body.add(UNIT.crown, { position: at(px + 0.28 * n, 0.26, pz + 0.25), scale: [0.51, 0.36, 0.38], color: 0x536f39 });
          } else if (frontier || kind === 'office') que(px, pz, frontier ? 1.64 : 1.18);
          else {
            gallery(px, pz, d * 0.21, 0.67);
            vendor(b.body, at(px - side * 0.79, 0.106, pz), side === 1 ? 0 : 1, side * 1.37);
          }
          if (major) plant(x + side * w * 0.395, z - d * 0.18, 1.28);
        }
      }
    }
  }
  if (style.palace === 'twin-palaces') {
    block(b.stone, 0, 0.086, 0.28, 6.85, 0.18, 1.54, clay);
    for (const side of sides) {
      if (!coarse) plant(side * 3.64, 0.21, 1.18, true);
      que(side * 1.49, 0.225, 1.52);
    }
    if (!coarse) b.body.add(disc, { position: at(0, 0.35, 0.26), scale: [0.33, 0.43, 0.33], color: 0x586037 });
  }
  return { identity: style.id, landmarks: style.landmarks.slice(), layout };
}

/** Docks and ships are appended into existing city batches. No geographic or collision surface is changed. */
export function buildCityHarbour(b, f, kit, { coarse = false, flags = [] } = {}) {
  const { UNIT } = kit;
  const plan = findCityHarbour(f);
  if (!plan) return null;
  const style = cityIdentity(f.id),
    rot = Math.atan2(plan.dx, plan.dz),
    deck = Math.max(plan.waterLevel + 0.25, plan.ground + 0.06);
  const point = (depth, side) => [plan.x + plan.dx * depth + plan.dz * side, plan.z + plan.dz * depth - plan.dx * side];
  const block = (x, y, z, w, h, d, color) => b.body.add(UNIT.box, { position: [x, y, z], scale: [w, h, d], rotation: [0, rot, 0], color });
  const [qx, qz] = point(1.7, 0);
  block(qx, deck, qz, 1.25, 0.14, 5.2, 0x8a6c47);
  const [tx, tz] = point(3.8, 0);
  block(tx, deck, tz, 4.8, 0.14, 0.82, 0x80643f);
  if (!coarse) {
    for (let i = 0; i < 13; i++) {
      const [x, z] = point(-0.72 + i * 0.327, 0);
      block(x, deck + 0.071, z, 1.28, 0.022, 0.285, i % 3 === 0 ? 0x735132 : 0x936438);
    }
    for (const side of [-1, 1]) {
      const [x, z] = point(3.78, side * 2.26);
      block(x, deck - 0.57, z, 0.16, 1.68, 0.18, 0x543524);
    }
    vendor(b.body, [tx, deck + 0.08, tz], 2, rot + 0.75);
  }
  if (!coarse) {
    for (let depth = 0; depth <= 4.5; depth += 0.75)
      for (const side of [-1, 1]) {
        const [x, z] = point(depth, side * 0.53);
        block(x, deck - 0.65, z, 0.09, 1.45, 0.09, 0x544632);
      }
    for (let i = 0; i < 6; i++) {
      const [x, z] = point(0.1, i * 0.25 - 1.4),
        sample = landAt(x, z, {});
      if (!sample.water) block(x, sample.height + 0.15, z, 0.3, 0.3, 0.35, 0x9a8052);
    }
    // A simple covered landing on genuinely dry ground, using the same roof material as its city.
    const [x, z] = point(-1.25, 1.0),
      land = landAt(x, z, {});
    if (!land.water) {
      block(x, land.height + 0.4, z, 1.9, 0.8, 1.1, style.plaster);
      roofAt(b.roof, [x, land.height + 0.8, z], 2.2, 1.4, 0.52, style.roof, rot, { gable: true });
    }
  }
  for (const berth of plan.berths.slice(0, coarse ? 1 : 3)) {
    const y = berth.level + 0.12;
    b.body.add(hull, { position: [berth.x, y, berth.z], scale: [0.8, 0.5, 2.4], rotation: [0, rot, 0], color: 0x65462f });
    block(berth.x, y + 0.22, berth.z, 0.55, 0.24, 1.25, 0xa0895e);
    block(berth.x, y + 1.1, berth.z, 0.055, 2.2, 0.055, 0x5a4933);
    if (!coarse) {
      const sail = style.harbour === 'naval' ? 0x993d22 : style.harbour === 'sea' ? 0xae7537 : 0xc7b589;
      const onBoard = (dx, dy, dz, w, h, d, color) =>
        block(berth.x + plan.dz * dx + plan.dx * dz, y + dy, berth.z - plan.dx * dx + plan.dz * dz, w, h, d, color);
      for (let i = 0; i < 4; i++) {
        const bulge = 0.055 + 0.094 * Math.sin((i + 0.5) * Math.PI * 0.25),
          width = 0.94 - 0.097 * i;
        onBoard(0.08, 1.03 + i * 0.25, bulge, width, 0.25, 0.036, sail);
        onBoard(0.08, 1.15 + i * 0.25, bulge, width + 0.06, 0.039, 0.053, 0x75512c);
      }
      onBoard(0, 0.49, -0.53, 0.49, 0.28, 0.52, 0x5b3b25);
      onBoard(0, 0.64, -0.53, 0.62, 0.064, 0.66, 0x43372c);
      onBoard(0.167, 2.06, 0, 0.36, 0.141, 0.038, 0x965028);
    }
  }
  if (!coarse) {
    const [x, z] = point(-0.7, 0);
    flags.push([x, Math.max(plan.ground, deck), z]);
  }
  return { x: plan.x, z: plan.z, dx: plan.dx, dz: plan.dz, deck, berths: plan.berths.map((p) => ({ ...p })) };
}

const beaconShaft = createCylinderGeometry3D({ radiusTop: 0.64, radiusBottom: 1, height: 1, radialSegments: 4 });
/** Small regional landmarks live beside existing routes/real water, with no clickable or simulated nodes. */
export function outlyingLandmarkPlan(f) {
  const result = [];
  if (f.id === 'wuwei' || f.id === 'dunhuang') {
    const other = f.id === 'wuwei' ? 'dunhuang' : 'wuwei',
      line = routeLine(f.id, other);
    for (const share of [0.028, 0.055, 0.08]) {
      const p = along(line, share),
        x = p.x + Math.cos(p.heading) * 4.5,
        z = p.z - Math.sin(p.heading) * 4.5,
        ground = landAt(x, z, {});
      if (!ground.water && !ground.place) result.push({ kind: 'beacon', name: '河西烽燧', x, z, y: ground.height, heading: p.heading });
    }
  }
  if (f.id === 'chengdu') {
    const p = findCityHarbour(f);
    if (p) result.push({ kind: 'waterworks', name: '蜀郊分水木堰', x: p.x, z: p.z, y: p.waterLevel, dx: p.dx, dz: p.dz, ground: p.ground });
  }
  return result;
}
export function buildOutlyingLandmarks(b, f, kit, { coarse = false, flags = [] } = {}) {
  const plan = outlyingLandmarkPlan(f),
    { UNIT, pavilion } = kit;
  for (const p of plan) {
    if (p.kind === 'beacon') {
      b.stone.add(UNIT.box, { position: [p.x, p.y + 0.16, p.z], scale: [3, 0.5, 3], color: 0x9d8863 });
      b.stone.add(beaconShaft, { position: [p.x, p.y + 1.75, p.z], scale: [1.5, 3.4, 1.5], rotation: [0, Math.PI / 4, 0], color: 0xb09a70 });
      b.stone.add(UNIT.box, { position: [p.x, p.y + 3.45, p.z], scale: [2.6, 0.22, 2.6], color: 0x91774e });
      if (!coarse) {
        for (const side of [-1, 1])
          for (const axis of [0, 1])
            b.stone.add(UNIT.box, {
              position: [p.x + (axis ? 0 : side * 1.15), p.y + 3.82, p.z + (axis ? side * 1.15 : 0)],
              scale: axis ? [2.5, 0.6, 0.25] : [0.25, 0.6, 2.5],
              color: 0xa28b60
            });
        for (let step = 0; step < 6; step++)
          b.body.add(UNIT.box, { position: [p.x + 0.8, p.y + 0.4 + step * 0.47, p.z + 1.0], scale: [0.5, 0.07, 0.1], color: 0x594a31 });
        flags.push([p.x, p.y + 3.6, p.z]);
      }
    } else {
      const rot = Math.atan2(p.dx, p.dz),
        at = (d, s) => [p.x + p.dx * d + p.dz * s, p.z + p.dz * d - p.dx * s];
      for (const side of [-1, 1]) {
        const [x, z] = at(1.0, side * 1.1);
        b.stone.add(UNIT.box, { position: [x, p.y + 0.15, z], scale: [0.65, 0.55, 2.7], rotation: [0, rot + side * 0.22, 0], color: 0x8f927d });
        b.body.add(UNIT.box, { position: [x, p.y + 0.65, z], scale: [0.12, 1.5, 0.13], color: 0x675239 });
      }
      const [x, z] = at(1.0, 0);
      b.body.add(UNIT.box, { position: [x, p.y + 1.3, z], scale: [3.1, 0.17, 0.18], rotation: [0, rot, 0], color: 0x8e744e });
      if (!coarse) {
        for (const side of [-1, 1]) {
          const [a, c] = at(0.7, side * 0.65);
          b.body.add(UNIT.box, { position: [a, p.y + 0.75, c], scale: [0.46, 0.85, 0.065], rotation: [0, rot, 0], color: 0x826743 });
        }
        const [a, c] = at(-1.7, -1.2),
          ground = landAt(a, c, {});
        if (!ground.water) pavilion(b, [a, ground.height, c], 1.5, 0.95, 0.65, { roof: 0x596c5a, body: 0xc0b698, rot });
      }
    }
  }
  return plan.map((p) => ({ ...p }));
}
