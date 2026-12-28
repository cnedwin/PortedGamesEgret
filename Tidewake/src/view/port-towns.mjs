// Port silhouettes compress different periods into the game's harbour view.
// The Kaiyuan towers, Melaka gates, Dejima frontage and Hội An bridge
// inform the shapes. None of the four sites is a measured reconstruction.
// All pieces go into the existing static quay batch, never a new draw.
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
    skirt(y, 1.48, r, r * 0.969, stone, 0.95);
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
      panel(b, ux, y + h - 1.38, front, 0.86, 0.94, 0x293740);
      for (let j = -1; j <= 1; j++) panel(b, ux + j * 0.219, y + h - 1.28, front + 0.035, 0.044, 0.71, 0xb8ae89);
    }
  }
  b.block(x, y + 2.32, z + 1.81, w + 0.31, 0.19, 0.72, 0x34404b);
  panel(b, x, y, front, w * 0.57, 2.25, 0x4d3229);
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
  panel(b, x, 5.58, z + 1.5, 1.8, 0.46, brass);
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
  b.column(x + side * 0.048, y + 1.144, z, hat ? 0.283 : 0.154, 0.13, hat ? 0xdfbb71 : charcoal, hat ? 0.018 : 0.113, 7);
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

export function buildPortTown(b, id, roof) {
  const accent = [0x9b3725, 0x127578, 0x293654, 0xc6432a][id];
  if (id === 0) {
    pagoda(b, -10.78, -27.62, 2.01, 0.902);
    pagoda(b, 3.52, -24.8, 1.47, 0.914);
    b.block(10, 1.44, -19.8, 5.32, 0.64, 5, 0xa9a389);
    for (const s of both) b.column(10 + s * 1.84, 2.08, -18.8, 0.136, 2.91, accent, 0.137, 8);
    b.block(10, 4.44, -18.82, 4.36, 0.36, 0.38, accent);
    roof(b, 10, 4.77, -18.83, 5.3, 2.36, 0.87, 0);
    for (const a of both) lantern(b, 10 + a * 1.18, 3.99, -18.71, 0.29, 0xff4326);
  } else if (id === 1) {
    fort(b, 2.62, -19.91);
    b.block(2.62, 1.44, -18.01, 5.11, 0.61, 2.11, 0xead095);
  } else if (id === 2) {
    channel(b, 4.93, -19.91, roof);
  } else {
    arcade(b, 2.27, -14.76, roof);
    // Sagging lantern lines in the row of shops facing the river.
    for (const x of [-14, -6]) {
      for (let i = 0; i <= 8; i++) {
        const xx = x - 3.96 + 0.99 * i,
          y = 5.44 - 0.96 * sin((PI * i) / 8);
        if (i < 8) b.column(xx, y, -16.78, 0.023, 5.44 - 0.96 * sin((PI * (i + 1)) / 8) - y, timber, 0.023, 4, 0.99);
        lantern(b, xx, y - 0.241, -16.78, 0.281, [0xff6b22, 0xffba3e, 0xe33748][i % 3]);
      }
    }
    for (const x of [-17.96, -10.04, -2.04]) b.column(x, 1.54, -16.78, 0.078, 4.17, timber, 0.066, 5);
  }
  porter(b, -5.84, 0.87, -10.87, accent, -1, id !== 1);
  porter(b, -16.31, 0.87, -11.71, 0xe1c394, 1, id === 3);
  porter(b, 16.71, 0.87, -11.06, accent, -1, id !== 2);
  porter(b, id === 1 ? 7.71 : 3.77, 1.57, -17.64, 0x80512d, 1, id !== 2);
  sampan(b, -10.49, -12.14, accent, id === 0 || id === 3);
  if (id === 1 || id === 3) sampan(b, 12.95, -10.95, timber, true);
}
