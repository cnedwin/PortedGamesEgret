import { craft, inset } from './quay-craft.mjs';

// Eight different approaches to land. Geometry is baked once per arrival:
// signs, paint and shutters sit on the same atlas as the stone and joinery.
const { sin, cos, PI } = Math;
const salt = 0xe8e1cf,
  iron = 0x252837,
  oak = 0x613a29,
  gold = 0xf6ae3b,
  rope = 0xd6af76,
  glass = 0x253948,
  red = 0xc33729,
  sea = 0x247784;
const sides = [-1, 1];

function paint(b, x, y, z, w, h, c, k = 1) {
  const r = w * 0.5;
  b.face(
    [
      [x - r, y, z],
      [x - r, y + h, z],
      [x + r, y + h, z],
      [x + r, y, z],
    ],
    c,
    k,
    0.83,
  );
}

function pennant(b, x, y, z, h, c, size = 1) {
  b.column(x, y, z, 0.043, h, oak, 0.03, 5);
  const point = (t, v) => [
    x + t * 1.85 * size,
    y + h - size * (v * (0.85 - 0.64 * t) + 0.12 + 0.16 * sin(t * 6)),
    z + 0.21 * sin(8 * t) * size,
  ];
  for (let i = 0; i < 6; ++i) {
    const t = i / 6,
      u = (i + 1) / 6;
    b.face([point(t, 1), point(t, 0), point(u, 0), point(u, 1)], i === 0 ? gold : c, 0.94 + 0.23 * sin(t * 8));
  }
}

// Long masonry walls use individual courses only within the player's view.
function embankment(b, left, right, z, top, c, lip, back = -53) {
  const x = (left + right) / 2,
    w = right - left;
  b.block(x, -2, (z + back) / 2, w, top + 1.96, z - back, c, 0.67);
  b.block(x, top - 0.14, (z + back) / 2, w, 0.14, z - back + 0.32, lip);
  const a = Math.max(-25, left),
    d = Math.min(25, right);
  if (a >= d) return;
  const n = Math.ceil((d - a) / 1.24),
    h = (top + 0.12) / Math.ceil((top + 0.12) / 0.38);
  for (let i = 0; i < n; i++) {
    const u = (d - a) / n,
      px = a + u * (i + 0.5);
    for (let j = 0; j < Math.ceil((top + 0.12) / 0.38); ++j)
      paint(
        b,
        px,
        -0.28 + j * h,
        z + 0.01,
        u - 0.033,
        h - 0.026,
        c,
        (0.62 + (0.39 * j * h) / top) * (0.79 + b.rand() * 0.42),
      );
    if (i % 4 === 1) {
      b.block(px, -0.4, z + 0.13, 0.25, top + 0.64, 0.26, oak);
      b.block(px, top + 0.11, z + 0.13, 0.29, 0.09, 0.3, rope);
    }
  }
}

function terrace(b, x, y, z, w, h, d, c) {
  b.block(x, y, z, w, h, d, c);
  b.block(x, y + h - 0.23, z, w + 0.25, 0.22, d + 0.25, c, 1.21);
  b.block(x, y + h - 0.32, z, w + 0.12, 0.093, d + 0.12, c, 0.67);
}

function crenels(b, x, y, z, w, c) {
  const n = Math.ceil(w / 0.71);
  for (let i = 0; i < n; ++i) {
    const px = x - w / 2 + (w * (i + 0.5)) / n;
    b.block(px, y, z, 0.46, 0.48, 0.38, c);
    b.block(px, y + 0.46, z, 0.51, 0.06, 0.44, c, 1.16);
  }
}

function dome(b, x, y, z, r, h, c) {
  for (let j = 0; j < 6; ++j)
    b.column(x, y + (j * h) / 6, z, r * cos((j * PI) / 12), h / 6, c, r * cos(((j + 1) * PI) / 12), 14);
  b.column(x, y + h - 0.12, z, 0.09, 0.62, gold, 0.021, 6);
}

function glazing(b, x, y, z, w, h, c) {
  paint(b, x, y - 0.055, z, w + 0.17, h + 0.18, c);
  paint(b, x, y, z + 0.018, w, h, glass);
  paint(b, x, y + h * 0.53, z + 0.033, w, 0.058, c);
  paint(b, x, y, z + 0.033, 0.052, h, c);
}

function gallery(b, x, y, z, w, c, ironwork = iron) {
  b.block(x, y, z + 0.29, w, 0.15, 0.77, c);
  b.block(x, y + 0.8, z + 0.63, w, 0.09, 0.08, ironwork);
  const n = Math.ceil(w / 0.31);
  for (let j = 0; j <= n; j++)
    paint(b, x + w * (j / n - 0.5), y + 0.12, z + 0.64, j % 3 ? 0.061 : 0.088, 0.71, ironwork);
  for (const s of sides) b.block(x + (s * w) / 2, y + 0.8, z + 0.34, 0.094, 0.092, 0.64, ironwork);
}

// Varying elevations step up behind the waterfront. Front windows remain
// geometric, with selected blocks getting real balconies and shutters.
function street(b, k, x, y, z, n, w, colors, style, base = 2) {
  const [, , , , , tile, frame, plaster] = k.region;
  const flat = style === 'flat',
    detail = style === 'balcony' || style === 'shutters';
  for (let i = 0; i < n; i++) {
    const a = x + (i - (n - 1) / 2) * w,
      v = z - b.rand() * 1.38,
      floors = base + Math.floor(b.rand() * 2.62),
      h = floors * 1.68,
      c = colors[i % colors.length],
      f = v + 1.81,
      columns = w > 4 ? 4 : 3;
    b.block(a, y, v, w - 0.062, h, 3.6, c, 0.87 + b.rand() * 0.22);
    if (flat) {
      b.block(a, y + h, v, w + 0.19, 0.15, 3.78, plaster);
      b.block(a + 0.44, y + h + 0.15, v - 0.52, w * 0.53, b.rand() + 0.23, 2.24, c);
    } else {
      k.hip(b, a, y + h, v, w + 0.22, 3.95, 0.72 + b.rand() * 0.48, tile);
      if (i % 3 === 1) b.block(a - w * 0.24, y + h, v - 0.39, 0.4, 1.51, 0.46, c);
    }
    for (let j = 0; j < floors; j++) {
      const r = y + j * 1.68;
      if (detail && j === 0) {
        k.arches(b, a, y, f, w - 0.18, 1.55, 3, plaster);
        continue;
      }
      for (let m = 0; m < columns; m++) {
        const u = a + w * ((m + 0.5) / columns - 0.5);
        if (detail) {
          if (b.town && v > -30 && (m + j + i) % 3 === 0) {
            inset(b, u, r + 0.19, f + 0.033, 0.93, 1.16, craft.shutter, 1.18);
            b.block(u, r + 0.13, f + 0.08, 0.97, 0.08, 0.19, plaster);
            continue;
          }
          glazing(b, u, r + 0.23, f, 0.53, 1.07, plaster);
          if (style === 'shutters')
            for (const s of sides) paint(b, u + s * 0.37, r + 0.21, f + 0.023, 0.17, 1.07, i % 2 ? frame : sea);
        } else {
          paint(b, u, r + 0.35, f, 0.47, 0.89, i % 2 ? glass : iron);
          paint(b, u, r + 0.23, f, 0.65, 0.1, plaster);
        }
      }
      if (detail && j === 1) {
        gallery(b, a, r, f, w - 0.17, frame);
        if (style === 'balcony') {
          b.block(a, r + 0.57, f + 0.69, w * 0.72, 0.19, 0.24, oak);
          for (let u = -6; u <= 6; u++)
            b.column(
              a + (w * u) / 18,
              r + 0.68,
              f + 0.75,
              0.16,
              0.22 + 0.11 * sin(i + u),
              u % 3 ? 0xec4c67 : 0x5b863c,
              0.12,
              5,
            );
        }
      } else if (j > 0) paint(b, a, r, f, w - 0.062, 0.093, plaster);
    }
  }
}

function trees(b, k, p, y, spots) {
  for (const [x, z, h] of spots) k.tree(b, x, y, z, h, p);
}

function crags(b, k, spots) {
  for (const [x, z, w, h, d, c = k.region[0], green = k.region[3]] of spots)
    k.crag(b, x, -1.17, z, w, h + 1.17, d, c, green, 11);
}

// Awning cloth, a stall of produce and the vendor facing the water.
function market(b, k, x, y, z, c, goods) {
  for (const s of sides) {
    b.column(x + 1.66 * s, y, z + 0.58, 0.063, 1.88, oak);
    b.column(x + 1.66 * s, y, z - 0.77, 0.063, 2.28, oak);
  }
  for (let i = 0; i < 9; i++) {
    const a = x - 1.84 + i * 0.41,
      color = i % 2 ? salt : c;
    b.face(
      [
        [a, y + 1.76, z + 0.97],
        [a, y + 2.36, z - 0.96],
        [a + 0.41, y + 2.36, z - 0.96],
        [a + 0.41, y + 1.76, z + 0.97],
      ],
      color,
    );
    b.face(
      [
        [a, y + 1.76, z + 0.97],
        [a + 0.41, y + 1.76, z + 0.97],
        [a + 0.205, y + 1.49, z + 0.97],
      ],
      color,
    );
  }
  // Leave the fishmongers open to the sea. Dry-goods stalls have
  // a timber backing, with one shelf of wares behind the vendor.
  if (b.town && b.port !== 13 && x > -10) {
    const stock = b.port === 17 ? craft.spice : b.port === 15 ? craft.porcelain : craft.fruit;
    const cell = c === sea ? craft.oak : stock;
    b.block(x, y, z - 0.76, 3.29, 2.21, 0.1, oak);
    inset(b, x - 0.49, y + 0.02, z - 0.69, 2.18, 2.17, cell, cell === craft.oak ? 0.67 : 1.36);
    inset(b, x + 1.1, y + 0.02, z - 0.69, 0.96, 2.17, craft.oak, 0.53);
  }
  for (let i = -1; i <= 1; i++) {
    const a = x + i * 0.94;
    b.block(a, y, z + 0.5, 0.91, 0.55, 0.64, oak);
    if (b.town) inset(b, a, y + 0.018, z + 0.834, 0.87, 0.52, craft.oak, 0.93);
    else for (let j = 0; j < 3; j++) paint(b, a, y + 0.04 + j * 0.17, z + 0.825, 0.85, 0.14, 0xb97845);
    for (let j = -1; j <= 1; j++)
      b.column(a + j * 0.26, y + 0.51, z + 0.57, 0.18, 0.23 + b.rand() * 0.09, goods[i + 1], 0.095, 5);
  }
  k.porter(b, x + 0.34, y, z - 0.12, c, -1, false);
}

function landing(b, k, x, z, n, c) {
  const end = z - n * 0.47;
  for (let j = 0; j < n; j++) {
    const v = z - 0.47 * j;
    b.block(x, 0.71, v, 2.63, 0.19, 0.456, j % 3 === 0 ? 0xb97845 : 0x80512d);
    if (j % 4 === 0)
      for (const s of sides) {
        const a = x + s * 1.18;
        b.column(a, -0.6, v, 0.117, 1.9, oak, 0.12, 7);
        b.column(a, 1.12, v, 0.128, 0.12, rope, 0.128, 7);
        if (j + 4 < n) b.column(a, 1.1, v, 0.038, 0, rope, 0.038, 4, 0, -1.88);
      }
  }
  for (let i = 0; i < 3; i++) {
    b.column(x - 0.74, 0.9, z - 0.79 - 0.65 * i, 0.26, 0.7, oak, 0.26, 9);
    for (const u of [1, 3]) b.column(x - 0.74, 0.9 + u * 0.15, z - 0.79 - 0.65 * i, 0.276, 0.065, iron, 0.276, 8);
  }
  k.porter(b, x + 0.24, 0.9, z - 1.27, c, 1, false);
  if (n >= 11) k.porter(b, x - 0.44, 0.9, end + 1.67, rope, -1, true);
}

// A long fishing canoe, a single lateen, or a low barge with a battened
// cover. The planks and stripes follow the sheer all the way to the bow.
function boat(b, k, x, z, length, c, sail, cover = false) {
  const scale = length / 6;
  const point = (u, v, s) => [
    x + (length * u) / 2,
    scale * (-0.29 + v * 0.96 + u ** 4 * 0.49),
    z + scale * (0.42 + v * 0.31) * (1 - u ** 4 * 0.96) * s + u * 0.47,
  ];
  for (let j = 0; j < 12; ++j) {
    const a = j / 6 - 1,
      d = (j + 1) / 6 - 1;
    for (const side of sides)
      for (const [low, high, color] of [
        [0, 0.58, oak],
        [0.58, 0.85, c],
        [0.85, 1, salt],
      ])
        b.face([point(a, low, side), point(a, high, side), point(d, high, side), point(d, low, side)], color);
    b.face([point(a, 0.76, -1), point(a, 0.76, 1), point(d, 0.76, 1), point(d, 0.76, -1)], 0x80512d);
  }
  for (const side of sides)
    for (let i = 0; i < 12; i++) {
      const [a, h, v] = point(i / 6 - 1, 1, side),
        [u, j, d] = point((i + 1) / 6 - 1, 1, side);
      b.column(a, h, v, 0.039, j - h, oak, 0.039, 5, u - a, d - v);
    }
  if (cover) {
    b.block(x + scale * 0.62, scale * 0.51, z + 0.06, scale * 2.13, scale * 0.83, scale * 1.13, c);
    b.block(x + scale * 0.62, scale * 1.31, z + 0.06, scale * 2.37, scale * 0.14, scale * 1.35, oak);
    for (let j = 0; j < 3; j++)
      glazing(
        b,
        x + scale * (j * 0.63 - 0.03),
        scale * 0.81,
        z + 0.065 + scale * 0.57,
        scale * 0.4,
        scale * 0.34,
        rope,
      );
  } else {
    for (let j = -1; j <= 2; j++)
      b.block(x + scale * 0.53 * j, scale * 0.49, z + 0.074 * j, scale * 0.48, scale * 0.26, scale * 0.97, 0xb97845);
  }
  if (sail) {
    b.column(x, scale * 0.41, z, 0.061, scale * 4.25, oak, 0.04, 6);
    b.column(x - 2.23 * scale, 1.17 * scale, z, 0.047, 4.67 * scale, oak, 0.035, 5, 3.72 * scale);
    const pt = (t, s) => [
      x + scale * (-2.1 + t * (4.41 - 0.85 * s)),
      scale * (1.32 + t * (0.31 + 4.15 * s)),
      z + scale * (0.47 * sin(t * PI) * sin(s * PI) + 0.07),
    ];
    for (let j = 0; j < 10; j++) {
      const a = j / 10,
        d = (j + 1) / 10;
      for (let v = 0; v < 4; v++) {
        const low = v / 4,
          high = (v + 1) / 4;
        const tint = 0.86 + 0.14 * sin(a * PI) + 0.036 * (j % 2);
        b.face([pt(a, low), pt(a, high), pt(d, high), pt(d, low)], j === 9 ? c : sail, tint, 0.91);
      }
    }
    b.column(x - 2.65 * scale, 0.82 * scale, z - 0.36, 0.022, 3.78 * scale, rope, 0.021, 4, 2.65 * scale, 0.36);
    b.column(x + 2.63 * scale, 0.78 * scale, z + 0.38, 0.022, 3.82 * scale, rope, 0.021, 4, -2.63 * scale, -0.38);
  }
  k.porter(b, x - scale * 1.67, scale * 0.49, z - 0.29, c, -1, true);
}

// Stonework follows the batter of the fort. Break courses at the proper
// corners, and stagger each joint rather than stretching one texture over it.
function bastion(b, x, y, z, bottom, height, c, top, n) {
  b.column(x, y, z, bottom, height, c, top, n, 0, 0, 0.58);
  const rows = Math.ceil(height / 0.44);
  for (let side = 0; side < n; side++) {
    const a = (side * 2 * PI) / n,
      d = a + (2 * PI) / n;
    const vertex = (t, v) => {
      const r = bottom + (top - bottom) * v + 0.036;
      return [x + r * (cos(a) + t * (cos(d) - cos(a))), y + v * height, z + r * (sin(a) + t * (sin(d) - sin(a)))];
    };
    const cols = Math.ceil((2 * bottom * sin(PI / n)) / 1.15);
    for (let j = 0; j < rows; j++) {
      const u = (j + 0.026) / rows,
        v = (j + 0.961) / rows;
      if (y + height * v < -0.22) continue;
      for (let i = 0; i < cols + (j % 2); i++) {
        const l = Math.max(0, (i - (j % 2) * 0.5 + 0.015) / cols),
          r = Math.min(1, (i - (j % 2) * 0.5 + 0.984) / cols);
        const shade = 0.96 + 0.16 * sin(19 * i + 8 * j + side);
        b.face([vertex(l, u), vertex(l, v), vertex(r, v), vertex(r, u)], c, shade * (0.76 + 0.27 * v), 0.91);
      }
    }
  }
}

function surf(b, k, x, z, w, n) {
  const [stone, sand] = k.region;
  for (let i = 0; i < n; i++) {
    const a = x + w * (i / (n - 1) - 0.5),
      t = z + 0.44 * cos(i),
      r = 0.63 + 0.34 * sin(i * 1.97);
    k.crag(b, a, -0.49, t, 1.37 * r, 1.84 * r, 1.55 * r, stone, sand, 7);
    if (i % 3 === 0) b.grass(a - 0.41, 0.03, t + 0.61, 0.72, r, 5, 0x909754);
  }
}

function pilaster(b, x, y, z, h, c) {
  b.block(x, y, z, 0.24, h, 0.21, c);
  for (const f of [0, 0.9]) b.block(x, y + h * f, z, 0.41, h * 0.105, 0.26, c);
  b.block(x, y + 0.82 * h, z, 0.36, 0.071, 0.26, c);
}

// Alternating light and warm planks sit above a dark reveal.
function doors(b, x, y, z, w, h) {
  for (let i = 0; i < 8; i++) {
    const v = (i - 3.5) / 8;
    paint(b, x + v * w, y, z, w * 0.117, h * (1 - 0.85 * v * v), oak, i % 2 ? 1.14 : 0.94);
  }
  if (b.town) inset(b, x, y, z + 0.007, w * 0.91, h * 0.84, b.port === 17 ? craft.arch : craft.oak, 0.81);
  for (const v of [0.18, 0.57])
    for (const s of sides) {
      paint(b, x + w * 0.256 * s, y + h * v, z + 0.013, w * 0.4, 0.058, iron);
      paint(b, x + w * 0.105 * s, y + h * 0.41, z + 0.016, 0.076, 0.13, gold);
    }
}

function arcadeTrim(b, x, y, z, w, h, n, c) {
  for (let i = 0; i <= n; i++) pilaster(b, x + w * (i / n - 0.5), y, z, h, c);
  for (let i = 0; i < n; i++) b.block(x + w * ((i + 0.5) / n - 0.5), y + h - 0.21, z, 0.18, 0.3, 0.16, c);
}

function fishRacks(b, k, x, y, z) {
  for (const s of sides) b.column(x + s * 1.69, y, z, 0.059, 2.18, oak, 0.068, 5);
  b.block(x, y + 1.98, z, 3.69, 0.115, 0.092, oak);
  for (let i = 0; i < 8; i++) {
    const a = x - 1.41 + 0.39 * i,
      h = y + 1.73 + 0.11 * sin(7 * i);
    b.column(a, h, z, 0.021, y + 2 - h, rope, 0.021, 4);
    b.column(a, h - 0.64, z, 0.04, 0.33, 0x92a7ad, 0.136, 5, 0.033);
    b.column(a + 0.033, h - 0.31, z, 0.136, 0.27, 0x607b80, 0.045, 5, -0.033);
    b.face(
      [
        [a - 0.165, h + 0.021, z],
        [a, h - 0.19, z],
        [a + 0.165, h + 0.021, z],
      ],
      glass,
    );
  }
  k.porter(b, x + 1.69, y, z + 0.54, sea, -1, true);
}

function capeTown(b, k) {
  const [rock, sand, , , , tile, frame] = k.region;
  // Compress Table Bay in depth. Rain channels interrupt the layered cliff
  // just below the flat summit, but the low gables leave its outline intact.
  // Flat summit with a ragged lip, interlocking bands of exposed sandstone
  // and a darker belt of fynbos. The foot follows a shallower profile.
  let last;
  for (let i = 0; i <= 96; i++) {
    const x = i * 1.05 - 44,
      edge = Math.max(0, Math.abs(x - 4) - 18.8);
    const top = Math.max(2.5, 22.43 - edge * 1.31 + 0.37 * sin(x * 0.56) + 0.21 * sin(x * 2.12) + 0.25 * b.rand());
    const fissure = 0.84 * sin(x * 0.46) + 0.78 * sin(x * 1.21) + 0.28 * sin(x * 3.83);
    const ridge = [
      [-0.06, 15],
      [0.31, 13],
      [0.47, 9],
      [0.57, 6.3],
      [0.62, 4.2],
      [0.77, 3.2],
      [0.81, 2.8],
      [0.92, 2.4],
      [0.98, 1.2],
      [1, -1],
      [0.98, -5],
    ].map(([v, w], j) => [
      x + 0.51 * sin(7 * v + i * 0.47) * (1 - v),
      v * top + (j > 0 && j < 9 ? 0.49 * sin(x * 0.32 + j) + 0.28 * b.rand() : 0),
      -54 + w + fissure * (1.5 - 0.87 * v) + 0.45 * b.rand(),
    ]);
    if (last)
      for (let j = 0; j < 10; j++) {
        const c = [0x304f40, 0x40593c, 0x526040, 0x464338, 0x655950, 0x574a47, 0x73665f, 0x817166, 0x9e8a77, 0x667052][
          j
        ];
        const k = 0.88 + 0.18 * sin(i * 0.91) + b.rand() * 0.28;
        b.face([last[j], last[j + 1], ridge[j + 1]], c, k, 0.79);
        b.face([last[j], ridge[j + 1], ridge[j]], c, k * (0.77 + 0.28 * b.rand()), 0.89);
      }
    last = ridge;
  }
  crags(b, k, [
    [-24, -41, 22, 14, 11],
    [31, -39, 16, 12, 9],
    [-2, -39, 28, 8, 9],
  ]);
  embankment(b, -57, 57, -28, 2, rock, sand);
  embankment(b, -17, 17, -19, 1, rock, sand, -28);
  crags(b, k, [
    [-19, -21, 7, 3, 7],
    [21, -21, 7, 2, 7],
    [15, -18, 6, 1.4, 4],
    [-11, -18, 6, 1, 4],
  ]);
  street(b, k, 1, 2, -32, 14, 5, [salt, sand, salt, 0xcea175], 'plain', 1);
  for (const x of [-24, -15, -4, 15, 23]) k.tree(b, x, 2, -28.3, 4 + b.rand() * 4, 12);
  for (const [x, z, w, h] of [
    [8, -23, 10, 4.33],
    [-7, -24, 8, 3.88],
    [0, -26, 5.5, 2.94],
  ]) {
    const roof = z + 2;
    terrace(b, x, 1, z, w, h, 4, salt);
    k.hip(b, x, 1 + h, z, w + 0.48, 4.56, h * 0.48, 0x4b4241);
    const contour = [2.25, 1.98, 1.47, 1.29, 1.24, 1.13, 0.78, 0.54, 0.29, 0.045];
    for (let j = 0; j < 9; j++) {
      const t = h + 0.88 + j * 0.32,
        v = contour[j],
        a = contour[j + 1];
      b.face(
        [
          [x - v, t, roof + 0.19],
          [x - a, t + 0.32, roof + 0.19],
          [x + a, t + 0.32, roof + 0.19],
          [x + v, t, roof + 0.19],
        ],
        salt,
        1.17,
      );
      for (const s of sides) b.column(x + s * v, t, roof + 0.21, 0.105, 0.32, salt, 0.105, 6, (a - v) * s);
    }
    glazing(b, x, h + 1.25, roof + 0.22, 0.77, 0.84, frame);
    b.block(x, 1, roof, 1.28, 2.31, 0.2, frame);
    if (b.town) inset(b, x, 1.04, roof + 0.12, 1.14, 2.21, craft.oak, 0.79);
    for (const s of sides)
      for (const u of [0.2, 0.384]) {
        const a = x + s * w * u;
        glazing(b, a, 1.64, roof + 0.02, 0.69, 1.41, frame);
        for (const r of sides) paint(b, a + r * 0.51, 1.62, roof + 0.06, 0.25, 1.44, frame);
      }
    b.block(x, 3.43, roof, w + 0.15, 0.12, 0.35, salt);
    if (w > 6) for (let j = -3; j <= 3; j++) glazing(b, x + (j * w) / 8, 3.67, roof + 0.02, 0.58, 0.71, oak);
  }
  trees(b, k, 12, 1, [
    [14, -22, 7],
    [2.5, -21.2, 5.2],
    [-12, -23, 6],
    [-2.86, -20, 4.61],
    [12.4, -20.1, 5.7],
  ]);
  // Roadside trees, white gateposts and coloured fruit baskets.
  for (const a of [-4.7, -9.44, 4.46, 6.2, 11.77]) {
    pilaster(b, a, 1, -20, 1.58, salt);
    b.column(a, 2.58, -20, 0.21, 0.26, salt, 0.019, 8);
  }
  surf(b, k, 17.8, -16, 8, 11);
  surf(b, k, -15, -17, 8, 8);
  for (let i = 0; i < 21; i++) {
    const a = 14.42 + 0.63 * i;
    k.tree(b, a, 1, -23.26 - 2.4 * sin(i * 12.75), 2.66 + 2.31 * b.rand(), 12);
  }
  k.porter(b, 7.36, 1, -19.67, 0x375252, -1, true);
  landing(b, k, 5, -10.3, 19, tile);
  landing(b, k, -6, -13.5, 13, frame);
  market(b, k, 9.62, 1, -20.04, tile, [gold, red, 0x91b237]);
  market(b, k, -8, 1, -20.29, frame, [red, gold, 0x659031]);
  boat(b, k, 10.65, -12.45, 6.3, frame, null, true);
  boat(b, k, -10.21, -10.44, 6.26, tile, salt);
}

function elmina(b, k) {
  const [rock, sand, , , , tile, frame] = k.region;
  embankment(b, -57, 57, -32, 1.07, rock, sand);
  for (let i = -5; i <= 5; i++) {
    k.crag(b, i * 8, -1, -43, 10, 7 + 3 * cos(i), 9, rock, 0x52633a);
    for (let j = 0; j < 3; j++) k.tree(b, i * 8 + b.rand() * 6, 1, -33 - b.rand() * 2, 6 + b.rand() * 6, 13);
  }
  street(b, k, -4, 1.07, -35, 11, 4.46, [0xcd7149, sand, 0xca9467, 0x885636], 'plain', 1);
  // Fishing village and bright hulls on the lagoon side, white castle on
  // the headland. Keep the working fish market separate from the monument.
  embankment(b, -33, -1.74, -18.5, 0.94, rock, sand, -32);
  street(b, k, -12, 0.94, -24, 5, 3.97, [0xf5b442, 0xffe18b, 0xbf6439, 0x589981], 'balcony', 1);
  market(b, k, -4.61, 0.94, -19.64, red, [0x80abaf, salt, glass]);
  market(b, k, -8.64, 0.94, -19.64, sea, [salt, 0x80abaf, glass]);
  landing(b, k, -2.98, -11.66, 15, sea);
  trees(b, k, 13, 0.94, [
    [-11, -19.6, 8],
    [-1.9, -21.4, 7],
    [-6, -21.6, 5.9],
    [-11.72, -22.5, 10],
    [-14, -20, 7],
  ]);
  crags(b, k, [
    [10, -24, 12, 3.52, 9],
    [18, -26, 9, 2.15, 7],
    [4, -21, 4, 1.83, 6],
    [14, -20, 5, 1.91, 5],
  ]);
  bastion(b, 9.4, -1.1, -23, 9.16, 3.54, rock, 7.81, 8);
  terrace(b, 9, 2.41, -23, 13.2, 3.18, 7.1, salt);
  for (let i = -5; i <= 5; ++i) paint(b, 9 + i, 4.55, -19.426, 0.42, 0.48, iron);
  terrace(b, 10.8, 5.59, -23.4, 5.61, 4.57, 5.64, salt);
  k.hip(b, 10.8, 10.16, -23.4, 6, 6.02, 1.21, tile);
  terrace(b, 5.15, 5.59, -23.3, 5.25, 2.82, 4.32, salt);
  k.hip(b, 5.15, 8.41, -23.3, 5.58, 4.56, 1.7, tile);
  pennant(b, 11.5, 10.24, -23.18, 3.6, tile, 1.4);
  for (let i = -2; i <= 2; i++) {
    for (let j = 0; j < 2; j++) glazing(b, 10.8 + i * 1.08, 6.39 + j * 1.86, -20.562, 0.47, 0.91, frame);
    glazing(b, 5.15 + i, 6.64, -21.11, 0.48, 0.93, oak);
  }
  for (const x of [3.37, 14.42]) {
    bastion(b, x, 1.3, -19.66, 2.44, 4.8, salt, 1.82, 5);
    b.column(x, 6.1, -19.66, 1.96, 0.21, sand, 2, 5);
    for (let j = -1; j <= 1; j++) b.block(x + j * 0.76, 6.22, -18.65, 0.48, 0.57, 0.65, salt);
  }
  // A sloping gun platform and a tidal band of exposed rock.
  terrace(b, 9, 2.47, -19.27, 8.54, 0.53, 1.25, salt);
  k.arches(b, 9, 2.99, -19.405, 1.97, 1.42, 1, sand);
  doors(b, 9, 2.99, -19.33, 1.35, 1.34);
  // Clear the outward batter even where the steps meet the landing.
  b.block(9, 2.39, -17.07, 2.45, 0.61, 3.33, sand);
  for (let j = 0; j < 14; j++) b.block(9, -0.34, -10.76 - 0.36 * j, 2.39, 0.53 + j * 0.215, 0.37, sand);
  for (const x of [7.78, 10.22]) {
    b.column(x, 0.94, -10.76, 0.071, 2.8, oak, 0.071, 5, 0, -4.68);
    for (const j of [0, 5, 10, 13]) b.column(x, 0.15 + j * 0.215, -10.76 - 0.36 * j, 0.084, 0.79, oak, 0.084, 6);
  }
  for (const u of [3.37, 14.42])
    for (let i = 0; i < 3; i++) {
      const a = u + (i - 1) * 0.73;
      paint(b, a, 6.25, -18.27, 0.43, 0.33, iron);
    }
  surf(b, k, 5.17, -16.33, 5.38, 9);
  surf(b, k, 14.7, -17.04, 6.52, 11);
  for (let j = 0; j < 16; j++) {
    const a = 19 + j * 0.58;
    k.tree(b, a, 1, -24.1 - 1.9 * sin(j * 1.76), 3.11 + b.rand() * 5, 13);
  }
  fishRacks(b, k, 18.58, 0.93, -18.73);
  embankment(b, 16.53, 29, -17.83, 0.93, rock, sand, -23);
  market(b, k, 22.56, 0.93, -19.12, gold, [glass, salt, sea]);
  landing(b, k, 20.37, -12.42, 12, frame);
  trees(b, k, 13, 1, [
    [18.67, -22, 9],
    [17, -20, 7],
    [20, -21, 11],
  ]);
  for (const [x, z, c] of [
    [4.62, -10, red],
    [1.48, -13.24, sea],
    [-8, -12.29, gold],
    [13.53, -12.41, 0x245398],
    [-5.1, -9, 0x33884c],
  ]) {
    boat(b, k, x, z, 5.9, c, null);
    pennant(b, x + 1.33, 0.64, z + 0.18, 1.96, c, 0.65);
    for (let j = 0; j < 2; j++) b.column(x - 1.18 + 1.38 * j, -0.23, z + 1.9, 0.042, 1.17, oak, 0.037, 5, 0.75, -1.81);
  }
}

function lisbon(b, k) {
  const [rock, sand, , , , tile, frame, plaster] = k.region;
  const colors = [salt, 0xe4a434, 0x9aafbc, plaster, 0xd6815b];
  // Alfama steps up the far bank, leaving open water round the bastion.
  for (let i = 0; i < 4; i++) {
    const top = 1.09 + i * 3.28,
      z = -28 - i * 6.95;
    embankment(b, -54, 54, z, top, rock, sand, z - 7);
    street(b, k, i % 2 ? -1 : 1, top, z - 3.19, 15, 4.28, colors, i ? 'plain' : 'shutters', 1);
    for (let j = -2; j <= 2; j++) k.tree(b, 10.38 * j - 6 + i, top, z - 0.85, 4 + b.rand() * 2, 14);
  }
  const x = 7.9,
    z = -21.98;
  bastion(b, x, -0.83, z, 6.84, 1.72, rock, 6.1, 6);
  b.column(x, 0.89, z, 6.09, 0.34, sand, 6, 6);
  terrace(b, x, 1.23, z, 10, 2.19, 5.85, sand);
  k.arches(b, x, 1.38, z + 2.93, 9.2, 1.25, 7, plaster);
  crenels(b, x, 3.42, z + 2.83, 9.6, plaster);
  terrace(b, x, 3.42, z - 0.74, 5.23, 7.63, 4.9, plaster);
  for (const y of [5.84, 8.57, 10.52]) b.block(x, y, z - 0.74, 5.51, 0.17, 5.18, sand);
  k.arches(b, x, 6.12, z + 1.73, 4.34, 1.9, 4, sand);
  gallery(b, x, 6.04, z + 1.73, 4.57, sand, sand);
  k.arches(b, x, 8.81, z + 1.73, 4.35, 1.35, 3, sand);
  for (let i = -1; i <= 1; i++) glazing(b, x + 1.35 * i, 4.1, z + 1.74, 0.55, 1.13, frame);
  crenels(b, x, 11.04, z + 1.49, 4.6, plaster);
  for (const s of sides)
    for (const [xx, y, zz, r] of [
      [4.85, 2.37, 2.78, 0.62],
      [2.58, 9.77, 1.63, 0.55],
      [2.58, 9.77, -3.1, 0.55],
    ]) {
      const u = x + s * xx,
        v = z + zz;
      b.column(u, y - 0.68, v, 0.1, 0.83, sand, r, 10);
      k.turret(b, u, y, v, r, 2.19, plaster, sand);
      dome(b, u, y + 2.36, v, r * 1.25, 0.97, sand);
    }
  arcadeTrim(b, x, 6.21, z + 1.84, 4.34, 1.9, 4, sand);
  arcadeTrim(b, x, 8.81, z + 1.81, 4.35, 1.35, 3, sand);
  for (let j = -4; j <= 4; j++) {
    b.block(x + j * 0.5, 5.61, z + 2.11, 0.18, 0.48, 0.54, sand);
    if (Math.abs(j) < 4) paint(b, x + j * 1.314, 1.51, z + 2.95, 0.68, 0.71, oak);
  }
  for (const s of sides) b.column(x + s * 2.51, 3.39, z + 1.64, 0.18, 6.12, sand, 0.17, 8);
  pennant(b, x, 11.05, z - 0.75, 3.31, red, 1.18);
  for (const s of sides) {
    const side = x + s * 2.64;
    for (let j = 0; j < 3; j++)
      for (let i = -1; i <= 1; i++) {
        const y = 4.23 + j * 2.16,
          v = z - 0.76 + i * 1.21;
        b.block(side, y, v, 0.08, 0.94, 0.45, glass);
        b.block(side, y - 0.12, v, 0.21, 0.13, 0.61, sand);
      }
  }
  k.porter(b, x + 3.57, 1.23, z + 3.69, frame, -1, false);
  for (const [u, v] of [
    [-2.81, 4.32],
    [-1.95, 4.41],
    [2.04, 4.11],
  ]) {
    b.block(x + u, 1.23, z + v, 0.73, 0.61, 0.61, 0xb97845);
    glazing(b, x + u, 1.31, z + v + 0.32, 0.49, 0.37, 0x75a9cc);
  }
  for (let i = 0; i < 7; i++) b.block(x - 3.71, 1.05, z - 3.98 - i * 0.36, 1.28, 0.17, 0.349, oak);
  landing(b, k, -6.45, -12.6, 34, frame);
  market(b, k, -8.9, 1.09, -29.1, frame, [salt, sea, salt]);
  boat(b, k, -9.7, -10.6, 6.64, tile, salt);
  boat(b, k, 4.24, -10.6, 5.71, frame, null);
  for (let j = -1; j <= 1; j++) glazing(b, 4.55 + j * 0.57, 0.65, -10.19 + j * 0.087, 0.46, 0.41, 0x75a9cc);
}

function amsterdam(b, k) {
  const [rock, sand] = k.region;
  const brick = 0x844134,
    waterway = -16;
  embankment(b, -53, 53, -34, 1, rock, sand);
  embankment(b, -40, -11, waterway, 1, brick, salt, -34);
  embankment(b, -3, 10.38, waterway - 3, 1, brick, salt, -34);
  embankment(b, 18.5, 40, waterway - 2, 1, brick, salt, -34);
  // The opening is real. Two curved soffits carry the changing thickness
  // of the bridge and keep the water and boat visible under the crown.
  for (const mid of [-7, 14.42]) {
    for (let i = 0; i < 28; i++) {
      const pt = (u, top, d) => [
        mid + 4.13 * u,
        top ? 3.41 - u * u * 1.77 : -0.38 + 3.18 * Math.sqrt(Math.max(0, 1 - u * u)),
        waterway + d,
      ];
      const u = i / 14 - 1,
        v = (i + 1) / 14 - 1;
      for (const s of sides) b.face([pt(u, 0, s), pt(u, 1, s), pt(v, 1, s), pt(v, 0, s)], brick);
      for (const t of [0, 1]) b.face([pt(u, t, -1), pt(u, t, 1), pt(v, t, 1), pt(v, t, -1)], sand);
      const [x, y, z] = pt(u, 1, 1),
        [, j] = pt(v, 1, 1);
      b.column(x, y + 0.64, z, 0.054, j - y, iron, 0.054, 4, 4.13 / 14);
      b.column(x, y, z, 0.039, 0.64, iron, 0.039, 4);
      const [a, d] = pt(u, 0, 1),
        [, h] = pt(v, 0, 1);
      b.column(a, d, z + 0.09, 0.125, h - d, salt, 0.125, 5, 4.13 / 14);
    }
    for (const s of sides)
      for (let j = 0; j < 5; j++) b.block(mid + s * (4.1 + j * 0.4), 0, -17.34, 0.41, 1.65 - j * 0.13, 4.68, brick);
  }
  for (const [x, z, n] of [
    [-15, -21, 3],
    [0.27, -22, 2],
    [24.05, -22, 4],
    [-3, -38, 15],
  ]) {
    for (let i = 0; i < n; i++) {
      const u = x + (i - (n - 1) / 2) * 3.35,
        v = z - b.rand() * 1.29,
        h = 5.1 + 1.6 * Math.floor(b.rand() * 3);
      k.quayHouse(b, u, 1, v, 3.22, h, i, k.region, 'gables', z > -30);
      for (let j = 0; j < 5; j++) b.block(u, h + 1.29 + j * 0.36, v + 1.76, 3.34 - j * 0.6, 0.074, 0.19, salt);
      b.column(u, h + 2.42, v + 2.48, 0.029, -1.88, iron, 0.029, 4);
    }
  }
  k.mill(b, 7.7, 4.26, -23);
  bastion(b, 7.7, 1, -23, 2.65, 3.26, brick, 2.48, 8);
  b.column(7.7, 4.09, -23, 2.61, 0.21, salt, 2.61, 8);
  k.arches(b, 7.7, 1.11, -20.33, 1.61, 2.33, 1, sand);
  for (let j = 0; j < 16; j++) {
    const a = (j * PI) / 8;
    b.column(7.7 + 1.91 * cos(a), 6.51, -23 + 1.91 * sin(a), 0.042, 0.72, salt, 0.042, 5);
  }
  pennant(b, 7.7, 10.49, -23, 1.82, red);
  for (const mid of [-7, 14.42])
    for (const s of sides) {
      const a = mid + 3.26 * s;
      b.column(a, 2.28, -15, 0.07, 1.77, iron, 0.062, 6);
      b.column(a, 4.06, -15, 0.21, 0.41, 0xffd58b, 0.17, 6);
      b.column(a, 4.47, -15, 0.23, 0.24, iron, 0.037, 6);
    }
  for (let i = 0; i < 10; i++) {
    const a = 10.8 + 0.86 * i;
    k.tree(b, a, 1, -34.56, 3.59 + b.rand() * 2.87, 15);
  }
  trees(b, k, 15, 1, [
    [-11.71, -17.87, 5.1],
    [3.97, -21.11, 4.19],
    [19.16, -20.06, 6.16],
    [-2.3, -19.7, 4.21],
  ]);
  k.porter(b, -6.16, 3.39, -16, red, -1, false);
  market(b, k, 2.1, 1, -20.18, red, [red, 0xedcc67, salt]);
  landing(b, k, 21.71, -13.21, 13, brick);
  k.porter(b, 15.41, 3.34, -15.84, sea, -1, true);
  boat(b, k, 14.52, -11.39, 5.1, sea, null);
  boat(b, k, -7.58, -12.66, 5, sea, null, true);
  boat(b, k, 5.87, -13.44, 7.46, brick, null, true);
}

// Stone watch on the Vieux-Port. The square lantern tower and the little
// turret sit above the fishing fleet, with a hilltop shrine in the distance.
function marseille(b, k) {
  const [rock, sand, , , , tile, frame, plaster] = k.region;
  const pastel = [0xe68748, 0xf0b47b, 0xf8dca4, 0xe1b492, 0xfbd69b];
  crags(b, k, [
    [-32, -49, 25, 17, 14],
    [-8, -47, 18, 13, 9],
    [12, -48, 22, 8, 13],
    [38, -48, 24, 19, 15],
  ]);
  terrace(b, -7.7, 6.58, -47, 9, 6.5, 5, plaster);
  k.hip(b, -7.7, 13.06, -47, 9.51, 5.34, 2.27, tile);
  terrace(b, -5.9, 12, -45.82, 2.75, 6, 2.82, plaster);
  k.arches(b, -5.9, 15.43, -44.38, 2.54, 1.89, 2, sand);
  dome(b, -5.9, 18, -45.82, 1.53, 1.67, gold);
  for (let i = 0; i < 2; i++) {
    const y = 1.1 + i * 3.34,
      z = -26.5 - 7 * i;
    embankment(b, -54, 54, z, y, rock, sand, z - 8);
    street(b, k, 3 - i, y, z - 3.49, 16, 4.17, pastel, i ? 'plain' : 'shutters', 2);
  }
  embankment(b, 5.21, 37, -17.57, 1.22, rock, sand, -26.5);
  embankment(b, -36, -4.51, -16.67, 1.06, rock, sand, -26.5);
  terrace(b, 12.36, 1.22, -21.46, 13.64, 3.46, 6, 0xc98c5f);
  for (let i = 0; i < 13; i++) {
    const x = 6.67 + i * 0.94;
    paint(b, x, 3.51, -18.438, 0.34, 0.46, iron);
    if (i % 2 === 0) b.block(x, 4.63, -18.57, 1.42, 0.51, 0.73, sand);
  }
  k.turret(b, 6.97, 1.22, -19.86, 1.88, 6.12, sand);
  const x = 10.66,
    z = -21.41;
  terrace(b, x, 3.61, z, 3.57, 6.88, 3.59, 0xdca375);
  for (const s of sides) b.block(x + s * 1.69, 4.68, z + 1.74, 0.29, 5.64, 0.28, sand);
  for (let i = 0; i < 3; i++) {
    glazing(b, x, 5.12 + i * 1.61, z + 1.81, 0.61, 1.15, plaster);
    b.block(x, 6.43 + i * 1.61, z, 3.71, 0.11, 3.77, sand);
  }
  for (let i = -3; i <= 3; i++) b.block(x + i * 0.48, 9.75, z + 1.92, 0.23, 0.58, 0.35, sand);
  terrace(b, x, 10.49, z, 2.37, 1.8, 2.37, plaster);
  k.arches(b, x, 10.58, z + 1.195, 2.16, 1.42, 2, sand);
  k.hip(b, x, 12.27, z, 2.68, 2.7, 1.13, tile);
  pennant(b, x, 12.91, z, 1.42, frame);
  street(b, k, -12.44, 1.06, -21.16, 4, 3.62, pastel, 'shutters');
  trees(b, k, 16, 1.22, [
    [16.41, -19.15, 6.97],
    [18.26, -18.59, 5.48],
    [19.13, -18.42, 7.72],
  ]);
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 11; j++) {
      const a = 8.74 + j * 0.96;
      paint(b, a, 1.33 + 0.423 * i, -18.433, 0.94, 0.406, sand, 0.66 + 0.17 * b.rand());
    }
  market(b, k, 12.44, 1.22, -18.11, frame, [salt, 0x9fa783, 0xe1ce99]);
  k.porter(b, 10.14, 1.22, -18.06, 0xb74831, -1, false);
  terrace(b, 1.14, 6.8, -47, 10, 3.56, 4, 0xb47c58);
  k.hip(b, 1.14, 10.32, -47, 10.26, 4.35, 1.23, tile);
  landing(b, k, 18.43, -12.51, 12, frame);
  street(b, k, 28.14, 1.22, -20.89, 4, 4.14, pastel, 'shutters', 2);
  market(b, k, -8, 1.06, -17.91, frame, [salt, 0xeac548, sea]);
  landing(b, k, 4.49, -10.9, 15, 0x358ba4);
  for (const [x, z, w, c, cloth] of [
    [-5.3, -12.8, 6.22, sea, salt],
    [-11, -10.74, 5.46, tile, rope],
    [8.37, -12.64, 4.17, 0x298cac, null],
    [13.27, -13.64, 5.8, frame, 0xf5daae],
    [0.4, -18.58, 7.19, red, salt],
  ]) {
    boat(b, k, x, z, w, c, cloth);
    if (!cloth) b.column(x, 0.51, z, 0.047, 4.86, oak, 0.031, 5);
  }
}

function alexandria(b, k) {
  const [rock, sand, , , , tile, frame, plaster] = k.region;
  const plasterwork = [plaster, sand, 0xd9a66c, salt];
  embankment(b, -55, 55, -38, 1.08, rock, sand);
  street(b, k, 0, 1.08, -45, 23, 4.15, plasterwork, 'flat', 2);
  street(b, k, 0, 1.08, -41, 18, 4.95, plasterwork, 'flat', 1);
  embankment(b, -23, -2.72, -25.4, 1.16, rock, sand, -38);
  for (const [x, z, y, r] of [
    [-5.42, -30, 1.16, 2.36],
    [-13.57, -31, 1.16, 3.17],
    [25, -43, 1.08, 3.11],
  ]) {
    terrace(b, x, y, z, r * 2.53, 5.25, r * 2.34, plaster);
    k.arches(b, x, y + 0.2, z + r * 1.17 + 0.052, r * 2.31, 3.74, 4, sand);
    dome(b, x, y + 5.24, z, r, r * 0.88, frame);
    const a = x + r * 1.14;
    for (const [h, width] of [
      [9.53, 0.91],
      [12.69, 0.66],
      [15.5, 0.41],
    ]) {
      b.column(a, y, z, width, h, plaster, width, 8);
      b.column(a, y + h - 0.45, z, width, 0.42, sand, width + 0.43, 8);
    }
    dome(b, a, y + 15.5, z, 0.64, 1.13, frame);
  }
  // Qaitbay's four towers stand proud of the square keep, above a
  // separate sloping breakwater that hooks round the entrance to the east.
  const x = 8.92,
    z = -24.61;
  bastion(b, x, -1.4, z, 10.84, 3.51, rock, 9.61, 8);
  terrace(b, x, 2.1, z, 15.84, 2.67, 12.34, 0xc09a62);
  if (b.town)
    for (const side of sides)
      for (let j = 0; j < 3; j++)
        inset(b, x + side * (1.57 + (j + 0.5) * 2.11), 2.13, z + 6.184, 2.11, 2.31, craft.limestone, 1.04, 0xe2be89);
  crenels(b, x, 4.77, z + 6.07, 15.81, sand);
  k.arches(b, x, 2.16, z + 6.19, 3.1, 2.42, 1, plaster);
  for (const s of sides)
    for (let j = 0; j < 6; j++) paint(b, x + s * (2.13 + j * 0.93), 3.67, z + 6.2, 0.21, 0.5, iron);
  terrace(b, x, 4.77, z, 8.86, 7.06, 8.35, sand);
  if (b.town)
    for (let i = -1; i <= 1; i++)
      for (let j = 0; j < 3; j++)
        inset(b, x + i * 2.05, 4.79 + j * 2.23, z + 4.184, 2.05, 2.23, craft.limestone, 1.2, 0xffedd0);
  crenels(b, x, 11.81, z + 4.09, 8.86, plaster);
  for (const s of sides)
    for (const u of sides) {
      const a = x + s * 4.25,
        v = z + u * 4.03;
      k.turret(b, a, 4.73, v, 1.25, 7.63, plaster);
      for (let i = 0; i < 3; i++) b.column(a, 5.09 + i * 1.74, v, 1.51 - i * 0.057, 0.085, sand, 1.55 - i * 0.057, 12);
    }
  for (let j = 0; j < 3; j++)
    for (let i = -3; i <= 3; i++) {
      paint(b, x + 0.79 * i, 5.41 + 1.97 * j, z + 4.19, 0.21, 0.71, iron);
      paint(b, x + 0.79 * i, 6.12 + 1.97 * j, z + 4.19, 0.41, 0.14, plaster);
    }
  for (let j = -7; j <= 7; j++) b.block(x + j * 0.43, 11.1, z + 4.27, 0.23, 0.56, 0.34, plaster);
  terrace(b, x, 11.83, z, 3.14, 1.92, 3.24, sand);
  crenels(b, x, 13.75, z + 1.52, 3.15, plaster);
  k.arches(b, x, 12.04, z + 1.64, 2.8, 1.18, 3, plaster);
  pennant(b, x, 13.75, z, 2.79, red, 1.2);
  embankment(b, 18, 43, -18, 1.15, rock, sand, -32);
  trees(b, k, 17, 1.15, [
    [-3.29, -26.63, 6.2],
    [-8.7, -27, 7.4],
    [-11.64, -27.53, 6.57],
    [20, -21.43, 8.8],
    [22, -19, 7.31],
    [26, -22, 9],
  ]);
  for (let i = -4; i <= 6; i++)
    if (Math.abs(i) > 1)
      k.crag(b, x + 2.19 * i, -0.66, -15.97 + 0.42 * cos(i), 1.68, 1.64 + b.rand(), 1.54, rock, sand);
  doors(b, x, 2.11, z + 6.24, 2.28, 2.41);
  for (let i = 0; i < 13; i++) b.block(x, -0.32, -11.08 - i * 0.35, 3.13, 0.54 + 0.16 * i, 0.36, sand);
  for (const s of sides) {
    for (let i = 0; i < 13; i++) b.block(x + s * 1.62, -0.31, -11.08 - i * 0.35, 0.33, 0.98 + 0.16 * i, 0.36, plaster);
    k.porter(b, x + s * 2.13, 2.11, z + 7.5, s > 0 ? frame : tile, -1, false);
  }
  for (const s of sides) {
    b.block(x + 1.42 * s, 2.1, z + 6.23, 0.34, 2.48, 0.55, plaster);
    for (let j = 0; j < 7; j++) b.block(x + 1.36 * s, 2.17 + 0.34 * j, z + 6.34, 0.56, 0.22, 0.49, sand);
  }
  surf(b, k, 16, -14.75, 6.43, 8);
  k.porter(b, 7.71, 2.11, -16.64, frame, -1, false);
  market(b, k, 20.81, 1.15, -19.58, frame, [sea, rope, salt]);
  landing(b, k, 20.04, -12.61, 12, tile);
  landing(b, k, -4.93, -16.01, 21, frame);
  market(b, k, -6.61, 1.16, -26.63, tile, [0x6e8065, salt, rope]);
  boat(b, k, 14.97, -11.39, 5.41, sea, salt);
  boat(b, k, -10.23, -14.61, 6.4, tile, rope);
  boat(b, k, -0.74, -14.65, 5.56, frame, null, true);
}

// Ring in the vertical plane normal to each gun axis. The small recess
// in the last ring makes the bores read from the waterline as well.
function carronade(b, x, y, z, a) {
  const ring = (t, r) =>
    Array.from({ length: 9 }, (_, i) => {
      const u = r * cos((i * 2 * PI) / 9);
      return [x + t * cos(a) - u * sin(a), y + t * 0.11 + r * sin((i * 2 * PI) / 9), z + t * sin(a) + u * cos(a)];
    });
  const muzzle = ring(1.14, 0.19);
  b.band(ring(0, 0.22), ring(1, 0.17), iron);
  b.band(ring(0.96, 0.21), muzzle, 0x7c5e3e);
  b.band(muzzle, ring(1.14, 0.12), 0xb9884d);
  b.face(ring(1.13, 0.12), iron, 0.16);
}

function havana(b, k) {
  const [rock, sand, , , , tile, frame] = k.region;
  const walls = [0x3b9d9c, 0xe87357, 0xf2bd49, 0x638bb1, 0xe5986d, 0xc94f44];
  // Across the gap between the two walls is a painted pier and shipwrights'
  // quarter. Leave blue water in the gap even with the smallest starter ship.
  crags(b, k, [
    [-17, -52, 32, 5, 11],
    [28, -53, 32, 5, 14],
    [8, -50, 17, 6, 8],
  ]);
  embankment(b, -57, 56, -32, 1.08, rock, sand);
  street(b, k, 2, 1.08, -35, 18, 4.5, walls, 'balcony', 2);
  embankment(b, -37, 0.76, -19.85, 1.27, rock, sand, -32);
  street(b, k, -8.11, 1.27, -23.78, 4, 4.3, walls, 'balcony', 2);
  embankment(b, 14.31, 51, -15.47, 1.16, rock, sand, -32);
  street(b, k, 24.17, 1.16, -19.63, 5, 3.91, walls, 'balcony', 2);
  // Tapered lighthouse above Morro's sharply angled seaward gun platform.
  crags(b, k, [
    [8, -24, 8.14, 4.37, 8],
    [11.21, -20.6, 5.7, 3.86, 4.48],
    [4.66, -18.87, 3.83, 4.93, 3.01],
    [5.52, -17.12, 2.06, 3.77, 3.04],
    [12.92, -17.82, 2.81, 3.66, 3.81],
    [10.84, -16.16, 1.86, 2.46, 2.31],
  ]);
  // Second spur protects the opposite side of the narrow harbour entrance.
  embankment(b, -7.88, -1.86, -16.4, 1.25, rock, sand, -20.25);
  bastion(b, -2.83, -0.67, -16.82, 2.62, 3.02, rock, 1.93, 7);
  k.turret(b, -2.71, 2.33, -16.88, 0.68, 1.94, sand, tile);
  for (let j = 0; j < 4; j++) b.block(-7.54 + j * 0.78, 1.24, -16.59, 0.41, 0.53, 0.39, sand);
  bastion(b, 8.99, -0.55, -22.6, 7.62, 5.46, rock, 6.27, 5);
  b.column(8.99, 4.91, -22.6, 6.46, 0.31, sand, 6.46, 5);
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * PI) / 5,
      d = ((i + 1) * 2 * PI) / 5;
    const pt = (t, r, y) => [
      8.99 + r * ((1 - t) * cos(a) + t * cos(d)),
      y,
      -22.6 + r * ((1 - t) * sin(a) + t * sin(d)),
    ];
    b.face([pt(0, 6.43, 5.18), pt(0, 6.43, 6.01), pt(1, 6.43, 6.01), pt(1, 6.43, 5.18)], sand);
    for (let j = 0; j < 4; j++) {
      const t = 0.125 + j * 0.25;
      b.face(
        [pt(t - 0.046, 6.48, 5.43), pt(t - 0.046, 6.48, 5.93), pt(t + 0.046, 6.48, 5.93), pt(t + 0.046, 6.48, 5.43)],
        iron,
      );
      const [x, y, z] = pt(t, 6.47, 5.59);
      carronade(b, x, y, z, (a + d) / 2);
    }
  }
  k.light(b, 8.35, 5.22, -22.82, 6.57, 0xf5d49e);
  for (let i = 0; i < 4; i++)
    b.column(8.35, 6.22 + 1.32 * i, -22.82, 0.96 - 0.086 * i, 0.082, sand, 0.97 - 0.086 * i, 12);
  k.turret(b, 13.28, 4.46, -20.22, 0.52, 1.98, sand, tile);
  k.turret(b, 4.47, 4.54, -19.17, 0.74, 2.64, sand, tile);
  pennant(b, 11.86, 5.22, -21.28, 4.36, red);
  trees(b, k, 18, 1.16, [
    [-6.13, -21, 8.5],
    [0.38, -21.17, 9.34],
    [-10.1, -21.48, 7.1],
    [14.83, -17.46, 6.1],
    [19, -16.41, 7.63],
  ]);
  surf(b, k, 9.42, -15.93, 12.12, 18);
  surf(b, k, 4.61, -17.27, 7, 8);
  for (let j = 0; j < 12; j++) {
    b.grass(6.18 + j * 0.62, 0.32 + 0.29 * cos(j), -15.94, 0.97, 1.31, 5, 0x728a52);
  }
  k.porter(b, 15.02, 1.16, -15.91, red, -1, true);
  market(b, k, 16.59, 1.16, -16.67, sea, [red, gold, 0x59943b]);
  landing(b, k, -5.48, -12.79, 8, tile);
  k.yard(b, -10.36, 1.27, -21.02, frame);
  market(b, k, 21.23, 1.16, -16.69, gold, [0xb24625, 0x5b872e, rope]);
  landing(b, k, 19.13, -10.79, 11, frame);
  boat(b, k, 10.57, -11.17, 6.19, sea, null, true);
  boat(b, k, -9.27, -12.43, 5.98, tile, salt);
}

// Cartagena: a massive gate with three sea arches, ochre clock
// tower and cupola rooftops above a low band of stone and flowering balconies.
function cartagena(b, k) {
  const [rock, sand, , , , tile, frame, plaster] = k.region;
  const ochre = 0xf1ac34;
  const paintwork = [0xd56531, 0xffb132, 0x7bc5af, 0xca4a35, 0xf0c052, 0xa95138];
  crags(b, k, [
    [-23, -54, 28, 7, 12],
    [21, -53, 33, 9, 12],
  ]);
  embankment(b, -54, 54, -22.72, 1.12, rock, sand);
  street(b, k, 0, 1.12, -37, 19, 4.4, paintwork, 'plain', 2);
  street(b, k, -6, 1.12, -27.78, 5, 4.27, paintwork, 'balcony', 2);
  street(b, k, 22.18, 1.12, -27.42, 4, 4.37, paintwork, 'balcony', 2);
  for (const [x, z, h] of [
    [-4.48, -33, 10.68],
    [2.83, -34, 8],
    [16.45, -33.32, 10.24],
  ]) {
    terrace(b, x, 1.12, z, 4.36, h, 4.57, ochre);
    k.arches(b, x, h - 1.4, z + 2.3, 3.83, 1.99, 3, plaster);
    dome(b, x, h + 1.12, z, 2.24, 2.38, tile);
    for (const s of sides) b.column(x + 2 * s, h + 0.46, z + 2, 0.29, 1.71, plaster, 0.03, 6);
  }
  const x = 8.73,
    z = -22.16;
  terrace(b, x, -0.5, z, 16.16, 4.02, 4.42, 0xb28c65);
  for (let i = -1; i <= 1; i++) {
    const a = x + i * 2.97;
    terrace(b, a, 0.89, z + 0.67, 2.94, i ? 2.84 : 3.17, 4.08, ochre);
    k.arches(b, a, 1.04, z + 2.73, 2.74, i ? 2.14 : 2.52, 1, plaster);
  }
  for (const s of sides) {
    k.turret(b, x + s * 7.84, 3.02, z + 1.88, 0.57, 2.06, sand, tile);
    b.column(x + s * 5.81, 3.7, z + 2.24, 0.064, 2.96, oak, 0.054, 5);
    for (let j = 0; j < 3; j++) paint(b, x + s * (5.15 + j * 0.92), 2.25, z + 2.23, 0.28, 0.51, iron);
  }
  terrace(b, x, 3.52, z, 6.77, 2.43, 4.67, ochre);
  k.arches(b, x, 4.21, z + 2.36, 5.96, 1.35, 5, plaster);
  terrace(b, x, 5.95, z, 3.68, 2.81, 3.83, ochre);
  k.arches(b, x, 6.09, z + 1.945, 3.26, 2.28, 2, plaster);
  b.column(x, 8.76, z, 1.79, 2.93, ochre, 1.79, 8);
  b.column(x, 11.69, z, 1.96, 0.19, salt, 1.96, 8);
  b.column(x, 11.88, z, 1.92, 2.85, 0xa54839, 0.32, 8);
  for (let i = 0; i < 8; i++)
    b.column(
      x + 1.91 * cos((i * PI) / 4),
      11.88,
      z + 1.91 * sin((i * PI) / 4),
      0.084,
      2.84,
      salt,
      0.045,
      5,
      -1.61 * cos((i * PI) / 4),
      -1.61 * sin((i * PI) / 4),
    );
  b.column(x, 14.71, z, 0.22, 0.82, gold, 0.032, 7);
  for (const [r, c] of [
    [1.26, plaster],
    [1.08, iron],
    [0.96, salt],
  ]) {
    const v = z + 1.89 - 0.068 * r;
    b.face(
      Array.from({ length: 24 }, (_, j) => [x + r * cos((j * PI) / 12), 10.25 + r * sin((j * PI) / 12), v]),
      c,
    );
  }
  for (let j = 0; j < 12; j++)
    paint(b, x + 0.84 * cos((j * PI) / 6), 10.18 + 0.84 * sin((j * PI) / 6), z + 1.88, 0.075, 0.14, iron);
  for (const [dx, dy] of [
    [0.67, 0.31],
    [-0.32, 0.51],
  ])
    b.column(x, 10.25, z + 1.92, 0.063, dy, iron, 0.034, 5, dx);
  embankment(b, -13, 18, -16.68, 1, rock, sand, -23);
  for (const a of [-3.16, 2.48, 14.96]) market(b, k, a, 1, -18.13, a === 2.48 ? red : sea, [gold, red, 0x76ac3a]);
  trees(b, k, 19, 1, [
    [-7, -19.43, 5.3],
    [-12, -21.4, 6],
    [0.31, -20.55, 5.71],
    [17.73, -18.54, 6.69],
  ]);

  arcadeTrim(b, x, 4.21, z + 2.44, 5.96, 1.35, 5, plaster);
  arcadeTrim(b, x, 6.09, z + 1.99, 3.26, 2.32, 2, plaster);
  for (const i of [-1, 0, 1]) {
    const u = x + 2.97 * i;
    if (i) doors(b, u, 1.06, z + 2.81, 2.02, 2.01);
    for (const s of sides) pilaster(b, u + s * 1.31, 1.08, z + 2.83, 2.37, plaster);
  }
  for (const a of [4.94, 6.25, 11.95]) k.porter(b, a, 1, -18.31, a < 5 ? tile : frame, a < 6 ? 1 : -1, false);
  market(b, k, 20.7, 1.12, -24.05, gold, [red, gold, sea]);
  market(b, k, 25.17, 1.12, -24.05, red, [gold, 0x6b9231, 0xf6bd7d]);
  landing(b, k, 21.17, -16.44, 14, frame);
  landing(b, k, 9.08, -10.41, 14, red);
  landing(b, k, -3.99, -11.13, 13, frame);
  boat(b, k, 13.46, -11.32, 5.31, tile, null, true);
  boat(b, k, -7.48, -12.44, 5.56, sea, null);
}

export function buildAtlantic(b, p, k) {
  const build = [capeTown, elmina, lisbon, amsterdam, marseille, alexandria, havana, cartagena][p - 12];
  build(b, k);
}
