// Inland districts share the quay atlas, its shadow caster and its reflection.
// Each plan places the first lane behind the local waterfront. Cross sections
// are the skyline of the *ground* from west to east, in metres. Leave saddles
// between quarters so that a second ridge shows through the first one.
import { craft, inset } from './quay-craft.mjs';

const plans = [
  // Roof family, first lane, hill profile, landmark lot, courtyard frequency.
  ['eaves', 36, [9, 15, 10, 14, 8, 13, 9], 6, 0.09], // Quanzhou
  ['tier', 31, [9, 18, 15, 9, 17, 20, 10], 5, 0.2], // Melaka
  ['eaves', 41, [13, 24, 18, 15, 23, 17, 14], 12, 0.16], // Nagasaki
  ['eaves', 35, [10, 16, 9, 9, 18, 12, 9], 11, 0.12], // Hội An
  ['bell', 39, [8, 13, 17, 10, 15, 12, 6], 6, 0.13], // Manila
  ['tier', 36, [9, 15, 11, 17, 16, 9, 10], 10, 0.21], // Makassar
  ['tier', 34, [8, 15, 11, 14, 10, 17, 8], 12, 0.21], // Kozhikode
  ['bell', 38, [7, 11, 16, 11, 13, 10, 8], 5, 0.18], // Galle
  ['dome', 34, [9, 18, 14, 11, 18, 16, 10], 8, 0.08], // Muscat
  ['dome', 33, [11, 16, 20, 14, 10, 17, 9], 11, 0.11], // Aden
  ['dome', 36, [6, 14, 12, 18, 11, 11, 7], 6, 0.25], // Kilwa
  ['bell', 38, [6, 11, 14, 10, 13, 8, 6], 11, 0.19], // Mozambique
  ['gable', 34, [7, 15, 11, 10, 13, 16, 6], 5, 0.16], // Cape Town
  ['bell', 36, [7, 13, 9, 15, 11, 15, 8], 13, 0.18], // Elmina
  ['bell', 49, [10, 18, 21, 15, 19, 14, 8], 11, 0.08], // Lisbon
  ['gable', 41, [4, 7, 6, 6, 5, 8, 5], 7, 0.05], // Amsterdam
  ['bell', 44, [10, 17, 14, 19, 21, 17, 8], 10, 0.09], // Marseille
  ['dome', 40, [9, 16, 12, 14, 10, 15, 7], 5, 0.08], // Alexandria
  ['bell', 37, [7, 12, 17, 10, 14, 15, 9], 12, 0.08], // Havana
  ['bell', 36, [9, 15, 12, 9, 15, 13, 7], 7, 0.1], // Cartagena
  ['bell', 36, [11, 18, 21, 17, 15, 22, 9], 13, 0.08], // Salvador
  ['bell', 34, [6, 11, 14, 8, 12, 16, 9], 10, 0.14], // Montevideo
  ['paint', 44, [10, 20, 25, 20, 23, 17, 10], 5, 0.08], // Valparaíso
  ['bell', 33, [9, 15, 9, 14, 10, 15, 6], 9, 0.13], // Callao
  ['bell', 37, [11, 16, 20, 11, 18, 15, 9], 12, 0.16], // Acapulco
  ['palm', 32, [6, 14, 9, 7, 13, 16, 7], 5, 0.29], // Honolulu
  ['gable', 40, [7, 15, 12, 17, 11, 13, 8], 10, 0.15], // Sydney
  ['palm', 31, [7, 16, 14, 8, 11, 18, 8], 12, 0.3], // Papeete
];

const { sin, cos } = Math;
const shutters = 0x313134;
const ochre = 0xeab46c;
const white = 0xe8e1cf;

// A few faces per roof, including shaded ends. At mast height the changing
// ridges, parapets and courtyards are more legible than tiny facade details.
function roof(b, x, y, z, w, d, rise, color, kind, light) {
  const a = w * 0.5,
    c = d * 0.5,
    h = y + rise;
  if (kind === 'dome') {
    b.block(x, y - 0.12, z, w, 0.32, d, color, light);
    for (const s of [-1, 1]) b.block(x + s * (a - 0.1), y + 0.18, z, 0.2, 0.28, d, 0xd4ae85);
    return;
  }
  if (kind === 'eaves' || kind === 'tier') {
    const curve = kind === 'eaves';
    const grey = curve && (color & 255) >= (color >> 16) * 0.8;
    const clay = grey ? 0x7b94ae : 0xe4b49a;
    const cell = grey ? craft.slate : craft.terracotta;
    const copper = curve ? 0xc49251 : 0x794024;
    for (const side of [-1, 1]) {
      const p = (u, v) => [
        x + u * a * (1 - v * 0.25),
        y + rise * (0.46 * v + 0.54 * v * v + (curve ? 0.29 : 0.09) * u ** 4),
        z + c * side * (1 - v),
      ];
      for (let i = -2; i < 2; i++) {
        const u = i / 2,
          t = u + 0.5;
        b.face([p(u, 0), p(u, 0.44), p(t, 0.44), p(t, 0)], clay, light * 0.81, 0.76, cell);
        b.face([p(u, 0.44), p(u, 1), p(t, 1), p(t, 0.44)], clay, light * 1.09, 0.99, cell);
        const low = (u) => {
          const pt = p(u, 0);
          pt[1] -= 0.13;
          return pt;
        };
        b.face([low(u), p(u, 0), p(t, 0), low(t)], copper, 0.86);
      }
      const low = [x + side * a * 0.82, y - 0.08, z];
      for (const s of [-1, 1])
        b.face(
          [
            [low[0], y - 0.16, z + c * s],
            [x + side * a, y + rise * 0.2, z + c * s],
            [x + side * a * 0.75, h + rise * 0.21, z],
            low,
          ],
          color,
          0.75,
        );
    }
    if (curve) {
      for (let i = -2; i < 2; i++) {
        const pt = (t, dy) => [x + t * w * 0.43, h + rise * 0.29 * t ** 4 + dy, z];
        const u = i / 2,
          v = u + 0.5;
        b.face([pt(u, 0), pt(u, 0.14), pt(v, 0.14), pt(v, 0)], copper);
      }
    } else b.block(x, h + 0.06, z, w * 0.85, 0.14, 0.18, copper);
    return;
  }
  const corners = [
    [x - a, y, z - c],
    [x + a, y, z - c],
    [x + a, y, z + c],
    [x - a, y, z + c],
  ];
  const end = kind === 'gable' && sin(x * 3 + z) < 0.68;
  const ridge = end
    ? [
        [x, h, z - c],
        [x, h, z + c],
      ]
    : [
        [x - a * (kind === 'palm' ? 0.32 : 0.71), h, z],
        [x + a * (kind === 'palm' ? 0.32 : 0.71), h, z],
      ];
  if (end) corners.push(corners.shift());
  for (let i = 0; i < 4; i++) {
    const plane = [corners[i], ridge[i >> 1]];
    if (!(i % 2)) plane.push(ridge[1 - (i >> 1)]);
    plane.push(corners[(i + 1) % 4]);
    const gable = end && i % 2 === 1;
    const slate = kind === 'gable' && (color & 255) > color >> 16;
    b.face(
      plane,
      gable ? 0x915745 : kind === 'palm' ? color : slate ? 0x9daabc : 0xe4bca7,
      light * [0.77, 0.89, 1.1, 0.85][i],
      0.68,
      kind === 'palm' ? 7 : gable ? 4 : slate ? craft.slate : craft.terracotta,
    );
  }
  if (end) {
    const f = z + c + 0.025;
    b.face(
      [
        [x - 0.3, y + 0.23, f],
        [x - 0.3, y + 0.84, f],
        [x + 0.3, y + 0.84, f],
        [x + 0.3, y + 0.23, f],
      ],
      shutters,
    );
    for (let k = 0; k < 3; k++) {
      const half = a * (1 - k / 3),
        height = y + (k * rise) / 3;
      b.face(
        [
          [x - half, height, f + 0.01],
          [x - half, height + 0.1, f + 0.01],
          [x + half, height + 0.1, f + 0.01],
          [x + half, height, f + 0.01],
        ],
        white,
      );
    }
  }
}

function crown(b, port, kind, x, y, z, tile, wall, frame) {
  if (kind === 'dome') {
    b.column(x, y, z, 1.95, 0.68, white, 1.94, 12);
    b.column(x, y + 0.68, z, 1.94, 1.14, 0x3e999c, 1.47, 12);
    b.column(x, y + 1.82, z, 1.47, 0.72, 0x3e999c, 0.12, 12);
    b.column(x + 2, y - 4, z - 1.6, 0.64, 8.4, wall, 0.48, 8);
    b.column(x + 2, y + 3.8, z - 1.6, 0.81, 0.37, ochre, 0.76, 8);
    b.column(x + 2, y + 4.4, z - 1.6, 0.55, 1.6, 0x3e999c, 0.04, 8);
  } else if (kind === 'eaves' || kind === 'tier' || kind === 'palm') {
    for (let i = 0; i < 3; i++) {
      const size = 5.3 - i * 1.23;
      b.block(x, y, z, size - 1.15, 1.3, size - 1.15, frame);
      const front = z + 0.5 * (size - 1.15) + 0.018;
      b.face(
        [
          [x - size * 0.37, y, front],
          [x - size * 0.37, y + 1.28, front],
          [x + size * 0.37, y + 1.28, front],
          [x + size * 0.37, y, front],
        ],
        white,
        1.27,
        0.75,
        kind === 'eaves' ? 8 : 12,
      );
      roof(b, x, y + 1.26, z, size, size, 1.18, tile, kind, 1.1);
      y += 1.96;
    }
    b.column(x, y, z, 0.19, 1.94, ochre, 0.03, 6);
  } else {
    // Copper domes, tiled belfries and open-sided lanterns break
    // the skyline of the otherwise low rendered masonry quarters.
    if ([4, 11, 18, 19, 20, 23].includes(port)) {
      const glaze = port === 11 ? 0x345c8a : port === 19 ? 0xc5923a : 0x286e72;
      const width = port === 11 ? 1.47 : 1.93;
      b.column(x, y, z, width, 2.1, wall, width, 12);
      for (let j = 0; j < 12; j++) {
        const angle = ((j + 0.5) * Math.PI) / 6;
        const edge = width * 0.973;
        const arch = (u, v) => [x + edge * cos(angle) - u * sin(angle), y + v, z + edge * sin(angle) + u * cos(angle)];
        b.face([arch(-0.22, 0.25), arch(-0.22, 1.42), arch(0, 1.74), arch(0.22, 1.42), arch(0.22, 0.25)], shutters);
      }
      b.column(x, y + 2.07, z, width + 0.18, 0.24, white, width + 0.18, 12);
      for (let j = 0; j < 5; j++) {
        const a = (j * Math.PI) / 10,
          next = ((j + 1) * Math.PI) / 10;
        b.column(
          x,
          y + 2.31 + width * sin(a),
          z,
          width * cos(a),
          width * (sin(next) - sin(a)),
          glaze,
          width * cos(next),
          12,
        );
      }
      b.column(x, y + 2.3 + width, z, 0.38, 0.82, white, 0.37, 8);
      b.column(x, y + 3.12 + width, z, 0.47, 0.83, ochre, 0.04, 8);
      return;
    }
    b.block(x, y, z, 2.34, 3.9, 2.34, wall);
    for (const side of [-1, 1]) {
      b.block(x, y + 1.72, z + side * 1.18, 0.68, 1.51, 0.06, shutters);
      b.block(x + side * 1.18, y + 1.72, z, 0.06, 1.51, 0.68, shutters);
    }
    b.block(x, y + 3.86, z, 2.7, 0.34, 2.7, white);
    b.column(x, y + 4.2, z, 1.53, kind === 'gable' ? 4.8 : 2.56, kind === 'gable' ? 0x39665f : tile, 0.15, 8);
    b.column(x, y + (kind === 'gable' ? 8.94 : 6.68), z, 0.095, 1.08, ochre, 0.04, 5);
  }
}

// Keep related facades together along the same lane. Merchant houses, stores
// and inns share a roof line but alternate between timber and rendered stone.
const fronts = {
  eaves: [1, 1, 0, 1, 2],
  tier: [4, 5, 4, 14, 3],
  palm: [14, 14, 4, 5],
  bell: [8, 9, 12, 8, 13, 15],
  paint: [13, 12, 9, 8],
  gable: [10, 11, 15, 8],
  dome: [6, 7, 6, 7, 15],
};
// Keep upper streets related to each port's historic waterfront.
const quarters = {
  4: [9, 5, 13, 8],
  7: [8, 5, 4, 5],
  10: [6, 5, 7, 14],
  11: [5, 8, 5, 15],
  12: [8, 8, 15, 11],
  13: [15, 5, 8, 7],
  14: [8, 9, 8, 12],
  16: [8, 15, 9, 15],
  17: [15, 7, 6, 5],
  18: [13, 12, 9, 13, 3],
  19: [9, 9, 12, 3, 5],
  20: [12, 13, 5, 9],
  21: [8, 12, 8, 15],
  23: [15, 5, 9, 5],
  24: [3, 9, 8, 5],
};
function districtStyle(port, kind) {
  if (quarters[port]) return quarters[port];
  if (port === 2) return [2, 2, 2, 1, 4];
  if (port === 3) return [3, 3, 4, 1, 0];
  if (port === 15) return [10, 10, 11, 11];
  if (port === 26) return [8, 15, 10, 15];
  return fronts[kind];
}

function residence(b, x, y, z, w, d, h, index, light, stone, trim, balcony) {
  const top = y + h;
  const at = (a, c) => [x + a * w * 0.5, y - 0.21, z + c * d * 0.5];
  const base = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)];
  const upper = base.map(([u, , v]) => [u, top, v]);
  b.band(
    base.map(([u, , v]) => [u, y - 2.5, v]),
    base,
    stone,
    0.71,
    0.57,
  );
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    b.face([base[i], upper[i], upper[j], base[j]], 0xfffbf2, light * (i % 2 ? 0.81 : 1.03), 0.77, 8 + index);
  }
  // Recessed stalls along the lower trading lanes. Upper streets stay
  // quieter and retain the full local facade instead of a repeating shop.
  if (z > -52 && h >= 3.6 && sin(x * 7.2 + z) > 0.19) {
    const kind = plans[b.port][0];
    const stall =
      kind === 'eaves'
        ? x > 0
          ? craft.porcelain
          : craft.silk
        : kind === 'dome'
          ? craft.arch
          : kind === 'tier' || kind === 'palm'
            ? craft.spice
            : craft.fruit;
    const front = z + d / 2 + 0.045;
    inset(b, x, y, front, 0.56 * w, h * 0.419, stall, light * 1.19);
    inset(b, x, y + 0.419 * h, front + 0.015, w * 0.67, 0.14, craft.oak, 0.38);
  }
  // A projecting gallery casts a narrow dark seam across the sunlit wall.
  if (balcony) {
    const depth = 0.39;
    const front = z + d / 2 + depth;
    const deck = y + h * 0.47;
    b.block(x, deck - 0.1, front - depth / 2, w * 0.94, 0.14, depth + 0.13, trim, 0.84);
    b.block(x, deck + 0.46, front, w * 0.94, 0.08, 0.09, trim, 1.16);
    for (let j = -3; j <= 3; j++) {
      const post = x + w * 0.151 * j;
      b.face(
        [
          [post - 0.05, deck, front],
          [post - 0.05, deck + 0.49, front],
          [post + 0.05, deck + 0.49, front],
          [post + 0.05, deck, front],
        ],
        trim,
      );
    }
  }
}

function copse(b, x, y, z, h, leaf, shoots, palm) {
  const bend = 0.08 * h * sin(x);
  b.column(x, y - 0.6, z, 0.17, h + 0.48, 0x613a29, 0.08, 5, bend);
  for (let k = 0; k < (palm ? 8 : 6); k++) {
    const a = k * 2.4 + x;
    const r = h * (palm ? 0.41 : 0.32);
    const u = r * cos(a),
      v = r * sin(a);
    const tip = [x + bend + u, y + h - (palm ? 0.15 : 0.22) * h, z + v];
    const c = [x + bend, y + h, z];
    const point = (s) => [
      x + bend + 0.61 * u + s * v * 0.39,
      y + h * (palm ? 1.13 : 1.18),
      z + 0.61 * v - s * u * 0.39,
    ];
    b.spray([c, point(1), tip, point(-1)], palm ? 4 : k % 3, k % 3 === 0 ? shoots : leaf, 1.06);
  }
  if (!palm) b.grass(x + bend, y + 0.59 * h, z, h * 0.77, 0.66 * h, 1, leaf);
  b.grass(x - 0.7, y - 0.26, z, h * 0.67, h * 0.48, 0, leaf);
  b.grass(x + 0.5, y - 0.12, z + 0.7, h * 0.51, h * 0.41, 2, shoots);
}

// Waterfront extensions occupy the ends of the existing landings, leaving
// channels, signal lights, boarding steps and the original centrepieces free.
function wharves(b, port, style, kind, palette) {
  const [stone, sand, , leaf, shoots, tile, frame] = palette;
  const palm = kind === 'tier' || kind === 'palm' || kind === 'dome';
  const wing = (x, z, y, count, platform = true) => {
    const span = 4.72 * count;
    if (platform) {
      b.block(x, -1.2, z, span + 1.1, 1.13 + y, 8, stone, 0.7);
      b.block(x, y - 0.1, z, span + 1.34, 0.1, 8.36, sand, 0.84);
    }
    for (let i = 0; i < count; i++) {
      const u = x + (i - 0.5 * (count - 1)) * 4.72,
        depth = z - 0.66 + 0.51 * sin(i * 2);
      const h = 3.71 + sin(0.81 * u) * 0.95;
      const index = style[(port + i) % style.length];
      residence(b, u, y, depth, 4.18, 4.6, h, index, 1.22, stone, frame, false);
      roof(b, u, y + h, depth, 4.75, 5.32, 1.49, tile, kind, 1.06);
      const awning = i % 2 ? 0xcb5031 : 0x297574;
      for (let k = 0; k < 6; k++) {
        const a = u - 1.65 + k * 0.55;
        b.face(
          [
            [a, y + 1.69, depth + 3.21],
            [a, y + 2.1, depth + 2.3],
            [a + 0.55, y + 2.1, depth + 2.3],
            [a + 0.55, y + 1.69, depth + 3.21],
          ],
          k % 2 ? white : awning,
        );
      }
      for (const s of [-1, 1]) b.column(u + 1.58 * s, y, depth + 3.16, 0.054, 1.72, frame, 0.056, 4);
      if (i % 2 === 0) copse(b, u + 2.05, y, depth + 2.84, 4.35 + cos(u), leaf, shoots, palm);
    }
  };
  if (port === 0) {
    wing(-18, -30, 1.61, 4);
    wing(32, -27, 1.64, 3);
    wing(-34, -23, 1.36, 3);
  } else if (port === 1) {
    wing(-23, -27, 1.5, 4);
    wing(33, -29, 1.53, 3);
  } else if (port === 3) {
    wing(-23, -21, 1.55, 3);
    wing(30, -26, 1.8, 3);
  } else if (port === 11) {
    wing(-32, -29, 1.21, 4, false);
    wing(39, -28, 1.21, 4, false);
  } else if (port === 18) {
    wing(-26, -24.1, 1.27, 4, false);
    wing(40, -20.15, 1.16, 3, false);
  } else if (port === 14) {
    for (let j = 0; j < 4; j++)
      for (const s of [-1, 1]) {
        const x = 41 * s,
          z = -31.6 - j * 6.95,
          y = 1.1 + j * 3.28;
        for (let i = -1; i <= 1; i++) {
          const u = x + 5.2 * i,
            h = 3.71 + 0.84 * cos(u - j);
          residence(b, u, y, z, 4.9, 4.44, h, style[(j + i + 2) % style.length], 1.12, stone, frame, false);
          roof(b, u, y + h, z, 5.2, 5.2, 1.19, tile, kind, 0.97);
        }
      }
  } else if (port === 15) {
    wing(-29, -21, 1.01, 4, false);
    wing(35, -23, 1.01, 2, false);
  }
}

export function buildInland(b, port, palette) {
  const [kind, first, heights, spire, gardens] = plans[port];
  const [stone, sand, ridge, leaf, shoots, tile, frame, plaster] = palette;
  const eastern = kind === 'eaves' || kind === 'tier';
  const flat = kind === 'dome';
  const grove = kind === 'palm';
  const styles = districtStyle(port, kind);
  const tropical = [4, 7, 10, 11, 13, 18, 19, 20, 24].includes(port);
  const lime = [7, 11, 13, 23].includes(port);
  const pastel = [4, 18, 19, 20].includes(port);
  wharves(b, port, styles, kind, palette);
  // Keep the blocks reproducible even when the quay's detail changes.
  let seed = 1769 + port * 73;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const rows = first > 42 ? 4 : first > 36 ? 5 : 6;
  const step = (72 - first) / rows;
  const columns = 18;
  const streets = [];
  // A folded skyline behind the last avenue. It closes the gap between
  // the upper houses and the distant headlands without extending the shore.
  let prev;
  for (let i = 0; i <= 52; i++) {
    const x = (i - 26) * 1.69;
    const edge = Math.min(1, i / 6, (52 - i) / 6);
    const lift = port === 15 || port === 11 ? 4 : port === 2 || port === 22 ? 20 : 14.4;
    const y = edge * (lift + 3.2 * sin(0.125 * x + port) + 2.15 * cos(x * 0.19) + 0.36 * sin(i * 2.23));
    const row = [
      [x, -1.37, -66],
      [x + 0.37, y * 0.83, -72.91 + sin(i)],
      [x, Math.max(0.6, y), -74.61 + 0.56 * sin(x)],
      [x, -1.79, -77.88],
    ];
    if (prev)
      for (let j = 0; j < 3; j++)
        b.face([prev[j], prev[j + 1], row[j + 1], row[j]], flat ? ridge : 0x688481, 0.97 + 0.064 * cos(i), 0.74);
    prev = row;
  }
  // Lanes follow the contours. Two cross streets break the frontage into
  // neighbourhoods. The outermost slopes meet the sea inside the port collider.
  for (let j = 0; j < rows; j++) {
    const v = (j + 0.5) / rows;
    const line = [];
    for (let i = 0; i <= columns; i++) {
      const u = i / 3,
        k = Math.min(5, Math.floor(u));
      const peak = heights[k] + (heights[k + 1] - heights[k]) * (u - k);
      const curve = sin(port + i * 0.53);
      const x = (i - 9) * (5.69 - 1.04 * v) + 2.9 * sin(4 * v + port) + 1.45 * sin(i * 0.94 + port);
      const z = -first - j * step + 2.3 * curve + 0.59 * sin(j + 0.5 * i);
      const start = port === 14 ? 11 : port === 2 ? 6 : port === 22 ? 10 : 1.3;
      const y = start + (peak - start) * (0.066 + 0.934 * v) + (j === rows - 1 ? 0 : 0.32) + 0.45 * sin(i * 1.77 + j);
      line.push([x, y, z]);
    }
    streets.push(line);
  }
  const toe = ([x, , z]) => [x, 0.55 + 0.13 * sin(x), z - 2.6 + 0.67 * cos(x)];
  const foot = ([x, , z], dx, dz) => [x + dx, -1.8, z + dz];
  for (let j = 0; j < rows; j++) {
    const line = streets[j];
    const back = line.map(([x, y, z], i) => {
      const next = streets[j + 1]?.[i];
      return [next?.[0] ?? x, y + 0.31, next?.[2] ?? z - step];
    });
    for (let i = 0; i < columns; i++) {
      const a = line[i],
        d = line[i + 1],
        l = back[i],
        r = back[i + 1];
      const base = (point) => foot(point, 0, 6);
      const ground = flat ? sand : i % 5 === 0 ? stone : leaf;
      if (!j) {
        const p = base(a),
          q = base(d),
          t = toe(p),
          u = toe(q);
        b.face([p, t, u, q], stone, 0.71, 0.35);
        b.face([t, a, d, u], flat ? stone : leaf, 0.74, 0.62);
        if (port !== 14 && port !== 22 && port !== 15 && port !== 2) {
          const spot = (t[0] + u[0]) / 2;
          copse(b, spot, 0.56, t[2] - 0.67, 3.8 + 1.2 * cos(spot), leaf, shoots, grove || kind === 'tier' || flat);
          b.grass(spot - 1, 0.37, t[2], 3.58, 2.5, 0, leaf);
        }
      }
      if (j === rows - 1) b.face([l, foot(l, 0, -3.4), foot(r, 0, -3.4), r], ridge, 0.78, 0.62);
      else b.face([l, streets[j + 1][i], streets[j + 1][i + 1], r], stone, 0.88, 0.5);
      const split = (p, q) => [p[0] * 0.82 + q[0] * 0.18, p[1] + 0.056, p[2] * 0.82 + q[2] * 0.18];
      const la = split(a, l),
        rd = split(d, r);
      const avenue = i === 4 || i === 14;
      b.face([a, la, rd, d], sand, 0.8);
      b.face([la, l, r, rd], avenue ? sand : ground, 0.71);
      const landmark = i === spire && j === rows - 2;
      const x = (a[0] + d[0] + l[0] + r[0]) * 0.25 + (random() - 0.5) * 0.46;
      const z = (a[2] + d[2] + l[2] + r[2]) * 0.25 - 0.38 + (random() - 0.5) * 0.59;
      const y = (a[1] + d[1]) * 0.5 + 0.19;
      if (!landmark && (avenue || random() < gardens)) {
        // Silhouettes between blocks use the foliage atlas.
        const h = (grove || flat ? 2.7 : 3.68) + random() * 4.2;
        const tx = x + (avenue ? 1.43 : 0);
        copse(b, tx, y, z, h, leaf, shoots, grove || tropical || kind === 'tier');
        continue;
      }
      const w = Math.min(5.61, (d[0] - a[0]) * (0.66 + 0.235 * random()));
      const depth = step * (0.55 + random() * 0.12);
      const h = (grove ? 2.04 : eastern ? 2.37 : kind === 'gable' ? 3.92 : 3.03) + random() * (grove ? 1.61 : 2.5);

      const eave = y + h;
      const light = 0.77 + random() * 0.51;
      const index = styles[Math.floor(random() * styles.length)];
      const cover =
        lime && sin(x * 0.7 + j) > -0.08
          ? 0xdecaac
          : pastel && cos(x + 0.36 * z) > 0.36
            ? 0x405560
            : kind === 'eaves' && sin(x * 2.1 + z) > 0.04
              ? cos(x * 0.31 - z) > 0.55 && port !== 2
                ? 0x934a2f
                : 0x414955
              : grove
                ? random() < 0.5
                  ? 0xae723f
                  : 0xd99f54
                : kind === 'gable' && random() < 0.54
                  ? 0x404352
                  : tile;
      const sideways = !landmark && w < 4.45 && depth < 4.3 && cos(0.37 * x + j) > 0.51;
      const tilt =
        Math.atan2(d[2] - a[2], d[0] - a[0]) * 0.78 + 0.094 * sin(0.56 * x + j) + (sideways ? Math.PI / 2 : 0);
      b.lot(x, z, tilt, () => {
        const balcony = !flat && !grove && random() < (pastel ? 0.74 : 0.46);
        residence(b, x, y, z, w, depth, h, index, light, stone, eastern || grove ? frame : white, balcony);
        if (landmark) {
          b.block(x, eave, z, w + 0.41, 0.29, depth + 0.41, 0xffe7bc);
          crown(b, port, kind, x, eave + 0.26, z, tile, plaster, frame);
        } else {
          const rise = lime
            ? 0.26 + random() * 0.66
            : grove
              ? 2.05
              : kind === 'gable'
                ? 1.49 + random() * 0.61
                : 0.69 + random() * 0.87;
          roof(b, x, eave, z, w + (eastern ? 0.98 : 0.49), depth + 0.68, rise, flat ? white : cover, kind, light);
          if (flat && random() > 0.32)
            b.block(x - w * 0.17, eave + 0.17, z - 0.26, w * 0.5, 1.24, depth * 0.56, plaster, light);
          if (kind === 'bell' && random() > (tropical ? 0.96 : 0.5))
            b.block(x + w * 0.3, eave, z, 0.46, 1.96, 0.55, white);
        }
      });
    }
    for (const i of [0, columns]) {
      const dx = i === 0 ? -3.2 : 3.2;
      const a = line[i],
        c = back[i];
      b.face([foot(a, dx, 0), a, c, foot(c, dx, 0)], ridge, 0.91, 0.49);
      if (j === 0) {
        const p = foot(a, 0, 6);
        b.face([foot(a, dx, 0), a, p], stone);
        b.face([p, a, toe(p)], stone);
      }
      if (j === rows - 1) b.face([foot(c, dx, 0), c, foot(c, 0, -3.4)], ridge);
      else b.face([foot(c, dx, 0), c, streets[j + 1][i]], stone);
    }
  }
}
