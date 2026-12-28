// The quay and the islands each cost a single draw. Irregular courses, eaves,
// vegetation and the submerged slopes share the same indexed colour surface.
import { createGeometry3D, linearColor3D, Mesh3D } from '@egret/engine/world3d';

import { buildPortTown } from './port-towns.mjs';
import { addLandmark, buildForeignTown, foreignHeadland, foreignRegions, harbours } from './world-harbours.mjs';
import { noiseField } from './sea-sky.mjs';

const tau = Math.PI * 2;
const { sin, cos } = Math;
const pigments = new Map();
const regions = [
  // Rock, weathered rock, ridge, vegetation, new growth, tile, frame, plaster.
  [0x626a72, 0xa9a389, 0x285065, 0x1c4a39, 0x497939, 0x1d4553, 0xa83d22, 0xf6dda3],
  [0xae8065, 0xead095, 0x397377, 0x497032, 0x9fb94e, 0x9f4c2a, 0x713a28, 0xffe2a7],
  [0x384150, 0x687179, 0x35485a, 0x385849, 0x9e893e, 0x313f50, 0x392c2b, 0xe4e2d8],
  [0x654c4d, 0xb99676, 0x3b5353, 0x28563a, 0x91aa55, 0x734631, 0x6a2a1e, 0xf4ba40],
  ...foreignRegions,
];
const timber = 0x613a29,
  gold = 0xf3ad43,
  lamp = 0xffd58b,
  dark = 0x2c2628;
const unitBox = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];

function builder(seed, material, port, quay, leafMaterial) {
  const [rock, sand, , leaf, tip, tile, frame, plaster] = regions[port];
  const cells = new Map([
    [rock, 4],
    [sand, 4],
    [leaf, 5],
    [tip, 5],
    [tile, 1],
    [timber, 2],
    [frame, 2],
    [0x80512d, 7],
    [0xb97845, 2],
    [0xe8e1cf, 6],
    [plaster, 6],
    [lamp, 3],
  ]);
  const positions = [],
    colors = [],
    indices = [],
    uvs = [];
  const canopy = { positions: [], uvs: [], colors: [], indices: [] };
  function spray(points, id, pigment, light = 1, start = 0, end = 1) {
    const offset = canopy.positions.length / 3;
    if (!pigments.has(pigment)) pigments.set(pigment, linearColor3D(pigment));
    const rgb = pigments.get(pigment);
    for (let i = 0; i < 4; i++) {
      const p = points[i];
      canopy.positions.push(p[0], p[1], p[2]);
      const high = i === 1 || i === 2,
        f = light * (high ? 1.19 : 0.64);
      canopy.colors.push(rgb[0] * f, rgb[1] * f, rgb[2] * f);
      canopy.uvs.push(((id % 4) + (i < 2 ? 0.012 : 0.988)) * 0.25, ((id >> 2) + 0.012 + 0.976 * (high ? end : start)) * 0.5);
    }
    canopy.indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3);
  }
  function grass(x, y, z, w, h, id, shade) {
    for (let i = 0; i < 2; i++) {
      const a = x * 17 + z * 31 + i * 1.534,
        u = w * 0.5 * cos(a),
        v = w * 0.5 * sin(a);
      spray(
        [
          [x - u, y, z - v],
          [x - u + h * 0.14, y + h, z - v],
          [x + u + h * 0.14, y + h, z + v],
          [x + u, y, z + v],
        ],
        id,
        shade,
      );
    }
  }
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  function face(points, shade, light = 1, bottom = 1) {
    if (!pigments.has(shade)) pigments.set(shade, linearColor3D(shade));
    const c = pigments.get(shade),
      start = positions.length / 3;
    const cell = cells.get(shade) ?? 0;
    const across =
      cell === 2 &&
      Math.abs(points[0][1] - points[1][1]) < Math.abs(points[2][0] - points[1][0]) + Math.abs(points[2][2] - points[1][2]);
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      positions.push(p[0], p[1], p[2]);
      if (quay) {
        const u = i >= 2 ? 0.954 : 0.046,
          v = i === 0 || i === 3 ? 0.954 : 0.046;
        uvs.push(((cell % 4) + (across ? v : u)) * 0.25, ((cell >> 2) + (across ? u : v)) * 0.5);
      } else uvs.push((p[0] - 0.56 * p[2]) * 0.111, (p[1] + 0.27 * p[2]) * 0.146);
      const k = light * (i === 0 || i === 3 ? bottom : 1);
      colors.push(k * c[0], k * c[1], k * c[2]);
      if (i >= 2) indices.push(start, start + i - 1, start + i);
    }
  }
  function band(lo, hi, shade, light = 1, bottom = 1) {
    for (let i = 0; i < lo.length; i++) {
      const j = (i + 1) % lo.length;
      face([lo[i], hi[i], hi[j], lo[j]], shade, light, bottom);
    }
  }
  const poly = (x, y, z, rx, rz, n = 7, turn = 0) =>
    Array.from({ length: n }, (_, i) => [x + cos(turn + (tau * i) / n) * rx, y, z + sin(turn + (tau * i) / n) * rz]);
  function column(x, y, z, r, h, c, top = r, n = 7, rx = 0, rz = 0, k = 1) {
    const hi = poly(x + rx, y + h, z + rz, top, top, n);
    band(poly(x, y, z, r, r, n), hi, c, k, 0.65);
    if (top > 0.01) face(hi.reverse(), c, k);
  }
  function block(x, y, z, w, h, d, c, k = 1) {
    const lo = unitBox.map(([a, b]) => [x + (a * w) / 2, y, z + (b * d) / 2]);
    const hi = lo.map(([a, , b]) => [a, y + h, b]);
    band(lo, hi, c, k, 0.79);
    face(hi.reverse(), c, k);
  }
  // One continuous indexed bed in the shore draw. Spend the close samples
  // alongside the ship (1.4 x 2.5 m), including both survey fixes at ±14,-79.
  function seabed(profiles) {
    const noise = noiseField(),
      phase = port * 17.37,
      stride = 65;
    const mix = (a, b, t) => a + (b - a) * t;
    const smooth = (a, b, x) => {
      const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const deep = linearColor3D(0x214963);
    const shells = linearColor3D([0xffe4b6, 0xfff2cb, 0xe7d7b7, 0xf2da9f][port] ?? sand);
    const ledge = linearColor3D([0x776c61, 0xc27353, 0x504951, 0x895949][port] ?? rock);
    const meadow = linearColor3D([0x37664d, 0x4d833d, 0x36554b, 0x366238][port] ?? leaf);
    const outer = [42, 49, 60, 83, 119];
    for (let row = 0; row <= 94; row++) {
      const z = row < 6 ? mix(94, 11, row / 6) : row > 88 ? -194 - (row - 88) * 16 : 11 - (row - 6) * 2.5;
      const station = (94 - z) / 16,
        i = Math.min(23, Math.floor(station));
      const t = smooth(0, 1, station - i);
      for (let col = -32; col <= 32; col++) {
        const side = col < 0 ? -1 : 1,
          r = Math.abs(col),
          x = side * (r <= 27 ? r * 1.4 : outer[r - 28]);
        const profile = profiles[side < 0 ? 0 : 1];
        const spread = mix(profile[i][0], profile[i + 1][0], t);
        const scour = mix(profile[i][1], profile[i + 1][1], t);
        const slope = mix(profile[i][2], profile[i + 1][2], t);
        const field = noise(x * 0.066 + phase, z * 0.059),
          grit = noise(x * 0.28 - z * 0.07, z * 0.23 + phase);
        // Three tongues of fine sand reach into the lane. The middle shelf
        // straddles the survey, while the other two alternate in prominence.
        const bank = Math.max(
          1 - smooth(5, 28, Math.abs(z + 79)),
          1 - smooth(3, 25, Math.abs(z + 11 + side * 10)),
          1 - smooth(3, 31, Math.abs(z + 142 - side * 13)),
        );
        const rim = mix(16 + 10 * spread, 10.4, bank) + 3.5 * (field - 0.5);
        const across = Math.abs(x),
          shelf = smooth(rim - 6.5, rim + 2.2, across);
        const ridge =
          (1 - smooth(0.65, 3.45, Math.abs(across - rim - 6 - 4 * field))) *
          smooth(0.12, 0.53, noise(x * 0.08, z * 0.12 + phase));
        const grass = smooth(0.49, 0.74, noise(x * 0.135 + z * 0.048, phase + z * 0.098 + field) + 0.13 * (grit - 0.5));
        const cut = smooth(0.64, 0.89, field) * smooth(16, 25, across);
        const sandDepth =
          1.72 + 0.82 * slope + 1.46 * (field - 0.36) + 0.65 * (grit - 0.5) - bank * 0.93 - ridge * 0.72 + cut * 2.7;
        // Keep the central fairway deep enough for the largest hull and its
        // consorts. Even the outlying reef crowns remain below wave troughs.
        const depth = Math.max(
          0.87 + 1.82 * (1 - smooth(10, 16, across)),
          mix(10.3 + 2.2 * scour + field, sandDepth, shelf),
        );
        const light = 0.87 + 0.29 * grit + 0.15 * field,
          clear = 1 - smooth(2.1, 8.8, depth);
        positions.push(x, -depth, z);
        uvs.push((x - 0.37 * z) * 0.126, (z + 0.37 * x) * 0.126);
        for (let k = 0; k < 3; k++) {
          const patch = mix(mix(shells[k], meadow[k], grass), ledge[k], ridge);
          colors.push(light * mix(deep[k], patch, clear));
        }
        if (row && col > -32) {
          // Choose the gentler diagonal to keep thin ridges continuous.
          const d = positions.length / 3 - 1,
            c = d - 1,
            b = d - stride,
            a = b - 1;
          if (Math.abs(positions[a * 3 + 1] + depth) < Math.abs(positions[b * 3 + 1] - positions[c * 3 + 1]))
            indices.push(a, b, d, a, d, c);
          else indices.push(a, b, c, b, d, c);
        }
      }
    }
  }
  function mesh(name) {
    const m = new Mesh3D(createGeometry3D({ positions, colors, indices, uvs }), material);
    m.name = name;
    m.castShadow = true;
    m.pickable = false;
    if (canopy.indices.length && leafMaterial) {
      const leaves = new Mesh3D(createGeometry3D(canopy), leafMaterial);
      leaves.castShadow = quay;
      leaves.pickable = false;
      leaves.name = quay ? 'Harbour • branches and salt crust' : 'Slope • groves and grasses';
      m.addChild(leaves);
    }
    return m;
  }
  return { rand, face, band, poly, column, block, mesh, spray, grass, seabed };
}

// A broken waterline, a dark damp band and lichen on the shoulders of a crag.
// The uneven radial profile is carried up through successive rock strata.
function crag(b, x, y, z, w, h, d, stone, crown, n = 8) {
  const profile = b.poly(0, 0, 0, w, d, n, b.rand() * tau).map(([a, , c]) => {
    const k = 0.76 + 0.24 * b.rand();
    return [a * k, c * k, 0.64 + 0.33 * b.rand()];
  });
  let prev;
  const slump = (b.rand() - 0.5) * w * 0.3;
  const exposed = y < 0 && y + h * 0.5 > 0 && h > 2 && n >= 8;
  if (exposed) {
    // Corrosion cuts back the cliff at high tide. The dark band meets the
    // three-dimensional water surface instead of following the shore polygon.
    const wet = profile.map(([a, c], i) => [x + a * 0.986, 0.31 + 0.17 * sin(x + 17 * i), z + c * 0.986]);
    const bed = profile.map(([a, c]) => [x + a * 1.11, -2.7, z + c * 1.11]);
    b.band(bed, wet, stone, 0.26, 0.38);
    const lip = profile.map(([a, c], i) => [x + a * 0.944, wet[i][1] + 0.16, z + c * 0.944]);
    b.band(wet, lip, stone, 0.42, 0.54);
    prev = profile.map(([a, c], i) => [x + a * 1.007, lip[i][1] + 0.14, z + c * 1.007]);
    b.band(lip, prev, stone, 0.65, 0.58);
    for (let i = 0; i < n; i += 3) {
      const j = (i + 1) % n,
        q = wet[i],
        r = wet[j];
      const X = q[0] + (r[0] - q[0]) * 0.39,
        Z = q[2] + (r[2] - q[2]) * 0.39;
      b.grass(X, -0.2, Z, 1.58, 0.74, 6, 0x72824b);
    }
  }
  const strata = exposed
    ? [
        [0.63, 0.923, 0.85],
        [0.8, 0.72, 1],
        [0.94, 0.55, 0.91],
        [1, 0.39, 1],
      ]
    : [
        [-0.35, 1, 0.26],
        [0.16, 0.99, 0.62],
        [0.88, 0.7, 1],
        [1, 0.42, 1.05],
      ];
  for (const [f, r, k] of strata) {
    const ring = profile.map(([a, c, t], i) => {
      const irregular = exposed ? 1 + 0.053 * sin(i * 13 + x + 29 * f) : 1;
      return [x + a * r * irregular + slump * f, Math.max(exposed ? 0.99 : -100, y + f * h * t), z + c * r * irregular];
    });
    if (prev) b.band(prev, ring, f === 1 ? crown : stone, k, f === 0.16 ? 0.23 : 0.64);
    prev = ring;
  }
  b.face(prev.reverse(), crown, 1.15);
}

// Resting terns use the masonry and the sheltered ledges as perches. Size
// and pose differ from the flying flock; the wings are folded against the body.
function tern(b, x, y, z, s) {
  for (const d of [-1, 1]) b.column(x + d * 0.035, y, z, 0.012, 0.13, 0xe4a044, 0.01, 4);
  b.column(x, y + 0.09, z, 0.092, 0.16, 0xf8ebc9, 0.098, 6);
  b.column(x + s * 0.085, y + 0.205, z, 0.084, 0.115, 0xffffea, 0.056, 6);
  b.column(x + s * 0.087, y + 0.31, z, 0.073, 0.028, 0x434655, 0.051, 6);
  b.face(
    [
      [x + s * 0.129, y + 0.24, z],
      [x + s * 0.129, y + 0.294, z],
      [x + s * 0.266, y + 0.242, z],
    ],
    0xffae45,
  );
  for (const d of [-1, 1]) {
    b.face(
      [
        [x + s * 0.064, y + 0.235, z + d * 0.083],
        [x - s * 0.29, y + 0.18, z],
        [x - s * 0.018, y + 0.108, z + d * 0.107],
      ],
      0x8d99a8,
    );
    b.face(
      [
        [x - s * 0.16, y + 0.164, z],
        [x - s * 0.34, y + 0.179, z + d * 0.05],
        [x - s * 0.04, y + 0.14, z + d * 0.06],
      ],
      0x34405a,
    );
  }
}

function tree(b, x, y, z, h, port) {
  const habit = harbours[port - 4]?.[2] ?? port;
  const [, , , leaf, tip] = regions[port];
  const phase = x * 5 + z * 17,
    dx = (b.rand() - 0.5) * h * 0.3;
  const trunk = h * (habit === 1 ? 0.033 : 0.041);
  b.column(x, y - h * 0.15, z, trunk * 1.17, h * 0.66, timber, trunk * 0.72, 6, dx * 0.41);
  b.column(x + dx * 0.41, y + h * 0.505, z, trunk * 0.78, 0.31 * h, timber, trunk * 0.4, 5, dx * 0.59);
  if (habit === 1) {
    for (let i = 0; i < 11; i++) {
      const a = i * 2.39996 + phase,
        span = h * (0.35 + 0.11 * sin(i * 19));
      const bend = 0.18 + 0.22 * cos(i * 3 + phase),
        lift = 0.12 + 0.16 * sin(i * 17 + phase);
      const point = (v, s) => {
        const u = span * v,
          w = 0.105 * h * s;
        return [
          x + dx + u * cos(a) + w * sin(a),
          y + h * (0.808 + v * lift + v * (1 - v) * 0.63 - bend * v * v),
          z + u * sin(a) - w * cos(a),
        ];
      };
      for (let j = 0; j < 3; j++) {
        const l = j / 3,
          k = (j + 1) / 3;
        b.spray(
          [point(l, -1), point(k, -1), point(k, 1), point(l, 1)],
          4,
          port === 1 ? (i % 3 === 1 ? 0x92ac49 : 0x51a453) : i % 3 === 1 ? tip : leaf,
          1.06,
          l,
          k,
        );
      }
    }
    return;
  }
  if (habit === 3)
    for (let i = 0; i < 7; i++) {
      const a = (tau * i) / 7,
        u = h * 0.21 * cos(a),
        v = h * 0.21 * sin(a);
      b.column(x + u, y - h * 0.18, z + v, 0.029 * h, h * 0.62, timber, 0.015 * h, 4, -u + dx * 0.39, -v);
    }
  const fir = habit === 2,
    mango = habit === 3;
  const count = fir ? 15 : 10;
  // The smaller branchlets turn around each main limb; the texture only
  // describes the twig tips. The silhouette therefore holds up from above.
  for (let i = 0; i < count; i++) {
    const v = i / (count - 1),
      a = phase + i * 2.39996;
    const u = (mango ? 0.32 : fir ? 0.287 : 0.36) * (1 - v * (mango ? 0.54 : 0.85)) * h;
    const k = (fir ? 0.23 : 0.384) + v * (fir ? 0.59 : 0.44);
    const bx = x + dx * (k + 0.05),
      by = y + h * k,
      X = bx + u * cos(a),
      Z = z + u * sin(a);
    const rise = h * (fir ? -0.037 : 0.061 + 0.032 * sin(a));
    b.column(bx, by, z, h * (0.016 - 0.006 * v), rise, timber, h * 0.0055, 4, X - bx, Z - z);
    for (let j = 0; j < 3; j++) {
      const angle = a + (j - 1) * 0.96;
      const r = (fir ? 0.16 : 0.215) * (1 - 0.47 * v) * h;
      const cx = X - r * 0.37 * cos(a),
        cy = by + rise,
        cz = Z - r * 0.37 * sin(a);
      const ex = cx + r * 0.87 * cos(angle),
        ey = cy + r * (fir ? 0.34 : 0.89) + v * 0.083 * h,
        ez = cz + r * 0.87 * sin(angle);
      const tx = r * sin(angle),
        tz = -r * cos(angle);
      const color = fir ? (i % 3 ? 0x376b57 : 0x5f7d58) : i % 4 ? 0x498249 : 0x91a856;
      b.spray(
        [
          [cx - tx, cy, cz - tz],
          [ex - tx, ey + 0.16 * r, ez - tz],
          [ex + tx, ey - 0.16 * r, ez + tz],
          [cx + tx, cy, cz + tz],
        ],
        (mango ? 2 : 0) + ((i + j) % 2),
        color,
        0.91 + v * 0.26,
      );
    }
  }
  b.grass(x + dx, y + 0.76 * h, z, 0.31 * h, 0.29 * h, mango ? 2 : 0, mango ? tip : leaf);
}

function roof(b, x, y, z, w, d, h, p) {
  const [, , , , , tile, frame] = regions[p];
  b.block(x, y - 0.12, z, w * 0.92, 0.13, d * 0.93, frame, 0.51);
  if (p === 1) {
    // A deep projecting ridge above steep gables and a veranda.
    h *= 1.33;
    for (const side of [-1, 1]) {
      const eave = z + side * d * 0.56;
      const g = x + side * w * 0.48;
      b.face(
        [
          [g, y, eave],
          [g, y, z - side * d * 0.56],
          [g, y + h, z],
        ],
        frame,
      );
      for (const [v0, v1, c] of [
        [0, 0.24, 0x80512d],
        [0.24, 1, tile],
      ]) {
        const slope = (s, v) => [x + s * w * (0.55 - 0.05 * v), y + h * v ** 1.36, z + side * d * 0.56 * (1 - v)];
        for (let j = 0; j < 5; j++) {
          const l = -1 + 0.4 * j,
            r = l + 0.4;
          b.face([slope(l, v0), slope(l, v1), slope(r, v1), slope(r, v0)], c, 0.86 + 0.12 * (j % 2));
        }
      }
      b.block(x, y - 0.09, eave, w * 1.1, 0.16, 0.16, frame);
    }
    b.block(x, y + h - 0.03, z, w * 1.08, 0.17, 0.21, tile);
    return;
  }
  const curved = p === 0 || p === 3;
  for (const side of [-1, 1]) {
    const pt = (u, v) => [
      x + u * w * 0.5 * (1 - (curved ? v * 0.22 : 0)),
      y + h * (curved ? 0.62 * v * v + 0.38 * v + (p === 3 ? 0.13 : 0.28) * u ** 4 : v),
      z + side * d * 0.5 * (1 - v),
    ];
    for (let i = 0; i < 8; ++i) {
      const a = i / 4 - 1,
        c = a + 0.25;
      b.face([pt(a, 0), pt(a, 0.45), pt(c, 0.45), pt(c, 0)], tile, 0.8 + (i % 2) * 0.18);
      b.face([pt(a, 0.45), pt(a, 1), pt(c, 1), pt(c, 0.45)], tile, 1.2 + (i % 2) * 0.13);
      const e = pt(a, 0),
        f = pt(c, 0);
      b.face([e, f, [f[0], f[1] - 0.085, f[2]], [e[0], e[1] - 0.085, e[2]]], p === 0 ? gold : frame);
    }
    // Close both halves of the gable below the swept eave.
    for (const end of [-1, 1]) {
      const a = pt(end, 0),
        m = pt(end, 0.45),
        r = pt(end, 1);
      const low = [x + end * 0.43 * w, y - 0.08, z];
      b.face([a, m, r, low], frame, 0.47);
      b.face([a, low, [low[0], low[1], a[2]]], frame, 0.46);
    }
  }
  b.block(x, y + h - 0.05, z, w * 0.87, 0.12, 0.14, p === 2 ? tile : gold);
  if (curved)
    for (const a of [-1, 1]) {
      b.column(x + a * w * 0.38, y + h, z, 0.087, h * 0.52, gold, 0.015, 5, a * 0.21);
    }
}

// The door sits behind a projecting lintel. Keep one random draw per bay so
// changing a shutter never moves the houses on the far side of the street.
function entrance(b, x, y, z, w, h, p) {
  const [, , , , , tile, frame] = regions[p];
  b.block(x, y, z, w, h, 0.23, dark);
  for (const s of [-1, 1]) {
    b.block(x + s * 0.23 * w, y + 0.04, z + 0.13, 0.421 * w, h - 0.12, 0.03, frame, s < 0 ? 0.68 : 0.91);
    b.block(x + s * 0.23 * w, y + h * 0.57, z + 0.16, 0.31 * w, h * 0.29, 0.053, lamp, 0.78);
    b.block(x + s * 0.23 * w, y + 0.13, z + 0.16, 0.31 * w, h * 0.36, 0.05, timber);
    b.block(x + s * 0.092 * w, y + h * 0.47, z + 0.2, 0.063, 0.09, 0.05, gold);
  }
  b.block(x, y + h - 0.04, z + 0.14, w + 0.21, 0.09, 0.4, timber);
  b.block(x, y + h + 0.04, z + 0.11, w + 0.33, 0.08, 0.57, tile);
}

// Recessed timber and glass are coplanar details at harbour distance.
// The frame, sill and projecting lintel stay solid for oblique views.
function pane(b, x, y, z, w, h, c, k = 1) {
  b.face(
    [
      [x - w / 2, y, z],
      [x - w / 2, y + h, z],
      [x + w / 2, y + h, z],
      [x + w / 2, y, z],
    ],
    c,
    k,
    0.84,
  );
}
function floor(b, x, y, z, w, d, h, p, street = false) {
  const [, , , , , , frame, wall] = regions[p];
  b.block(x, y, z, w, h, d, wall, 0.86);
  b.block(x, y + h - 0.26, z, w + 0.14, 0.26, d + 0.14, frame, 0.73);
  const count = street ? 3 : Math.max(2, Math.round(w / 1.5));
  for (let i = 0; i <= count; ++i) {
    const a = x - w / 2 + (w * i) / count;
    b.block(a, y, z + d / 2, 0.135, h, 0.2, frame);
    if (i < count) {
      const u = a + w / (2 * count),
        lit = b.rand() > 0.75;
      if (street && i === Math.floor(count / 2)) {
        entrance(b, u, y, z + d / 2 + 0.04, (0.82 * w) / count, Math.min(h * 0.79, 2.35), p);
        continue;
      }
      pane(b, u, y + 0.21 * h, z + d / 2 + 0.045, (0.59 * w) / count, h * 0.54, dark);
      pane(b, u, y + 0.26 * h, z + d / 2 + 0.08, (0.47 * w) / count, h * 0.39, lamp, lit ? 1.6 : 0.18);
      pane(b, u, y + 0.23 * h, z + d / 2 + 0.112, 0.052, h * 0.49, frame);
      pane(b, u, y + 0.51 * h, z + d / 2 + 0.119, (0.5 * w) / count, 0.047, frame);
      b.block(u, y + 0.21 * h, z + d / 2 + 0.1, (0.67 * w) / count, 0.084, 0.18, frame, 0.65);
    }
  }
  for (const s of [-1, 1]) {
    const sx = x + s * w * 0.5;
    b.block(sx, y + 0.25 * h, z, 0.07, h * 0.48, d * 0.42, dark);
    // Thin lattice panes lie beyond the dark jamb, inside a single sill.
    for (const k of [-1, 1]) {
      const a = sx + 0.045 * s,
        u = z + k * d * 0.094,
        r = d * 0.079;
      b.face(
        [
          [a, y + 0.297 * h, u - r],
          [a, y + 0.676 * h, u - r],
          [a, y + 0.676 * h, u + r],
          [a, y + 0.297 * h, u + r],
        ],
        lamp,
        0.36,
        0.48,
      );
    }
    b.block(sx, y + 0.24 * h, z, 0.19, 0.073, d * 0.48, frame, 0.71);
    b.block(x + s * w * 0.5, y, z - d * 0.5, 0.14, h, 0.2, frame);
  }
}

export function buildHarbourIcon(port, material) {
  const b = builder(73 + port, material, port, true);
  addLandmark(b, port, crag);
  return b.mesh(harbours[port - 4][0]);
}

export function buildQuay(port, material, leafMaterial) {
  const b = builder(73 + port, material, port, true, leafMaterial);
  const [rock, sand, , leaf, , , frame] = regions[port];
  const piles = port === 3;
  const X = port === 1 ? 2.62 : 10;
  b.block(0, -3, piles ? -38 : -34, 90, 4.44, piles ? 26 : 34, rock);
  for (let i = 0; i < 38; i++) {
    const x = (i - 19) * 2.28;
    if (piles) {
      b.block(x, 1.36, -21, 2.23, 0.21, 8, timber);
      b.column(x, -1, -17, 0.154, 3.17, timber, 0.13);
      b.column(x, -0.1, -17, 0.085, 1.46, timber, 0.073, 4, 2.28);
      b.block(x + 1.14, 2.05, -17, 2.32, 0.086, 0.18, timber);
      if (i % 5 === 0 && (x < 0 || x > 14)) tree(b, x, -0.15, -16.62, 2.3 + b.rand() * 2.11, 3);
      continue;
    }
    b.block(x, -0.8, -17, 2.276, 2.26, 0.58, rock, 0.51);
    b.spray(
      [
        [x - 1.22, -0.14, -16.554],
        [x - 1.22, 0.73, -16.554],
        [x + 1.22, 0.73, -16.554],
        [x + 1.22, -0.14, -16.554],
      ],
      7,
      0x7d885c,
    );
    if (i % 3 && Math.abs(x - X) > 2) b.grass(x - 0.31, 1.53, -16.81, 1.04, 0.53 + 0.2 * sin(i * 88), 5, 0xacaf54);
    for (let j = 0; j < 4; j++) {
      const a = x + ((j % 2) - 0.5) * 0.44,
        y = j * 0.376 - 0.04;
      const k = 0.53 + 0.14 * j;
      b.block(a - 0.56, y, -16.71, 1.109, 0.354, 0.13, rock, k * (0.88 + b.rand() * 0.66));
      b.block(a + 0.56, y, -16.71, 1.105, 0.354, 0.13, rock, k * (0.88 + b.rand() * 0.66));
    }
    b.block(x, 1.41, -17, 2.23, 0.24, 0.84, sand);
    if (i % 3 === 0) crag(b, Math.abs(x - X) < 2 ? X + 3.5 : x, -0.46, -16.3, 1.7, 0.9 + b.rand(), 1.4, rock, sand);
    if (i % 8 === 4 || i % 8 === 5) {
      for (let j = 0; j < 4; j++) {
        const radius = 0.65 + 0.26 * sin(j * 7 + x);
        crag(
          b,
          x + j * 0.76 - 1,
          -0.32,
          -16.41 + 0.67 * sin(i + j * 0.69),
          radius,
          0.76 + 0.45 * cos(j * 1.4),
          radius * 1.3,
          rock,
          sand,
          6,
        );
      }
      b.grass(x - 1, -0.16, -15.94, 1.5, 0.91, 6, 0x819248);
      b.grass(x + 0.32, -0.16, -15.72, 1.7, 1.17, 5, 0x839345);
    }
    // Stop both handrails at the staircase, leaving the landing open.
    if (Math.abs(x - X) < 1.8) continue;
    b.column(x, 1.45, -16.85, 0.092, 0.84, timber);
    if (i % 2) b.column(x, 2.21, -16.85, 0.108, 0.094, gold, 0.082);
    if (i % 8 === 0) tern(b, x, 2.29, -16.85, i % 16 === 0 ? 1 : -1);
    const span = x < X ? Math.min(2.28, X - 1.8 - x) : 2.28;
    b.block(x + span / 2, 2.14, -16.85, span, 0.075, 0.07, timber);
    if (x > X + 1.8 && x - 2.28 < X + 1.8) b.block((x + X + 1.8) / 2, 2.14, -16.85, x - X - 1.8, 0.075, 0.07, timber);
  }
  if (port >= 4) buildForeignTown(b, port, tree, crag);
  else {
    // Keep sight lines open through the rows to the inlet and port skyline.
    for (let i = 0; i < 16; ++i) {
      const x = i * 5.25 - 40;
      const y = 2 + b.rand() * 3,
        z = -31 - b.rand() * 5;
      crag(b, x, -1, z, 10, y * 1.12 + 1.5, 9, rock, leaf);
      if (i % 4 === 0) {
        floor(b, x, y, z, 4.5, 3.8, 2.5, port);
        floor(b, x, y + 2.5, z, 3.36, 3.21, 1.91, port);
        roof(b, x, y + 4.41, z, 4.5, 4.25, 1.35, port);
      } else if (i % 4 !== 2) {
        floor(b, x, y, z, 4.5, 3.8, 2.5, port);
        roof(b, x, y + 2.5, z, 5.7, 5.16, 1.6, port);
      } else {
        tree(b, x, y, z, 3.5 + b.rand() * 4.9, port);
      }
      tree(b, x + 2.46, y, z + 2, 2 + b.rand() * 4, port);
      if ((x > 4 && x < 15) || Math.abs(x) < 3 || (port === 1 && x === -3.25)) continue;
      if ((i + port) % 6 === 2) {
        tree(b, x, 1.44, -20, 5.4, port);
        b.block(x, 1.44, -18.8, 2.89, 0.33, 1.34, sand);
        for (let j = 0; j < 5; j++) b.grass(x - 1.35 + j * 0.62, 1.73, -18.8, 1.47, 0.79 + 0.37 * sin(j * 84), 2, 0x7f9a42);
        continue;
      }
      const w = 3.81 + b.rand(),
        h = 2.31 + b.rand() * 2.17,
        u = -20.9 - b.rand() * 3;
      floor(b, x, 1.44, u, w, 4, h, port, true);
      // Timber lintel, suspended harbour lights and a faded awning face the quay.
      const front = u + 2.12,
        sill = 1.44 + 0.73 * h;
      b.block(x, 1.46, front, w + 0.1, 0.27, 0.28, timber);
      b.block(x, sill, front, w + 0.35, 0.16, 0.32, frame, 0.84);
      if (i % 3) {
        const c = port === 0 ? 0x8d311d : port === 1 ? 0xe7b250 : 0x694968;
        b.face(
          [
            [x - w * 0.39, sill, front],
            [x + w * 0.39, sill, front],
            [x + w * 0.39, sill - 0.45, front + 1.16],
            [x - w * 0.39, sill - 0.45, front + 1.16],
          ],
          c,
        );
        b.block(x, sill - 0.55, front + 1.12, w * 0.78, 0.15, 0.1, c);
      }
      for (let s = -1; s <= 1; s += 2) {
        const tx = x + s * w * 0.435;
        b.column(tx, sill - 0.52, front + 0.3, 0.021, 0.51, dark);
        b.column(tx, sill - 0.74, front + 0.3, 0.154, 0.29, port === 0 ? 0xff5219 : lamp, 0.146, 6, 0, 0, 2.3);
        b.column(tx, sill - 0.81, front + 0.3, 0.077, 0.072, gold);
      }
      if (i % 5 === 1) {
        const v = 1.44 + h;
        b.block(x, v, u, w + 0.51, 0.19, 4.72, timber);
        floor(b, x, v + 0.17, u, w * 0.94, 3.85, 1.64, port);
        roof(b, x, v + 1.81, u, w + 1.02, 4.96, 1.34, port);
      } else roof(b, x, 1.44 + h, u, w + 1.13, 5.28, 1.31, port);
      if (i % 2) tree(b, x + 2.42, 1.36, u + 1, 2.6 + b.rand() * 3, port);
    }
    buildPortTown(b, port, roof);
  }
  // The signal stair and the crane leave gaps in the repetitive seawall.
  if (!piles && port !== 2) {
    for (let i = 0; i < 10; i++) b.block(X, 0.207 * i - 0.056, -13.63 - 0.43 * i, 3.52 - i * 0.082, 0.27, 0.52, sand);
    for (const s of [-1, 1]) {
      b.block(X + s * 1.8, 1.45, -16.85, 0.22, 0.84, 0.22, rock);
      b.block(X + s * 1.8, 2.29, -16.85, 0.28, 0.1, 0.28, sand);
    }
  }
  for (const x of [-16, -6, 17]) {
    for (let i = 0; i < 21; ++i) {
      const z = -17.1 + i * 0.42;
      b.block(x, 0.69, z, 2.58, 0.18, 0.406, timber, 0.8 + 0.66 * b.rand());
      if (i % 5 === 0)
        for (const s of [-1, 1]) {
          b.column(x + s * 1.18, -0.47, z, 0.13, 1.97, timber, 0.13, 6);
          b.column(x + s * 1.18, 1.3, z, 0.14, 0.089, 0xe3b476, 0.14, 6);
        }
    }
    for (let i = 0; i < 5; i++) {
      const u = x - 1 + b.rand() * 1.6,
        z = -16 + b.rand() * 3;
      b.block(u, 0.87, z, 0.72, 0.68, 0.74, 0xb97845);
      b.block(u, 1.09, z, 0.75, 0.075, 0.76, timber);
    }
    if (x !== 17) {
      tern(b, x - 1.18, 1.5, -8.7, 1);
      tern(b, x - 0.46, 0.86, -9.47, -1);
    }
    if (x === -6) {
      b.column(x - 0.34, 0.65, -10.85, 0.143, 4.56, timber, 0.102);
      b.column(x - 0.34, 1.98, -10.85, 0.089, 2.31, timber, 0.088, 6, 2.55);
      b.block(x + 0.75, 4.23, -10.85, 3.5, 0.17, 0.17, timber);
      b.column(x + 2.28, 2.36, -10.85, 0.028, 1.9, dark);
      b.column(x + 2.28, 1.61, -10.85, 0.42, 0.8, timber, 0.42, 9);
      for (const y of [1.76, 2.24]) b.column(x + 2.28, y, -10.85, 0.43, 0.076, dark, 0.43, 9);
    }
    b.column(x + 1.15, 0.6, -10, 0.063, 4.35, timber);
    b.face(
      [
        [x + 1.15, 4.92, -10],
        [x + 2.86, 4.68, -10.24],
        [x + 2.7, 4.03, -10.2],
        [x + 1.15, 4.16, -10],
      ],
      port === 3 ? 0xc25858 : frame,
    );
  }
  return b.mesh(
    ['Quanzhou • twin towers', 'Melaka • harbour gate', 'Nagasaki • copper quay', 'Hội An • covered bridge'][port] ??
      harbours[port - 4][0],
  );
}

// Sea stacks and a keystone span. The arch stands on the shore, outside the
// channel so the decorative span cannot trap a player or a pursuing ship.
function arch(b, p, x, z) {
  const [rock, weather, , leaf] = regions[p];
  let prev;
  for (let i = 0; i <= 19; i++) {
    const a = (i * Math.PI) / 19;
    const ring = [];
    for (let j = 0; j < 11; j++) {
      const u = (j * tau) / 11,
        r = 2.1 + 1.47 * b.rand() + 1.71 * Math.abs(cos(a));
      const windward = x + sin(u) * r;
      const y = (13 + cos(u) * r) * sin(a) - 1.43 + 0.68 * cos(a * 3.57);
      const v = z + cos(a) * (12 + cos(u) * r) + sin(a * 3.1);
      ring.push([windward, y, v]);
    }
    if (prev) b.band(prev, ring, rock, 0.63 + 0.68 * b.rand(), 0.67);
    prev = ring;
  }
  for (let i = 0; i < 10; i++) {
    const u = i / 9,
      reach = 0.55 + 0.45 * cos(i * 39);
    const y = 11.2 - 4.6 * (u * 2 - 1) ** 2;
    crag(b, x, y, z + 26 * u - 13, 3.3 + reach * 1.4, 4.3 + reach * 3.5, 3.6, rock, p === 2 ? weather : leaf);
    const base = y + 2.34 + reach * 1.98,
      v = z + 26 * u - 13;
    for (let j = 0; j < 4; j++) {
      const u = x + 1.41 + 0.54 * sin(i * 4 + j);
      b.grass(
        u,
        base - 0.89 + 0.36 * cos(j * 8),
        v + j * 0.71 - 1,
        3.52,
        1.79 + 0.66 * sin(i + j * 17),
        j % 2 ? 2 : 3,
        0x789b45,
      );
    }
    if (i % 3 === 2) tree(b, x, base, v, 2.8 + reach * 2, p);
  }
  for (const at of [-13, 13]) {
    for (let j = 0; j < 10; ++j) {
      const v = z + at + (j - 5) * 0.84;
      const X = x + 4.72 + 0.48 * cos(j * 2.93);
      b.grass(X, 0.06, v, 1.74, 1.45 + 0.68 * sin(j * 7), 5, 0x849f62);
    }
    for (let i = 0; i < 7; i++) {
      const u = (tau * i) / 7;
      crag(b, x + 3.5 * cos(u), -1, z + at + 4.5 * sin(u), 3.3, 2 + b.rand() * 6, 4, rock, weather);
    }
  }
}

// A single survey site on the port shore. Keep the solid shapes clear of
// the channel even with the broadest vessel turned across the current.
function landmark(b, p, x, z) {
  const [rock, sand, , leaf, , tile, frame, wall] = regions[p];
  if (p === 2) {
    arch(b, p, x, z);
    for (const u of [-12, 12]) {
      crag(b, x, -1, z + u, 6, 9, 6, rock, sand);
      tree(b, x, 7, z + u, 5, p);
    }
    return;
  }
  if (p === 0) {
    // Both lanterns belong to one lighthouse. The stepped galleries make
    // their separate heights readable even when viewed along the coast.
    crag(b, x, -2, z, 8.3, 8.3, 15, rock, leaf, 13);
    for (let i = 0; i < 9; i++) {
      const u = z + i * 3.17 - 13,
        h = 3 + b.rand() * 4;
      crag(b, x + 1.2, -1, u, 4.5, h, 4.7, rock, sand);
      if (i === 1 || i === 7) tree(b, x + 1, h * 0.55 - 1, u, 5, p);
    }
    b.block(x, 0.1, z, 5.6, 5.53, 10.4, rock);
    for (const s of [-1, 1]) {
      const u = z + s * 2.56,
        h = s > 0 ? 4.12 : 7.61;
      b.column(x, 5.62, u, 2.15, h, wall, 1.4, 8);
      for (let j = 0; j < (s > 0 ? 1 : 2); j++) {
        const y = 6.14 + j * 3.5,
          r = 2.17 - ((y - 5.62) * 0.75) / h;
        b.column(x, y, u, r, 0.33, tile, r - 0.04, 8);
        b.block(x + r - 0.28, y + 0.73, u, 0.31, 1.21, 0.71, timber);
        b.block(x + r - 0.101, y + 0.84, u, 0.081, 0.97, 0.46, lamp, 0.69);
      }
      b.column(x, 5.48 + h, u, 2.11, 0.4, frame, 2.14, 8);
      b.column(x, 5.86 + h, u, 1.38, 1.87, s > 0 ? 0xff2717 : 0xffebaa, 1.38, 8, 0, 0, 3);
      for (let j = 0; j < 8; j++)
        b.column(x + 1.4 * cos((j * tau) / 8), 5.86 + h, u + 1.4 * sin((j * tau) / 8), 0.106, 1.9, frame);
      roof(b, x, 7.71 + h, u, 4.55, 4.55, 1.33, p);
      b.column(x, 9 + h, u, 0.123, 1.03, tile, 0.034);
    }
    return;
  }
  // A low crescent of pale sand in the bay. The delta splits into two
  // banks with an open strip of water between the stands of stilt roots.
  for (let i = -5; i <= 5; i++) {
    if (p === 3 && Math.abs(i) < 2) continue;
    const u = z + i * 3.12,
      a = x - 4 + i * i * 0.16,
      h = p === 1 ? 1.08 + 0.51 * cos(i) : 0.4;
    crag(b, a, -1.5, u, 6.95, h + 1.5, 5.33, rock, sand, 9);
    if (p === 1) {
      if (i % 2 === 0) tree(b, a + 2 * sin(i), h * 0.39, u + sin(i * 7), 5.4 + 5 * b.rand(), p);
      for (let j = 0; j < 4; j++) {
        const v = a + 4.32 + b.rand() * 1.82,
          w = u + j * 0.81;
        crag(b, v, -1.54, w, 1.51, 1.36 + 0.21 * b.rand(), 1.15, sand, j % 2 ? 0xf27e65 : 0xe6b568, 6);
        if (sin(w * 7) > 0.37) b.grass(v + 0.84, -0.44, w, 1.25, 0.73 + 0.39 * cos(v * 9), 6, 0x51744b);
      }
    } else {
      tree(b, a, 0.03, u, 6 + 4 * b.rand(), p);
      tree(b, a + 4.3, -0.22, u + 1, 3.2 + 3 * b.rand(), p);
    }
  }
}

// Continuous folded ridges. Elevations sampled from one field at different
// scales break up the horizon without shipping a separate mountain model.
function mountains(b, p, side) {
  const noise = noiseField(),
    [, , ridge, leaf] = regions[p];
  let prev;
  const n = 134;
  const extent = side === 0 ? 300 : 396;
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      along = extent * (u - 0.5),
      q = side * 7 + p * 3;
    const elevation =
      5 + noise(u * 6.5, 11 + q) * 16 + noise(u * 25, 32 + q) * 7 + noise(u * 53, 13 + q) * 3.9 + noise(u * 98, q) * 1.8;
    const row = [];
    for (let j = 0; j < 5; j++) {
      const range = [0, 0.27, 0.66, 0.91, 1][j];
      const h = range * ((harbours[p - 4]?.[1] ?? 1) * elevation + (noise(u * 21, q + j) - 0.5) * 5) - 1.3;
      const d = 74 + range * 51 + noise(u * 19, q + j) * 7;
      row.push(side ? [side * d, h, along - 92] : [along, h, -143 - d]);
    }
    if (prev)
      for (let j = 0; j < 4; j++) {
        const tint = j === 3 && p === 2 ? 0xa7b5b8 : j === 1 && p !== 2 ? leaf : ridge;
        b.face([prev[j], prev[j + 1], row[j + 1], row[j]], tint, 0.84 + b.rand() * 0.39, 0.69);
      }
    prev = row;
  }
}

export function buildCoasts(port, material, leafMaterial) {
  const b = builder(771 + port, material, port, false, leafMaterial);
  const [rock, sand, , leaf, tip] = regions[port];
  // Sample spread, scour and slope at the original 25 stations per coast,
  // before that coast's ridges, so the seeded islands keep their silhouettes.
  const dry = port === 8 || port === 9 || port === 23;
  const profiles = [];
  for (const s of [-1, 1]) {
    profiles.push(Array.from({ length: 25 }, () => [b.rand(), b.rand(), b.rand()]));
    mountains(b, port, s);
    for (let i = 0; i < 13; ++i) {
      const z = 40 - i * 21;
      if (s === -1 && Math.abs(z + 75) < 21) continue;
      if (i % 4 === 2) continue;
      const h = (4 + b.rand() * 11) * (harbours[port - 4]?.[1] ?? 1);
      const base = 41 + b.rand() * 9;
      crag(b, s * (base + 18), -2, z, 18, h, 24, rock, leaf, 17);
      crag(b, s * (base + 26), -2, z - 4, 22, h * 1.28, 22, rock, leaf, 14);
      // Outcrops and thickets along the crest interrupt the wide rock face.
      for (let i = 0; i < 9; i++) {
        const u = z + (i - 4) * 3.47;
        const v = s * (base + 18 + sin(i * 16 + z) * 3);
        const summit = h * (0.71 + 0.22 * cos(u * 0.42));
        crag(b, v, summit - 2.4, u, 3.4 + h * 0.11, 3 + h * 0.18, 5.2, rock, leaf, 6);
        if (!dry) b.grass(v, summit - 0.64, u, 8.26, 2 + sin(u) * 0.83, 2, port >= 4 ? tip : 0x759849);
      }
      for (let j = 0; j < 7; j++) {
        const w = 2 + b.rand() * 5,
          x = s * (base + w + b.rand() * 9),
          u = z + 24 * b.rand() - 12;
        const rise = 1.3 + b.rand() * 4;
        if (port === 2) {
          for (let k = 0; k < 4; k++) {
            const v = (k * tau) / 4;
            const r = k === 0 ? 1 : 0.46 + 0.47 * b.rand();
            b.column(x + cos(v) * w * 0.33, -1, u + sin(v) * w * 0.3, w * 0.32, rise * 2.66 * r, rock, w * 0.285, 6);
          }
        } else crag(b, x, -0.64, u, w, rise, w, rock, sand);
        if (j % 2 && !dry)
          tree(
            b,
            x + (port === 2 ? 0.33 * w : 0),
            port === 2 ? rise * 2.66 - 1 : rise * 0.55 - 0.7,
            u,
            3 + b.rand() * 5,
            port,
          );
        if (port !== 2)
          for (let c = -1; c <= 1; c++) {
            const X = x - s * w * 0.48,
              Z = u + c * 0.47 * w;
            crag(b, X, 0.27 * rise - 0.7, Z, w * 0.46, rise * 0.57, w * 0.39, leaf, tip, 5);
          }
        if (!dry) b.grass(x - s * w * 0.58, 0.35 * rise - 0.78, u, 3.3, 1.24 + 0.5 * sin(x * 7), 5, 0x9baf4f);
        if (port === 1 || port === 3)
          crag(b, s * (31 + 8 * b.rand()), -2.6, u, 2, 1.42, 2, sand, port === 1 ? 0xe78060 : tip, 6);
      }
    }
  }
  if (port < 4) landmark(b, port, -47, -76);
  else foreignHeadland(b, port, tree, crag);
  mountains(b, port, 0);
  b.seabed(profiles);
  return b.mesh('Sailing lane • shore, reefs and arch');
}
