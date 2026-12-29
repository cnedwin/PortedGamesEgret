import { craft, inset } from './quay-craft.mjs';

// The front edge is the tide line, not a common plinth. The height, bends
// and openings in it determine where boats, steps and streets can meet.
const oak = 0x613a29,
  plank = 0xb97845,
  ink = 0x252131,
  gold = 0xf3ad43,
  lime = 0xe8e1cf,
  sea = 0x23727a;
const both = [-1, 1],
  { cos, sin, PI } = Math;

export function buildEast(b, p, kit) {
  const { block, column, band, face, rand } = b;
  const [stone, sand, ridge, leaf, tip, tile, wood, wall] = kit.region;
  const palm = (x, y, z, h) => kit.tree(b, x, y, z, h * (p === 10 ? 1 : 0.85), p);
  const outcrop = (x, z, r, h, d, c = stone, top = leaf) => kit.crag(b, x, -1, z, r, h + 1, d, c, top, 9);
  const roof = (x, y, z, w, d, h, c = tile) => kit.hip(b, x, y, z, w, d, h, c);
  const arc = (x, y, z, w, h, n, c = wall) => kit.arches(b, x, y, z, w, h, n, c);
  const cap = (x, y, z, w, d, c = wall) => block(x, y, z, w, 0.19, d, c);
  const hand = (x, y, z, c, load = false) => kit.porter(b, x, y, z, c, load ? 1 : -1, p <= 7);
  // Vary the high water mark along natural beaches. Fortifications have a
  // narrow battered foot, a salt-stained course and a continuous coping.
  function shore(line, y, depth, c = sand) {
    const beach = depth > 1;
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1],
        [u, v] = line[j];
      const n = Math.ceil(Math.hypot(x - u, z - v) / (beach ? 2.6 : 2));
      for (let i = 0; i < n; i++) {
        const point = (k, H, d) => [x + ((u - x) * k) / n, H, z + ((v - z) * k) / n + d];
        const strip = (lo, hi, a, f, t, l = 1) =>
          face([point(i, lo, a), point(i, hi, f), point(i + 1, hi, f), point(i + 1, lo, a)], t, l, 0.73);
        strip(-2, 0.19, depth + 1, depth, c, 0.44);
        strip(0.19, 0.4, depth, depth * 0.85, c, beach ? 0.92 : 0.62);
        strip(0.4, y, depth * 0.85, 0, c, 0.9 + 0.17 * rand());
        if (!beach) strip(y - 0.2, y, 0.14, 0.14, sand);
        face(
          [point(i, y, 0), [x + ((u - x) * i) / n, y, -65], [x + ((u - x) * (i + 1)) / n, y, -65], point(i + 1, y, 0)],
          beach ? sand : stone,
        );
        if (beach && rand() < 0.65) {
          const [a, , e] = point(i, 0, depth);
          outcrop(a, e, 0.43 + rand() * 0.55, 0.18 + rand() * 0.69, 0.6, stone, sand);
        }
      }
    }
  }
  function pier(x, z, end, w, y) {
    const n = Math.ceil((end - z) / 0.45);
    for (let i = 0; i < n; i++)
      block(x, y - 0.18, z + ((end - z) * (i + 0.5)) / n, w, 0.18, (end - z) / n - 0.012, plank, 1 - rand() * 0.16);
    for (const s of both) {
      const q = x + s * (w / 2 - 0.17);
      block(q, y - 0.42, (end + z) / 2, 0.28, 0.25, end - z, oak);
      for (let a = end - 0.2; a > z; a -= 2.4) {
        column(q, -1, a, 0.16, y + 1.47, oak, 0.13, 6);
        column(q, y + 0.23, a, 0.145, 0.12, sand, 0.145, 6);
        if (a - 2.4 > z) mooring(q, y + 0.35, a, q, y + 0.35, a - 2.4, 0.22);
        if (a - 2.4 > z) column(q, 0, a, 0.076, y - 0.32, oak, 0.07, 4, 0, -2.4);
      }
    }
  }
  function cargo(x, y, z, n, sacks = false) {
    for (let i = 0; i < n; i++) {
      const a = x + (i % 4) * 0.67,
        e = z - 0.58 * Math.floor(i / 4),
        h = 0.48 + rand() * 0.22;
      if (sacks) {
        column(a, y, e, 0.23, h * 0.68, sand, 0.32, 7);
        column(a, y + h * 0.68, e, 0.32, h * 0.32, sand, 0.082, 7);
        column(a, y + h, e, 0.066, 0.08, plank, 0.13, 6);
      } else {
        block(a, y, e, 0.62, h, 0.54, plank);
        if (b.town && i < 4) inset(b, a, y, e + 0.278, 0.61, h, craft.oak, 0.93, 0xe0be98);
        for (const s of both) block(a + s * 0.214, y, e, 0.06, h + 0.01, 0.57, oak);
      }
    }
  }
  function pennant(x, y, z, h, c) {
    column(x, y, z, 0.049, h, oak, 0.032, 5);
    face(
      [
        [x, y + h - 0.61, z],
        [x, y + h, z],
        [x + 0.91, y + h + 0.09, z + 0.18],
        [x + 0.91, y + h - 0.53, z + 0.18],
      ],
      c,
    );
    face(
      [
        [x + 0.91, y + h - 0.53, z + 0.18],
        [x + 0.91, y + h + 0.09, z + 0.18],
        [x + 1.93, y + h - 0.3, z],
      ],
      c,
      0.76,
    );
  }
  function dome(x, y, z, r, c, lift = 0.86) {
    let ring = b.poly(x, y, z, r, r, 14);
    for (let i = 1; i <= 6; i++) {
      const a = (PI * i) / 12,
        t = Math.max(0.014, r * cos(a)),
        next = b.poly(x, y + lift * r * sin(a), z, t, t, 14);
      band(ring, next, c, 1 + 0.046 * i, 0.88);
      ring = next;
    }
  }
  function grove(x, z, n, spacing, y = 1.3, h = 10) {
    for (let i = 0; i < n; i++) palm(x + spacing * (i + rand() * 0.78), y, z - 5 * rand(), h * (0.54 + rand() * 0.41));
  }
  function street(x, y, z, n, w, h, style) {
    for (let j = 0; j < n; j++)
      kit.quayHouse(
        b,
        x + (j + 0.5) * w,
        y,
        z - rand() * 2,
        w * (0.82 + rand() * 0.15),
        h * (0.58 + rand() * 0.58),
        p,
        kit.region,
        style,
        false,
      );
  }
  // Tapering hull with swept bow. One lateen on a Swahili boat, two on
  // a baghlah. Pinisi carry two gaff sails and jibs ahead of the foremast.
  function boat(x, z, s, rig, paint, canvas = lime, y = 0) {
    const pt = (a, h, d = 0) => [x + s * a, y + s * h, z + s * d];
    const spar = (a, h, u, v, r = 0.045, d = 0, e = 0, c = oak) =>
      column(...pt(a, h, d), s * r, (v - h) * s, c, s * r * 0.78, 5, (u - a) * s, (e - d) * s);
    const hull = (j, h, t) => {
      const a = j / 6 - 1;
      return pt(
        a * (3.46 + h * 0.46),
        -0.19 + h + 0.79 * a ** 4 * (a > 0 ? 1 : 0.63),
        t * (0.37 + 0.51 * h) * (1 - 0.96 * a ** 4),
      );
    };
    for (let j = 0; j < 12; j++) {
      for (const t of both) {
        for (const [a, f, c] of [
          [0, 0.61, oak],
          [0.61, 0.86, paint],
          [0.86, 1, sand],
        ]) {
          face([hull(j, a, t), hull(j, f, t), hull(j + 1, f, t), hull(j + 1, a, t)], c, 0.98, 0.66);
        }
      }
      face([hull(j, 1, 1), hull(j, 1, -1), hull(j + 1, 1, -1), hull(j + 1, 1, 1)], plank);
    }
    block(...pt(-2.2, 0.88), 1.58 * s, 0.71 * s, 1.41 * s, paint);
    block(...pt(-2.2, 1.57), 1.86 * s, 0.13 * s, 1.58 * s, sand);

    // Gilded rubbing strake, turned stanchions, stern gallery and stays.
    const board = (i, h, t) => hull(i, h, t).map((v, k) => (k === 2 ? v + t * 0.031 * s : v));
    for (const t of both) {
      for (let j = 0; j < 12; j++) {
        face([board(j, 0.54, t), board(j, 0.6, t), board(j + 1, 0.6, t), board(j + 1, 0.54, t)], gold);
        const [a, v, d] = board(j, 1, t),
          [u, w, e] = board(j + 1, 1, t);
        column(a, v, d, 0.033 * s, 0.31 * s, plank, 0.032 * s, 4);
        mooring(a, v + 0.31 * s, d, u, w + 0.31 * s, e, 0, 0.024 * s, sand);
        if (j > 1 && j < 10) {
          const [q, r, f] = board(j, 0.75, t);
          block(q, r - 0.08 * s, f, 0.19 * s, 0.14 * s, 0.084 * s, ink);
        }
      }
      for (let j = 0; j < 4; j++) block(...pt(-2.74 + j * 0.37, 1.19, t * 0.7), 0.23 * s, 0.29 * s, 0.09 * s, ink);
    }
    const pinisi = rig === 'pinisi';
    for (const m of rig === 'lateen' ? [0.28] : [-1.62, 1.15]) {
      const top = (m < 0 ? 5.1 : 6.82) * (pinisi ? 1.14 : 1);
      spar(m, 0.7, m, top, 0.077);
      for (const t of both) spar(m + t * 1.31, 0.91, m, top - 0.37, 0.023, 0.64);
      for (let j = 0; j < 3; j++) spar(m - 0.78 + 0.31 * j, 1, m, top - 0.6, 0.016, 0.77, 0, sand);
      for (let j = 0; j < 3; j++) spar(m + (j - 1) * 0.28, 0.96, m, top * 0.73, 0.013, 0.85, 0);
      if (rig === 'junk') {
        // Fan out the split-bamboo battens along the leech. Each panel
        // billows between two spars, with a narrow shaded hem below.
        const n = m < 0 ? 6 : 8,
          w = m < 0 ? 1.98 : 2.52;
        const edge = (i, t, d = 0) => {
          const f = i / n,
            a = m + 0.42 - w * (1 - 0.19 * f * f + 0.15 * sin(f * PI)) * (1 - t);
          return pt(a, 2.04 + (top - 2.31) * f - (0.16 + 0.79 * f) * t, 0.14 + d);
        };
        for (let i = 0; i <= n; i++) {
          if (i < n) {
            face([edge(i, 0), edge(i + 0.57, 0, 0.11), edge(i + 0.57, 1, 0.11), edge(i, 1)], canvas, 1.22, 0.69);
            face([edge(i + 0.57, 0, 0.11), edge(i + 1, 0), edge(i + 1, 1), edge(i + 0.57, 1, 0.11)], canvas, 0.96, 1.12);
          }
          const [a, v, d] = edge(i, 0, 0.05),
            [u, h] = edge(i, 1, 0.05);
          column(u, h, d, 0.056, v - h, oak, 0.052, 5, a - u);
        }
        if (m < 0) {
          roof(x - 2.2 * s, y + 1.67 * s, z, 2.23 * s, 1.83 * s, 0.47 * s, sea);
          for (const t of both) column(...pt(-2.95, 1.88, t * 0.75), 0.116, 0.29, 0xe85320, 0.121, 6);
        }
      } else if (pinisi) {
        const a = m - 2.29;
        spar(m, top - 1.61, a, top - 0.42);
        spar(a, 2.19, m, 1.83);
        face([pt(a, 2.19), pt(a, top - 0.46), pt(m - 0.09, top - 1.67), pt(m - 0.09, 1.88)], canvas, 1.07, 0.71);
        for (let i = 1; i < 5; i++) {
          const t = i / 5;
          spar(a, 2.19 + t * (top - 2.65), m - 0.09, 1.88 + t * (top - 3.55), 0.028, 0.035, 0.035, plank);
        }
        face([pt(a + 0.17, top - 0.42), pt(m, top - 0.14), pt(m, top - 1.73)], sand);
      } else {
        const w = m < 0 ? 2.79 : 4.16;
        spar(m + 1.26, 1.51, m - w + 1.32, top + 0.27, 0.054);
        face([pt(m - w + 1.39, top + 0.16), pt(m - w * 0.56, 2.51, 0.36), pt(m + 1.17, 2.21)], canvas, 1.1, 0.72);
      }
    }
    if (pinisi) {
      spar(3.3, 1.08, 5.24, 1.92, 0.063);
      for (let j = 0; j < 2; j++)
        face(
          [
            pt(1.27 + j, 1.63 + j * 0.2, j * 0.17),
            pt(1.36 + j * 0.58, 6.34 + j * 0.46, j * 0.17),
            pt(3.58 + j * 1.42, 1.75 + j * 0.13, j * 0.17),
          ],
          j ? canvas : sand,
        );
    }
    if (s > 0.87) {
      hand(x + 0.78 * s, y + 0.87 * s, z, sand);
      hand(x - 0.71 * s, y + 0.83 * s, z, sea);
    }
    pennant(x + (rig === 'lateen' ? 0.28 : 1.15) * s, y + s * (pinisi ? 7 : 6.4), z, 0.84, paint);
  }
  // Paired handrails follow the plank edges. Mooring ropes drape between
  // columns instead of running in straight lines at shoulder height.
  function mooring(x, y, z, u, v, e, sag = 0.28, r = 0.028, c = plank) {
    for (let i = 0; i < 7; i++) {
      const pt = (j, d) => {
        const t = j / 7;
        return [x + t * (u - x) + d, y + t * (v - y) - sag * 4 * t * (1 - t) + d, z + t * (e - z)];
      };
      face([pt(i, -r), pt(i, r), pt(i + 1, r), pt(i + 1, -r)], c);
    }
  }
  function sprigs(x, y, z, n, span) {
    for (let i = 0; i < n; i++) {
      const a = x + span * rand(),
        v = z + rand() * 0.72;
      b.grass(a, y - 0.05, v, 0.38 + rand() * 1.14, 0.27 + rand() * 0.77, 6, i % 3 ? leaf : tip);
      if (i % 4 === 1) b.grass(a, y, v, 0.42, 0.61, 5, 0xdd782c);
    }
  }
  function shoal(x, z, n, span) {
    for (let i = 0; i < n; i++) {
      const t = i / n,
        a = x + span * t + 0.47 * rand(),
        v = z + sin(t * PI * 2) * 0.71 + rand() * 0.56;
      const r = 0.11 + rand() ** 2 * 0.73;
      kit.crag(b, a, -0.23, v, r, 0.26 + r * 0.94, r * 0.83, stone, i % 3 ? sand : leaf, 6);
      if (i % 5 === 0) b.grass(a, 0.03, v, 1, 0.51, 6, tip);
    }
  }
  function railing(x, y, z, w, n, c) {
    for (let i = 0; i <= n; i++) block(x + w * (i / n - 0.5), y, z, 0.089, 0.71, 0.093, c);
    block(x, y + 0.65, z, w + 0.18, 0.1, 0.16, c);
    block(x, y, z, w + 0.16, 0.11, 0.16, c);
  }
  function ornament(x, y, z, r, n, c) {
    for (let j = 0; j < n; j++) {
      const t = (j * PI * 2) / n,
        a = x + r * cos(t),
        v = y + r * sin(t);
      face(
        [
          [a - 0.074, v, z],
          [a, v + 0.17, z],
          [a + 0.074, v, z],
          [a, v - 0.17, z],
        ],
        c,
      );
    }
  }
  function landing(x, z, w, top, n, c) {
    for (let i = 0; i < n; i++) {
      const h = 0.13 + (top * (i + 1)) / n;
      block(x, -0.18, z - i * 0.41, w, h, 0.42, c, 0.87 + 0.11 * (i % 2));
      cap(x, h - 0.18, z - i * 0.41, w + 0.04, 0.44, c);
    }
  }
  function screen(x, y, z, w, h, rows, cols, c) {
    block(x, y, z, w, h, 0.11, ink);
    if (b.town && p === 7) {
      inset(b, x, y, z + 0.071, w + 0.29, h, craft.shutter);
      block(x, y - 0.054, z + 0.11, w + 0.31, 0.092, 0.26, wall);
      return;
    }
    if (b.town) inset(b, x, y, z + 0.071, w, h, p === 4 ? craft.arch : craft.screen, 1.21);
    for (let j = 1; j < cols; j++) block(x + w * (j / cols - 0.5), y, z + 0.08, 0.05, h, 0.08, c);
    for (let i = 0; i <= rows; i++) block(x, y + (h * i) / rows, z + 0.08, w, 0.05, 0.08, c);
  }
  function manila() {
    // Fort Santiago. The entrance sits on its own bastion with a low bridge
    // crossing the moat. Above it the belfry and patinated cupola break apart.
    shore(
      [
        [-56, -19],
        [-24, -16],
        [-15, -16],
        [-7, -22],
        [1, -23],
        [3, -19],
        [12, -19],
        [16, -23],
        [23, -17],
        [53, -20],
      ],
      1.6,
      0.33,
      stone,
    );
    street(-36, 1.6, -35, 14, 5.3, 7, 'arcade');
    grove(-42, -37, 20, 4.4, 1.6, 10.3);
    grove(-19, -26, 6, 2.3);
    grove(15, -25, 10, 2.18);
    for (const [x, z, w] of [
      [-29, -21, 28],
      [-5.1, -25, 20],
      [27, -25, 28],
    ]) {
      block(x, 1.6, z, w, 2.94, 4, stone);
      cap(x, 4.54, z, w + 0.21, 4.32, sand);
      if (b.town)
        for (let j = 0; j < w; j += 4)
          inset(b, x - w / 2 + j + 2, 1.61, z + 2.023, 4, 2.92, craft.limestone, 0.88, 0xbca182);
      for (let j = 0; j < w; j++) block(x - w / 2 + j + 0.5, 4.7, z + 1.8, 0.68, 0.48, 0.52, stone);
      for (let j = 1; j < w; j += 2) block(x - w / 2 + j, 3.22, z + 2, 0.43, 0.49, 0.14, ink);
    }
    kit.addLandmark(b, p, kit.crag, 7.5, 1.6, -21.52);
    for (const t of both) {
      const a = 7.5 + t * 5.23;
      kit.turret(b, a, 1.45, -21.71, 1.51, 4.13, 0x936652);
      pennant(a, 5.73, -21.71, 2.71, 0xc12a2a);
      for (let j = 0; j < 6; j++) block(7.5 + t * (1.68 + 0.085 * j), 1.64 + j * 0.49, -19.45, 0.28, 0.43, 0.29, sand);
      block(7.5 + t * 1.18, 1.64, -19.35, 0.22, 2.44, 0.29, wood);
    }
    block(7.5, 5.3, -19.57, 4.88, 0.21, 0.5, wall);
    arc(7.5, 1.66, -19.46, 3.22, 3.29, 1, sand);
    block(7.5, 5.81, -19.46, 0.99, 0.91, 0.41, 0xb96c20);
    block(7.5, 6.5, -19.33, 1.37, 0.19, 0.35, gold);
    const copper = 0x238475;
    block(10.81, 1.6, -29, 8.96, 6.4, 6.2, wall);
    roof(10.81, 8, -29, 9.4, 7, 1.74);
    column(11.2, 8.42, -28.4, 2.99, 2.95, wall, 2.99, 12);
    for (let j = 0; j < 12; j++) {
      const t = (j * PI) / 6;
      column(11.2 + sin(t) * 2.98, 9.48, -28.4 + cos(t) * 2.98, 0.22, 1.46, ink, 0.18, 6);
    }
    column(11.2, 11.14, -28.4, 3.26, 0.29, sand, 3.23, 14);
    dome(11.2, 11.41, -28.4, 3.18, copper, 1.14);
    function cross(x, y, z) {
      block(x, y, z, 0.13, 1.54, 0.13, gold);
      block(x, y + 0.93, z, 0.99, 0.13, 0.14, gold);
    }
    cross(11.2, 14.97, -28.4);
    for (let j = 0; j < 4; j++) {
      const w = 4.3 - 0.55 * j,
        y = 1.6 + 2.94 * j;
      block(-8.3, y, -25, w, 2.94, w, wall);
      arc(-8.3, y + 0.33, -25 + w / 2, w * 0.86, 2.25, 2, sand);
      cap(-8.3, y + 2.8, -25, w + 0.31, w + 0.31);
    }
    dome(-8.3, 13.5, -25, 1.48, copper, 1.31);
    cross(-8.3, 15.33, -25);
    pier(7.5, -19, -10.7, 3.5, 1.62);
    cargo(6.52, 1.62, -12.61, 2);
    hand(8.18, 1.62, -12.1, sea, true);
    hand(6.94, 1.62, -15.3, tile);
    kit.sampan(b, 3.41, -13.68, wood, true);
    kit.sampan(b, -9, -15.33, plank, false);
    for (const s of both) {
      block(3.41, 0.16, -13.68 + s * 1.17, 3.63, 0.15, 0.16, oak);
      block(3.41 + s, 0.36, -13.68, 0.13, 0.13, 2.59, plank);
    }
    pier(-13, -20, -11, 3, 1.62);
    cargo(-14, 1.62, -13, 8);
    hand(-12.4, 1.62, -14.7, wall, true);
    palm(-16.6, 1.6, -17.81, 9);
    palm(17.32, 1.6, -23.3, 9.7);
    sprigs(13.2, 1.6, -21.2, 15, 1.6);
    sprigs(-17.37, 1.6, -17.31, 14, 2.1);
    // Copper seams trace the drum above the limestone gate.
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6,
        c = cos(a),
        t = sin(a);
      for (let j = 1; j <= 6; j++) {
        const lo = ((j - 1) * PI) / 12,
          hi = (j * PI) / 12,
          r = 3.18 * cos(lo),
          span = 3.18 * cos(hi) - r;
        column(
          11.2 + r * c,
          11.41 + 3.63 * sin(lo),
          -28.4 + r * t,
          0.052,
          3.63 * (sin(hi) - sin(lo)),
          0x206259,
          0.052,
          4,
          span * c,
          span * t,
        );
      }
      column(11.2 + 3.02 * c, 9.14, -28.4 + 3.02 * t, 0.072, 2.1, sand, 0.074, 6);
    }
    column(11.2, 14.82, -28.4, 0.53, 0.47, gold, 0.25, 8);
    for (const t of both) {
      const x = 7.5 + t * 3.56;
      screen(x, 2.33, -19.91, 0.91, 1.37, 3, 3, wood);
      column(x, 4.89, -20.24, 0.184, 1.19, wall, 0.12, 6);
      column(x, 6.08, -20.24, 0.25, 0.58, sand, 0.001, 8);
      for (let j = 0; j < 8; j++) block(7.5 + t * (1.57 + j * 0.106), 4.87 - j * 0.22, -19.37, 0.15, 0.21, 0.21, sand);
      column(7.5 + t * 1.96, 6.77, -19.31, 0.17, 0.63, wall, 0.1, 7);
      block(7.5 + t * 1.96, 7.36, -19.31, 0.43, 0.12, 0.43, wall);
      mooring(7.5 + t * 1.63, 2.01, -18.39, 7.5 + t * 2, 6.33, -19.28, 0.17, 0.046, oak);
      hand(7.5 + t * 1.44, 1.61, -18.89, 0x9f2421);
    }
    ornament(7.5, 6.21, -19.19, 0.39, 10, wall);
    block(7.5, 6.08, -19.16, 0.42, 0.26, 0.18, 0xc73827);
    railing(7.5, 4.86, -19.51, 1.61, 7, sand);
    landing(15.64, -18.23, 2.38, 1.58, 12, sand);
    shoal(16.33, -14.87, 18, 8.32);
    shoal(-20.21, -13.88, 8, 4.38);
    for (let j = 0; j < 6; j++) {
      column(8.23, 1.62 + j * 0.092, -13.55, 0.42, 0.099, j % 2 ? plank : sand, 0.4, 10);
    }
    // A Fujian trader alongside the abaca bales, clear of the bridge.
    boat(13.2, -13.47, 0.94, 'junk', 0x9b2418, 0xe78931);
    for (let i = 0; i < 7; i++) {
      const x = 13.78 + i * 0.42;
      column(x, 1.62, -21.54, 0.24, 0.76, plank, 0.24, 8);
      for (const y of [1.72, 2.22]) column(x, y, -21.54, 0.25, 0.09, sand, 0.25, 8);
    }
    hand(14.21, 1.61, -20.33, tile, true);
    hand(16.33, 1.61, -21.86, sea);
    hand(10.98, 5.03, -20.82, 0xa0281b);
    hand(4.38, 5.03, -20.71, 0xa0281b);
    mooring(9.11, 2.01, -10.92, 10.07, 1.12, -13.47, 0.33, 0.031, oak);
    railing(17.3, 1.61, -21.78, 2.23, 9, wood);
    for (const t of both) {
      const x = 7.5 + t * 1.96;
      column(x, 1.61, -19.02, 0.12, 1.98, wood, 0.073, 7);
      column(x, 3.57, -19.02, 0.16, 0.31, 0xffd58b, 0.16, 6);
      column(x, 3.86, -19.02, 0.26, 0.21, ink, 0.02, 7);
    }
  }

  function makassar() {
    shore(
      [
        [-54, -24],
        [-26, -22],
        [-12, -31],
        [12, -35],
        [18, -29],
        [31, -19],
        [52, -21],
      ],
      1.24,
      3.6,
    );
    for (let i = 0; i < 13; i++) outcrop(-48 + i * 8, -51, 11, 7 + rand() * 8, 12, ridge, leaf);
    grove(-36, -36, 21, 3.61, 1.23, 10.4);
    function loft(x, z, w, h, c) {
      for (const t of both)
        for (let j = -1; j <= 1; j++) {
          column(x + j * (w * 0.46), -1, z + t * 2, 0.146, h + 1.23, oak, 0.16, 6);
          if (j < 1) column(x + j * w * 0.46, 0.29, z + t * 2, 0.081, h - 0.38, wood, 0.086, 4, w * 0.46);
        }
      cap(x, h, z, w + 0.8, 6, plank);
      block(x, h + 0.19, z, w, 2.43, 4.42, c);
      const g = h + 2.62,
        v = z + 2.24;
      face(
        [
          [x - w / 2, g, v],
          [x, g + 3.13, v],
          [x + w / 2, g, v],
        ],
        plank,
      );
      for (let i = 0; i < 4; i++) block(x, g + i * 0.62, v, w * (1 - i * 0.21), 0.132, 0.22, wood);
      for (const t of both) {
        const a = x + t * (w / 2 + 0.59);
        face(
          [
            [a, g - 0.2, z - 2.71],
            [x, g + 3.2, z - 2.71],
            [x, g + 3.2, z + 2.8],
            [a, g - 0.2, z + 2.8],
          ],
          b.town ? 0xe9b5a0 : tile,
          t > 0 ? 1.12 : 0.76,
          0.84,
          b.town ? craft.terracotta : undefined,
        );
        column(a, g - 0.24, z + 2.81, 0.119, 3.95, plank, 0.09, 6, -t * (w / 2 + 1.1));
        block(x + t * w * 0.22, h + 0.77, v, 0.74, 1.3, 0.15, ink);
        block(x + t * w * 0.22, h + 1.81, v + 0.17, 1, 0.26, 0.52, sand);
      }
      if (b.town) inset(b, x, h + 0.2, v, 1.19, 2.08, x === -12 ? craft.silk : craft.oak, x === -12 ? 1.4 : 0.56);
      for (let i = 0; i <= 9; i++) block(x + (i / 9 - 0.5) * w, h + 0.18, z + 2.89, 0.078, 0.81, 0.087, wood);
      block(x, h + 0.96, z + 2.89, w, 0.09, 0.14, plank);
    }
    for (const [x, z, w, h, c] of [
      [-24, -19, 6, 3, tile],
      [-18, -22, 5, 2, wall],
      [-12, -26, 6, 3.2, sea],
      [-5, -29, 6.3, 2.1, plank],
      [2, -32, 5.8, 2.9, 0xb02e26],
      [9, -33, 6, 2.51, wall],
      [16, -26, 5.5, 3, wood],
      [22, -21, 6.4, 3.4, sea],
      [30, -20, 5, 2.3, plank],
    ])
      loft(x, z, w, h, c);
    pier(-7.6, -32, -12.8, 5, 1.69);
    pier(13.1, -32, -11, 2.86, 1.69);
    block(6.7, 1.47, -20, 11.23, 0.22, 4.77, plank);
    for (let j = 0; j < 6; j++) {
      const a = 1.5 + j * 1.84;
      column(a, -1, -17.83, 0.18, 2.77, wood, 0.19, 7);
      column(a, 0, -17.88, 0.114, 1.48, wood, 0.103, 5, 1.51);
    }
    boat(6.45, -20, 1.42, 'pinisi', sea, 0xb83524, 1.82);
    hand(7.1, 1.69, -17.93, wall);
    hand(5.2, 1.69, -17.92, sea, true);
    cargo(2.1, 1.69, -18.31, 4);
    kit.yard(b, -7.55, 1.69, -16.11, wood);
    for (let j = 0; j < 10; j++)
      block(-7.3, 1.7 + Math.floor(j / 5) * 0.18, -13.41 - (j % 5) * 0.21, 3.4 + rand(), 0.16, 0.21, plank);
    hand(-6.4, 1.69, -14.95, tile, true);
    hand(12.95, 1.69, -14.5, wall);
    // Wooden ribs, a rope hoist and a counter-brace by the shipwright.
    for (let i = 0; i < 8; i++) {
      const a = 12.24 + i * 0.25;
      column(a, 1.69, -22.84, 0.084, 1.31, plank, 0.086, 5, 0.14 + 0.24 * rand());
    }
    column(13.84, 1.69, -15.04, 0.16, 5.4, wood, 0.13, 7);
    column(13.84, 5.18, -15.04, 0.125, 1.93, plank, 0.094, 7, 2.56);
    block(14.92, 7.06, -15.04, 3.66, 0.16, 0.19, oak);
    column(16.29, 3.35, -15.04, 0.037, 3.79, wood, 0.037, 4);
    for (const t of both) column(16.29 + t * 0.54, 2.84, -15.04, 0.028, 0.55, wood, 0.027, 4, -t * 0.54);
    block(16.29, 2.06, -15.04, 1.14, 0.81, 0.98, plank);
    for (const t of both) block(16.29 + t * 0.38, 2.02, -15.04, 0.093, 0.88, 1.03, oak);
    kit.sampan(b, 16.43, -15.94, tile, false);
    mooring(13.84, 2.17, -13.64, 16.91, 0.57, -15.23);
    pennant(13.84, 7.13, -15.04, 1.41, 0xbc3026);
    kit.sampan(b, 9.2, -11.4, sea, true);
    boat(-16.7, -12.9, 1.04, 'pinisi', 0x962917, sand);
  }

  function kozhikode() {
    shore(
      [
        [-51, -19],
        [-26, -20],
        [-17, -24],
        [-9, -24],
        [0, -28],
        [15, -24],
        [21, -19],
        [46, -22],
      ],
      1.18,
      4.62,
    );
    grove(-41, -33, 24, 3.23, 1.17, 10.05);
    street(-34, 1.18, -32, 12, 5.63, 4.7, 'stilt');
    for (const [a, y, z] of [
      [-13, 7, -23.1],
      [-16.4, 9.6, -24.3],
      [0, 11, -28.9],
      [15, 12, -24.51],
      [17.2, 7, -24],
      [20, 11, -21.6],
    ])
      palm(a, 1.03, z, y);
    // The trade hall's broad Malabar eaves shade two timber galleries.
    for (let i = 0; i < 3; i++) {
      const w = [12.4, 8.44, 4.9][i],
        h = [3.39, 2.28, 2][i],
        y = [1.18, 6.11, 9.81][i],
        z = -28.4,
        d = 7.44 - 1.72 * i;
      block(7.33, y, z, w, h, d, wood);
      for (let j = 0; j < 8; j++) {
        const x = 7.33 + w * ((j + 0.5) / 8 - 0.5);
        block(x, y + 0.23, z + d / 2, w * 0.098, h - 0.63, 0.11, ink);
        if (b.town && i === 0 && j !== 0 && j !== 7) {
          const cell = j === 2 ? craft.spice : j === 5 ? craft.silk : craft.screen;
          inset(b, x, y + 0.24, z + d / 2 + 0.07, w * 0.11, h - 0.65, cell, 1.39);
        }
        column(x + w / 16, y, z + d / 2 + 0.38, 0.105, h, plank, 0.12, 6);
      }
      cap(7.33, y, z, w + 0.83, d + 1.42, plank);
      roof(7.33, y + h, z, w + 1.76, d + 2.46, i === 2 ? 2.87 : 2.28);
      for (const t of both) column(7.33 + t * w * 0.28, y + h + (i === 2 ? 2.87 : 2.28), z, 0.18, 0.79, gold, 0.01, 6);
    }
    kit.addLandmark(b, p, kit.crag, -8, 1.18, -26.7);
    pier(6.31, -25, -10.49, 5.21, 1.27);
    pier(-9.1, -25, -15.7, 2.85, 1.27);
    for (const x of [4.74, 7.92]) column(x, 1.27, -15.54, 0.145, 3.28, oak, 0.14, 6);
    block(6.31, 4.49, -15.54, 4.5, 0.27, 0.29, oak);
    for (let j = 0; j < 8; j++) {
      const x = 4.02 + j * 0.57;
      face(
        [
          [x, 4.62, -15.36],
          [x, 4.19, -13.6],
          [x + 0.57, 4.19, -13.6],
          [x + 0.57, 4.62, -15.36],
        ],
        j % 2 ? sand : tile,
      );
      block(x + 0.284, 3.88, -13.6, 0.571, 0.32, 0.052, j % 2 ? sand : tile);
    }
    cargo(4.62, 1.27, -11.63, 8, true);
    cargo(6.02, 1.27, -17.37, 8, true);
    hand(7.51, 1.27, -12.52, wall, true);
    hand(5.16, 1.27, -14.48, sea);
    // Scale suspended below the pepper awning.
    column(6.31, 3.2, -15.5, 0.035, 1.29, gold, 0.03, 5);
    block(6.31, 3.15, -15.5, 1.74, 0.08, 0.113, gold);
    for (const t of both) {
      const x = 6.31 + t * 0.78;
      for (const q of both) column(x + q * 0.32, 2.61, -15.5, 0.021, 0.56, gold, 0.018, 4, -q * 0.32);
      column(x, 2.51, -15.5, 0.2, 0.14, gold, 0.4, 8);
    }
    for (let i = 0; i < 8; i++) column(-4.66 - i * 0.53, -1, -14.1 + i * 0.61, 0.2, 1.71 + rand() * 0.72, oak, 0.18, 7);
    boat(-13.6, -11, 1.32, 'uru', tile, 0xe5a84e);
    hand(-9.35, 1.27, -16.8, sea, true);
    kit.sampan(b, 12.1, -13, wood, false);
    kit.sampan(b, 15.41, -17.11, sea, true);
    // Pepper drying terraces with red ochre galleries and hanging lamps.
    for (const [w, y, d] of [
      [12.4, 1.18, 7.44],
      [8.44, 6.11, 5.72],
      [4.9, 9.81, 4],
    ]) {
      const v = -28.4 + d * 0.5 + 0.64;
      railing(7.33, y + 0.12, v, w, 20, plank);
      for (let i = 0; i <= 8; i++) {
        const a = 7.33 + w * (i / 8 - 0.5);
        block(a, y + 0.84, v, 0.21, 0.16, 0.19, gold);
        if (i < 8 && y !== 1.18) {
          screen(a + w / 16, y + 1, v - 0.59, w / 10, 0.72, 2, 3, wood);
        }
      }
    }
    for (let i = 0; i < 11; i++) {
      const a = 1.34 + 1.18 * i;
      column(a, 3.87, -23.54, 0.035, 0.66, oak, 0.036, 4);
      column(a, 3.71, -23.54, 0.17, 0.31, 0xffd58b, 0.21, 6);
      column(a, 3.98, -23.54, 0.26, 0.21, oak, 0.041, 6);
    }
    sprigs(13.75, 1.16, -24.36, 23, 3.38);
    shoal(11.25, -18.6, 20, 8.48);
    for (let i = 0; i < 6; i++) {
      const x = 10.96 + i * 1.06;
      block(x, 1.21, -21.32, 0.98, 0.11, 1.84, oak);
      block(x, 1.29, -21.32, 0.86, 0.14, 1.67, i % 2 ? 0x983818 : gold);
    }
    hand(11.47, 1.18, -22.62, sea, true);
    hand(15.1, 1.18, -22.23, wall);
    pier(18.3, -23.55, -12.76, 3.17, 1.33);
    cargo(17.5, 1.33, -14.42, 5, true);
    hand(18.27, 1.33, -16.33, tile, true);
  }
  function galle() {
    // A projecting headland and a rock pool isolate the keeper's landing.
    shore(
      [
        [-53, -23],
        [-25, -21],
        [-12, -20],
        [-5, -25],
        [1, -23],
        [4, -16],
        [11, -15],
        [15, -22],
        [42, -25],
      ],
      3.26,
      0.39,
      stone,
    );
    street(-31, 3.26, -32, 13, 5.06, 4.88, 'arcade');
    grove(-25, -35, 16, 3.4, 3.26, 8.32);
    for (const [x, z, w] of [
      [-16, -23, 20],
      [6, -19.7, 9],
      [24, -26, 18],
    ]) {
      block(x, 3.26, z, w, 0.61, 1.86, sand);
      for (let j = 0; j < w; j += 2) block(x + (j + 0.67) - w * 0.5, 3.87, z, 1.34, 0.46, 1.85, stone);
    }
    for (let i = 0; i < 26; i++) {
      const a = (PI * i) / 25;
      outcrop(
        7.6 + 7.87 * cos(a),
        -20.2 + 6.98 * sin(a),
        1.27 + rand(),
        0.64 + rand() * 1.6,
        1.45,
        stone,
        i % 4 ? stone : leaf,
      );
    }
    kit.light(b, 7.8, 3.23, -18.36, 10.16, 0xfffcec);
    for (let i = 0; i < 14; i++) {
      const a = (PI * i) / 7;
      column(7.8 + sin(a) * 1.54, 13.48, -18.36 + cos(a) * 1.54, 0.034, 0.53, ink, 0.034, 5);
    }
    column(7.8, 14, -18.36, 1.58, 0.067, ink, 1.58, 14);
    column(7.8, 14.07, -18.36, 0.98, 0.54, 0xffd58b, 0.91, 12, 0, 0, 1.6);
    for (const [x, z, h] of [
      [4.41, -19.05, 9.04],
      [10.19, -20.9, 6.34],
      [12.63, -21.44, 8.64],
      [-4.46, -26, 8.4],
      [-6.2, -24.6, 6],
      [-14.6, -20.8, 9],
      [-16.5, -22, 6.7],
    ])
      palm(x, 3.26, z, h);
    // Dutch gables on the raised lane.
    for (let j = 0; j < 3; j++) {
      const a = -9.51 - 5.62 * j,
        y = 3.26,
        z = -25.71,
        h = 4.57 - j * 0.26;
      block(a, y, z, 5.38, h, 5, lime);
      arc(a, y, z + 2.5, 4.89, 2.51, 3, wall);
      roof(a, y + h, z, 5.45, 5.38, 2.53);
      for (let k = 0; k < 5; k++) {
        const w = 5.03 - k * 0.88;
        block(a, y + h + 0.5 * k, z + 2.54, w, 0.53, 0.28, wall);
        cap(a, y + h + 0.5 * k + 0.41, z + 2.54, w + 0.19, 0.42, sand);
      }
      for (const s of [-1, 0, 1]) block(a + s * 1.53, y + 2.89, z + 2.53, 0.79, 1.32, 0.14, sea);
      block(a, y + h + 0.24, z + 2.76, 0.97, 1.18, 0.29, sea);
    }
    for (let i = 0; i < 14; i++) block(-4.41 + i * 0.44, 0, -22.6, 0.49, 1.08 + 0.167 * i, 3.91, stone);
    pier(-5.27, -22.6, -11.7, 3.41, 1.12);
    cargo(-6.2, 1.12, -13.74, 6);
    hand(-5.53, 1.12, -15.63, wall, true);
    hand(6.31, 3.26, -16.41, tile);
    hand(8.49, 3.26, -16.09, sea);
    kit.sampan(b, -10.83, -13.87, tile, false);
    boat(23.2, -12.6, 1.03, 'uru', sea, sand);
    // Battered lengths of wall turn out into the surf on both flanks
    // of the old light. The gun embrasures sit below a lime stone course.
    for (const [start, end, near, far] of [
      [-31, -8, -16.73, -18.6],
      [10.77, 17.8, -15.9, -17.6],
      [17.8, 36, -17.6, -20.6],
    ]) {
      const n = Math.ceil((end - start) / 1.42);
      const pt = (i, h, d) => [start + ((end - start) * i) / n, h, near + ((far - near) * i) / n + d];
      for (let i = 0; i < n; i++) {
        const w = (end - start) / n;
        for (const [l, h, a, e, c] of [
          [-1, 0.63, 0.9, 0.68, stone],
          [0.63, 3.62, 0.68, 0, stone],
          [3.62, 3.87, 0, 0, sand],
          [3.87, 4.35, 0, 0, stone],
        ]) {
          const masonry = b.town && l === 0.63;
          face(
            [pt(i, l, a), pt(i, h, e), pt(i + 1, h, e), pt(i + 1, l, a)],
            masonry ? 0xae9c85 : c,
            i % 3 === 1 ? 0.93 : 1,
            0.67,
            masonry ? craft.limestone : undefined,
          );
        }
        const [x, , z] = pt(i + 0.5, 0, 0);
        block(x, -0.6, z - 3.44, w + 0.02, 4.68, 6.42, stone);
        block(x, 4.04, z - 0.37, w * 0.68, 0.76, 0.94, stone);
        block(x, 4.78, z - 0.37, w * 0.71, 0.14, 0.99, sand);
        if (i % 2) block(x, 2.41, z + 0.45, 0.42, 0.46, 0.29, ink);
      }
    }
    for (const a of [-8.87, 17.79, 28]) {
      kit.turret(b, a, -0.27, a < 0 ? -18.46 : a > 20 ? -19.41 : -17.98, 1.63, 5.41, stone);
    }
    hand(15.73, 4.09, -17.86, sea);
    // Masonry rampart, lookout and bundled cinnamon at the lower steps.
    for (let i = 0; i < 3; i++) column(7.8, 3.21 + i * 0.38, -18.36, 1.97 - i * 0.15, 0.38, lime, 1.93 - i * 0.15, 14);
    column(7.8, 12.36, -18.36, 1.05, 0.16, ink, 1.11, 16);
    for (const t of both) railing(7.5 + t * 2.44, 3.26, -16.52, 2.47, 11, wood);
    for (let j = 0; j < 13; j++) {
      const x = 4.03 + j * 0.57,
        z = -15.99 + 0.142 * j * 0.57;
      block(x, 2.64, z, 0.53, 0.62, 0.37, sand);
      block(x, 3.19, z, 0.58, 0.11, 0.42, wall);
    }
    kit.turret(b, 14.81, -0.31, -21.64, 1.22, 5.88, wall, tile);
    // Pilot flag and the long semaphore lanyards of the watch.
    pennant(12.36, 3.26, -21.73, 5.41, 0xbe2725);
    for (const t of both) mooring(12.36 + t * 1.02, 3.36, -21.94, 12.36, 8.44, -21.73, 0.12, 0.02, oak);
    hand(13.32, 3.26, -21.79, wood);
    for (const x of [5.71, 8.34, 10.58]) {
      for (let i = 0; i < 4; i++) block(x, 1.47 + i * 0.41, -15.64 + (x - 4) * 0.14, 0.38, 0.37, 0.37, stone, 0.71);
      block(x, 2.28, -15.51 + (x - 4) * 0.14, 0.28, 0.44, 0.17, ink);
    }
    for (let i = 0; i < 4; i++) {
      const x = 2.84 + i * 1.71;
      outcrop(x, -14.02, 1.15, 0.84 + rand(), 0.91, stone, leaf);
    }
    for (const t of both) {
      const x = 7.76 + t * 1.04;
      column(x, 3.26, -16.43, 0.12, 0.88, wood, 0.11, 6);
      column(x, 4.14, -16.43, 0.21, 0.17, ink, 0.08, 7);
    }
    sprigs(2.91, 3.24, -17.84, 14, 3.1);
    sprigs(10.13, 3.24, -19.61, 14, 3.11);
    shoal(4.82, -12.07, 14, 5.38);
    landing(1.27, -16.87, 2.84, 3.21, 14, stone);
    hand(1.14, 3.26, -23.22, sea, true);
    kit.sampan(b, -0.62, -12.74, oak, true);
    for (let j = 0; j < 4; j++) {
      const x = 9.06 + j * 0.45;
      column(x, 3.26, -16.09, 0.18, 0.63, plank, 0.18, 8);
      column(x, 3.63, -16.09, 0.2, 0.14, oak, 0.2, 8);
    }
    for (let j = 0; j < 4; j++) {
      const x = 2.26 + 5.06 * j;
      block(x, 3.26, -25.84, 4.6, 2.43, 3.56, j % 2 ? wall : sand);
      roof(x, 5.69, -25.84, 5.1, 4.29, 1.69);
      for (let i = -1; i <= 1; i++) screen(x + 1.14 * i, 3.79, -24.06, 0.62, 1.11, 3, 2, sea);
    }
  }

  function muscat() {
    // A low white town seen through the gap between twin rocky shoulders.
    shore(
      [
        [-51, -20],
        [-23, -26],
        [-14, -27],
        [-6, -31],
        [1, -33],
        [14, -27],
        [35, -18],
        [51, -24],
      ],
      1.27,
      1.65,
    );
    for (let j = 0; j < 15; j++) outcrop(-50 + j * 7.34, -53, 14, 11 + rand() * 13, 12, j % 3 ? stone : ridge, ridge);
    street(-19, 1.27, -40, 10, 4.13, 8.61, 'flat');
    street(-10, 1.27, -35, 5, 4.11, 4.16, 'flat');
    function fort(x, z, y, s) {
      // Sawtooth ascending curtain and cylindrical gun towers.
      outcrop(x, z - 1.47, 7.34, y - 0.71, 5.62, stone, sand);
      outcrop(x + s * 5.31, z - 2.78, 6.8, y + 1.18, 6.12, stone, sand);
      outcrop(x + s * 10.6, z - 5.9, 8.21, y + 4.28, 7.48, ridge, stone);
      for (let j = 0; j < 8; j++) {
        const a = x + s * (j - 2.13) * 1.23,
          h = y + 1.31 + j * 0.46;
        block(a, y * 0.43, z - 1, 1.25, h - y * 0.43, 2.2, sand);
        cap(a, h, z - 1, 1.3, 2.52, wall);
        if (b.town) inset(b, a, h - 2.38, z + 0.112, 1.25, 2.37, craft.limestone, 1, 0xc99468);
        for (const t of both) block(a + 0.32 * t, h + 0.19, z, 0.4, 0.51, 0.5, sand);
        block(a, h - 0.74, z + 0.12, 0.18, 0.46, 0.23, ink);
      }
      kit.turret(b, x - 3.19 * s, y * 0.47, z + 0.4, 1.52, 0.53 * y + 2.67, sand);
      kit.turret(b, x + 5.98 * s, y * 0.59, z - 1.02, 2.28, 0.41 * y + 6.73, wall);
      pennant(x + s * 5.98, y + 6.86, z - 1.02, 2.61, 0xc53024);
      block(x + 2 * s, -0.63, z + 1.55, 8, y + 0.52, 2.4, stone);
      for (let i = 0; i < 8; i++) {
        const a = x + s * (i - 0.31),
          v = z + 4.58;
        outcrop(a, v, 1.13 + rand() * 0.76, 0.42 + rand() * 2.38, 1.53, stone, stone);
      }
      arc(x + 2 * s, 0.24, z + 2.75, 8, y - 0.74, 4, sand);
      for (let j = 0; j < 16; j++) {
        const a = x + s * (j * 0.4 - 5.63),
          v = z + 6.18 - j * 0.15,
          h = 0.75 + y * j * 0.063;
        block(a, -0.46, v - 0.41, 0.45, h + 0.46, 2.27, stone);
        cap(a, h, v - 0.41, 0.45, 2.32, sand);
        if (b.town) {
          // Match the lower retaining wall to the sloping upper parapet.
          const n = Math.ceil(h / 1.31);
          for (let k = 0; k < n; k++)
            inset(b, a, (k * h) / n, v + 0.74, 0.4, h / n, craft.limestone, 0.79, 0xb68a6f);
          if (j % 3 === 0) {
            block(a, h + 0.19, v + 0.66, 0.24, 0.64, 0.21, wall);
            cap(a, h + 0.83, v + 0.66, 0.28, 0.28, sand);
          }
        }
      }
    }
    fort(6.94, -23, 6.73, 1);
    fort(-11.36, -26.96, 6.4, -1);
    for (let i = 0; i < 17; i++) {
      const x = (rand() * 14 + 6) * (i % 2 ? 1 : -1);
      outcrop(x, x < 0 ? -22 : -18, 1.1 + rand(), 0.36 + rand() * 1.31, 1.25, stone, stone);
    }
    grove(-7.51, -31.8, 5, 1.95, 1.14, 7);
    pier(-2.61, -33.15, -17.64, 4.15, 1.34);
    cargo(-4.04, 1.34, -19.37, 6, true);
    hand(-1.22, 1.34, -18.9, wall, true);
    hand(-2.73, 1.34, -21.87, sea);
    pier(14.36, -22.19, -15.33, 3.32, 1.23);
    hand(15.12, 1.23, -16.19, wall, true);
    cargo(13.46, 1.23, -17.25, 4, true);
    mooring(14.81, 1.45, -15.56, 15.21, 1.27, -12.14);
    boat(18.87, -12.14, 0.98, 'baghlah', 0x197c7e, wall);
    boat(-9.42, -13.66, 0.81, 'lateen', tile, 0xba6344);
  }

  function aden() {
    // Rain falls down the caldera into a descending chain of basins.
    const basalt = 0x463443,
      earth = 0xa34c2d;
    shore(
      [
        [-49, -23],
        [-26, -21],
        [-15, -18],
        [-9, -18],
        [0, -24],
        [4, -21],
        [17, -21],
        [24, -18],
        [44, -22],
      ],
      1.71,
      0.21,
      basalt,
    );
    for (let i = 0; i < 20; i++) {
      const x = -48 + 5.3 * i;
      outcrop(x, -47 - rand() * 9, 5 + rand() * 7, 12 + rand() * 11, 9, i % 2 ? basalt : ridge, basalt);
    }
    outcrop(21, -34, 5.4, 12, 6, basalt, ridge);
    outcrop(1.1, -38, 4.2, 12, 6, ridge, basalt);
    street(-28, 1.71, -30, 7, 4.64, 6.8, 'flat');
    // Ochre tower houses with lime-framed openings and white roof bands.
    for (let i = 0; i < 8; i++) {
      const x = i < 5 ? -16.41 + i * 3.43 : 16.12 + (i - 5) * 3.43,
        z = i < 5 ? -21 - i * 1.14 : -28 - (i - 5) * 0.88;
      const n = [4, 5, 4, 6, 4, 6, 5, 3][i];
      for (let j = 0; j < n; j++) {
        const y = 1.71 + 1.87 * j,
          w = 3.24 - j * 0.086;
        block(x, y, z, w, 1.87, 3.5, j < 1 ? stone : i % 2 ? earth : 0xcc7748);
        if (b.town) {
          inset(b, x, y + 0.024, z + 1.757, w, 1.67, craft.limestone, 0.91, i % 2 ? 0xba7c63 : 0xefba9c);
        }
        arc(x, y + 0.25, z + 1.75, w * 0.9, 1.27, 3, wall);
        cap(x, y + 1.74, z, w + 0.21, 3.67);
      }
    }
    for (let j = 0; j < 5; j++) {
      const x = 8.43 + j * 0.43,
        z = -23.4 - j * 3.23,
        w = 12.2 - j * 1.72,
        y = 1.71 + j * 2.51;
      block(x, 1.71, z, w, y + 0.6, 3.38, stone);
      arc(x, y + 0.09, z + 1.69, w - 0.34, 1.93, 6 - j, sand);
      cap(x, y + 2.18, z, w + 0.23, 3.54, sand);
      cap(x, y + 2.41, z, w - 0.55, 2.84, 0x2d817e);
      for (const t of both) block(x + t * (w / 2 - 0.18), y + 2.36, z, 0.42, 0.71, 3.53, sand);
      for (const t of both) block(x + t * w * 0.284, y + 2.36, z + 1.58, w * 0.44, 0.43, 0.39, sand);
      for (let k = 0; k < 10; k++) {
        const a = x + w / 2 + 0.83,
          v = z + 1.51 - k * 0.338;
        block(a, y - 0.28, v, 1.33, 0.49 + k * 0.251, 0.37, sand);
      }
    }
    for (let j = 0; j < 5; j++) outcrop(18 + j * 2, -22, 2.12, 1.69 + rand() * 3, 2.86, basalt, stone);
    kit.turret(b, 10.34, 12.35, -36.84, 1.13, 3.31, sand);
    // Overflow notches discharge into each successive pool. A greener
    // mineral tide mark makes the volume of the water visible edge-on.
    for (let j = 0; j < 5; j++) {
      const x = 8.43 + j * 0.43,
        z = -21.62 - j * 3.23,
        y = 4.12 + j * 2.51,
        w = 12.2 - j * 1.72;
      block(x, y - 0.04, z, w, 0.17, 0.17, sea);
      block(x, y + 0.06, z, 0.76, 0.19, 0.46, 0x71b9b4);
      for (let i = 0; i < 5; i++) {
        const a = x + (i - 2) * 0.118,
          d = 0.23 + 0.11 * rand();
        face(
          [
            [a, y - 2.33, z + 1.16],
            [a, y + 0.1, z + d],
            [a + 0.12, y + 0.1, z + d],
            [a + 0.12, y - 2.33, z + 1.16],
          ],
          i % 2 ? 0x70bbc4 : 0x5a9eab,
        );
      }
      block(x, y - 2.32, z + 1.16, 0.98, 0.11, 0.68, 0xa8cebf);
    }
    hand(14.62, 4.47, -25.06, wall);
    shoal(16, -17.81, 13, 8);
    palm(2.11, 1.66, -23.07, 7.83);
    palm(-15.32, 1.62, -18.91, 8.02);
    pier(8.3, -21, -13, 7.44, 1.76);
    for (let j = 0; j < 3; j++) {
      const x = 5.77 + 2.45 * j;
      for (const t of both) column(x + t, -0.43, -16.1, 0.086, 4.4, oak, 0.079, 5);
      roof(x, 3.96, -16.1, 2.61, 3.41, 1.17, [sea, wall, earth][j]);
      if (b.town) inset(b, x, 1.76, -16.12, 1.94, 2.2, [craft.spice, craft.arch, craft.fruit][j], 1.36);
      cargo(x - 0.87, 1.76, -15.48, 4, true);
    }
    hand(7.84, 1.76, -13.69, wall, true);
    hand(10.61, 1.76, -14.35, sea);
    boat(-7.53, -11.75, 1.12, 'lateen', tile, 0xc0552e);
    kit.sampan(b, 13.6, -11.48, wood, false);
  }
  function kilwa() {
    // A sheltered mangrove inlet. Stripped-back vaults reveal sky through
    // the actual masonry arches, with the restoration staging off to one side.
    shore(
      [
        [-47, -18],
        [-23, -17],
        [-13, -23],
        [-6, -29],
        [2, -23],
        [13, -20],
        [21, -24],
        [47, -19],
      ],
      1.38,
      4.6,
    );
    for (let j = 0; j < 12; j++) outcrop(-43 + j * 8, -46, 12, 4 + rand() * 6, 11, ridge, leaf);
    grove(-34, -33, 17, 4.01, 1.3, 8.03);
    grove(-22, -21, 6, 1.73, 0.27, 6);
    grove(17.51, -24.3, 4, 2.16, 1.27, 6.3);
    street(-34, 1.38, -34, 6, 4.7, 4.9, 'flat');
    street(15, 1.38, -32, 4, 4, 3.76, 'flat');
    function vault(x, y, z, r, h) {
      for (const t of both) {
        block(x + t * (r + 0.26), y, z, 0.51, h, 0.91, stone);
        cap(x + t * (r + 0.26), y + h - 0.11, z, 0.78, 1.16, sand);
        if (b.town)
          for (let j = 0; j < 3; j++)
            inset(b, x + t * (r + 0.26), y + (j * h) / 3, z + 0.47, 0.51, h / 3, craft.limestone, 0.76, 0xeacaae);
      }
      const ring = (j, w, d) => [x + cos((j * PI) / 14) * w, y + h + sin((j * PI) / 14) * w, z + d];
      for (let i = 0; i < 14; i++) {
        for (const t of both)
          face(
            [ring(i, r, 0.45 * t), ring(i, r + 0.52, 0.45 * t), ring(i + 1, r + 0.52, 0.45 * t), ring(i + 1, r, 0.45 * t)],
            i % 3 ? stone : sand,
          );
        for (const a of [r, r + 0.52])
          face(
            [ring(i, a, 0.45), ring(i, a, -0.45), ring(i + 1, a, -0.45), ring(i + 1, a, 0.45)],
            stone,
            a === r ? 0.55 : 1,
          );
      }
    }
    for (const [x, z, h, r] of [
      [7.21, -28.5, 6.52, 3.83],
      [12.63, -28, 4.1, 1.91],
      [2.03, -29.3, 3.63, 1.85],
      [11.41, -32, 5.48, 2.14],
    ]) {
      block(x, 1.38, z, r * 2, h, r * 2, stone);
      arc(x, 1.52, z + r, 2 * r, h - 0.53, r > 3 ? 3 : 2, sand);
      cap(x, 1.38 + h, z, 2 * r + 0.16, 2 * r + 0.17, sand);
      dome(x, 1.54 + h, z, r, 0xf5d9b4);
    }
    cap(7.21, 1.38, -23.41, 13.61, 3.94, stone);
    for (const a of [2.73, 7.21, 11.69]) vault(a, 1.57, -22.47, 1.74, 3.16);
    for (let j = 0; j < 5; j++) {
      const x = 1.71 - j * 1.32;
      block(x, 1.38, -25.66, 1.35, 3.21 - j * 0.71, 1.77, stone);
      outcrop(x, -23.72, 0.5 + rand(), 0.84 + rand() * 1.55, 0.88, stone, leaf);
    }
    for (const x of [9.79, 11.81, 13.84]) {
      column(x, 1.32, -21.56, 0.073, 6.84, oak, 0.067, 5);
      if (x < 13) for (let i = 0; i < 3; i++) column(x, 1.51 + 2.04 * i, -21.56, 0.059, 2, plank, 0.049, 5, 2);
    }
    for (let j = 0; j < 3; j++) block(11.81, 1.46 + j * 2.04, -21.56, 4.52, 0.14, 0.85, plank);
    hand(11.2, 5.68, -21.46, sea);
    hand(8.4, 1.57, -22.1, wall, true);
    palm(14.5, 1.38, -25.51, 10.82);
    palm(-2.11, 1.38, -26.83, 8.87);
    pier(-6.32, -30, -17.21, 2.36, 1.48);
    cargo(-7.1, 1.48, -19, 3);
    hand(-6.39, 1.48, -21.53, sea, true);
    boat(-11, -12.4, 1.26, 'lateen', sea, wall);
    boat(-3.54, -14.67, 0.63, 'lateen', tile, 0xc87940);
    kit.sampan(b, 8.12, -12.78, sea, false);
    shoal(10.69, -15.52, 21, 8.17);
    sprigs(3.18, 1.39, -22.17, 32, 10.12);
    for (let i = 0; i < 14; i++) {
      const x = 5.18 + rand() * 7.9,
        z = -16.18 - 1.54 * rand();
      block(x, 0.07, z, rand() * 0.71, 0.48 + rand() * 0.37, 0.31 + rand() * 0.44, stone);
    }
    // Partly collapsed coastal arcade beyond the scaffold.
    vault(16.81, 1.38, -24.19, 1.32, 2.71);
    for (let i = 0; i < 4; i++) {
      block(15.29, 5.28 + 0.47 * i, -24.19, 1.19 - 0.12 * i, 0.48, 1.13, stone);
    }
    for (let i = 0; i < 3; i++) {
      const x = 12.77 + i * 0.84;
      block(x, 1.39, -22.17, 0.73, 0.53, 0.63, sand);
      block(x, 1.92, -22.17, 0.57, 0.43, 0.61, stone);
    }
  }

  function mozambique() {
    // Low limestone shelf, projecting artillery bastions, the tiled shore
    // chapel and a line of reef stakes aligned with the channel.
    shore(
      [
        [-53, -25],
        [-21, -24],
        [-14, -17],
        [-7, -17],
        [-3, -21],
        [0, -23],
        [14, -22],
        [21, -25],
        [53, -22],
      ],
      1.21,
      0.66,
      stone,
    );
    grove(-25, -39, 17, 3.43, 1.2, 8.4);
    street(-33, 1.21, -37, 13, 5.06, 5.6, 'arcade');
    block(-2.1, 1.21, -27, 36, 5.13, 4, sand);
    cap(-2.1, 6.34, -27, 36.23, 4.21, lime);
    for (let j = 0; j < 28; j++) {
      const x = j * 1.28 - 19.4;
      block(x, 6.51, -25.41, 0.83, 0.59, 0.92, wall);
      block(x, 4.58, -25, 0.41, 0.54, 0.21, ink);
    }
    for (const [x, z, r, h] of [
      [-10.5, -23.54, 6.42, 6.37],
      [-22.4, -27, 4.6, 5],
      [16, -28.5, 6, 6.68],
    ]) {
      const rim = (y, s) => b.poly(x, y, z, r * s, r * s, 5, 0.5 * PI);
      band(rim(0, 1.09), rim(h, 0.92), stone, 1.1, 0.62);
      band(rim(h, 0.92), rim(h + 0.34, 0.94), wall);
      face(rim(h + 0.34, 0.94).reverse(), sand);
      const ring = rim(h + 0.33, 0.87);
      for (let j = 0; j < 5; j++) {
        const [u, , v] = ring[j],
          [a, , e] = ring[(j + 1) % 5];
        for (let i = 0; i < 5; i++) {
          const t = (i + 0.5) / 5;
          block(u + (a - u) * t, h + 0.33, v + (e - v) * t, 0.74, 0.7, 0.73, sand);
        }
      }
      for (const t of both) kit.turret(b, x + t * 0.75 * r, h - 1.61, z + r * 0.25, 0.73, 3.16, wall, tile);
      pennant(x, h + 0.3, z, 4.02, 0xa82c28);
    }
    for (let j = 0; j < 20; j++)
      outcrop(
        8 + 5.36 * cos((j * PI) / 10),
        -17.7 + 3.37 * sin((j * PI) / 10),
        1.52,
        1.22 + rand() * 0.77,
        1.56,
        stone,
        sand,
      );
    block(8, -0.77, -18.16, 9, 2.71, 6.71, sand);
    block(8, 1.94, -18.31, 5.41, 4.67, 6.04, lime);
    roof(8, 6.61, -18.31, 6.44, 7.28, 2.14);
    face(
      [
        [5.31, 6.61, -15.24],
        [8, 9.41, -15.24],
        [10.69, 6.61, -15.24],
      ],
      wall,
    );
    for (const t of both) {
      block(8 + t * 2.56, 1.94, -15.24, 0.32, 4.82, 0.34, wall);
      column(8 + t * 2.84, 6.58, -15.11, 0.14, 2.96, wall, 0.14, 6, -2.84 * t);
    }
    block(8, 9.23, -15.13, 0.14, 1.38, 0.15, ink);
    block(8, 10.11, -15.13, 0.91, 0.16, 0.15, ink);
    arc(8, 1.94, -15.28, 3.26, 3.49, 1, sand);
    block(8, 1.94, -15.24, 2, 2.53, 0.21, sea);
    if (b.town) {
      inset(b, 8, 5.96, -15.111, 0.68, 0.89, craft.arch, 0.71);
    }
    block(8, 5.94, -15.23, 0.73, 0.93, 0.21, ink);
    landing(8, -11.51, 3.51, 1.91, 8, sand);
    for (const t of both) {
      block(8 + t * 0.47, 1.94, -15.12, 0.94, 2.44, 0.09, 0x266b78);
      for (let j = 0; j < 3; j++) {
        const x = 8 + t * 0.47,
          y = 2.14 + j * 0.73;
        block(x, y, -15.06, 0.72, 0.57, 0.067, 0x174d5a);
        ornament(x, y + 0.27, -15.02, 0.14, 4, sand);
      }
      for (let i = 0; i < 6; i++) {
        const x = 8 + t * 1.81,
          y = 2.21 + i * 0.42;
        block(x, y, -15.23, 0.37, 0.37, 0.12, i % 2 ? 0x345789 : sand);
      }
      column(8 + t * 2.64, 6.63, -15.11, 0.17, 0.64, wall, 0.15, 7);
      column(8 + t * 2.64, 7.27, -15.11, 0.27, 0.47, lime, 0.01, 7);
    }
    ornament(8, 7.54, -15.11, 0.48, 12, 0x355c76);
    sprigs(4.15, 1.94, -18.68, 12, 1);
    sprigs(11.21, 1.94, -17.53, 9, 1.12);
    shoal(4.22, -12.72, 12, 2);
    shoal(10.53, -12.06, 10, 1.97);
    for (let j = 0; j < 3; j++) {
      const x = 22.91 + j * 4.78;
      block(x, 1.21, -25.07, 4.64, 3.28, 4.35, j % 2 ? wall : 0xf1ac65);
      roof(x, 4.49, -25.07, 4.85, 4.79, 1.86);
      arc(x, 1.21, -22.89, 4.33, 2.92, 3, wall);
      railing(x, 1.21, -22.52, 4.63, 17, sea);
    }
    for (const x of [-11.46, -8.41, 13.12, 15.77, 18.25]) {
      const cx = x < 0 ? -10.5 : 16,
        r = x < 0 ? 6.42 : 6,
        z = x < 0 ? -23.54 : -28.5;
      const v = z + r - 0.73 * Math.abs(x - cx);
      block(x, 3.76, v, 0.83, 1.03, 0.81, ink);
      column(x, 4.06, v + 0.1, 0.19, 0.27, ink, 0.19, 8, 0, 1.34);
      cap(x, 3.61, v, 1.08, 0.46, sand);
    }
    kit.turret(b, 17.74, 6.73, -27.64, 1.6, 4.31, lime, tile);
    pennant(16.54, 7.11, -25, 4.58, 0xb22f23);
    // Reef pilots keep their reference lines taut over the stairs.
    for (const t of both) {
      const x = 8 + t * 1.53;
      for (let i = 0; i < 3; i++) {
        const y = 0.44 + i * 0.73,
          z = -11.89 - i * 1.44;
        column(x, y - 0.2, z, 0.096, 0.89, lime, 0.087, 8);
        column(x, y + 0.62, z, 0.137, 0.14, sea, 0.13, 7);
        if (i > 0) mooring(x, y - 0.02, z + 1.44, x, y + 0.71, z, 0.21);
      }
      for (let j = 0; j < 3; j++) {
        block(8 + t * 2.49, 2 + j * 1.31, -15.01, 0.57, 0.16, 0.6, wall);
      }
    }
    hand(6.72, 1.99, -15.09, 0xc2472e);
    cargo(-1.44, 1.27, -19.61, 4, true);
    palm(4.02, 1.9, -18.78, 10.44);
    palm(12.51, 1.42, -19.5, 7.19);
    palm(13.61, 1.42, -21.35, 12.8);
    hand(5.81, 1.94, -15.33, sea);
    hand(11.31, 1.94, -15.87, wood, true);
    pier(-1.06, -24, -13.7, 3.06, 1.27);
    cargo(-1.98, 1.27, -14.53, 6);
    hand(-0.42, 1.27, -16.84, wall);
    boat(-8.42, -11.86, 0.96, 'lateen', sea, 0xc55636);
    kit.sampan(b, 15.31, -13.5, wood, true);
    for (let i = 0; i < 4; i++) {
      const x = 13.86 + 2.47 * i,
        z = -9.31 - 2.47 * i;
      column(x, -0.83, z, 0.106, 3.41, oak, 0.079, 6);
      column(x, 1.61, z, 0.22, 0.79, i % 2 ? lime : 0xe64e29, 0.093, 7);
    }
  }
  [manila, makassar, kozhikode, galle, muscat, aden, kilwa, mozambique][p - 4]();
}
