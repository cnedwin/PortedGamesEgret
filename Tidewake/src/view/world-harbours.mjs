// Pairs follow the voyage chart. The quay, offshore rocks and seabed sample
// one palette, but each settlement has its own skyline and waterfront.
import { porter, sampan } from './port-towns.mjs';
const zones = [
  // Cliff, sand, distant ridge, leaf, shoots, roof, timber, lime.
  [0x665347, 0xedd7a0, 0x2b6560, 0x25643b, 0xa3bf51, 0xb75131, 0x7b3923, 0xffe6af],
  [0x78584b, 0xf6bf74, 0x30514d, 0x2c5432, 0x87ad37, 0x96381b, 0x593626, 0xffdc94],
  [0x995a39, 0xf3c793, 0x8e5848, 0xb57b46, 0xc59e5c, 0xd1a272, 0x744123, 0xffeed4],
  [0xa48566, 0xffebc0, 0x537559, 0x457538, 0x9eb24b, 0x955035, 0x683c2d, 0xffefd6],
  [0x706660, 0xcbc6aa, 0x4d596c, 0x616b3c, 0xadb558, 0x78472d, 0x30505b, 0xfdf2d7],
  [0x786958, 0xd2b584, 0x526675, 0x3a5a36, 0x96a958, 0xb45335, 0x325057, 0xfeeacc],
  [0x987d67, 0xecd5a9, 0x627379, 0x56603a, 0x9c9f4f, 0xb64c22, 0x365e64, 0xffdfb5],
  [0x775954, 0xffdfaf, 0x367265, 0x287048, 0x8bbb44, 0xb45232, 0x216368, 0xffdc9d],
  [0x735a53, 0xedc291, 0x496467, 0x39623c, 0x97b64f, 0xa64129, 0x445c77, 0xffe2b5],
  [0x7d6560, 0xdbc5aa, 0x665461, 0x787542, 0xafa960, 0x885433, 0x644337, 0xfbe6ae],
  [0x675456, 0xf5d499, 0x414f64, 0x376442, 0x8bab4d, 0x965635, 0x713321, 0xffdfae],
  [0x80625c, 0xf8d39e, 0x3d635f, 0x2e6943, 0x9bc441, 0x875533, 0x653f21, 0xffe6b7],
];
export const foreignRegions = zones.flatMap((z) => [z, z]);
export const foreignWaters = [
  // Sandbars, blue water, absorption length, haze, key light, sky gain.
  [0x76baaa, 0x145a75, 8.2, 0xc1d6c6, 0xffebc2, 1.02],
  [0x83d9b9, 0x095372, 10.1, 0x95d7e1, 0xfff0c7, 1.09],
  [0x6b9e89, 0x17435a, 6.1, 0xe5caa3, 0xffc386, 0.87],
  [0x69cbbb, 0x114a70, 9.4, 0xabcbd4, 0xffe8ba, 1.01],
  [0x75b7a9, 0x1a5379, 7.3, 0xeac8ab, 0xffd496, 0.96],
  [0x72c1bf, 0x204361, 8.6, 0xe9b48b, 0xffb574, 0.8],
  [0xa0deba, 0x155d72, 10.5, 0xbfdcd1, 0xffefc2, 1.09],
  [0x8cd7bc, 0x165169, 11, 0xbcd8dc, 0xffe9ca, 1.06],
  [0x558c96, 0x132e51, 6.7, 0xbcc4d1, 0xffeedb, 0.93],
  [0x7ba596, 0x224e66, 6.3, 0xd6c3a5, 0xffdcac, 0.92],
  [0x70ab9b, 0x215472, 7.4, 0xddc6b4, 0xffd6a0, 0.97],
  [0x557e7b, 0x1f384c, 5.4, 0xa9b6ba, 0xe8effc, 0.79],
  [0x6db8c6, 0x143773, 10.3, 0xc4d9e8, 0xffedc8, 1.04],
  [0x8acaca, 0x184978, 8.7, 0xead4b8, 0xffdda7, 1.02],
  [0x82decd, 0x115e87, 11.8, 0xb5d9f1, 0xfff6da, 1.09],
  [0x84ceb2, 0x15586f, 9.7, 0xffcab6, 0xffcf98, 0.94],
  [0x6cb7ae, 0x195672, 8.6, 0xffd0b7, 0xffcf9b, 0.97],
  [0x839582, 0x284353, 5.3, 0xc9c3ae, 0xffddb5, 0.95],
  [0x548995, 0x183751, 6.6, 0xb5bac8, 0xffe3c6, 0.91],
  [0x6f9395, 0x153c53, 6.2, 0xb9c2cd, 0xf1eae6, 0.82],
  [0x6ebfb5, 0x17416a, 8.2, 0xded3c4, 0xffd0aa, 0.98],
  [0x87dacf, 0x134774, 11.4, 0xb2dcec, 0xfff4db, 1.11],
  [0x6aadb0, 0x163864, 8.9, 0xb2c9df, 0xffe8ca, 0.99],
  [0x8ae4cc, 0x095573, 12.2, 0xaddbee, 0xfff6d8, 1.1],
];
export const harbours = [
  // Profile, coastal relief, tree habit (see tree in sea-coasts).
  ['Manila • Santiago gate', 0.72, 1],
  ['Makassar • boatyards', 1.18, 1],
  ['Kozhikode • spice piers', 0.57, 1],
  ['Galle • light and ramparts', 0.72, 1],
  ['Muscat • twin forts', 1.56, 1],
  ['Aden • cisterns', 1.82, 1],
  ['Kilwa • coral vaults', 0.49, 3],
  ['Mozambique • island fort', 0.37, 1],
  ['Cape Town • Table Mountain', 1.41, 2],
  ['Elmina • castle', 0.68, 1],
  ['Lisbon • Belém', 0.89, 2],
  ['Amsterdam • gables', 0.29, 0],
  ['Marseille • old harbour', 1.07, 2],
  ['Alexandria • Qaitbay', 0.39, 1],
  ['Havana • Morro', 0.58, 1],
  ['Cartagena • sea walls', 0.74, 3],
  ['Salvador • upper town', 0.97, 1],
  ['Montevideo • Cerro', 0.58, 0],
  ['Valparaíso • hillside lifts', 1.52, 2],
  ['Callao • guano islets', 0.82, 0],
  ['Acapulco • San Diego', 1.24, 1],
  ['Honolulu • crater rim', 1.11, 1],
  ['Sydney • harbour heads', 0.72, 0],
  ['Papeete • Moorea', 1.72, 1],
];
const cream = 0xffebc9,
  dark = 0x26252a,
  brass = 0xf3ae46,
  oak = 0x613a29;
const { sin, cos, PI } = Math;

// Stepped stone table, crater rim, headlands and pinnacles. Each profile
// carries its own ledges through the front face, rather than a flat backdrop.
function skyline(b, port, x, y, z, w, height, stone, crown) {
  const profile = {
    12: [0, 0.29, 0.73, 0.74, 0.97, 0.99, 0.98, 1, 0.98, 0.99, 0.96, 0.41, 0.39, 0.64, 0.28, 0],
    21: [0, 0.08, 0.17, 0.24, 0.39, 0.56, 0.71, 0.81, 0.79, 0.69, 0.41, 0.18, 0.04, 0],
    23: [0, 0.15, 0.48, 0.55, 0.59, 0.57, 0.44, 0.21, 0, 0.03, 0.12, 0.26, 0.44, 0.42, 0.18, 0],
    25: [0, 0.07, 0.26, 0.44, 0.5, 0.45, 0.49, 0.52, 0.53, 0.64, 0.73, 0.98, 0.75, 0.32, 0.1, 0],
    26: [0, 0.54, 0.56, 0.57, 0.59, 0.58, 0.41, 0, 0, 0.14, 0.44, 0.47, 0.62, 0.6, 0.57, 0],
    27: [0, 0.25, 0.52, 0.42, 0.65, 0.71, 0.49, 0.46, 0.76, 1, 0.86, 0.45, 0.7, 0.53, 0.29, 0],
  }[port];
  let last;
  for (const [i, h] of profile.entries()) {
    const a = x + w * (i / (profile.length - 1) - 0.5),
      r = b.rand(),
      v = y + h * height;
    const row = [
      [a, y - 1, z + 6 + r * 2],
      [a, y + h * height * 0.57, z + 2 + r],
      [a, v * 0.94, z + r],
      [a, v, z - 1],
      [a, v * 0.99, z - 3],
    ];
    if (last)
      for (let j = 0; j < 4; j++) {
        b.face(
          [last[j], last[j + 1], row[j + 1], row[j]],
          j === 3 || (j === 0 && port !== 23) ? crown : stone,
          0.68 + r * 0.42 + j * 0.066,
          0.75,
        );
      }
    last = row;
  }
}

function arches(b, x, y, z, w, h, n, c) {
  const span = w / n,
    r = Math.min(span * 0.37, h * 0.48);
  for (let i = 0; i < n; i++) {
    const a = x - w * 0.5 + (i + 0.5) * span;
    const pts = Array.from({ length: 9 }, (_, j) => [
      a - r * cos((j * PI) / 8),
      y + h - r + r * sin((j * PI) / 8),
      z + 0.016,
    ]);
    b.face([[a - r, y, z + 0.016], ...pts, [a + r, y, z + 0.016]], dark, 0.82);
    for (let j = 1; j < pts.length; j++) {
      const out = ([u, v]) => [u + (u - a) * 0.17, v + 0.13 * r, z + 0.041];
      b.face([pts[j - 1], out(pts[j - 1]), out(pts[j]), pts[j]], c, 1.15);
    }
    for (const s of [-1, 1]) b.block(a + s * r * 1.08, y, z + 0.026, 0.13 * r, h - r, 0.095, c);
  }
}
function crenels(b, x, y, z, w, c) {
  const n = Math.ceil(w / 0.55);
  for (let i = 0; i < n; i++) b.block(x + ((i + 0.5) / n - 0.5) * w, y, z, 0.33, 0.35, 0.31, c);
}
function turret(b, x, y, z, r, h, c, cap = false) {
  b.column(x, y, z, r * 1.16, h, c, r, 12);
  for (const f of [0.67, 0.94, 1]) b.column(x, y + h * f, z, r * (f + 0.24), 0.14, c, r * (f + 0.26), 12);
  for (const s of [-1, 0, 1]) {
    const t = (s * PI) / 6;
    b.column(x + sin(t) * 1.04 * r, y + h * 0.73, z + cos(t) * 1.04 * r, 0.075, h * 0.135, dark, 0.072, 4);
  }
  if (cap) b.column(x, y + h + 0.14, z, r * 1.27, 1.52 * r, cap, 0.056, 12);
  else
    for (let i = 0; i < 12; i++)
      b.block(x + sin((i * PI) / 6) * r, y + h + 0.14, z + cos((i * PI) / 6) * r, r * 0.32, 0.36, r * 0.31, c);
}
function light(b, x, y, z, h, c) {
  b.column(x, y, z, h * 0.15, h, c, h * 0.085, 12);
  for (let i = 1; i < 5; i++) {
    const r = h * (0.15 - (0.065 * i) / 5);
    b.block(x, y + h * i * 0.18, z + r, 0.21, 0.33, 0.18, dark);
  }
  b.column(x, y + h - 0.4, z, h * 0.095, 0.4, c, h * 0.155, 12);
  b.column(x, y + h, z, h * 0.16, 0.16, dark, h * 0.16, 12);
  b.column(x, y + h + 0.16, z, h * 0.098, 0.82, brass, h * 0.098, 10, 0, 0, 1.7);
  for (let i = 0; i < 8; i++)
    b.column(x + sin((i * PI) / 4) * h * 0.1, y + h + 0.16, z + cos((i * PI) / 4) * h * 0.1, 0.04, 0.85, dark, 0.037, 4);
  b.column(x, y + h + 0.98, z, h * 0.14, 0.57, dark, 0.06, 12);
  b.column(x, y + h + 1.54, z, 0.066, 0.57, brass, 0.03, 5);
}
function mill(b, x, y, z) {
  b.column(x, y, z, 1.68, 5.6, oak, 0.95, 8);
  b.column(x, y + 2.1, z, 2, 0.18, cream, 2, 8);
  b.column(x, y + 5.6, z, 1.26, 1.36, dark, 0.25, 8);
  for (let i = 0; i < 4; i++) {
    const a = PI / 5 + (i * PI) / 2;
    const pt = (r, s) => [x + cos(a) * r - sin(a) * s, y + 4.88 + sin(a) * r + cos(a) * s, z + 1.5];
    b.face([pt(0, -0.08), pt(0, 0.08), pt(4, 0.08), pt(4, -0.08)], oak);
    b.face([pt(1, 0.08), pt(1, 0.63), pt(3.92, 0.63), pt(3.92, 0.08)], cream);
    for (let j = 1; j < 9; j++)
      b.face(
        [pt(0.6 + j * 0.38, 0.08), pt(0.6 + j * 0.38, 0.65), pt(0.64 + j * 0.38, 0.65), pt(0.64 + j * 0.38, 0.08)].map(
          ([x, y, z]) => [x, y, z + 0.016],
        ),
        oak,
      );
  }
}
function hip(b, x, y, z, w, d, h, c) {
  const e = w / 2,
    v = d / 2,
    r = w * 0.31;
  for (const s of [-1, 1]) {
    b.face(
      [
        [x - e, y, z + s * v],
        [x - r, y + h, z],
        [x + r, y + h, z],
        [x + e, y, z + s * v],
      ],
      c,
      1.12,
      0.66,
    );
    b.face(
      [
        [x + s * e, y, z - v],
        [x + s * r, y + h, z],
        [x + s * e, y, z + v],
      ],
      c,
      0.84,
    );
  }
  b.block(x, y + h - 0.04, z, r * 2 + 0.16, 0.13, 0.17, c);
  b.block(x, y - 0.12, z, w, 0.13, d, oak);
}
function quayHouse(b, x, y, z, w, h, p, region, style, detail = true) {
  const [rock, sand, , , , tile, frame, plaster] = region;
  const wall =
    style === 'gables'
      ? [0x88342b, 0x735149, 0x55382c, 0x344a4a][p % 4]
      : style === 'stilt'
        ? [0xbc7244, 0x96552e, 0xbb8b53, 0x774a39][p % 4]
        : [plaster, 0xf9dea9, 0xffefcd, 0xc97548, 0x7cb3b4][p % 5];
  b.block(x, y, z, w, h, 3.5, wall);
  const top = y + h,
    front = z + 1.76;
  if (style === 'flat') {
    b.block(x, top, z, w + 0.27, 0.19, 3.72, sand);
    b.block(x, top + 0.19, z, w, 0.28, 3.5, plaster);
    if (p % 2) b.block(x + w * 0.22, top + 0.47, z - 0.4, 1.26, 0.91, 1.84, plaster);
  } else if (style === 'gables') {
    for (let j = 0; j < 5; j++) b.block(x, top + j * 0.36, z, w * (1 - j * 0.19), 0.36, 3.51, wall);
    b.block(x, top + 1.8, front, w * 0.31, 0.14, 0.19, cream);
    b.block(x, top + 0.58, front, 0.43, 0.77, 0.21, dark);
    b.block(x, top + 1.41, front, 0.087, 0.11, 1.54, oak);
  } else {
    hip(b, x, top, z, w + 0.47, 4.11, style === 'stilt' ? 1.84 : 0.97, tile);
    if (style === 'stone') b.block(x + w * 0.21, top, z - 0.46, 0.47, 1.68, 0.46, rock);
  }
  const n = style === 'gables' ? 3 : 4;
  const frames = style === 'gables' ? cream : frame;
  if (style === 'flat') {
    // Pale lime pilasters and corbels in contrast to the timber balconies.
    for (const s of [-1, 1]) b.block(x + s * (w / 2 - 0.11), y, front, 0.23, h, 0.14, sand);
    for (let k = 0; k < 9; k++) b.block(x + w * (k / 9 - 0.44), top - 0.29, front, 0.11, 0.17, 0.34, frame);
    if (detail && p % 2) {
      b.block(x + w * 0.22, top + 0.47, z - 0.4, 1.34, 1.87, 1.57, plaster);
      b.block(x + w * 0.22, top + 2.34, z - 0.4, 1.6, 0.17, 1.8, sand);
      arches(b, x + w * 0.22, top + 1.26, z + 0.39, 1.26, 0.88, 3, sand);
    }
  }
  if (style === 'stilt') {
    for (const s of [-1, 0, 1]) b.block(x + s * (w / 2 - 0.06), y, front, 0.17, h, 0.14, oak);
    b.block(x, top - 0.1, front, w, 0.21, 0.29, frame);
  }
  if (style === 'arcade' && h > 4.7) b.block(x, top - 1.64, front, w, 0.143, 0.34, plaster);

  for (let i = 0; i < n; i++) {
    const a = x + ((i + 0.5) / n - 0.5) * w;
    for (let j = 0; j < Math.floor(h / 1.6); j++) {
      const u = top - (j + 1) * 1.61 + 0.24;
      b.block(a, u, front, 0.51, 0.94, 0.095, dark, 0.76);
      if (!detail) {
        const v = front + 0.06;
        b.face(
          [
            [a - 0.34, u - 0.024, v],
            [a - 0.34, u + 0.061, v],
            [a + 0.34, u + 0.061, v],
            [a + 0.34, u - 0.024, v],
          ],
          frames,
        );
        b.face(
          [
            [a - 0.255, u + 0.54, v],
            [a - 0.255, u + 0.64, v],
            [a + 0.255, u + 0.64, v],
            [a + 0.255, u + 0.54, v],
          ],
          frames,
        );
      }
      if (detail) {
        b.block(a, u - 0.063, front, 0.7, 0.089, 0.23, frames);
        b.block(a, u + 0.51, front + 0.055, 0.51, 0.073, 0.049, frames);
        b.block(a, u, front + 0.055, 0.058, 0.97, 0.049, frames);
      }
    }
  }
  if (!detail) return;
  if (style === 'arcade' || style === 'flat') arches(b, x, y, front + 0.096, w, 1.66, 4, plaster);
  if (style === 'stilt' || style === 'arcade') {
    b.block(x, top - 1.58, front + 0.24, w + 0.18, 0.15, 0.78, frame);
    for (let i = 0; i < 8; i++)
      b.block(x + (i / 7 - 0.5) * w, top - 1.51, front + 0.57, 0.072, i % 7 ? 0.56 : 1.53, 0.072, frame);
    b.block(x, top - 0.98, front + 0.57, w + 0.17, 0.067, 0.084, frame);
  } else b.block(x, y, front + 0.09, 0.8, 1.47, 0.18, oak);
}

// Survey beacons reused by the coastal run and the port approach. Their flat
// foundations are cut into the island so doors never float on random crags.
function beacon(b, p, x, y, z, c, tile) {
  if (p === 15) mill(b, x, y, z);
  else if ([7, 16, 18, 21, 26].includes(p)) light(b, x, y, z, 6.1, p === 18 ? c : cream);
  else if ([4, 8, 9, 11, 13, 14, 17, 19, 24].includes(p)) turret(b, x, y, z, 1.75, 4.85, c, p === 14 ? tile : false);
  else {
    b.column(x, y, z, 0.16, 4.54, oak, 0.077, 6);
    for (const s of [-1, 1]) b.column(x + s * 1.32, y, z, 0.112, 3.38, oak, 0.08, 5);
    hip(b, x, y + 3, z, 4, 2.35, 1, tile);
    b.face(
      [
        [x, y + 4.06, z],
        [x, y + 4.52, z],
        [x + 1.51, y + 4.42, z],
        [x + 1.41, y + 3.95, z],
      ],
      tile,
    );
  }
}
export function foreignHeadland(b, p, tree, crag) {
  const [stone, sand, , leaf, , tile, , plaster] = foreignRegions[p - 4];
  const dry = p === 8 || p === 9 || p === 23;
  if ([12, 21, 23, 25, 26, 27].includes(p)) skyline(b, p, -56, -0.2, -94, 42, 22, stone, leaf);
  const h = harbours[p - 4][1] * 4 + 0.7;
  for (let i = -4; i <= 4; i++) {
    const x = -51 + cos(i * 1.6) * 3,
      z = -76 + i * 4;
    crag(b, x, -2, z, 9, h + 3, 6, stone, dry ? sand : leaf);
    if (!dry && Math.abs(i) > 1) tree(b, x + 2, h * 0.43, z, 4 + b.rand() * 4, p);
  }
  b.column(-46, -1, -76, 6, h + 1, stone, 3.6, 11);
  beacon(b, p, -46, h, -76, plaster, tile);
}

function yard(b, x, y, z, frame) {
  for (const s of [-1, 1])
    for (let j = 0; j < 6; j++) {
      const w = 3.56 + j * 0.41;
      b.block(x, y + 0.17 * j, z + s * (0.2 + j * 0.117), w, 0.15, 0.12, j % 2 ? oak : frame);
      for (const u of [-1, 1])
        b.column(x + u * 0.48 * w, y + 0.17 * j, z + s * (0.2 + j * 0.117), 0.08, 0.19, oak, 0.085, 5, 0.22 * u, s * 0.093);
    }
  for (const u of [-1.5, 0.77]) {
    b.column(x + u, y, z, 0.134, 5.84 - u * 0.38, oak, 0.062, 6);
    b.column(x + u - 1, y + 3.4, z, 0.065, 0.87, oak, 0.058, 5, 2.65);
    b.face(
      [
        [x + u - 0.91, y + 3.44, z],
        [x + u - 0.54, y + 1.69, z + 0.31],
        [x + u + 1.22, y + 2.34, z + 0.25],
        [x + u + 1.57, y + 4.21, z],
      ],
      cream,
    );
  }
}

// The central clear space is the approach behind the player's masts. A
// second landmark to port keeps the street legible on a wide viewport.
export function buildForeignTown(b, p, tree, crag) {
  const region = foreignRegions[p - 4];
  const [rock, sand, , leaf, tip, tile, frame, plaster] = region;
  const dry = p === 8 || p === 9 || p === 23;
  const style = [5, 6, 25, 27].includes(p)
    ? 'stilt'
    : [8, 9, 10, 11, 17].includes(p)
      ? 'flat'
      : p === 15
        ? 'gables'
        : [4, 7, 13, 14, 16, 18, 19, 20, 21, 24].includes(p)
          ? 'arcade'
          : 'stone';
  const y = 1.44,
    z = -21.24,
    x = p === 17 || p === 26 ? 3.64 : 4.54;
  const slope = p === 22 || p === 20;
  const escarpment = [12, 21, 23, 25, 26, 27].includes(p);
  if (escarpment) skyline(b, p, p === 27 ? 0 : 6, -0.85, -41, 57, p === 27 ? 19 : 14, rock, leaf);
  for (let i = -7; i <= 7; i++) {
    const a = i * 5.45,
      h = 1.64 + b.rand() * harbours[p - 4][1] * (escarpment ? 2 : 4);
    crag(b, a, -1, -34, 8, h + 2, 8, rock, dry ? sand : leaf);
    if (slope) {
      for (let j = 0; j < 3; j++) {
        const top = 3.5 + j * 3.26 + b.rand() * 2;
        b.block(a, 1.32, -28 - j * 4.3, 5.46, top - 1.31, 4.3, rock);
        if (p === 22 && (i === 1 || i === 0) && j < 2) continue;
        quayHouse(b, a, top, -28 - j * 4.3, 4.72, 3.58, 7 + i + j, region, style, false);
      }
    } else if (!dry && i % 2) tree(b, a, 1.38, -28, 6 + b.rand() * 4, p);
    else if (!escarpment && !(p === 9 && (i === 0 || i === 1))) {
      b.block(a, 1.36, -29.8, 5.27, h, 5.5, rock);
      quayHouse(b, a, h + 1.36, -29.8, 4.81, 3.5 + b.rand() * 2.1, i + 7, region, style, false);
    }
    if ((a > -0.8 && a < 10) || (a > -16 && a < -7)) continue;
    if (style === 'gables')
      for (const s of [-1, 1])
        quayHouse(
          b,
          a + s * 1.355,
          y,
          -21,
          2.685,
          4.97 + b.rand() * 2,
          i + 7 + (s === 1 ? 1 : 0),
          region,
          style,
          Math.abs(i) < 4,
        );
    else quayHouse(b, a, y, -21 - b.rand() * 1.42, 4.81, 3.46 + b.rand() * 2.28, i + 7, region, style, Math.abs(i) < 4);
    if (Math.abs(i) % 2 === 1 && !dry) tree(b, a + 2.45, y, -18.46, 4.6 + b.rand() * 3, p);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++)
      crag(
        b,
        side * (40 + i * 1.1),
        -0.86,
        -16.21 + sin(i * 14) * 0.77,
        2 + i * 0.54,
        2.15 + b.rand() * 2.46,
        2.33,
        rock,
        dry ? sand : leaf,
      );
  }
  addLandmark(b, p, crag, x, y, z);
  if ([5, 6, 20, 22, 25, 27].includes(p)) yard(b, -10.2, y, -20.8, frame);
  else beacon(b, p, -10.97, y, -21.8, plaster, tile);
  if (!dry) for (const a of [-14, -7.41, -0.84, 9.57]) tree(b, a, y, -19.6, 3.67 + b.rand() * 3.72, p);
  if (p === 8 || p === 9) for (const a of [-14.46, -7.22, -4.17, 9.65]) tree(b, a, y, -18.74, 4.24 + b.rand() * 1.9, p);
  // Street market, pennants and luggage. Break the continuous wall with
  // narrow alternating canopies; leave the signal steps clear.
  for (const a of [-13.61, -5, 14.52]) {
    for (const s of [-1, 1]) b.column(a + s * 1.51, y, -17.76, 0.063, 2.01, oak);
    for (let i = 0; i < 8; i++) {
      const u = a - 1.68 + i * 0.42;
      b.face(
        [
          [u, y + 1.81, -17.46],
          [u, y + 2.36, -19.61],
          [u + 0.42, y + 2.36, -19.61],
          [u + 0.42, y + 1.81, -17.46],
        ],
        i % 2 ? cream : tile,
      );
      b.block(u + 0.21, y + 1.61, -17.46, 0.42, 0.21, 0.036, i % 2 ? cream : tile);
      b.column(u + 0.21, y, -18.15, 0.218, 0.58, oak, 0.21, 6);
      b.column(u + 0.21, y + 0.58, -18.15, 0.18, 0.19, i % 3 ? tip : brass, 0.14, 7);
    }
  }
  porter(b, -5.82, 0.87, -10.84, tile, -1, false);
  porter(b, 16.69, 0.87, -11.28, frame, 1, false);
  porter(b, 3.72, 1.54, -17.65, frame, 1, false);
  sampan(b, -10.49, -12.14, frame, p === 5 || p === 6);
}

// Shore excursions only need the identifying structure, with no seawall,
// houses or other port geometry. Its local origin is the centre of its base.
export function addLandmark(b, p, crag, x = 0, y = 0, z = 0) {
  const region = foreignRegions[p - 4];
  const [rock, sand, , leaf, , tile, frame, plaster] = region;
  if (y === 0 && [12, 21, 23, 25, 26, 27].includes(p)) skyline(b, p, 0, -1, -12, 28, 9, rock, leaf);
  function wall(x, y, z, w, h, c = plaster, n = 3) {
    b.block(x, y, z, w, h, 3.12, c);
    b.block(x, y + h, z, w + 0.22, 0.22, 3.32, sand);
    if (n) arches(b, x, y + 0.06, z + 1.56, w * 0.83, Math.min(h - 0.19, 2.46), n, c);
    crenels(b, x, y + h + 0.22, z + 1.48, w, c);
  }
  function tower(x, y, z, w, h, c) {
    b.block(x, y, z, w, h, w, c);
    for (let j = 1; j <= 3; j++) {
      const a = y + (h * j) / 3;
      b.block(x, a - 0.18, z, w + 0.26, 0.19, w + 0.24, sand);
      arches(b, x, a - h / 3 + 0.14, z + w / 2, w * 0.88, h / 3 - 0.46, 3, c);
    }
    crenels(b, x, y + h, z + w / 2, w, c);
  }
  switch (p) {
    case 4: // Santiago gate: recessed arch, pediment, flanking parapets.
      wall(x, y, z, 10, 3.2, sand, 0);
      wall(x, y, z + 0.4, 4.4, 5.27, rock, 1);
      b.face(
        [
          [x - 2.6, y + 5.4, z + 2.02],
          [x, y + 7.39, z + 2.02],
          [x + 2.6, y + 5.4, z + 2.02],
        ],
        sand,
      );
      for (const s of [-1, 1]) for (const t of [1.68, 2.17]) b.column(x + s * t, y, z + 2, 0.17, 5.5, plaster, 0.15, 8);
      b.column(x, y + 4.14, z + 2, 0.48, 0.89, brass, 0.45, 8);
      break;
    case 5: // Slipway, stilt workshop and pinisi framing.
      for (const s of [-2, -1, 0, 1, 2]) b.column(x + s * 1.4, y, z - 2, 0.144, 3, oak);
      hip(b, x, y + 3, z - 2, 8, 4, 3, tile);
      yard(b, x, y, z + 1.49, frame);
      break;
    case 6: // Pepper warehouses, timber veranda and sacks below the eaves.
      quayHouse(b, x, y, z, 7, 3.51, p, region, 'stilt');
      hip(b, x, y + 5.08, z, 5, 3.03, 1.2, tile);
      for (let j = 0; j < 16; j++)
        b.column(x - 2.5 + j * 0.32, y, z + 2.38, 0.16, 0.62 + b.rand() * 0.36, j % 2 ? sand : oak, 0.221, 7);
      break;
    case 7:
      wall(x, y, z, 9, 1.76, sand, 0);
      light(b, x + 1, y + 1.97, z, 6.25, cream);
      break;
    case 8:
      for (const s of [-1, 1]) {
        const a = x + s * 3.52,
          h = s < 0 ? 2.37 : 4.3;
        crag(b, a, y - 1.44, z - 1, 4.17, h + 1.12, 3.92, rock, sand);
        turret(b, a, y + h - 1.44, z - 1, 1.54, s < 0 ? 5.21 : 4.47, sand);
      }
      wall(x, y, z + 0.94, 5.67, 2.49, sand, 2);
      break;
    case 9: // Stepped cistern galleries climbing the volcanic cliffs.
      for (let j = 0; j < 4; j++) {
        const w = 10 - 1.4 * j;
        b.block(x, y, z - j * 2.64, w, 1.62 * (j + 1), 3.17, j % 2 ? sand : rock);
        arches(b, x, y + j * 1.62 + 0.1, z - j * 2.64 + 1.6, w, 1.33, 7 - j, sand);
      }
      turret(b, x + 2.1, y + 6.48, z - 8, 1.03, 2.62, plaster);
      break;
    case 10: // Coral stone ruins: broken arcade and surviving domes.
      for (let j = 0; j < 4; j++) {
        const a = x + (j - 1.5) * 2.35,
          h = [2, 3.9, 3.9, 2.9][j];
        b.block(a, y, z, 2.32, h, 4, sand);
        arches(b, a, y + 0.1, z + 2, 2.32, h - 0.21, 1, plaster);
        if (j === 1 || j === 2)
          for (let k = 0; k < 5; k++)
            b.column(a, y + h + 0.22 * k, z, 1.14 * cos((k * PI) / 10), 0.22, plaster, 1.14 * cos(((k + 1) * PI) / 10), 12);
        else for (let i = 0; i < 5; i++) b.block(a - 0.9 + i * 0.41, y + h, z + 1.78, 0.4, 0.51 * b.rand(), 0.43, sand);
      }
      break;
    case 11:
      wall(x, y, z, 10, 3.62, sand, 1);
      for (const s of [-1, 1]) turret(b, x + s * 4, y, z + 1, 0.98, 3.76, plaster, tile);
      break;
    case 12: // Low Cape gable keeps the table edge in silhouette.
      quayHouse(b, x, y, z, 8, 3.42, 0, region, 'stone');
      for (let j = 0; j < 6; j++) b.block(x, y + 3.36 + j * 0.29, z + 1.91, 4.38 - j * 0.71, 0.32, 0.22, cream);
      b.block(x, y + 3.52, z + 2.06, 0.58, 0.91, 0.12, frame);
      break;
    case 13:
      wall(x, y, z, 10, 3.34, cream, 1);
      tower(x + 1.91, y + 3.56, z - 1, 4.04, 4.75, cream);
      hip(b, x - 2.71, y + 3.61, z - 0.29, 4.6, 3.16, 1, tile);
      break;
    case 14:
      wall(x, y, z, 8, 2.28, plaster, 6);
      tower(x - 1.16, y + 2.5, z, 3.97, 5.92, plaster);
      for (const s of [-1, 1])
        for (const u of [-1, 1]) turret(b, x - 1.16 + s * 1.95, y + 7.1, z + u * 1.93, 0.46, 1.71, sand, tile);
      break;
    case 15:
      mill(b, x, y, z);
      for (const s of [-1, 1]) quayHouse(b, x + s * 3.81, y, z - 0.4, 2.62, s < 0 ? 5.84 : 4.97, s + 2, region, 'gables');
      break;
    case 16:
      wall(x, y, z, 8.71, 2.33, sand, 0);
      turret(b, x + 2.45, y, z + 0.47, 1.82, 5.36, sand);
      turret(b, x - 2.45, y, z - 0.48, 1.02, 7.62, plaster, tile);
      break;
    case 17:
      tower(x, y, z, 6.57, 6.48, plaster);
      for (const s of [-1, 1]) for (const u of [-1, 1]) turret(b, x + s * 3.14, y, z + u * 3.14, 1.04, 7.41, sand);
      break;
    case 18:
      wall(x, y, z, 9.8, 3.53, sand, 0);
      turret(b, x - 3.52, y, z + 1.21, 1.32, 4.21, rock);
      light(b, x + 1.75, y + 3.74, z, 5.11, sand);
      break;
    case 19:
      wall(x, y, z, 9.87, 2.88, sand, 1);
      for (const s of [-1, 1]) turret(b, x + s * 4.4, y + 2.82, z + 1.52, 0.51, 1.69, plaster, tile);
      quayHouse(b, x, y, z - 3.76, 7, 5.14, p, region, 'arcade');
      break;
    case 20: // Twin belfries of the upper city.
      wall(x, y, z, 9.17, 2.54, rock, 6);
      for (const s of [-1, 1]) {
        tower(x + s * 2.2, y + 2.74, z, 2.35, 5.65, cream);
        hip(b, x + s * 2.2, y + 8.39, z, 2.57, 2.58, 1.33, tile);
      }
      break;
    case 21:
      wall(x, y, z, 7.73, 2.63, plaster, 3);
      light(b, x + 0.84, y + 2.84, z, 4.5, cream);
      break;
    case 22:
      quayHouse(b, x + 2.66, y, z, 4.16, 4.39, 4, region, 'stone');
      const length = y === 0 ? 6 : 14;
      for (const s of [-1, 1])
        b.column(x - 1.77 + s * 0.64, y, z + 2, 0.115, 0.884 * length, oak, 0.13, 6, 0, -1.116 * length);
      for (let i = 0; i < length; i++) b.block(x - 1.77, y + 0.88 * i, z + 2 - 1.11 * i, 1.72, 0.131, 0.22, oak);
      b.block(x - 1.77, y + 3.11, z - 1.62, 1.84, 1.55, 1.68, 0xb74129);
      b.block(x - 1.77, y + 3.63, z - 0.74, 1.61, 0.77, 0.154, dark);
      for (const j of [-1, 0, 1]) b.block(x - 1.77 + j * 0.76, y + 3.6, z - 0.63, 0.068, 0.86, 0.09, cream);
      hip(b, x - 1.77, y + 4.66, z - 1.62, 2, 2, 0.46, tile);
      break;
    case 23:
      turret(b, x + 2.44, y, z, 2.39, 4.46, sand);
      wall(x - 1.47, y, z, 5.41, 2.3, rock, 2);
      break;
    case 24: // Angled bastions.
      wall(x, y, z, 8.55, 2.86, sand, 1);
      for (const s of [-1, 1]) {
        b.column(x + s * 3.84, y, z + 0.78, 2.59, 3.13, rock, 2.1, 5);
        b.column(x + s * 3.84, y + 3.13, z + 0.78, 2.18, 0.24, sand, 2.19, 5);
        turret(b, x + s * 3.76, y + 3.37, z + 2, 0.5, 1.57, sand, tile);
      }
      break;
    case 25:
      yard(b, x - 1, y, z + 1, frame);
      hip(b, x + 2, y + 2.83, z - 1, 4.33, 4, 2.04, tile);
      b.block(x + 2, y, z - 1, 3.92, 2.84, 3.51, frame);
      break;
    case 26:
      quayHouse(b, x - 1.36, y, z, 5.62, 4.98, 0, region, 'stone');
      light(b, x + 2.85, y, z, 7.46, cream);
      break;
    case 27:
      for (const s of [-1, 1]) {
        for (let i = -1; i <= 1; i++) b.column(x + s * 2.52 + i * 1.66, y, z + 1.39, 0.091, 2.44, oak);
        hip(b, x + s * 2.52, y + 2.35, z, 4.89, 4.24, 2.33, sand);
        b.block(x + s * 2.52, y, z - 0.54, 4.17, 2.49, 2.88, frame);
      }
      break;
  }
}
