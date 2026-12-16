// Reusable, local-space Han miniature parts. Bake the relief of the eaves into the same
// geometry as the tiles, so a whole city still needs only three material submissions.
import { createBoxGeometry3D, createCylinderGeometry3D, createGeometry3D, createGeometryBuilder3D, createIcosahedronGeometry3D } from '@egret/engine/world3d';

export const UNIT = {
  box: createBoxGeometry3D({ width: 1, height: 1, depth: 1 }),
  post: createCylinderGeometry3D({ radiusTop: 0.5, radiusBottom: 0.5, height: 1, radialSegments: 6 }),
  crown: createIcosahedronGeometry3D({ radius: 0.5, detail: 0 })
};

export const tint = (colour, factor) => {
  const channel = (shift) => Math.min(255, Math.round(((colour >> shift) & 255) * factor));
  return (channel(16) << 16) + (channel(8) << 8) + channel(0);
};

// Surface polygons wind anticlockwise from outside. Separate vertices on adjoining
// planes give each plane its own normal, including the narrow lips of the eaves.
function facets() {
  const positions = [],
    colors = [],
    indices = [];
  function face(shade, ...points) {
    const start = positions.length / 3;
    for (const p of points) {
      positions.push(...p);
      colors.push(shade, shade, shade);
    }
    for (let i = 2; i < points.length; i++) indices.push(start, start + i - 1, start + i);
  }
  return { face, build: () => createGeometry3D({ positions, colors, indices }) };
}

function taperedBase() {
  const { face, build } = facets();
  const sides = [
    [1, 1],
    [1, -1],
    [-1, -1],
    [-1, 1]
  ];
  const ring = (y, r) => sides.map(([x, z]) => [x * r, y, z * r]);
  const top = ring(0.5, 0.43),
    base = ring(-0.5, 0.5);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    face(1, base[i], base[j], top[j], top[i]);
  }
  face(1, ...top);
  return build();
}
UNIT.batter = taperedBase();

// A long ridge, a shallow sweep near the eaves, a steeper upper slope and raised
// ridges on all four hips. On lower storeys the centre is an opening for the next
// floor, so there is no buried ridge sticking through the upper facade.
function tileCanopy(ridge, lower) {
  const { face, build } = facets();
  const perimeter = [
    [-1, 1],
    [-0.6, 1],
    [0.6, 1],
    [1, 1],
    [1, 0],
    [1, -1],
    [0.6, -1],
    [-0.6, -1],
    [-1, -1],
    [-1, 0]
  ];
  const point = ([x, z], t, y) => [x * (0.5 * (1 - t) + t * ridge), y + Math.pow(Math.abs(x * z), 4) * (1 - t) * 0.23, z * (1 - t) * 0.5];
  const ring = (t, y) => perimeter.map((p) => point(p, t, y));
  const drip = ring(0, -0.11),
    lip = ring(0, -0.04),
    edge = ring(0, 0),
    sweep = ring(0.32, 0.18);
  const crest = lower ? ring(0.63, 0.54) : ring(1, 1);
  function connect(a, b, shade) {
    for (let i = 0; i < perimeter.length; i++) {
      const j = (i + 1) % perimeter.length;
      const points = [a[i], a[j], b[j]];
      if (b[i][2] !== b[j][2] || b[i][0] !== b[j][0]) points.push(b[i]);
      face(shade, ...points);
    }
  }
  connect(drip, lip, 0.44);
  connect(lip, edge, 1.65);
  connect(edge, sweep, 0.9);
  connect(sweep, crest, 1);
  for (const i of [0, 3, 5, 8]) {
    const [sx, sz] = perimeter[i];
    const high = ([x, y, z]) => [x, y + 0.067, z];
    for (const [a, b] of [
      [edge[i], sweep[i]],
      [sweep[i], crest[i]]
    ]) {
      const p = high(a),
        q = high(b);
      const left = ([x, y, z]) => [x - 0.022 * sx, y, z],
        right = ([x, y, z]) => [x, y, z - 0.029 * sz];
      if (sx * sz > 0) {
        face(1.85, left(a), p, q, left(b));
        face(1.45, p, right(a), right(b), q);
      } else {
        face(1.85, left(b), q, p, left(a));
        face(1.45, q, right(b), right(a), p);
      }
    }
  }
  return build();
}
// Three aspect ratios suffice at map scale, with no per-building geometry cache.
const canopies = [0.11, 0.21, 0.29].map((r) => [tileCanopy(r, false), tileCanopy(r, true)]);
function plainRoof(r) {
  const { face, build } = facets();
  const a = [-0.5, 0, 0.5],
    b = [0.5, 0, 0.5],
    c = [0.5, 0, -0.5],
    d = [-0.5, 0, -0.5],
    l = [-r, 1, 0],
    h = [r, 1, 0];
  face(1, a, b, h, l);
  face(1, c, d, l, h);
  face(1, b, c, h);
  face(1, d, a, l);
  return build();
}
UNIT.hip = plainRoof(0.22);
UNIT.gable = plainRoof(0.5);

export function roofAt(builder, at, w, d, rise, colour, rotation = 0, { coarse = false, lower = false, gable = false, ridgeGold = false } = {}) {
  const type = w / d < 1.28 ? 0 : w / d < 2 ? 1 : 2;
  const shape = gable ? UNIT.gable : coarse ? UNIT.hip : canopies[type][Number(lower)];
  const rotationY = [0, rotation, 0];
  builder.add(shape, { position: at, rotation: rotationY, scale: [w, rise, d], color: colour, keepColors: true });
  if (coarse || lower) return;
  const length = gable ? w : w * [0.22, 0.42, 0.58][type];
  const [x, y, z] = at;
  const cap = (dx, h, width, height, depth, color) =>
    builder.add(UNIT.box, {
      position: [x + Math.cos(rotation) * dx, y + h, z - Math.sin(rotation) * dx],
      rotation: rotationY,
      scale: [width, height, depth],
      color
    });
  cap(0, rise + 0.016, length + 0.06, 0.076, 0.09, ridgeGold ? 0x94703b : tint(colour, 1.46));
  if (!gable && w > 1.75) {
    for (const sign of [-1, 1]) {
      cap(sign * length * 0.5, rise + 0.063, 0.085, 0.19, 0.1, ridgeGold ? 0xbc8c4d : 0x73664d);
      if (ridgeGold) {
        cap(sign * (length * 0.5 + 0.062), rise + 0.118, 0.105, 0.08, 0.115, 0x885426);
        cap(sign * (length * 0.5 + 0.102), rise + 0.169, 0.051, 0.117, 0.088, 0xbe8636);
      }
    }
  }
}

// The builders own the final vertex arrays. Only the unit templates above are shared.
export function pavilion(
  b,
  [x, y, z],
  w,
  d,
  h,
  { tiers = 1, roof = 0x253942, body = 0xbca381, rot = 0, coarse = false, ornate = false, overhang = 0.28 } = {}
) {
  const cosine = Math.cos(rot),
    sine = Math.sin(rot),
    rotation = [0, rot, 0];
  const at = (lx, ly, lz) => [x + lx * cosine + lz * sine, y + ly, z - lx * sine + lz * cosine];
  const block = (px, py, pz, width, height, depth, color) =>
    b.body.add(UNIT.box, {
      position: at(px, py, pz),
      rotation,
      scale: [width, height, depth],
      color
    });
  let base = 0;
  const column = ornate ? 0x912e1a : 0x6a3524;
  for (let i = 0; i < tiers; i++) {
    const height = i === 0 ? h : Math.max(0.59, h * 0.79),
      lower = i < tiers - 1;
    const rw = w + 2 * overhang,
      rd = d + 2 * overhang;
    const rise = Math.min(rd * 0.43, w * 0.44, 1.24);
    block(0, base + height * 0.5, 0, w, height, d, body);
    if (!coarse) {
      const bays = w > 3.2 ? 5 : w > 1.2 ? 3 : 1;
      // Broad dark openings contrast with the posts even on the small gate towers.
      block(0, base + height * 0.51, d * 0.5 + 0.011, w * 0.87, height * 0.72, 0.032, 0x352224);
      block(0, base + height * 0.92, 0, w + 0.17, 0.12, d + 0.16, column);
      block(0, base + height * 0.83, d * 0.5 + 0.085, w + 0.19, 0.042, 0.07, ornate ? 0xc88940 : 0x996143);
      for (let j = 0; j <= bays; j++) {
        const offset = w * (j / bays - 0.5);
        block(offset, base + height * 0.49, d * 0.5 + 0.07, 0.088, height, 0.09, column);
        if (ornate || w > 1.75) block(offset, base + height - 0.075, d * 0.5 + 0.12, 0.16, 0.1, 0.21, 0x643223);
      }
      if (w > 1.75) {
        // End windows face the oblique street-level camera on a city visit.
        for (const sign of [-1, 1]) {
          block(sign * w * 0.5, base + height * 0.5, 0, 0.035, height * 0.55, d * 0.68, 0x402722);
          for (const along of [-1, 1]) block(sign * (w * 0.5 + 0.02), base + height * 0.5, d * along * 0.18, 0.042, height * 0.58, 0.058, column);
        }
      }
      if (ornate) {
        block(0, base + height * 0.51, d * 0.5 + 0.033, (w / bays) * 0.82, height * 0.73, 0.025, 0x512519);
        block(0, base + height * 0.51, d * 0.5 + 0.051, 0.045, height * 0.72, 0.043, 0x2a2019);
        block(0, base + height * 0.83, d * 0.5 + 0.13, (w / bays) * 0.81, 0.154, 0.049, 0x402c22);
        block(0, base + height * 0.83, d * 0.5 + 0.16, (w / bays) * 0.56, 0.054, 0.022, 0xab7035);
        for (let j = 0; j < bays; j++) {
          const offset = w * ((j + 0.5) / bays - 0.5);
          if (!offset) continue;
          const bw = w / bays;
          block(offset, base + height * 0.55, d * 0.5 + 0.038, bw * 0.63, height * 0.42, 0.032, 0x996039);
          for (const sign of [-1, 1]) block(offset + sign * bw * 0.125, base + height * 0.55, d * 0.5 + 0.059, 0.035, height * 0.42, 0.03, 0x442324);
        }
      }
      if (i > 0) block(0, base + 0.19, 0, w + 0.14, 0.085, d + 0.15, 0x9b5530);
    }
    roofAt(b.roof, at(0, base + height, 0), rw, rd, rise, roof, rot, { coarse, lower, ridgeGold: ornate });
    if (!lower) return y + base + height + rise;
    base += height + rise * 0.24;
    w *= 0.77;
    d *= 0.76;
    overhang *= 0.93;
  }
}

function treeShape(cypress) {
  const b = createGeometryBuilder3D();
  b.add(UNIT.box, { position: [0, 0.34, 0], scale: [0.11, 0.68, 0.11], color: 0x593923 });
  const layers = cypress
    ? [
        [0, 0.8, 0, 0.6, 1, 0.6, 0.54],
        [0.025, 1.25, 0.01, 0.42, 1, 0.44, 0.84]
      ]
    : [
        [-0.22, 0.75, 0, 0.88, 0.7, 0.83, 0.7],
        [0.19, 0.85, 0.07, 0.77, 0.65, 0.68, 0.9],
        [-0.025, 1.09, -0.07, 0.79, 0.63, 0.74, 1.13]
      ];
  for (const [x, y, z, w, h, d, v] of layers) b.add(UNIT.crown, { position: [x, y, z], scale: [w, h, d], color: [v, v, v * 0.92] });
  return b.build();
}
const cypressTree = treeShape(true),
  orchardTree = treeShape(false);
export function tree(builder, position, size, colour = 0x456039, cypress = false) {
  builder.add(cypress ? cypressTree : orchardTree, { position, scale: size, color: colour, keepColors: true });
}

// Tiny civilian figures stay in the same static body batch as the merchants' stalls.
// They are deliberately well below the scale of selectable marching troops.
function vendorShape(cloth) {
  const b = createGeometryBuilder3D();
  b.add(UNIT.batter, { position: [0, 0.13, 0], scale: [0.159, 0.26, 0.134], color: cloth });
  b.add(UNIT.box, { position: [0, 0.15, 0], scale: [0.157, 0.037, 0.138], color: 0x392626 });
  b.add(UNIT.box, { position: [0, 0.219, 0.06], scale: [0.214, 0.082, 0.13], color: tint(cloth, 1.21) });
  b.add(UNIT.crown, { position: [0, 0.305, 0.008], scale: [0.14, 0.158, 0.13], color: 0xbc8a57 });
  b.add(UNIT.batter, { position: [0, 0.358, 0], scale: [0.117, 0.079, 0.117], color: 0x231918 });
  return b.build();
}
const vendors = [0x693632, 0x345065, 0x825225].map(vendorShape);
export function vendor(builder, position, variant, rotation) {
  builder.add(vendors[variant], { position, rotation: [0, rotation, 0], keepColors: true });
}
