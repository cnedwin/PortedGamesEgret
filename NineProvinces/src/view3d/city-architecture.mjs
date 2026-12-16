// Reusable, local-space Han miniature parts. Bake the relief of the eaves into the same
// geometry as the tiles, so a whole city still needs only three material submissions.
import {
  createBoxGeometry3D,
  createCylinderGeometry3D,
  createGeometry3D,
  createGeometryBuilder3D,
  createIcosahedronGeometry3D
} from '@egret/engine/world3d';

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
    for (const [x, y, z, ao = 1] of points) {
      positions.push(x, y, z);
      colors.push(shade * ao, shade * ao, shade * ao);
    }
    for (let i = 2; i < points.length; i++) indices.push(start, start + i - 1, start + i);
  }
  return {
    face,
    build: (joinery = false) =>
      createGeometry3D({ positions, colors, indices, uvs: joinery ? new Float32Array((positions.length / 3) * 2) : undefined })
  };
}

// Four exposed sides with an ambient shadow below the roof line, or an
// opaque cap on top of a tapered podium. Neither form needs buried faces.
function taperedBase(r = 0.43, closed = true) {
  const { face, build } = facets();
  const sides = [
    [1, 1],
    [1, -1],
    [-1, -1],
    [-1, 1]
  ];
  const ring = (y, r) => sides.map(([x, z]) => [x * r, y, z * r]);
  const top = ring(0.5, r),
    base = ring(-0.5, 0.5);
  if (!closed) for (const v of top) v.push(0.33);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    face(1, base[i], base[j], top[j], top[i]);
  }
  if (closed) face(1, ...top);
  return build(true);
}
UNIT.batter = taperedBase();
// Uncapped square posts meet the beam and sill. Their darker ends and a
// narrow highlight on the arris bring the lacquer out of the shadow.
function paintedPost() {
  const { face, build } = facets();
  for (const sign of [-0.5, 0.5]) {
    face(1, [-sign, -0.5, sign, 0.72], [sign, -0.5, sign, 1.43], [sign, 0.5, sign, 0.73], [-sign, 0.5, sign, 0.32]);
    face(1, [sign, -0.5, sign, 1.36], [sign, -0.5, -sign, 0.76], [sign, 0.5, -sign, 0.41], [sign, 0.5, sign, 0.53]);
  }
  return build(true);
}
UNIT.pillar = paintedPost();

// Narrow segments follow the spring of the opening into a deep, dark tunnel.
// The pale band projects past the arch, catching low sunlight along the rim.
function gateVault() {
  const { face, build } = facets();
  const span = [
    [-0.53, 0.48],
    [-0.489, 0.614],
    [-0.371, 0.724],
    [-0.198, 0.802],
    [0, 0.82],
    [0.198, 0.802],
    [0.371, 0.724],
    [0.489, 0.614],
    [0.53, 0.48]
  ];
  for (let i = 1; i < span.length; i++) {
    const [x, h] = span[i - 1],
      [u, k] = span[i];
    for (const z of [-0.762, 0.762]) {
      const wall = [
        [x, h, z],
        [u, k, z],
        [u, 1, z],
        [x, 1, z]
      ];
      face(0.96, ...(z > 0 ? wall : wall.reverse()));
      const soffit = [
        [x, h, z, 0.72],
        [x, h, 0, 0.23],
        [u, k, 0, 0.23],
        [u, k, z, 0.72]
      ];
      face(0.58, ...(z > 0 ? soffit : soffit.reverse()));
    }
    const rim = (x, h) => [x * 1.2, h + 0.071, 0.844];
    face(i % 2 ? 1.09 : 1.36, [x, h, 0.844], [u, k, 0.844], rim(u, k), rim(x, h));
    face(0.61, [x, h, 0.844], [x, h, 0.762], [u, k, 0.762], [u, k, 0.844]);
    face(0.87, rim(x, h), rim(u, k), [u * 1.2, k + 0.071, 0.762], [x * 1.2, h + 0.071, 0.762]);
  }
  return build(true);
}
UNIT.vault = gateVault();
UNIT.room = taperedBase(0.497, false);
UNIT.coping = taperedBase(0.465);
const opening = [-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0];
UNIT.panel = createGeometry3D({ positions: opening, indices: [0, 1, 2, 0, 2, 3], uvs: new Float32Array(8) });
UNIT.lattice = createGeometry3D({ positions: opening, indices: [0, 1, 2, 0, 2, 3], uvs: [-1, 0, -1, 0, -1, 1, -1, 1] });

// Projecting brackets in two steps. Hidden ends join directly to the beam.
function cantilever() {
  const { face, build } = facets();
  const path = [
    [-0.5, -0.5],
    [-0.5, 0.5],
    [0.5, 0.5],
    [0.5, 0.16],
    [0.16, 0.16],
    [0.16, -0.16],
    [-0.13, -0.16],
    [-0.13, -0.5]
  ];
  for (let i = 0; i < path.length - 1; i++) {
    const [a, h] = path[i],
      [b, k] = path[i + 1];
    face(i % 2 === 0 ? 0.85 : 1.47, [-0.5, h, a], [-0.5, k, b], [0.5, k, b], [0.5, h, a]);
  }
  for (const sign of [-1, 1])
    for (let i = 2; i <= 6; i += 2) {
      const [z, y] = path[i],
        [, bottom] = path[i + 1],
        x = sign * 0.5;
      const side = [
        [x, bottom, -0.5],
        [x, y, -0.5],
        [x, y, z],
        [x, bottom, z]
      ];
      face(0.96, ...(sign > 0 ? side : side.reverse()));
    }
  return build(true);
}
UNIT.bracket = cantilever();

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
  const point = ([x, z], t, y) => [x * (0.5 * (1 - t) + t * ridge), y + Math.pow(Math.abs(x * z), 4) * (1 - t) * 0.292, z * (1 - t) * 0.5];
  const ring = (t, y) => perimeter.map((p) => point(p, t, y));
  const drip = ring(0, -0.154),
    lip = ring(0, -0.04),
    edge = ring(0, 0),
    sweep = ring(0.36, 0.151);
  const crest = lower ? ring(0.68, 0.526) : ring(1, 1);
  function connect(a, b, shade) {
    for (let i = 0; i < perimeter.length; i++) {
      const j = (i + 1) % perimeter.length;
      const points = [a[i], a[j], b[j]];
      if (b[i][2] !== b[j][2] || b[i][0] !== b[j][0]) points.push(b[i]);
      face(shade, ...points);
    }
  }
  connect(drip, lip, 0.3);
  // Return under the eaves to the timber beam. Without this face, street
  // views look straight through the back of the roof above each bracket.
  connect(ring(0.55, -0.166), drip, 0.42);
  connect(lip, edge, 1.72);
  connect(edge, sweep, 0.9);
  const shoulder = !lower && ridge > 0.15 ? ring(0.72, 0.538) : null;
  if (shoulder) {
    connect(sweep, shoulder, 0.96);
    connect(shoulder, crest, 1.09);
  } else connect(sweep, crest, 1);
  for (const i of [0, 3, 5, 8]) {
    const [sx, sz] = perimeter[i];
    const high = ([x, y, z]) => [x, y + 0.067, z];
    for (const [a, b] of [
      [edge[i], sweep[i]],
      ...(shoulder
        ? [
            [sweep[i], shoulder[i]],
            [shoulder[i], crest[i]]
          ]
        : [[sweep[i], crest[i]]])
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
// Short end hips and a swept skirt. Give even the smallest house a dark
// fascia below its projecting tiles without paying for a pavilion roof.
function laneRoof() {
  const { face, build } = facets();
  for (const s of [-1, 1]) {
    const a = [-0.5 * s, 0, 0.5 * s],
      b = [0.5 * s, 0, 0.5 * s],
      left = [-0.459 * s, 0.215, 0.32 * s],
      right = [0.459 * s, 0.215, 0.32 * s];
    const l = [-0.399 * s, 1, 0],
      r = [0.399 * s, 1, 0],
      c = [0.5 * s, 0, -0.5 * s];
    face(0.24, [-0.5 * s, -0.162, 0.5 * s], [0.5 * s, -0.162, 0.5 * s], b, a);
    face(0.83, a, b, right, left);
    face(1, left, right, r, l);
    face(0.6, b, c, [0.459 * s, 0.215, -0.32 * s], right);
    face(0.79, right, [0.459 * s, 0.215, -0.32 * s], r);
  }
  return build();
}
UNIT.laneRoof = laneRoof();

export function roofAt(
  builder,
  at,
  w,
  d,
  rise,
  colour,
  rotation = 0,
  { coarse = false, lower = false, gable = false, ridgeGold = false } = {}
) {
  const type = w / d < 1.28 ? 0 : w / d < 2 ? 1 : 2;
  const shape = coarse ? (gable ? UNIT.gable : UNIT.hip) : gable ? UNIT.laneRoof : canopies[type][Number(lower)];
  const rotationY = [0, rotation, 0];
  builder.add(shape, { position: at, rotation: rotationY, scale: [w, rise, d], color: colour, keepColors: true });
  if (coarse || lower) return;
  const length = gable ? w * 0.809 : w * [0.22, 0.42, 0.58][type];
  const [x, y, z] = at;
  const cap = (dx, h, width, height, depth, color) =>
    builder.add(UNIT.box, {
      position: [x + Math.cos(rotation) * dx, y + h, z - Math.sin(rotation) * dx],
      rotation: rotationY,
      scale: [width, height, depth],
      color
    });
  cap(0, rise + 0.016, length + 0.06, 0.076, 0.09, ridgeGold ? 0x756047 : tint(colour, 1.28));
  if (!gable && w > 1.75) {
    for (const sign of [-1, 1]) {
      cap(sign * length * 0.5, rise + 0.063, 0.085, 0.19, 0.1, ridgeGold ? 0x957048 : 0x73664d);
      if (ridgeGold) {
        cap(sign * (length * 0.5 + 0.062), rise + 0.118, 0.105, 0.08, 0.115, 0x885426);
        cap(sign * (length * 0.5 + 0.102), rise + 0.169, 0.051, 0.117, 0.088, 0x9f7137);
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
  { tiers = 1, roof = 0x253942, body = 0xbca381, rot = 0, coarse = false, ornate = false, gate = false, overhang = 0.28 } = {}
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
  const column = ornate ? 0x86341f : 0x683425;
  const panel = (px, py, pz, width, height, color, shape = UNIT.panel) =>
    b.body.add(shape, { position: at(px, py, pz), scale: [width, height, 1], rotation, color });
  for (let i = 0; i < tiers; i++) {
    const height = i === 0 ? h : Math.max(0.59, h * 0.79),
      lower = i < tiers - 1;
    const rw = w + 2 * overhang,
      rd = d + 2 * overhang;
    const rise = Math.min(rd * 0.399, w * 0.45, 1.29);
    const inset = coarse ? 0 : Math.min(0.21, d * 0.13);
    if (coarse) block(0, base + height * 0.5, 0, w, height, d, body);
    else
      b.body.add(UNIT.room, {
        position: at(0, base + height * 0.5, -inset * 0.5),
        scale: [w - 0.07, height, d - inset],
        rotation,
        color: tint(body, 0.74),
        keepColors: true
      });
    if (!coarse) {
      const bays = w > 3.2 ? 5 : w > 1.2 ? 3 : 1;
      // Broad dark openings contrast with the posts even on the small gate towers.
      const wallPlane = d * 0.5 - inset + 0.009;
      panel(0, base + height * 0.49, wallPlane, w * 0.932, height * 0.846, 0x241918);
      block(0, base + 0.037, 0, w + 0.224, 0.081, d + 0.33, 0x48352b);
      block(0, base + height * 0.928, 0, w + 0.31, 0.127, d + 0.31, 0x37221c);
      block(0, base + height * 0.83, d * 0.5 + 0.085, w + 0.19, 0.042, 0.07, ornate ? 0xa37a42 : 0x76442a);
      for (let j = 0; j <= bays; j++) {
        const offset = w * (j / bays - 0.5);
        b.body.add(UNIT.pillar, {
          position: at(offset, base + height * 0.49, d * 0.5 + 0.07),
          rotation,
          scale: [ornate ? 0.116 : 0.083, height, ornate ? 0.118 : 0.093],
          color: column,
          keepColors: true
        });
        if (ornate) {
          b.body.add(UNIT.bracket, {
            position: at(offset, base + height - 0.135, d * 0.5 + 0.121),
            scale: [0.197, 0.173, 0.279],
            rotation,
            color: 0x805332,
            keepColors: true
          });
          block(offset, base + 0.101, d * 0.5 + 0.07, 0.142, 0.068, 0.145, 0x765337);
        }
        if (!ornate && w > 1.75) block(offset, base + height - 0.075, d * 0.5 + 0.12, 0.16, 0.1, 0.21, 0x643223);
      }
      if (w > 1.75) {
        // End windows face the oblique street-level camera on a city visit.
        for (const sign of [-1, 1]) {
          b.body.add(UNIT.lattice, {
            position: at(sign * (w * 0.5 - 0.031), base + height * 0.53, -inset * 0.5),
            rotation: [0, rot + (sign * Math.PI) / 2, 0],
            scale: [d * 0.62, height * 0.46, 1],
            color: 0x865d39
          });
          for (const along of [-1, 1])
            block(sign * (w * 0.5 - 0.015), base + height * 0.5, d * along * 0.322 - inset * 0.5, 0.067, height * 0.89, 0.063, column);
        }
      }
      if (ornate) {
        panel(0, base + height * 0.47, wallPlane + 0.007, (w / bays) * 0.83, height * 0.77, 0x60271b);
        block(0, base + height * 0.51, wallPlane + 0.018, 0.045, height * 0.72, 0.043, 0x2a2019);
        block(0, base + height * 0.83, d * 0.5 + 0.13, (w / bays) * 0.81, 0.154, 0.049, 0x402c22);
        block(0, base + height * 0.83, d * 0.5 + 0.16, (w / bays) * 0.56, 0.054, 0.022, 0xab7035);
        // Gilded bosses, a carved lintel and a gallery rail. These details
        // belong only to the southern gatehouse of the full miniature.
        if (gate)
          for (const sign of [-1, 1]) {
            const bay = (sign * w) / bays;
            for (const side of [0.09, 0.29])
              for (const row of [0.24, 0.46, 0.68]) {
                b.body.add(UNIT.crown, {
                  position: at(bay * side, base + height * row, wallPlane + 0.021),
                  rotation,
                  scale: [0.037, 0.037, 0.029],
                  color: 0xe0b560
                });
              }
            const rail = d * 0.5 + 0.151;
            block(bay, base + 0.145, rail, w / bays - 0.047, 0.032, 0.04, 0x954126);
            for (const offset of [-0.34, -0.17, 0, 0.17, 0.34]) {
              panel(bay + (offset * w) / bays, base + 0.108, rail + 0.023, 0.023, 0.122, 0xb2642b);
            }
            for (const fraction of [0.23, 0.52, 0.77]) {
              const u = sign * fraction * w * 0.5;
              panel(u, base + height * 0.83, d * 0.5 + 0.125, 0.076, 0.046, 0x603524);
            }
          }
        for (let j = 0; j < bays; j++) {
          const offset = w * ((j + 0.5) / bays - 0.5);
          if (!offset) continue;
          const bw = w / bays;
          panel(offset, base + height * 0.53, wallPlane + 0.008, bw * 0.78, height * 0.55, 0xb0723a, UNIT.lattice);
          block(offset, base + height * 0.264, wallPlane + 0.026, bw * 0.872, 0.055, 0.069, 0x673b24);
          if (i > 0) block(offset, base + 0.147, d * 0.5 + 0.136, bw, 0.053, 0.051, 0x6b311a);
        }
      }
      if (i > 0) block(0, base + 0.109, 0, w + 0.222, 0.061, d + 0.29, 0x70452b);
    }
    roofAt(b.roof, at(0, base + height, 0), rw, rd, rise, roof, rot, { coarse, lower, ridgeGold: ornate });
    if (!lower) return y + base + height + rise;
    base += height + rise * 0.355;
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
        [0.025, 1.25, 0.01, 0.42, 0.915, 0.44, 0.84],
        [-0.113, 0.971, 0.077, 0.429, 0.551, 0.435, 0.76]
      ]
    : [
        [-0.22, 0.75, 0, 0.88, 0.7, 0.83, 0.7],
        [0.19, 0.85, 0.07, 0.77, 0.65, 0.68, 0.9],
        [-0.025, 1.09, -0.07, 0.71, 0.54, 0.695, 1.03],
        [-0.168, 0.965, 0.238, 0.49, 0.418, 0.498, 0.98]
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
