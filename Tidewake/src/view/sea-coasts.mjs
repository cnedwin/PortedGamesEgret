// Batch masonry and roofs separately from foliage. Reuse both materials
// across ports, rebuilding only the current waterfront and sailing lane.
import { createGeometry3D, linearColor3D, Mesh3D } from '@egret/engine/world3d';

import { islets } from './islets.mjs';
import { craft, inset, arcadeBeam } from './quay-craft.mjs';
import { quayRows } from './sea-pigments.mjs';
import { buildInland } from './city-depth.mjs';
import { buildPortTown } from './port-towns.mjs';
import { addLandmark, buildForeignTown, foreignHeadland, foreignRegions, harbours } from './world-harbours.mjs';
import { noiseField } from './sea-sky.mjs';
import { coastalRock } from './coastal-nature.mjs';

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

// A port produces tens of thousands of vertices, but a survey icon
// needs only a few hundred. Keep compact typed streams and grow only
// the ones used. No scratch storage is held after creating the mesh.
class CoastBatch {
  vertices = 0;
  count = 0;

  constructor(capacity) {
    // Lot rotation and the seabed diagonal test both read positions
    // back before the engine packs them. Keep double precision until then.
    this.positions = new Float64Array(capacity * 3);
    this.colors = new Float32Array(capacity * 3);
    this.uvs = new Float32Array(capacity * 2);
    this.indices = new Uint32Array(capacity * 2);
  }

  vertex(x, y, z, u, v, r, g, b) {
    const i = this.vertices++;
    if (i * 3 === this.positions.length) {
      this.positions = grow(this.positions);
      this.colors = grow(this.colors);
      this.uvs = grow(this.uvs);
    }
    this.positions[i * 3] = x;
    this.positions[i * 3 + 1] = y;
    this.positions[i * 3 + 2] = z;
    this.colors[i * 3] = r;
    this.colors[i * 3 + 1] = g;
    this.colors[i * 3 + 2] = b;
    this.uvs[i * 2] = u;
    this.uvs[i * 2 + 1] = v;
    return i;
  }

  triangle(a, b, c) {
    const i = this.count;
    if (i + 3 > this.indices.length) this.indices = grow(this.indices);
    this.indices[i] = a;
    this.indices[i + 1] = b;
    this.indices[i + 2] = c;
    this.count += 3;
  }

  geometry() {
    return createGeometry3D({
      positions: this.positions.subarray(0, this.vertices * 3),
      colors: this.colors.subarray(0, this.vertices * 3),
      uvs: this.uvs.subarray(0, this.vertices * 2),
      indices: this.indices.subarray(0, this.count),
    });
  }
}

function grow(source) {
  const target = new source.constructor(source.length * 2);
  target.set(source);
  return target;
}

function builder(seed, material, port, quay, leafMaterial, rows = quayRows, capacity = quay ? 8192 : 147456) {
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
  // Hints for the icon/islet, harbour and full sailing lane. These
  // only avoid growth copies and never restrict the finished geometry.
  const solid = new CoastBatch(capacity);
  const canopy = new CoastBatch(Math.ceil(capacity / 8));
  function spray(points, id, pigment, light = 1, start = 0, end = 1) {
    const offset = canopy.vertices;
    if (!pigments.has(pigment)) pigments.set(pigment, linearColor3D(pigment));
    const rgb = pigments.get(pigment);
    for (let i = 0; i < 4; i++) {
      const p = points[i];
      const high = i === 1 || i === 2,
        f = light * (high ? 1.19 : 0.64);
      canopy.vertex(
        p[0],
        p[1],
        p[2],
        ((id % 4) + (i < 2 ? 0.012 : 0.988)) * 0.25,
        ((id >> 2) + 0.012 + 0.976 * (high ? end : start)) * 0.5,
        rgb[0] * f,
        rgb[1] * f,
        rgb[2] * f,
      );
    }
    canopy.triangle(offset, offset + 1, offset + 2);
    canopy.triangle(offset, offset + 2, offset + 3);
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
  function face(points, shade, light = 1, bottom = 1, cell = cells.get(shade) ?? 0) {
    if (!pigments.has(shade)) pigments.set(shade, linearColor3D(shade));
    const c = pigments.get(shade),
      start = solid.vertices;
    const across =
      cell === 2 &&
      Math.abs(points[0][1] - points[1][1]) <
        Math.abs(points[2][0] - points[1][0]) + Math.abs(points[2][2] - points[1][2]);
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const k = light * (i === 0 || i === 3 ? bottom : 1);
      let u, v;
      if (quay) {
        const a = i >= 2 ? 0.954 : 0.046,
          // Keep ceramic ridges continuous across the break in the slope.
          b = i === 0 || i === 3 ? (cell === craft.slate ? 0.76 : 0.954) : 0.046;
        u = ((cell % 4) + (across ? b : a)) * 0.25;
        v = ((cell >> 2) + (across ? a : b)) / rows;
      } else {
        u = (p[0] - 0.56 * p[2]) * 0.111;
        v = (p[1] + 0.27 * p[2]) * 0.146;
      }
      solid.vertex(p[0], p[1], p[2], u, v, k * c[0], k * c[1], k * c[2]);
      if (i >= 2) solid.triangle(start, start + i - 1, start + i);
    }
  }
  const quad = [null, null, null, null];
  function band(lo, hi, shade, light = 1, bottom = 1) {
    for (let i = 0; i < lo.length; i++) {
      const j = (i + 1) % lo.length;
      quad[0] = lo[i];
      quad[1] = hi[i];
      quad[2] = hi[j];
      quad[3] = lo[j];
      face(quad, shade, light, bottom);
    }
  }
  const poly = (x, y, z, rx, rz, n = 7, turn = 0) =>
    Array.from({ length: n }, (_, i) => [x + cos(turn + (tau * i) / n) * rx, y, z + sin(turn + (tau * i) / n) * rz]);
  // Extrusions are written to the batch immediately, so repeated
  // blocks and columns can share the same pair of working rings.
  function rings(profile) {
    const ring = () => profile.map(() => [0, 0, 0]);
    const hi = ring();
    return { profile, lo: ring(), hi, lid: hi.slice().reverse() };
  }
  const box = rings(unitBox);
  const circles = new Map();
  function column(x, y, z, r, h, c, top = r, n = 7, rx = 0, rz = 0, k = 1) {
    if (!circles.has(n)) circles.set(n, rings(poly(0, 0, 0, 1, 1, n)));
    const { profile, lo, hi, lid } = circles.get(n);
    for (let i = 0; i < profile.length; i++) {
      const p = profile[i],
        a = lo[i],
        b = hi[i];
      a[0] = x + p[0] * r;
      a[1] = y;
      a[2] = z + p[2] * r;
      b[0] = x + rx + p[0] * top;
      b[1] = y + h;
      b[2] = z + rz + p[2] * top;
    }
    band(lo, hi, c, k, 0.65);
    if (top > 0.01) face(lid, c, k);
  }
  function block(x, y, z, w, h, d, c, k = 1) {
    const { lo, hi, lid } = box;
    for (let i = 0; i < 4; i++) {
      const p = unitBox[i],
        a = lo[i],
        b = hi[i];
      a[0] = b[0] = x + (p[0] * w) / 2;
      a[1] = y;
      b[1] = y + h;
      a[2] = b[2] = z + (p[1] * d) / 2;
    }
    band(lo, hi, c, k, 0.79);
    face(lid, c, k);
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
    const tint = [0, 0, 0];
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
        for (let k = 0; k < 3; k++) {
          const patch = mix(mix(shells[k], meadow[k], grass), ledge[k], ridge);
          tint[k] = light * mix(deep[k], patch, clear);
        }
        const d = solid.vertex(x, -depth, z, (x - 0.37 * z) * 0.126, (z + 0.37 * x) * 0.126, tint[0], tint[1], tint[2]);
        if (row && col > -32) {
          // Choose the gentler diagonal to keep thin ridges continuous.
          const positions = solid.positions,
            c = d - 1,
            b = d - stride,
            a = b - 1;
          if (Math.abs(positions[a * 3 + 1] + depth) < Math.abs(positions[b * 3 + 1] - positions[c * 3 + 1])) {
            solid.triangle(a, b, d);
            solid.triangle(a, d, c);
          } else {
            solid.triangle(a, b, c);
            solid.triangle(b, d, c);
          }
        }
      }
    }
  }
  // Rotate a whole house, including its gallery and trim, as one lot.
  // Do this once while building the batch, without extra scene nodes.
  function lot(x, z, angle, build) {
    const start = solid.vertices * 3;
    build();
    const positions = solid.positions;
    const u = cos(angle),
      v = sin(angle);
    for (let i = start; i < solid.vertices * 3; i += 3) {
      const dx = positions[i] - x,
        dz = positions[i + 2] - z;
      positions[i] = x + dx * u - dz * v;
      positions[i + 2] = z + dx * v + dz * u;
    }
  }
  function mesh(name) {
    const m = new Mesh3D(solid.geometry(), material);
    m.name = name;
    m.castShadow = true;
    m.pickable = false;
    if (canopy.count && leafMaterial) {
      const leaves = new Mesh3D(canopy.geometry(), leafMaterial);
      leaves.castShadow = quay;
      leaves.pickable = false;
      leaves.name = quay ? 'Harbour • branches and salt crust' : 'Slope • groves and grasses';
      m.addChild(leaves);
    }
    return m;
  }
  const foreshore = quay ? null : {
    point([x, y, z], tone, k) {
      if (!pigments.has(tone)) pigments.set(tone, linearColor3D(tone));
      const rgb = pigments.get(tone);
      return solid.vertex(x, y, z, (x - 0.56 * z) * 0.111, (y + 0.27 * z) * 0.146,
        k * rgb[0], k * rgb[1], k * rgb[2]);
    },
    triangle: (a, b, c) => solid.triangle(a, b, c),
  };
  return { rand, lot, face, band, poly, column, block, mesh, spray, grass, seabed, foreshore };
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
  // Keep consuming the original shoreline profile so later buildings and
  // trees retain their positions. Only the short seaward rubble is replaced.
  if (n === 5 && b.foreshore) {
    coastalRock(b.foreshore, z % 3 < -1 ? 'sandstone' : 'granite', x, y - h * 0.35, z,
      w, h * 1.25, stone, slump * 9, Math.min(1, d / w));
    return;
  }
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
          w = 0.105 * h * s * (0.54 + 0.54 * sin(Math.PI * v));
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
    const wind = sin(phase * 0.57 + i * 3.17);
    const u = (mango ? 0.32 : fir ? 0.287 : 0.36) * (1 - v * (mango ? 0.54 : 0.85)) * h * (0.91 + 0.16 * wind);
    const k = (fir ? 0.23 : 0.384) + v * (fir ? 0.59 : 0.44);
    const bx = x + dx * (k + 0.05),
      by = y + h * k,
      X = bx + u * cos(a),
      Z = z + u * sin(a);
    const rise = h * (fir ? -0.037 + 0.027 * wind : 0.061 + 0.032 * sin(a));
    b.column(bx, by, z, h * (0.016 - 0.006 * v), rise, timber, h * 0.0055, 4, X - bx, Z - z);
    for (let j = 0; j < 3; j++) {
      const angle = a + (j - 1) * 0.96;
      const r = (fir ? 0.16 : 0.215) * (1 - 0.47 * v) * h * (0.91 + 0.15 * cos(phase + i + 2.8 * j));
      const cx = X - r * 0.37 * cos(a),
        cy = by + rise,
        cz = Z - r * 0.37 * sin(a);
      const ex = cx + r * 0.87 * cos(angle),
        ey = cy + r * (fir ? 0.34 : 0.89) + v * 0.083 * h,
        ez = cz + r * 0.87 * sin(angle);
      const tx = r * sin(angle),
        tz = -r * cos(angle);
      const color = fir ? (i % 3 ? 0x376b57 : 0x5f7d58) : (i + j) % 4 ? leaf : tip;
      b.spray(
        [
          [cx - tx, cy, cz - tz],
          [ex - tx, ey + 0.16 * r, ez - tz],
          [ex + tx, ey - 0.16 * r, ez + tz],
          [cx + tx, cy, cz + tz],
        ],
        (mango ? 2 : 0) + ((i + j) % 2),
        color,
        0.89 + v * 0.37 + 0.12 * wind,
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
          b.face(
            [slope(l, v0), slope(l, v1), slope(r, v1), slope(r, v0)],
            b.town ? 0xe7b39e : c,
            0.77 + 0.085 * (j % 2),
            0.84,
            b.town ? craft.terracotta : undefined,
          );
        }
      }
      b.block(x, y - 0.09, eave, w * 1.1, 0.16, 0.16, frame);
    }
    b.block(x, y + h - 0.03, z, w * 1.08, 0.17, 0.21, tile);
    return;
  }
  const glazed = b.town && p !== 3;
  const ceramic = p === 2 ? 0x8595af : 0x698ca5;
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
      b.face(
        [pt(a, 0), pt(a, 0.45), pt(c, 0.45), pt(c, 0)],
        glazed ? ceramic : tile,
        0.86 + (i % 2) * 0.08,
        0.84,
        glazed ? craft.slate : undefined,
      );
      b.face(
        [pt(a, 0.45), pt(a, 1), pt(c, 1), pt(c, 0.45)],
        glazed ? ceramic : tile,
        1.2 + (i % 2) * 0.1,
        1,
        glazed ? craft.slate : undefined,
      );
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
  if (b.town) {
    inset(b, x, y + 0.04, z + 0.13, w * 0.94, h - 0.1, p === 0 ? craft.lion : craft.oak, p === 0 ? 1.25 : 0.57);
    for (const s of [-1, 1]) b.block(x + s * w * 0.49, y, z + 0.13, 0.09, h, 0.16, frame);
    b.block(x, y, z + 0.24, w + 0.24, 0.093, 0.41, 0xada393);
  } else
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
  const quayShop = street && (p === 1 || p === 3 || (p === 0 && (x === 0.62 || x === 17 || x === -5 || x === 24)));
  if (b.town && p === 0 && (street || y > 6)) arcadeBeam(b, x, y + h, z + d / 2, w, count, frame);
  if (b.town && street) inset(b, x, y + 0.014, z + d / 2 + 0.012, w, 0.36, craft.oak, 0.42);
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
      if (b.town) {
        const bay = w / count,
          front = z + d / 2;
        const shop = p === 1 ? craft.spice : x < 1 ? craft.silk : craft.porcelain;
        if (quayShop && i === (x < 1 ? 0 : 2)) {
          inset(b, u, y + 0.13, front + 0.026, 0.91 * bay, h - 0.56, shop, 1.53);
          b.block(u, y + 0.08, front + 0.13, bay - 0.09, 0.16, 0.36, timber);
          if (p === 0) {
            // Merchandise comes forward of the recessed counter so that a
            // camera pan reveals the side of a silk bolt or a porcelain jar.
            b.block(u, y + 0.2, front + 0.2, bay * 0.86, 0.45, 0.37, frame, 0.76);
            b.block(u, y + 0.64, front + 0.2, bay * 0.92, 0.064, 0.46, timber);
            for (const s of [-1, 0, 1]) {
              const pos = u + s * 0.37;
              if (shop === craft.silk) {
                b.block(
                  pos,
                  y + 0.71,
                  front + 0.26,
                  0.325,
                  0.55 + 0.084 * s,
                  0.23,
                  [0x1b6f74, 0xe7ba6d, 0xa72a1a][s + 1],
                );
                b.block(pos, y + 0.84, front + 0.26, 0.34, 0.046, 0.241, gold);
              } else {
                b.column(pos, y + 0.71, front + 0.24, 0.089, 0.22, 0xe4e3dc, 0.164, 7);
                b.column(pos, y + 0.93, front + 0.24, 0.164, 0.14, 0x8eb6ce, 0.069, 7);
                b.column(pos, y + 1.07, front + 0.24, 0.068, 0.076, 0xe4e3dc, 0.083, 7);
              }
            }
          }
        } else {
          inset(
            b,
            u,
            y + 0.185 * h,
            front + 0.031,
            0.72 * bay,
            h * 0.58,
            p === 1 ? craft.shutter : lit ? craft.paper : craft.screen,
            lit ? 1.02 : 1.32,
          );
          b.block(u, y + 0.165 * h, front + 0.09, 0.8 * bay, 0.077, 0.22, timber);
          b.block(u, y + 0.76 * h, front + 0.075, 0.79 * bay, 0.061, 0.19, frame);
        }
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
        b.town ? 0xffeed8 : lamp,
        b.town ? 0.95 : 0.36,
        0.69,
        b.town ? craft.screen : undefined,
      );
    }
    b.block(sx, y + 0.24 * h, z, 0.19, 0.073, d * 0.48, frame, 0.71);
    b.block(x + s * w * 0.5, y, z - d * 0.5, 0.14, h, 0.2, frame);
  }
}

export function buildHarbourIcon(port, material) {
  const b = builder(73 + port, material, port, true, null, 2);
  addLandmark(b, port, crag);
  return b.mesh(harbours[port - 4][0]);
}

export function buildIslet(kind, port, material, leafMaterial) {
  const b = builder(571 + port * 4 + kind, material, port, true, leafMaterial);
  const name = islets[kind](b, port, { tree, crag, tern, roof, palette: regions[port] });
  return b.mesh(name);
}

export function buildQuay(port, material, leafMaterial) {
  const b = builder(73 + port, material, port, true, leafMaterial, quayRows, 65536);
  b.town = true;
  b.port = port;
  if (port >= 4) {
    buildForeignTown(b, port, tree, crag);
  } else {
    buildPortTown(b, port, { roof, floor, tree, crag, tern, palette: regions[port] });
  }
  buildInland(b, port, regions[port]);
  if (port >= 4) return b.mesh(harbours[port - 4][0]);
  return b.mesh(
    ['Quanzhou • twin towers', 'Melaka • harbour gate', 'Nagasaki • copper quay', 'Hội An • covered bridge'][port],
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
      5 +
      noise(u * 6.5, 11 + q) * 16 +
      noise(u * 25, 32 + q) * 7 +
      noise(u * 53, 13 + q) * 3.9 +
      noise(u * 98, q) * 1.8;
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

// A briefing may stop between outcrops. Both paths consume the same
// seeded stream in the same order, including an immediate departure.
export function finishCoasts(parts) {
  for (;;) {
    const part = parts.next();
    if (part.done) return part.value;
  }
}

export function buildCoasts(port, material, leafMaterial) {
  return finishCoasts(coastSections(port, material, leafMaterial));
}

export function* coastSections(port, material, leafMaterial) {
  const b = builder(771 + port, material, port, false, leafMaterial);
  const [rock, sand, , leaf, tip] = regions[port];
  // Sample spread, scour and slope at the original 25 stations per coast,
  // before that coast's ridges, so the seeded islands keep their silhouettes.
  const dry = port === 8 || port === 9 || port === 23;
  const profiles = [];
  for (const s of [-1, 1]) {
    profiles.push(Array.from({ length: 25 }, () => [b.rand(), b.rand(), b.rand()]));
    mountains(b, port, s);
    yield;
    for (let i = 0; i < 13; ++i) {
      const z = 40 - i * 21;
      if (s === -1 && Math.abs(z + 75) < 21) continue;
      if (i % 4 === 2) continue;
      yield;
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
            crag(b, X, 0.27 * rise - 0.7, Z, w * 0.46, rise * 0.57, w * 0.39, c ? rock : sand, tip, 5);
          }
        if (!dry) b.grass(x - s * w * 0.58, 0.35 * rise - 0.78, u, 3.3, 1.24 + 0.5 * sin(x * 7), 5, 0x9baf4f);
        if (port === 1 || port === 3)
          crag(b, s * (31 + 8 * b.rand()), -2.6, u, 2, 1.42, 2, sand, port === 1 ? 0xe78060 : tip, 6);
      }
    }
  }
  yield;
  if (port < 4) landmark(b, port, -47, -76);
  else foreignHeadland(b, port, tree, crag);
  mountains(b, port, 0);
  yield;
  b.seabed(profiles);
  yield;
  return b.mesh('Sailing lane • shore, reefs and arch');
}
