// Port silhouettes compress different periods into the game's harbour view.
// The Kaiyuan towers, Melaka gates, Dejima frontage and Hội An bridge
// inform the shapes. None of the four sites is a measured reconstruction.
// All pieces go into the existing static quay batch, never a new draw.
import { craft, inset, arcadeBeam } from './quay-craft.mjs';

const { sin, cos, PI } = Math,
  tau = PI * 2;
const timber = 0x613a29,
  charcoal = 0x2c2628,
  brass = 0xf3ad43;
const both = [-1, 1];

// Painted panels, narrow timbering and small groups of figures need only
// front faces. Edge-on shapes use the existing solid primitives instead.
function panel(b, x, y, z, w, h, c, light = 1) {
  b.face(
    [
      [x - w / 2, y, z],
      [x - w / 2, y + h, z],
      [x + w / 2, y + h, z],
      [x + w / 2, y, z],
    ],
    c,
    light,
    0.84,
  );
}

function pagoda(b, x, z, base, scale) {
  const stone = 0xaaa492,
    granite = 0x626a72;
  const level = (y, r) => b.poly(x, base + y * scale, z, r * scale, r * scale, 8, PI / 8);
  const skirt = (y, h, r, s, c, k = 1) => b.band(level(y, r), level(y + h, s), c, k, 0.73);
  skirt(0, 1.03, 2.38, 2.03, granite);
  for (let i = 0; i < 5; i++) {
    const y = 1 + i * 1.91,
      r = 1.62 - 0.134 * i;
    const low = level(y, r),
      high = level(y + 1.48, r * 0.969);
    for (let j = 0; j < 8; j++) {
      const next = (j + 1) % 8;
      b.face([low[j], high[j], high[next], low[next]], 0xb5bdcb, 0.89, 0.69, craft.limestone);
    }
    skirt(y, 0.156, r + 0.3, r + 0.3, granite, 1.43);
    skirt(y + 0.16, 0.12, r + 0.23, r + 0.21, stone);
    for (let j = -1; j <= 1; j++) {
      const a = (j * PI) / 4;
      const corner = (off, dy) => [
        x + scale * (sin(a) * r * 0.96 + cos(a) * off),
        base + scale * (y + dy),
        z + scale * (cos(a) * r * 0.96 - sin(a) * off),
      ];
      const w = 0.175 - 0.012 * i;
      b.face([corner(-w, 0.29), corner(-w, 1.13), corner(w, 1.13), corner(w, 0.29)], charcoal);
      for (const t of both)
        b.face(
          [
            corner(t * 0.266 * r, 0.24),
            corner(t * 0.266 * r, 1.34),
            corner(t * 0.334 * r, 1.34),
            corner(t * 0.334 * r, 0.24),
          ],
          granite,
          1.31,
        );
    }
    skirt(y + 1.21, 0.115, r + 0.02, r + 0.36, granite);
    skirt(y + 1.325, 0.098, r + 0.55, r + 0.55, stone, 1.13);
    const corners = level(y + 1.423, r + 0.58);
    const top = level(y + 1.96, i === 4 ? 0.34 : r - 0.044);
    for (let j = 0; j < 8; j++) {
      const a = corners[j],
        c = corners[(j + 1) % 8],
        u = top[j],
        v = top[(j + 1) % 8];
      const m = [(a[0] + c[0]) / 2, a[1] - 0.146 * scale, (a[2] + c[2]) / 2];
      b.face([a, m, v, u], granite, 0.85);
      b.face([m, c, v], granite, 0.85);
    }
  }
  const y = base + 10.51 * scale;
  b.column(x, y, z, 0.42 * scale, 1.76 * scale, 0x705839, 0.035, 8);
  for (let i = 0; i < 4; i++)
    b.column(
      x,
      y + scale * (0.32 + i * 0.28),
      z,
      (0.42 - i * 0.074) * scale,
      0.084 * scale,
      brass,
      (0.42 - i * 0.074) * scale,
      8,
    );
}

function fort(b, x, z) {
  const wall = 0xae8065,
    trim = 0xe7cba0,
    shadow = 0x6b4334;
  // Flattened bastions, the deep round arch, dressed voussoirs and a
  // curled pediment break the hard silhouette of the land gate.
  for (const s of both) {
    b.block(x + s * 3.72, 1.44, z, 3.4, 2.92, 3.5, wall, 0.91);
    b.block(x + s * 3.72, 4.26, z, 3.55, 0.25, 3.78, trim);
    for (let i = 0; i < 4; i++) b.block(x + s * (2.43 + i * 0.78), 4.51, z + 1.46, 0.53, 0.44, 0.67, wall, 1.04);
    for (let i = 0; i < 3; i++) {
      const u = x + s * (2.74 + i * 0.98);
      panel(b, u, 3.17, z + 1.81, 0.24, 0.61, shadow);
      panel(b, u, 3.27, z + 1.82, 0.097, 0.49, charcoal);
    }
    b.block(x + s * 1.75, 1.48, z, 1.45, 4.85, 3.82, wall);
    b.block(x + s * 1.33, 1.71, z + 1.93, 0.48, 2.34, 0.36, trim);
    for (let i = 0; i < 8; i++) {
      const u = x + s * (2.12 + (i % 2) * 0.061);
      b.block(u, 1.62 + 0.541 * i, z + 1.92, 0.53 + (i % 2) * 0.1, 0.52, 0.21, trim, 0.8 + 0.07 * (i % 3));
    }
  }
  const front = z + 1.96;
  b.block(x, 4.09, z, 4.8, 2.28, 3.72, wall);
  panel(b, x, 1.5, z - 1.38, 2.12, 2.68, charcoal);
  panel(b, x, 4, front, 2.27, 0.99, charcoal);
  const arc = (a, r, d) => [x + cos(a) * r, 3.98 + sin(a) * r, front + d];
  for (let i = 0; i < 14; i++) {
    const a = (i * PI) / 14,
      c = ((i + 1) * PI) / 14;
    b.face([arc(a, 1.04, 0.06), arc(a, 1.48, 0.06), arc(c, 1.48, 0.06), arc(c, 1.04, 0.06)], trim, i % 2 ? 1 : 0.83);
    b.face([arc(a, 1.05, 0.035), arc(c, 1.05, 0.035), arc(c, 0, -0.02)], charcoal);
  }
  b.block(x, 6.24, z, 5.19, 0.27, 4.02, trim);
  const crown = [
    [-2.48, 6.51],
    [-2.18, 6.95],
    [-1.66, 7.11],
    [-1.41, 7.92],
    [-0.72, 8.18],
    [0, 8.77],
  ];
  for (const s of both)
    for (let i = 1; i < crown.length; i++) {
      const [a, h] = crown[i - 1],
        [u, v] = crown[i];
      const p = (dx, y, t = 0) => [x + s * dx, y, front + t];
      b.face([p(a, 6.5), p(a, h), p(u, v), p(u, 6.5)], wall);
      b.face([p(a, h, 0.08), p(a, h + 0.16, 0.08), p(u, v + 0.16, 0.08), p(u, v, 0.08)], trim);
    }
  panel(b, x, 6.71, front + 0.078, 1.17, 1.33, trim);
  panel(b, x, 6.87, front + 0.096, 0.91, 1.04, shadow);
  panel(b, x, 7.11, front + 0.12, 0.62, 0.56, brass);
  b.column(x - 1.85, 6.45, z, 0.051, 4.34, timber, 0.045, 5);
  b.face(
    [
      [x - 1.85, 9.62, z],
      [x - 1.85, 10.69, z],
      [x + 0.25, 10.54, z - 0.27],
      [x + 0.15, 9.55, z - 0.19],
    ],
    0xc85d33,
  );
}

function warehouse(b, x, z, w, h, roof) {
  const y = 2.02;
  b.block(x, 1.49, z, w + 0.22, 0.56, 3.61, 0x384150);
  b.block(x, y, z, w, h, 3.41, 0xeee8d2);
  const front = z + 1.76;
  for (const s of both) {
    const u = x + s * 0.347 * w;
    b.block(u, y, front, 0.21, h, 0.15, 0x292d33);
    b.block(x + s * 0.5 * w, y, front, 0.18, h, 0.16, 0x292d33);
    for (let k = 0; k < 4; ++k) panel(b, u + s * 0.41, y + k * 0.28, front + 0.08, 0.55, 0.22, 0x34434b);
    // White gables over an indigo timber lower storey.
    const side = x + s * (w / 2 + 0.01);
    b.face(
      [
        [side, y + h, z - 1.71],
        [side, y + h + 1.6, z],
        [side, y + h, z + 1.71],
      ],
      0xe1e2de,
    );
    for (let i = 0; i < 2; i++) {
      const ux = x + s * w * (0.141 + i * 0.263);
      inset(b, ux, y + h - 1.38, front, 0.86, 0.94, craft.screen, 0.87);
      for (let j = -1; j <= 1; j++) panel(b, ux + j * 0.219, y + h - 1.28, front + 0.035, 0.044, 0.71, 0xb8ae89);
    }
  }
  b.block(x, y + 2.32, z + 1.81, w + 0.31, 0.19, 0.72, 0x34404b);
  inset(b, x, y, front, w * 0.57, 2.25, craft.oak, 0.49);
  for (let i = -2; i <= 2; i++) panel(b, x + i * 0.093 * w, y, front + 0.02, 0.061, 2.25, 0x241e1c);
  roof(b, x, y + h, z, w + 0.72, 4.15, 1.68, 2);
}
function channel(b, x, z, roof) {
  // A shallow arc faces the bay. A short footbridge joins its warehouse
  // frontage to the landing; copper bundles wait at the tide steps.
  for (let j = -5; j <= 5; j++) {
    const u = x + j * 1.38,
      v = z + 4.54 - 0.072 * j * j;
    b.block(u, -0.25, v - 1.46, 1.4, 1.84, 3.23, 0x384150, 0.84);
    b.block(u, 1.59, v - 1.38, 1.45, 0.18, 3.24, 0x858278);
    b.column(u, 1.77, v + 0.13, 0.071, 0.88, timber, 0.061, 5);
    b.block(u, 2.42, v + 0.13, 1.41, 0.07, 0.12, timber);
    if (j % 3 === 0) {
      b.block(u, 1.77, v - 0.43, 0.83, 0.31, 0.68, 0xbe754d);
      for (const s of both) b.block(u + s * 0.28, 1.75, v - 0.43, 0.064, 0.39, 0.72, charcoal);
    }
  }
  warehouse(b, x - 1.3, z, 5.96, 4.17, roof);
  warehouse(b, x + 4.01, z - 1.07, 4.54, 3.69, roof);
  b.column(x - 2.76, 3.54, z + 2.33, 0.061, 6.8, timber, 0.047, 5);
  for (const [i, c] of [0x334968, 0xffedd5, 0xa83924].entries()) {
    const y = 8.72 + i * 0.477;
    b.face(
      [
        [x - 2.72, y, z + 2.35],
        [x - 2.72, y + 0.48, z + 2.35],
        [x - 0.06, y + 0.19, z + 2.13],
        [x - 0.06, y - 0.29, z + 2.13],
      ],
      c,
    );
  }
}
function lantern(b, x, y, z, r, color) {
  b.column(x, y - r * 0.98, z, r * 0.56, r * 0.97, color, r, 7, 0, 0, 1.52);
  b.column(x, y, z, r, r * 0.83, color, r * 0.55, 7, 0, 0, 1.31);
  b.column(x, y - r * 1.71, z, r * 0.091, 0.74 * r, brass, 0.18 * r, 4);
  // A fine brass waist and a lacquered cap break up the paper silhouette.
  panel(b, x, y - r * 0.07, z + r * 0.99, r * 1.54, r * 0.09, brass);
  panel(b, x, y + r * 0.78, z + r * 0.54, r * 1.12, r * 0.17, timber);
}
function arcade(b, x, z, roof) {
  const cinnabar = 0x92382b;
  const span = 5.14;
  // Gently arched timber deck with open bays and a raised central ridge.
  const top = (i) => 1.73 + 0.61 * (1 - (i / 3) ** 2);
  for (const s of both) {
    const zz = z + s * 1.08;
    for (let i = -3; i <= 3; i++) {
      const xx = x + (span * i) / 3,
        h = top(i);
      if (i !== 0) {
        b.block(xx, -0.52, zz, 0.41, h + 0.49, 0.51, 0x84725b);
        b.block(xx, h - 0.58, zz, 0.66, 0.31, 0.76, 0xb69a72);
      }
      b.column(xx, h - 0.07, zz, 0.103, 4.88 - h, cinnabar, 0.095, 6);
      b.block(xx, 4.35, zz, 0.48, 0.27, 0.39, cinnabar);
      if (s > 0 && i < 3) inset(b, xx + span / 6, 4.42, zz + 0.06, span / 3, 0.26, craft.peony, 1.1);
      if (i === 3) continue;
      const dx = span / 3,
        h1 = top(i + 1);
      for (const [raise, thick, col] of [
        [0, 0.265, timber],
        [0.91, 0.103, cinnabar],
      ]) {
        b.face(
          [
            [xx, h + raise - thick, zz],
            [xx, h + raise, zz],
            [xx + dx, h1 + raise, zz],
            [xx + dx, h1 + raise - thick, zz],
          ],
          col,
        );
      }
      for (let k = 1; k < 4; k++) {
        const q = k / 4;
        b.block(xx + q * dx, h * (1 - q) + q * h1, zz, 0.074, 0.88, 0.12, cinnabar);
      }
      if (s === 1) lantern(b, xx + dx / 2, 4.14, zz + 0.19, 0.245, i % 2 ? 0xff4722 : 0xffbc42);
    }
    b.block(x, 4.61, zz, span * 2 + 0.66, 0.27, 0.3, timber);
  }
  for (let j = -3; j < 3; j++) {
    const x1 = x + (span * j) / 3,
      x2 = x1 + span / 3;
    b.face(
      [
        [x1, top(j), z - 1.17],
        [x1, top(j), z + 1.17],
        [x2, top(j + 1), z + 1.17],
        [x2, top(j + 1), z - 1.17],
      ],
      timber,
    );
  }
  roof(b, x, 4.87, z, 11.57, 3.54, 1.49, 3);
  b.block(x, 5.16, z - 0.04, 3.9, 1.58, 2.89, 0xe5ab57);
  roof(b, x, 6.67, z, 4.95, 3.86, 1.26, 3);
  panel(b, x, 5.41, z + 1.46, 2.09, 0.83, cinnabar);
  inset(b, x, 5.46, z + 1.5, 1.93, 0.71, craft.peony, 1.7);
}

// A stevedore, a waiting pilot and a basket carrier. Keep hands and
// shoulder poles in silhouette when the landing measures only 24 pixels.
export function porter(b, x, y, z, c, side, hat) {
  const trousers = 0x273145;
  for (const s of both) {
    b.column(x + s * 0.141, y, z, 0.079, 0.49, trousers, 0.093, 4, -s * 0.066);
    b.column(x + s * 0.188, y + 0.6, z + 0.11, 0.071, 0.305, c, 0.084, 4, -s * 0.059, 0.097);
  }
  b.column(x, y + 0.41, z, 0.214, 0.54, c, 0.164, 6, side * 0.04);
  b.column(x + side * 0.046, y + 0.949, z, 0.113, 0.21, 0xba7452, 0.126, 6);
  b.column(
    x + side * 0.048,
    y + 1.144,
    z,
    hat ? 0.283 : 0.154,
    0.13,
    hat ? 0xdfbb71 : charcoal,
    hat ? 0.018 : 0.113,
    7,
  );
  if (side > 0) {
    b.block(x, y + 0.912, z + 0.16, 1.14, 0.038, 0.054, timber);
    for (const s of both) {
      b.column(x + s * 0.497, y + 0.526, z + 0.16, 0.018, 0.397, timber, 0.018, 4);
      b.column(x + s * 0.497, y + 0.336, z + 0.16, 0.132, 0.214, 0xb97845, 0.18, 6);
    }
  }
}

export function sampan(b, x, z, c, hood) {
  const width = 2.02;
  for (const side of both) {
    const pt = (t, h) => [
      x + t * width,
      0.05 + h * 0.46 + 0.29 * t ** 4,
      z + side * (0.24 + 0.31 * h) * (1 - 0.83 * t ** 4),
    ];
    for (let i = 0; i < 8; i++) {
      const a = i / 4 - 1,
        d = a + 0.25;
      b.face([pt(a, 0), pt(a, 1), pt(d, 1), pt(d, 0)], c, 0.94, 0.56);
      b.face([pt(a, 0.88), pt(a, 1), pt(d, 1), pt(d, 0.88)], 0xe6c98d);
    }
  }
  b.block(x, 0.12, z, 3.14, 0.18, 0.64, timber);
  if (hood) {
    for (let j = 0; j < 7; j++) {
      const p = (i, s) => [x - 0.54 + 0.83 * s, 0.449 + 0.64 * sin((PI * i) / 7), z + 0.537 * cos((PI * i) / 7)];
      b.face([p(j, -1), p(j, 1), p(j + 1, 1), p(j + 1, -1)], j === 0 || j === 6 ? c : 0xbe8953, 1 + 0.12 * (j % 2));
    }
  } else for (let i = -1; i <= 1; i++) b.block(x + 0.6 * i, 0.31, z, 0.43, 0.29, 0.61, 0xb97845);
  porter(b, x + 0.98, 0.26, z, 0x374864, -1, true);
  b.column(x + 1.41, -0.13, z + 1.58, 0.041, 1.26, timber, 0.022, 4, -0.31, -1.41);
}

// A tide stair can end on a terrace, at a jetty, or directly in the water.
function steps(b, x, z, w, n, stone) {
  for (let i = 0; i < n; i++) b.block(x, -0.36, z - 0.36 * i, w, 0.51 + 0.19 * i, 0.376, stone, 0.83 + 0.023 * i);
}

function awning(b, x, y, z, w, color) {
  for (const side of both) b.column(x + side * w * 0.47, y, z, 0.051, 2.07, timber, 0.049, 5);
  for (let i = 0; i < 7; i++) {
    const u = x - w / 2 + (i * w) / 7,
      h = y + 2 + 0.13 * cos(i),
      c = i % 2 ? 0xffe9b8 : color;
    b.face(
      [
        [u, h, z],
        [u, y + 2.66, z - 1.86],
        [u + w / 7, y + 2.66, z - 1.86],
        [u + w / 7, h, z],
      ],
      c,
    );
    panel(b, u + w / 14, h - 0.24, z, w / 7, 0.24, c);
  }
  b.block(x, y, z - 0.4, w * 0.82, 0.59, 0.72, timber);
  inset(b, x, y + 0.05, z - 0.023, w * 0.806, 0.52, craft.oak, 0.6);
  b.block(x, y + 0.52, z - 0.4, w * 0.85, 0.081, 0.88, 0x995533);
  for (let i = -1; i <= 1; i++) b.block(x + w * 0.38 * i, y, z - 0.04, 0.1, 0.55, 0.092, timber);
  for (let i = -1; i <= 1; i++) {
    const X = x + w * 0.256 * i;
    b.column(X, y + 0.56, z - 0.4, 0.24, 0.19, 0xb97845, 0.347, 7);
    b.column(X, y + 0.75, z - 0.4, 0.31, 0.18, [0xb43f16, 0xffac25, 0x918b2e][i + 1], 0.1, 7);
  }
}

function jetty(b, x, z, w, depth) {
  const n = Math.ceil(depth / 0.42);
  for (let i = 0; i < n; i++)
    b.block(x, 0.67, z - (depth * (i + 0.5)) / n, w, 0.17, depth / n - 0.007, timber, 0.86 + b.rand() * 0.29);
  for (const side of both)
    for (let i = 0; i < 4; i++) {
      const xx = x + side * w * 0.448,
        zz = z - 0.14 - ((depth - 0.28) * i) / 3;
      b.column(xx, -0.68, zz, 0.116, 1.85, timber, 0.104, 6);
      b.column(xx, 1.02, zz, 0.121, 0.096, 0xcdac73, 0.12, 6);
    }
  for (let i = 0; i < 3; i++) {
    const a = x - 0.23 * w + (i % 2) * 0.82;
    b.block(a, 0.84, z - 1.55, 0.76, 0.69, 0.79, 0xb97845);
    b.block(a, 1.22, z - 1.55, 0.79, 0.063, 0.83, charcoal);
    z -= 0.89;
  }
}

export function buildPortTown(b, id, { roof, floor, tree, crag, tern, palette }) {
  const [rock, sand, ridge, leaf, , tile, frame, plaster] = palette;
  const grove = (x, y, z, h) => tree(b, x, y, z, h, id);
  const hill = (x, z, h, w, d) => crag(b, x, -0.71, z, w, h, d, ridge, leaf, 11);
  function shore(x, z, w, y = 1.48) {
    b.block(x, -1.6, z - 7, w, y + 1.57, 14, rock, 0.67);
    b.block(x, y - 0.19, z - 6.94, w + 0.04, 0.19, 14.12, sand);
    const n = Math.ceil(w / 1.63);
    for (let i = 0; i < n; i++) {
      const u = x - w * 0.5 + (w * (i + 0.5)) / n;
      b.block(u, -0.38, z, w / n - 0.027, y + 0.14, 0.34, rock, 0.64);
      if (y < 2) {
        for (let j = 0; j < 3; j++) {
          const h = (y - 0.2) / 3;
          const cut = 0.37 + 0.24 * b.rand(),
            left = u - (w * 0.5) / n;
          for (const [a, c] of [
            [0, cut],
            [cut, 1],
          ])
            b.block(
              left + ((a + c) * w) / (2 * n),
              j * h,
              z + 0.146,
              ((c - a) * w) / n - 0.018,
              h - 0.027,
              0.13,
              rock,
              0.6 + j * 0.114 + 0.21 * b.rand(),
            );
        }
      }
      b.block(u, y - 0.24, z, w / n - 0.017, 0.24, 0.54, sand);
      if (i % 4 === 0) b.grass(u, 0.03, z + 0.19, 1.16, 0.42, 5, 0x738449);
    }
  }
  function house(x, y, z, w, h, street = false) {
    floor(b, x, y, z, w, 4, h, id, street);
    roof(b, x, y + h, z, w + 0.99, 5, 1.26, id);
    if (street && (id === 0 || id === 3)) {
      for (const s of both) lantern(b, x + s * w * 0.33, y + h - 0.66, z + 2.48, 0.234, 0xff4920);
    }
  }
  if (id === 0) {
    // Quanzhou. Twin octagonal stone towers over a vermilion customs hall.
    // Split granite embankment, recessed ceremonial steps and a tide jetty.
    for (let i = -3; i <= 3; i++) hill(i * 13, -53, 6 + 2 * sin(i * 2.1), 16, 13);
    shore(-10, -17, 34);
    shore(10, -21, 6);
    shore(22, -16, 18);
    // Coursed paving follows the two quays and stops at the recessed stair.
    for (const [left, right, lip] of [
      [-25, 7, -17],
      [13, 31, -16],
    ]) {
      for (let row = 0; row < 6; row++) {
        const z = lip - 0.31 - row * 0.72;
        for (let x = left - (row % 2) * 0.86; x < right; x += 1.72) {
          const l = Math.max(left, x) + 0.008,
            r = Math.min(right, x + 1.72) - 0.008;
          if (r <= l) continue;
          b.face(
            [
              [l, 1.49, z],
              [l, 1.49, z - 0.7],
              [r, 1.49, z - 0.7],
              [r, 1.49, z],
            ],
            sand,
            (0.89 + 0.054 * cos(x * 11 + row)) * (1 - 0.092 * row),
            1,
            4,
          );
        }
      }
    }
    // Stacked export chests and glazed jars beside the market stalls.
    for (const [x, z] of [
      [-6, -17.99],
      [22.2, -17.13],
      [25.4, -17.72],
    ]) {
      for (let i = 0; i < 3; i++) {
        const u = x + (i === 2 ? 0.39 : 0.82 * i);
        const y = i === 2 ? 2.06 : 1.5;
        b.block(u, y, z, 0.78, 0.55, 0.66, timber);
        inset(b, u, y + 0.02, z + 0.334, 0.76, 0.5, craft.oak, 0.85);
        for (const s of both) b.block(u + s * 0.24, y, z, 0.059, 0.56, 0.68, brass, 0.79);
      }
      for (const s of both) {
        const u = x + 1.66,
          v = z + s * 0.32;
        b.column(u, 1.49, v, 0.19, 0.48, 0x386569, 0.3, 8);
        b.column(u, 1.97, v, 0.3, 0.17, 0x386569, 0.16, 8);
        b.column(u, 2.14, v, 0.19, 0.06, timber, 0.19, 8);
      }
    }
    steps(b, 10, -18.31, 5.85, 8, sand);
    shore(10, -27, 30, 3.5);
    // The temple road climbs from the customs arch to the upper galleries.
    for (let j = 0; j < 8; j++)
      b.block(10, 1.47, -24.23 - j * 0.38, 5.07, (j + 1) * 0.255, 0.42, sand, 0.87 + j * 0.022);
    for (const x of [-8, -2.5, 9.6, 20.7, 26.1]) {
      const base = x === -8 || x === 26.1 ? 1.39 : 3.43;
      b.face(
        [
          [x - 2.5, base, -30.96],
          [x - 2.5, 4.58, -30.96],
          [x + 2.5, 4.58, -30.96],
          [x + 2.5, base, -30.96],
        ],
        0xbeaf9b,
        1,
        0.65,
        craft.limestone,
      );
      b.block(x, 4.48, -30.81, 5.29, 0.14, 0.61, frame);
    }
    for (const x of [-8, -2.5, 9.6, 20.7, 26.1]) {
      b.block(x, 0, -34, 5.1, 4.59, 6, rock);
      house(x, 4.59, -34, 4.5, 2.94);
    }
    // Low red galleries frame the inner courtyard under the two towers.
    for (const x of [4.7, 15.3]) {
      b.block(x, 1.48, -25.3, 4.25, 2.49, 3.43, frame);
      roof(b, x, 3.97, -25.3, 5.2, 4.1, 1.27, 0);
      for (let i = -1; i <= 1; i++) {
        inset(
          b,
          x + i * 1.31,
          1.55,
          -23.56,
          1.22,
          2.07,
          i === 0 ? (x < 10 ? craft.silk : craft.porcelain) : craft.screen,
          1.4,
        );
      }
      arcadeBeam(b, x, 3.96, -23.58, 3.93, 3, frame);
    }
    pagoda(b, 4.68, -30, 3.5, 1.075);
    pagoda(b, 15.39, -28.9, 3.5, 0.99);
    for (const [x, z] of [
      [-18, -23],
      [-12, -21],
      [-5, -22],
      [0.62, -20.55],
      [17, -21.1],
      [24, -20.4],
      [29.5, -20.2],
    ]) {
      house(x, 1.48, z, 4.8, 3.13, true);
      if (x === -12 || x === 24) house(x, 5.81, z - 0.3, 3.46, 2.67);
    }
    // Festival garlands hang between the trading houses. The ropes sag
    // and each tassel remains attached even in the view from above.
    for (const [x, z, span] of [
      [-15.5, -18.35, 9.4],
      [16, -17.78, 10.7],
    ]) {
      for (const end of [x, x + span]) b.column(end, 1.48, z, 0.063, 3.96, timber, 0.053, 5);
      const sag = (t) => 5.35 - 0.89 * sin(t * PI);
      for (let k = 0; k < 7; k++) {
        const u = x + (span * k) / 7,
          v = x + (span * (k + 1)) / 7;
        const a = sag(k / 7),
          c = sag((k + 1) / 7);
        b.face(
          [
            [u, a - 0.054, z],
            [u, a, z],
            [v, c, z],
            [v, c - 0.054, z],
          ],
          timber,
        );
        lantern(b, (u + v) * 0.5, (a + c) * 0.5 - 0.23, z, 0.25, k % 3 ? 0xe53118 : 0xffaf30);
      }
    }
    const red = 0xac2e17;
    for (const x of [6.8, 8.53, 11.47, 13.2]) {
      b.column(x, 1.48, -22.66, 0.29, 0.49, sand);
      b.column(x, 1.97, -22.66, 0.194, 3.82, red, 0.175, 9);
      lantern(b, x, 4.6, -22.19, 0.32, 0xff3519);
    }
    b.block(10, 5.25, -22.65, 7.38, 0.46, 0.41, red);
    roof(b, 10, 5.67, -23.77, 9.52, 4.72, 1.26, 0);
    floor(b, 10, 6.5, -23.72, 5.36, 2.97, 1.95, 0);
    roof(b, 10, 8.45, -23.72, 7.16, 3.83, 1.37, 0);
    panel(b, 10, 5.17, -22.4, 2.36, 0.61, brass);
    inset(b, 10, 5.215, -22.38, 2.22, 0.506, craft.waves, 1.72);
    for (const s of both) {
      inset(b, 10 + s * 2.42, 5.27, -22.425, 2.38, 0.41, craft.peony, 1.7);
      for (const x of [10 + s * 1.47, 10 + s * 3.2]) {
        b.block(x, 5.02, -22.56, 0.61, 0.17, 0.54, 0x295651);
        b.block(x, 5.18, -22.51, 0.92, 0.093, 0.61, brass);
      }
    }
    // Projecting guard rail, with a carved screen between the stone posts.
    b.block(10, 6.45, -22.04, 5.73, 0.16, 0.92, frame);
    b.block(10, 6.93, -21.67, 5.76, 0.08, 0.105, red);
    for (let i = -4; i <= 4; i++) {
      const post = 10 + i * 0.69;
      b.block(post, 6.59, -21.67, 0.082, 0.46, 0.088, red);
      if (i < 4) inset(b, post + 0.345, 6.61, -21.67, 0.63, 0.3, craft.screen, 1.41);
    }
    for (const x of [-8, -2, 4.16, 14.55, 20.83, 26.8]) grove(x, 1.45, -24.46, 4.87 + b.rand() * 2.2);
    jetty(b, 4.1, -8.45, 3.42, 8.6);
    steps(b, 4.1, -15.85, 3.43, 4, sand);
    tern(b, 5.63, 1.17, -8.6, 1);
    porter(b, 4.97, 0.84, -11.4, red, -1, true);
    porter(b, 9.47, 1.49, -21.47, 0x315778, 1, true);
    porter(b, 6.9, 1.51, -18.85, 0xc76620, 1, true);
    porter(b, 16.92, 1.48, -17.76, 0x32667a, 1, true);
    awning(b, 17.8, 1.48, -16.63, 3.98, 0x337179);
    for (const s of both) {
      const x = 10 + s * 3.38;
      b.column(x, 1.48, -21.37, 0.086, 5.32, timber, 0.055, 6);
      b.block(x, 6.51, -21.37, 1.17, 0.075, 0.095, brass);
      panel(b, x, 3.66, -21.31, 0.79, 2.8, red);
      for (const h of [3.88, 6.18]) panel(b, x, h, -21.3, 0.79, 0.074, brass);
      inset(b, x, 4.41, -21.26, 0.77, 1.18, craft.crane, 1.31);
      for (let i = -2; i <= 2; i++) panel(b, x + i * 0.16, 3.49, -21.31, 0.058, 0.19, brass);
    }
    awning(b, -5, 1.48, -17.79, 4.22, 0x813325);
    sampan(b, 10.21, -12.66, red, true);
    sampan(b, -6.3, -10.65, frame, false);
  } else if (id === 1) {
    // Melaka. A laterite bastion faces the strait across a tidal inlet
    // from the piled river market. The ridge climbs behind the arch.
    for (let i = -2; i <= 2; i++) hill(15 + i * 9, -37, 9.6 + 3 * cos(i), 16, 12);
    shore(14, -17.46, 18);
    fort(b, 10.5, -20.43);
    steps(b, 10.5, -14.81, 3.7, 8, sand);
    for (const x of [5.54, 17.23]) {
      const r = x < 10 ? 1.76 : 2.33;
      for (let j = 0; j < 10; j++) {
        const radius = r * (1 - j * 0.012),
          y = -0.47 + j * 0.565,
          a = j % 2 ? 0.174 : 0;
        const row = (y, k) => b.poly(x, y, -17.54, k, k, 18, a);
        b.band(row(y, radius), row(y + 0.563, radius - 0.01), rock, 0.77 + j * 0.026, 0.79);
        b.band(row(y + 0.537, radius), row(y + 0.565, radius), rock, 0.52);
      }
      b.column(x, 3.82, -17.54, r * 0.952, 0.16, sand, r * 0.951, 18);
      for (const u of [-0.64, 0, 0.64])
        panel(b, x + u, 4.29, -17.54 + Math.sqrt((r * 0.913) ** 2 - u * u), 0.2, 0.52, charcoal);
      b.column(x, 5.18, -17.54, r * 0.94, 0.24, sand, r * 0.94, 11);
      for (let i = 0; i < 9; i++) {
        const a = (i * tau) / 9;
        b.block(x + cos(a) * r * 0.81, 5.42, -17.54 + sin(a) * r * 0.81, 0.56, 0.63, 0.51, rock);
      }
    }
    // Gable and open belfry high on the hill.
    b.block(15, 3.7, -31, 7.1, 6.9, 5, 0xc7784b);
    b.block(15, 10.6, -31, 6.47, 3.79, 4, plaster);
    roof(b, 15, 14.39, -31, 7.3, 4.5, 1.49, 1);
    for (let i = -1; i <= 1; i++) panel(b, 15 + i * 1.71, 11.44, -28.98, 0.81, 1.86, charcoal);
    for (const s of both) b.column(11.7 + s * 0.78, 10.58, -28.86, 0.24, 6.08, plaster, 0.24, 5);
    b.column(11.7, 15.13, -28.86, 0.452, 0.93, brass, 0.19, 9);
    b.block(11.7, 16.52, -28.86, 2.42, 0.36, 1.9, plaster);
    b.column(11.7, 16.85, -28.86, 1.62, 1.67, tile, 0.08, 4);
    b.block(11.7, 6.72, -29.25, 2.59, 3.99, 2.78, plaster);
    b.block(11.7, 10.34, -29.23, 2.9, 0.46, 3.12, rock);
    for (let i = 0; i < 11; i++) {
      const x = i * 4.88 - 24,
        z = -20.78 - 4.91 * sin(i * 1.76);
      if (x > 4 && x < 19) continue;
      b.block(x, 1.18, z, 4.94, 0.27, 6.15, timber);
      for (const s of both) for (const t of both) b.column(x + s * 2.16, -0.65, z + t * 2.71, 0.141, 1.9, timber);
      house(x, 1.45, z - 0.48, 4.14, 2.59, true);
      grove(x, 0.12, z - 5.38, 8 + b.rand() * 3);
    }
    for (const x of [2.8, 6.55, 17.25, 19.38, 22.36]) grove(x, 1.1, -23.14 + 1.51 * sin(x), 8.7 + b.rand() * 2.73);
    jetty(b, 19.86, -9, 4.91, 8.5);
    awning(b, 19.86, 0.84, -12.86, 4.7, 0x13766a);
    porter(b, 20.67, 0.84, -11.67, 0x129497, -1, false);
    porter(b, 8.47, 1.48, -17.96, 0xdb8524, 1, true);
    sampan(b, 3.85, -9.7, 0xa63019, false);
    sampan(b, -3.81, -11.84, 0x117880, true);
  } else if (id === 2) {
    // Nagasaki. The copper quay fans into the bay, with stacked streets
    // across the channel and a stepped roof line receding into the pines.
    for (let i = -3; i <= 3; i++) {
      const x = i * 10,
        h = 8 + 6 * (1 + sin(i * 2.6));
      hill(x, -55, h * 0.73, 14, 12);
      shore(x, -33, 10, h * 0.5);
      for (const s of both) house(x + 2.5 * s, h * 0.5, -36, 4.2, 2.66);
      grove(x, h * 0.5, -34, h * 0.42);
      grove(x - 3.5, h * 0.5, -39, h * 0.68);
    }
    for (const x of [-12, -6, 0, 6, 12, 18, 24]) {
      const y = 4.83 + 1.7 * sin(0.7 * x);
      shore(x, -26.8, 6, y);
      house(x, y, -30, 5.21, 3.34);
      grove(x - 2.12, y, -27.2, 5.54);
    }
    shore(8, -18.69, 15.4);
    channel(b, 8, -19.91, roof);
    for (const x of [-16, -10, -4, 20, 26]) {
      const z = -24 + 5 * cos(x * 0.23);
      shore(x, z, 6);
      warehouse(b, x, z - 2.6, 5.14, 3.59, roof);
      grove(x + 1.6, 1.45, z - 6, 7);
    }
    // A timber bridge to the east end of the fan. Sloping red rails.
    for (let i = 0; i < 8; i++) {
      const x = 14.32 + 1.16 * i,
        h = 1.76 + 1.22 * sin((i * PI) / 7);
      b.block(x, h - 0.26, -15.68, 1.17, 0.26, 2.3, timber);
      for (const side of both) {
        const z = -15.68 + side;
        b.column(x, -0.31, z, 0.093, h + 1.23, 0xad3722);
        if (i < 7)
          b.column(
            x,
            h + 0.77,
            z,
            0.088,
            1.22 * (sin(((i + 1) * PI) / 7) - sin((i * PI) / 7)),
            0xad3722,
            0.088,
            5,
            1.16,
          );
      }
    }
    jetty(b, 21.75, -14.4, 2.85, 11.2);
    jetty(b, 2.72, -9.4, 3.25, 7.31);
    // Bales and a suspended copper sling at the water gate.
    for (const x of [5.15, 10.31, 11.19]) {
      b.block(x, 1.77, -16.93, 0.83, 0.57, 0.65, 0xe2ac74);
      for (const u of [-0.28, 0.28]) b.block(x + u, 1.77, -16.93, 0.068, 0.6, 0.67, 0x844231);
    }
    b.column(13, 1.77, -17.61, 0.164, 5.77, timber, 0.118, 7);
    b.column(13, 4.45, -17.61, 0.085, 2.17, timber, 0.074, 6, 2.03);
    b.block(14.11, 6.63, -17.61, 3.86, 0.184, 0.17, timber);
    for (const u of [-0.32, 0.32]) b.column(15.79 + u, 3.68, -17.61, 0.024, 2.95, timber, 0.024, 4, -u);
    b.block(15.79, 3.13, -17.61, 0.82, 0.56, 0.76, 0xca7650);
    porter(b, 8.41, 1.77, -16.17, 0x224371, -1, false);
    porter(b, 18.94, 2.93, -15.64, 0xcc723b, -1, false);
    sampan(b, 12.36, -10.47, 0x304d77, false);
    tern(b, 4.18, 1.18, -9.54, -1);
  } else {
    // Hội An. A narrow channel keeps water visible under the covered
    // bridge. Staggered lantern shops continue around the bend of the river.
    for (let i = -2; i <= 2; i++) hill(i * 14, -51, 6 + 2 * cos(i), 17, 13);
    arcade(b, 8.6, -14.77, roof);
    for (const [x, z] of [
      [-14, -13],
      [-9, -12],
      [-4, -14],
      [1, -13],
      [16.21, -13],
      [21.21, -11],
      [26.21, -10],
      [31.21, -12],
    ]) {
      shore(x, z, 5);
      house(x, 1.48, z - 4.1, 4.45, 2.96, true);
      if (x !== 1 && x !== 21.21) house(x, 5.58, z - 4.1, 3.78, 2.14);
      grove(x + 1.84, 1.45, z - 7, 6.5);
      const sag = (i) => 4.12 - 0.74 * sin((i * PI) / 5);
      for (let i = 0; i < 5; i++) {
        const xx = x - 2.5 + i;
        b.column(xx, sag(i), z - 0.41, 0.026, sag(i + 1) - sag(i), timber, 0.025, 4, 1);
        lantern(b, xx + 0.01, sag(i) - 0.32, z - 0.38, 0.28, [0xffad27, 0xfa3d23, 0xff7332][i % 3]);
      }
      b.column(x - 2.5, 1.48, z - 0.41, 0.064, 2.76, timber);
      b.column(x + 2.5, 1.48, z - 0.41, 0.064, 2.76, timber);
    }
    shore(8, -29, 36);
    for (let i = 0; i < 6; i++) house(i * 5 - 5, 1.48, -32, 4.45, 4.6 + 1.77 * cos(i * 3));
    for (const x of [1.04, 15.48]) {
      b.column(x, 1.48, -13.43, 0.082, 6.53, timber);
      for (let j = 0; j < 4; j++) lantern(b, x, 5.18 + j * 0.72, -13.29, 0.28, j % 2 ? 0xff8d1a : 0xff3622);
    }
    for (let j = 0; j < 11; j++) {
      const x = 3.7 + j * 0.98;
      b.column(x, 0.02, -10.66 + sin(x) * 0.55, 0.213, 0.14, 0xb44418, 0.219, 6);
      b.column(x, 0.15, -10.66 + sin(x) * 0.55, 0.121, 0.14, 0xffce47, 0.022, 6, 0, 0, 2.7);
    }
    grove(6.21, 1.48, -30.02, 9);
    grove(13.24, 1.48, -30.71, 7.2);
    sampan(b, 13.12, -8.69, 0x9a1918, true);
    sampan(b, -3.1, -9.51, 0xea7710, false);
    porter(b, 7.94, 2.31, -14.33, 0xffbb3e, -1, true);
    porter(b, 15.54, 1.48, -13.87, 0xe57825, 1, true);
    porter(b, 1.25, 1.48, -13.93, 0x49767a, -1, true);
  }
}
