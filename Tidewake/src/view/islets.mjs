import { Mesh3D } from '@egret/engine/world3d';
import { loft } from './ship.mjs';

// Offshore landmarks face +Z. Coordinates are metres from the waterline.
// Use the quay atlas for both the stone and the timber so each island has
// just one solid draw, with the same optional cutout foliage as the ports.
const { sin, cos, PI } = Math;
const oak = 0x613a29,
  pine = 0xb97845,
  tar = 0x2c2628,
  rope = 0x9b7245;
const ivory = 0xe8e1cf,
  vermilion = 0xc03b25,
  brass = 0xf3ad43,
  lamp = 0xffd58b;

function spar(b, [x, y, z], [u, v, w], r, color) {
  // A square section perpendicular to the span, even for a fallen mast.
  const angle = Math.atan2(w - z, u - x);
  const slope = Math.atan2(v - y, Math.hypot(u - x, w - z));
  const dx = r * cos(angle),
    dz = r * sin(angle);
  const end = (a, h, c) =>
    [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ].map(([i, j]) => [a - dz * i - dx * sin(slope) * j, h + j * r * cos(slope), c + dx * i - dz * sin(slope) * j]);
  const lo = end(x, y, z),
    hi = end(u, v, w);
  b.band(lo, hi, color);
  b.face(lo, color);
  b.face(hi.reverse(), color);
}

function cask(b, x, y, z) {
  b.column(x, y, z, 0.36, 0.55, pine, 0.44, 9);
  b.column(x, y + 0.55, z, 0.44, 0.55, pine, 0.36, 9);
  for (const h of [0.15, 0.86]) b.column(x, y + h, z, 0.41, 0.08, tar, 0.41, 9);
}

function rookery(b, port, { palette, crag, tern, tree }) {
  const [stone, sand, , leaf, tip] = palette;
  // Sweep a fluted, tapering rock section between the two sea stacks.
  // Continue the underside through the crown to leave a real opening.
  let last;
  for (let i = 0; i <= 18; i++) {
    const a = (PI * i) / 18;
    const ring = [];
    for (let j = 0; j < 12; j++) {
      const t = (PI * j) / 6;
      const r = 1.42 + 0.64 * b.rand() + 0.83 * cos(a) ** 2;
      ring.push([
        (5.83 + r * cos(t)) * cos(a) + 0.36 * sin(3 * a),
        (8.9 + r * cos(t)) * sin(a) - 1.18 + 0.34 * sin(5 * a),
        1.22 * r * sin(t) + 0.82 * cos(2.8 * a),
      ]);
    }
    if (last) {
      for (let j = 0; j < 12; j++) {
        const k = (j + 1) % 12;
        const high = j === 0 || j === 11;
        const light = 0.88 + 0.24 * cos((j * PI) / 6);
        // Exposed strata travel across the crown and the shaded underside.
        // Follow the actual rock profile so seams read from either side.
        if (j === 2 || j === 4 || j === 7 || j === 9) {
          const seam = (edge, t) => edge[j].map((a, n) => a + (edge[k][n] - a) * t);
          const a = 0.42 + 0.21 * sin(i * 0.73 + j), u = 0.42 + 0.21 * sin((i - 1) * 0.73 + j);
          const p = seam(last, u), q = seam(ring, a);
          const r = seam(last, u + 0.102), s = seam(ring, a + 0.102);
          b.face([last[j], ring[j], q, p], stone, light, 0.8);
          b.face([p, q, s, r], sand, light * 0.77, 0.85);
          b.face([r, s, ring[k], last[k]], stone, light * 0.84, 0.77);
          if ((j === 2 || j === 9) && i > 3 && i < 16 && i % 3) {
            const t = j === 2 ? 1 : -1;
            const [x, y, z] = ring[k];
            const h = 0.65 + 0.38 * cos(3.14 * i + j);
            b.grass(x, y - 0.12, z, 1.15, 0.69, 5, leaf);
            for (let n = 0; n < 3; n++) {
              b.grass(x + 0.18 * (n - 1), y - 0.06, z + t * 0.11, 0.49, -h * (1 - 0.16 * n), 5, n ? leaf : tip);
            }
          }
        } else b.face([last[j], ring[j], ring[k], last[k]], high ? sand : stone, light, 0.88);
      }
    }
    last = ring;
  }
  for (const side of [-1, 1]) {
    crag(b, side * 6.3, -1, side, 3.65, 6.1, 3.5, stone, leaf, 11);
    crag(b, side * 7.3, -1, -side * 3.4, 2.2, 4.6, 2.8, stone, sand);
    crag(b, side * 5.7, -1, side * 5.6, 2.1, 2.9, 2.4, stone, sand);
    crag(b, side * 4.7, 4.4, 0, 2.5, 3.74, 2.1, stone, leaf);
    // Pale nesting shelves. Terns face the water on both sides.
    const x = side * 6.2,
      z = side * 2.8;
    b.column(x, -0.86, z, 1.91, 4.16, stone, 1.53, 8, 0, 0, 0.81);
    b.column(x, 3.3, z, 1.57, 0.16, sand, 1.34, 8);
    for (let i = -1; i <= 1; i++) tern(b, x + i * 0.65, 3.46, z + side * (i ? 0.65 : 0.9), i || side);
  }
  crag(b, -2.2, 7.7, -0.42, 2.17, 2.86, 2.07, stone, leaf);
  tree(b, -2.26, 9.32, -0.45, 3.8, port);
  for (let i = -3; i <= 3; i++) b.grass(i, 9.27 - i * i * 0.18, 0.2, 1.95, 1.26, 5, tip);
  return 'Islet • tern arch';
}

function lightStation(b, port, { palette, crag, tree }) {
  const [stone, sand, , leaf, tip] = palette;
  crag(b, 0, -1.4, -1, 7.6, 4.6, 6.4, stone, leaf, 16);
  for (let i = 0; i < 9; i++) {
    const a = (i * PI) / 6;
    crag(b, 6.5 * cos(a), -0.8, -0.6 - 6.1 * sin(a), 2.56, 2.8 + 2 * b.rand(), 2.69, stone, sand);
  }
  for (const s of [-1, 1]) {
    tree(b, 3.41 * s, 1.6, -2.8, 4.7 + s, port);
    for (let i = 0; i < 5; i++) b.grass(s * (2.8 + i * 0.4), 1.05, 1.7, 1.63, 1.53, 5, tip);
  }

  // Limewashed tower, daymark, gallery and an eight-pane lantern.
  const tower = (y, r, h, c, top = r, k = 1) => b.column(0, y, -1, r, h, c, top, 12, 0, 0, k);
  tower(0, 3.3, 2.72, stone, 2.81);
  tower(2.72, 2.93, 0.26, sand);
  tower(2.98, 2.02, 3.22, ivory, 1.64, 1.26);
  tower(6.2, 1.64, 1.13, vermilion, 1.51);
  tower(7.33, 1.51, 2.32, ivory, 1.24, 1.3);
  tower(9.65, 1.24, 0.51, ivory, 1.91);
  tower(10.16, 1.97, 0.24, tar);
  tower(10.4, 1.11, 0.36, vermilion);
  tower(10.76, 1.03, 1.65, lamp, 1.03, 3.5);
  tower(12.41, 1.36, 0.2, tar);
  tower(12.61, 1.46, 1.17, vermilion, 0.19);
  tower(13.78, 0.17, 0.73, brass, 0.05);
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    b.column(1.04 * cos(a), 10.72, -1 + 1.04 * sin(a), 0.075, 1.71, tar, 0.075, 5);
    const rail = (a) => [1.8 * cos(a), 11.12, -1 + 1.8 * sin(a)];
    b.column(1.8 * cos(a), 10.4, -1 + 1.8 * sin(a), 0.05, 0.75, tar, 0.05, 4);
    spar(b, rail(a), rail(a + PI / 4), 0.054, brass);
  }
  for (const s of [-1, 1]) {
    b.block(s * 1.69, 4.58, -1, 0.32, 0.96, 0.42, tar);
    b.block(0, 7.96, -1 + s * 1.38, 0.39, 0.93, 0.26, tar);
  }
  b.block(0, 2.98, 0.86, 1.16, 2.02, 0.36, oak);
  b.block(0, 4.96, 0.91, 1.49, 0.15, 0.74, vermilion);
  // Dark iron bands, door fastenings, stone window hoods and a wet landing.
  for (const y of [3.38, 4.48]) b.block(0, y, 1.047, 1.17, 0.094, 0.061, tar);
  b.column(0.359, 3.86, 1.102, 0.059, 0.135, brass);
  for (const s of [-1, 1]) {
    b.block(0.57 * s, 2.91, 1.067, 0.097, 2.05, 0.121, tar);
    b.block(0, 8.84, -1 + s * 1.42, 0.69, 0.122, 0.354, sand);
    b.block(0, 7.91, -1 + s * 1.49, 0.6, 0.122, 0.34, sand);
    b.block(0, 8.33, -1 + s * 1.51, 0.424, 0.08, 0.114, brass);
    for (const z of [4.58, 7.4]) {
      const a = [s * 1.69, 1.72, z], middle = [s * 1.69, 1.496, z + 1.409];
      spar(b, a, middle, 0.033, rope);
      spar(b, middle, [s * 1.69, 1.72, z + 2.808], 0.033, rope);
    }
  }
  tower(6.08, 1.691, 0.116, pine, 1.688);
  tower(7.31, 1.534, 0.114, pine, 1.531);
  for (let i = 0; i < 7; i++) b.block(0, 0, 1.27 + i * 0.44, 1.98, 2.98 - i * 0.22, 0.47, sand);
  // Timber pier and cargo above the swell.
  for (let i = 0; i < 16; i++) b.block(0, 1.3, 4.27 + 0.41 * i, 3.97, 0.15, 0.39, pine, 0.82 + 0.3 * b.rand());
  for (const s of [-1, 1]) {
    const x = 1.69 * s;
    b.block(x, 1.03, 7.3, 0.23, 0.27, 6.5, oak);
    for (const z of [4.58, 7.4, 10.2]) {
      b.column(x, -1.1, z, 0.17, 3.07, oak, 0.15);
      b.column(x, 1.68, z, 0.18, 0.16, rope);
    }
    spar(b, [x, 0.19, 10.2], [x, 1.21, 8.7], 0.09, oak);
  }
  cask(b, 1.06, 1.45, 8.1);
  cask(b, 0.89, 1.45, 9.1);
  b.block(-1.03, 1.45, 6.4, 1.24, 0.91, 1.16, pine);
  for (const x of [-1.42, -0.64]) b.block(x, 1.45, 6.4, 0.09, 0.94, 1.19, oak);
  return 'Islet • victualling light';
}

function wreck(b, port, { palette, crag }) {
  const [stone, sand, , leaf, tip] = palette;
  crag(b, -0.9, -1, -1.2, 7.8, 2.78, 5.9, stone, sand, 14);
  crag(b, -4.6, -1, -4.8, 3.21, 4.7, 3.11, stone, leaf);
  crag(b, 5.41, -1, -3.74, 2.76, 3.2, 3.32, stone, sand);
  for (let i = 0; i < 6; i++) {
    crag(b, i * 2.8 - 7, -0.78, 4.1 + 2 * b.rand(), 1.7, 1.45 + 1.5 * b.rand(), 1.61, stone, sand, 7);
    b.grass(i - 3.9, 0.49, -3.79, 1.82, 1.67, 5, tip);
  }

  // The hull lists to starboard and sits low at the bow. Missing strakes
  // on both quarters expose broken ribs and the dark interior of the hold.
  const ship = (x, y, z) => [x, 0.68 + y - 0.123 * x - 0.29 * z, 0.37 + z + 0.29 * y];
  const frame = (i, j, s) => {
    const f = i / 14;
    const beam = 2.21 * (1 - f ** 3) * (0.61 + 0.46 * sin(PI * f));
    return ship(
      i - 7 + j * (f - 0.4) * 0.17,
      0.41 * j + 0.61 * (2 * f - 1) ** 2,
      s * (0.11 + beam * (0.46 + 0.13 * j - 0.007 * j * j)),
    );
  };
  for (let i = 0; i < 14; i++) {
    for (const s of [-1, 1]) {
      const rows = i < 4 || i > 11 ? 6 : 2 + Math.floor(4 * b.rand());
      for (let j = -2; j < rows; j++) {
        const plank = [frame(i, j, s), frame(i, j + 1, s), frame(i + 1, j + 1, s), frame(i + 1, j, s)];
        b.face(plank, j < 0 ? tar : j === 4 ? vermilion : oak, 0.78 + b.rand() * 0.45, 0.86);
      }
      spar(b, frame(i, 0, s), frame(i, rows + 0.64 + b.rand(), s), 0.104, pine);
      if (rows === 6) spar(b, frame(i, 6, s), frame(i + 1, 6, s), 0.113, brass);
    }
    const deck = i < 4 || i > 10 ? 4.88 : 0;
    b.face(
      [frame(i, deck, 1), frame(i + 1, deck, 1), frame(i + 1, deck, -1), frame(i, deck, -1)],
      deck ? pine : tar,
      0.78 + 0.19 * b.rand(),
    );
    if (i % 2 === 0) spar(b, frame(i, 3.52, -1), frame(i, 3.52, 1), 0.093, oak);
  }
  for (const i of [0, 14]) {
    for (let j = -2; j < 6; j++)
      b.face([frame(i, j, -1), frame(i, j + 1, -1), frame(i, j + 1, 1), frame(i, j, 1)], j === 4 ? vermilion : oak);
    spar(b, frame(i, 6, -1), frame(i, 6, 1), 0.11, brass);
  }
  spar(b, ship(6.1, 2.52, 0), ship(10.2, 4.24, 0), 0.136, pine);
  // Fractured mast with the top section lying over the gunwale.
  const head = ship(-2.86, 8.31, 0);
  spar(b, ship(-1.92, 0, 0), head, 0.215, oak);
  spar(b, head, ship(-3.18, 8.89, 0), 0.085, pine);
  spar(b, ship(3.5, 0, 0), ship(3.79, 3.51, 0), 0.174, oak);
  spar(b, ship(3.79, 3.51, 0), ship(2.01, 1.09, 6.22), 0.158, pine);
  for (const s of [-1, 1]) spar(b, head, frame(s > 0 ? 1 : 12, 5.6, s), 0.034, rope);
  // Shrouds and ratlines thread the gap below the broken yard.
  for (const side of [-1, 1]) {
    const low = ship(-1.26, 1.41, 1.86 * side);
    const high = ship(-2.69, 6.47, 0.11 * side);
    const rung = (u, s) => low.map((p, i) => p + (high[i] - p) * u + (i === 0 ? s * (0.66 - u * 0.42) : 0));
    for (const s of [-1, 1]) {
      spar(b, rung(0, s), rung(1, s), 0.043, rope);
      spar(b, rung(1, s), head, 0.043, rope);
    }
    for (let k = 1; k < 10; k++) spar(b, rung(0.1 * k, -1), rung(0.1 * k, 1), 0.022, pine);
  }
  // Split stern rails and a last run of copper rivets above the waterline.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) spar(b, frame(i, 5.3, s), frame(i, 6.76, s), 0.065, oak);
    spar(b, frame(0, 6.76, s), frame(3, 6.76, s), 0.077, pine);
    for (let i = 1; i < 13; i++) {
      const [x,y,z] = frame(i, 1.7, s);
      b.column(x, y, z + s * 0.096, 0.08, 0.092, brass, 0.072, 5);
    }
  }
  const [cx, cy, cz] = ship(-5.49, 2.44, 0.67);
  cask(b, cx, cy, cz);
  // A skewed yard and fragments of weathered canvas, with a rip to the luff.
  const sail = (t, drop) => ship(-2.73 + 2.54 * t + 0.38 * sin(drop), 7.59 - 1.23 * t - drop, 2.74 * t - 0.21);
  spar(b, sail(-1.1, 0), sail(1.1, 0), 0.107, pine);
  const torn = [2.51, 3.21, 1.55, 2.1, 0.51, 0.79, 0.13, 2.27, 1.48, 2.76, 3.44];
  for (let i = 0; i < 10; i++) {
    const t = i / 5 - 1,
      u = t + 0.2;
    b.face([sail(t, 0), sail(u, 0), sail(u, torn[i + 1]), sail(t, torn[i])], i === 2 || i === 8 ? vermilion : ivory, 0.81);
  }
  return 'Islet • broken spar';
}

function signalCove(b, port, { palette, crag, tree, roof }) {
  const [stone, sand, , leaf, tip] = palette;
  // The arms of this bay trail off in separate outcrops at the mouth.
  for (let i = -5; i <= 5; i++) {
    const a = 0.45 * i,
      x = 6.52 * sin(a),
      z = -6.31 * cos(a);
    const h = 4.63 - 0.46 * Math.abs(i) + b.rand();
    crag(b, x, -1, z, 2.98, h, 3, stone, i % 2 ? leaf : sand);
    if (Math.abs(i) < 4) crag(b, x * 0.76, -1, z * 0.64, 2.44, 2.32, 2.51, stone, sand, 7);
    b.grass(x * 0.76, 0.59, z * 0.66, 2.52, 1.6, 5, tip);
  }
  for (const s of [-1, 1]) {
    tree(b, s * 6.07, 1.44, -1.64, 5.25 + s * 0.56, port);
    crag(b, s * 4.14, -0.9, 6.42, 1.54, 2.18, 1.92, stone, sand);
  }
  // Stilt watch-house with open sides, braces and a ladder down to the cove.
  for (const x of [-1.65, 1.65]) {
    for (const z of [-5.29, -2.48]) {
      b.column(x, -0.26, z, 0.18, 7.53, oak, 0.13);
      spar(b, [x, 2.23, z], [-x, 4.41, z], 0.09, pine);
    }
    b.block(x, 5.37, -3.9, 0.14, 0.16, 3.14, pine);
  }
  b.block(0, 4.22, -3.92, 4.81, 0.37, 4.24, oak);
  b.block(0, 4.59, -3.92, 4.96, 0.14, 4.37, pine);
  b.block(0, 5.37, -5.29, 3.39, 0.16, 0.15, pine);
  b.column(0, 6.17, -3.32, 0.38, 0.76, lamp, 0.33, 8, 0, 0, 2.4);
  b.column(0, 6.93, -3.32, 0.19, 0.38, tar);
  roof(b, 0, 7.25, -3.92, 5.53, 4.88, 1.28, port);
  for (const x of [-0.52, 0.52]) spar(b, [x, 0.1, -0.42], [x, 5.12, -1.96], 0.07, oak);
  for (let i = 0; i < 10; i++) b.block(0, 0.53 + i * 0.44, -0.55 - i * 0.135, 1.21, 0.1, 0.14, pine);

  // Railed gallery, working halyards and a copper-shod lamp.
  for (const s of [-1, 1]) {
    for (let i = 1; i < 6; i++) {
      b.block(1.65 * s, 4.72, -5.29 + 0.465 * i, 0.066, 0.662, 0.066, pine);
    }
    spar(b, [1.58 * s, 7.36, -3.91], [0, 10.41, -3.92], 0.033, rope);
    spar(b, [1.74 * s, 10.44, -3.92], [0, 12.21, -3.92], 0.032, rope);
    b.column(0.331 * s, 6.15, -3.2, 0.029, 0.78, tar, 0.029, 4);
  }
  b.column(0, 6.12, -3.32, 0.429, 0.096, brass);
  b.column(0, 6.87, -3.32, 0.399, 0.074, tar);
  b.block(0, 4.72, -5.26, 0.094, 0.66, 0.094, oak);
  cask(b, 1.09, 4.73, -4.38);
  // Wind lifts the two tails above the lookout. The lower signal flies
  // across the yard so the colours are legible even when abeam of the flag.
  b.column(0, 7.16, -3.92, 0.154, 6.27, oak, 0.094);
  b.column(0, 13.43, -3.92, 0.18, 0.34, brass, 0.08);
  spar(b, [-1.89, 10.47, -3.92], [1.86, 10.47, -3.92], 0.071, pine);
  const flag = (u, v) => [
    u * (4.63 - 1.24 * (1 - Math.abs(1 - 2 * v)) * u ** 4),
    13.26 - 2.07 * v - 0.48 * u + 0.15 * sin(u * 6.2),
    -3.92 + 0.87 * u + 0.4 * sin(7.62 * u),
  ];
  for (let i = 0; i < 10; i++) {
    const t = i / 10,
      u = t + 0.1;
    for (const v of [0, 0.5])
      b.face([flag(t, v), flag(t, v + 0.5), flag(u, v + 0.5), flag(u, v)], i === 1 ? brass : vermilion, 1.28);
  }
  for (let i = 0; i < 3; i++) {
    const p = (x, j) => [x, 10.47 - 0.53 * j, -3.92 + 0.21 * j * j];
    b.face([p(-1.86, i), p(-1.86, i + 1), p(-0.28, i + 1), p(-0.28, i)], i === 1 ? ivory : 0x194e84);
  }
  return 'Islet • signal cove';
}

export const islets = [rookery, lightStation, wreck, signalCove];

// Distant silhouettes use the shipyard waterlines, freeboards and mastheads.
// Keep the bow on -Z, just as on the fully rigged ship used in an encounter.
const dimensions = {
  sloop: [7.6, 2.35, 0.86, 7.2],
  brig: [10, 3.1, 1.2, 9],
  fluyt: [10.8, 3.88, 1.5, 9.2],
  galleon: [12, 3.55, 1.45, 10.4],
  spanish: [13.5, 4.1, 1.89, 11.5],
  turtle: [10, 3.75, 1.28, 6.3],
  treasure: [14, 5.1, 1.82, 10.8],
};

export function buildContact(kind, merchant, material) {
  const b = loft();
  const [length, beam, deck, height] = dimensions[kind];
  const sloop = kind === 'sloop',
    junk = kind === 'treasure',
    eastern = junk || kind === 'turtle';
  const large = kind === 'galleon' || kind === 'spanish';
  const paint = merchant ? 0x134a53 : 0x281f28,
    trim = merchant ? 0xe1b566 : 0xab3b2b;
  const flag = merchant ? 0x13bfbc : 0xff3725,
    cloth = merchant ? 0xffefd0 : 0x191a24;

  function hull(u, h, s) {
    const end = (2 * u - 1) ** 2;
    const bow = eastern ? 0.67 : 0.99;
    const half = beam * 0.5 * (1 - bow * (1 - u) ** 5 - (eastern ? 0.23 : 0.51) * u ** 4);
    return [
      s * half * (1 - (kind === 'fluyt' ? 0.26 : 0.07) * h * h - (h < 0 ? 0.31 : 0)),
      h * deck * (1 + 0.41 * end),
      length * (u - 0.5) * (1 + 0.07 * h * end),
    ];
  }
  for (const [lo, hi, color] of [
    [-0.62, 0.21, tar],
    [0.21, 0.64, oak],
    [0.64, 0.88, paint],
    [0.88, 1, trim],
  ]) {
    for (const s of [-1, 1]) b.sheet(12, 1, (u, v) => hull(u, v ? hi : lo, s), color, s > 0);
    for (const u of [0, 1]) b.panel(hull(u, lo, -1), hull(u, lo, 1), hull(u, hi, 1), hull(u, hi, -1), color);
  }
  b.sheet(12, 1, (u, v) => hull(u, 1, 2 * v - 1), 0xa98562);
  const cabin = sloop ? 0.35 : large || junk ? 1.07 : 0.68;
  b.block([0, 1.14 * deck + cabin * 0.5, length * 0.39], beam * 0.61, cabin, length * 0.22, paint);
  b.block([0, 1.14 * deck + cabin, length * 0.39], beam * 0.69, 0.14, length * 0.23, trim);
  for (const s of [-1, 0, 1])
    b.block([s * 0.19 * beam, 1.14 * deck + cabin * 0.61, length * 0.501], 0.11 * beam, 0.35 * cabin, 0.04, lamp);

  // Cut the red chevron into the canvas itself. The broad bands survive
  // distance filtering without an extra decal draw or coplanar surfaces.
  function canvas(at) {
    if (merchant) {
      b.sheet(6, 5, at, cloth);
      return;
    }
    for (const [lo, hi, color] of [
      [0, 0.27, cloth],
      [0.27, 0.52, flag],
      [0.52, 1, cloth],
    ])
      b.sheet(
        6,
        2,
        (u, v) => {
          const dip = 0.24 * (1 - Math.abs(2 * u - 1));
          const start = lo === 0 ? 0 : lo + dip,
            end = hi === 1 ? 1 : hi + dip;
          return at(u, start * (1 - v) + end * v);
        },
        color,
      );
  }

  const stations = sloop
    ? [[0.415, 1]]
    : junk
      ? [
          [0.138, 0.69],
          [0.373, 1],
          [0.605, 0.91],
          [0.799, 0.65],
        ]
      : large || kind === 'fluyt'
        ? [
            [0.228, 0.874],
            [0.53, 1],
            [0.788, 0.73],
          ]
        : [
            [0.283, 0.877],
            [0.625, 1],
          ];
  let previous;
  for (const [slot, [f, k]] of stations.entries()) {
    const z = (f - 0.5) * length,
      h = k * height,
      head = [0, h, z];
    b.beam([0, deck * 0.82, z], head, 0.139, oak, 0.058);
    for (const s of [-1, 1]) b.line(hull(f + 0.05, 1, s), [0, 0.76 * h, z], 0.028, tar);
    if (previous) b.line(previous, head, 0.023, tar);
    previous = head;
    if (k === 1) {
      b.sheet(
        7,
        2,
        (u, v) => [
          2.1 * u + 0.55 * sin(6.2 * u),
          h + 0.06 - 1.23 * v + 0.15 * sin(5 * u),
          z + 2.87 * u - 0.41 * sin(6.2 * u) - (v === 0.5 ? 0.43 * u ** 4 : 0),
        ],
        flag,
      );
    }
    if (slot === 0 && !eastern) {
      const tip = [0, deck * 1.41 + 0.96, -0.722 * length];
      b.beam([0, deck, -0.32 * length], tip, 0.112, pine, 0.051);
      b.line(tip, head, 0.026, tar);
      b.sheet(
        4,
        4,
        (u, v) => [
          (0.41 * u + 0.38 * sin(PI * u)) * v,
          h * 0.94 * (1 - v) + v * (tip[1] - u * 0.34),
          z + (1 - u) * (tip[2] - z) * v - 0.15 * u,
        ],
        cloth,
      );
    }
    if (sloop || (!eastern && slot === 2)) {
      const sail = (u, v) => [
        -(sloop ? 2.17 : 1.21) * u - 0.37 * sin(PI * u),
        h * (0.78 + 0.14 * u) * (1 - v) + (deck + cabin + 0.89 + 0.22 * u) * v,
        z + (sloop ? 3.81 : 2.91) * u * (0.84 + 0.16 * v),
      ];
      for (const v of [0, 1]) b.beam(sail(0, v), sail(1, v), 0.074, oak);
      canvas(sail);
      continue;
    }
    const steps = eastern ? [0, 1] : large ? [0, 0.46, 0.78, 1] : [0, 0.57, 1];
    const base = deck + 0.87;
    for (let i = 1; i < steps.length; i++) {
      const width = beam * (eastern ? 1.06 : kind === 'fluyt' ? 1.31 : 1.61) * k * (1 - 0.209 * (i - 1));
      const sail = (u, v) => {
        const x = width * (u - 0.5) * (0.91 + 0.09 * v);
        const y = base + (0.92 * h - base) * ((1 - v) * steps[i] + v * steps[i - 1]) + 0.16 * v;
        return [
          x,
          y + (eastern ? 0.27 * x : 0.17 * v * sin(PI * u)),
          z + (slot % 2 ? 0.47 : 0.14) * x - 0.12 - 0.18 * width * sin(PI * v) * sin(PI * u),
          0.91 + 0.23 * sin(PI * v),
        ];
      };
      b.beam(sail(0, 0), sail(1, 0), 0.074, oak);
      canvas(sail);
    }
  }
  const mesh = new Mesh3D(b.build(), material);
  mesh.name = (merchant ? 'Merchant • ' : 'Raider • ') + kind;
  mesh.pickable = false;
  mesh.castShadow = true;
  return mesh;
}
