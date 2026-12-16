import { sculpt } from './figure-sculpt.mjs';

const UMBER = 0x422729,
  BRASS = 0xbc8037,
  GOLD = 0xf5c770,
  SILK = 0xfffef2,
  WOOD = 0x7a442d;

// A folded field of silk with gilt bindings, a sun medallion and split tails.
// The broad face across local X remains legible from behind both armies.
export function standard(detail) {
  const b = sculpt(),
    p = b.plain,
    c = b.coat;
  p.limb(UMBER, [0, 0, 0], [0, 1.657, 0], 0.023, 0.017, 5, true);
  p.limb(GOLD, [-0.083, 1.564, 0], [0.566, 1.533, -0.038], 0.021, 0.017, 4, true);
  p.profile(
    GOLD,
    [
      [1.572, 0.043, 0.043],
      [1.666, 0.054, 0.054],
      [1.762, 0.002, 0.002]
    ],
    6
  );
  const points = [
    [0.017, 0],
    [0.156, 0.038],
    [0.303, 0.004],
    [0.428, -0.032],
    [0.545, -0.028]
  ];
  const point = (i, t) => [points[i][0] + 0.034 * t, 1.541 - i * 0.007 - t * (0.692 + Math.sin(i) * 0.038), points[i][1] - 0.081 * t];
  for (let i = 0; i < 4; i++) {
    c.cloth(i === 1 ? 0xdedade : SILK, point(i, 0), point(i + 1, 0), point(i + 1, 1), point(i, 1));
    for (const t of [0, 1]) p.limb(GOLD, point(i, t), point(i + 1, t), 0.015, 0.015, 3);
    if (i === 0 || i === 3) c.limb(SILK, point(i, 1), [points[i][0] + 0.13, 0.673, -0.139], 0.049, 0.009, 4, true);
  }
  p.limb(BRASS, point(4, 0), point(4, 1), 0.013, 0.012, 3);
  // Flat silk applique follows the fold. Mirror its two faces, so a
  // turning army never presents an inside-out symbol to the camera.
  for (const d of [-1, 1]) {
    const emblem = (x, y) => [0.301 + x, 1.223 + y, -0.024 - 0.255 * x + 0.12 * y + d * 0.017];
    for (const s of [-1, 1]) {
      const top = emblem(0, 0.209),
        side = emblem(s * 0.147, 0),
        bottom = emblem(0, -0.209);
      const a = emblem(0, 0.122),
        b = emblem(s * 0.088, 0),
        c = emblem(0, -0.122);
      const stroke = (color, ...points) => p.face(color, ...(s * d === -1 ? points : points.reverse()));
      stroke(GOLD, top, side, b, a);
      stroke(GOLD, b, side, bottom, c);
      stroke(UMBER, a, b, c);
      if (detail) {
        const ray = emblem(s * 0.194, 0.111);
        stroke(GOLD, ray, emblem(s * 0.175, 0.043), emblem(s * 0.121, 0.076));
        stroke(GOLD, emblem(s * 0.121, -0.076), emblem(s * 0.175, -0.043), emblem(s * 0.194, -0.111));
      }
    }
    const star = [
      [0, 0.079],
      [-0.049, 0],
      [0, -0.079],
      [0.049, 0]
    ].map(([x, y]) => {
      const v = emblem(x, y);
      v[2] += d * 0.004;
      return v;
    });
    p.face(GOLD, ...(d === 1 ? star : star.reverse()));
  }
  p.limb(0xad3121, [-0.015, 1.591, 0], [-0.186, 1.495, -0.102], 0.023, 0.012, 4, true);
  p.limb(0xad3121, [-0.015, 1.602, 0], [-0.13, 1.551, -0.147], 0.021, 0.009, 4, true);
  return b.finish();
}

export function boat(detail, tower = false) {
  const b = sculpt(),
    p = b.plain,
    c = b.coat;
  const hull = (s, h) => [
    [-0.24 * s, h, -0.638 * s],
    [-0.27 * s, h, 0.369 * s],
    [-0.155 * s, h + 0.047, 0.622 * s],
    [0, h + 0.128, 0.781 * s],
    [0.155 * s, h + 0.047, 0.622 * s],
    [0.27 * s, h, 0.369 * s],
    [0.24 * s, h, -0.638 * s]
  ];
  p.band(UMBER, hull(0.812, -0.078), hull(1, 0.13));
  p.band(BRASS, hull(1, 0.13), hull(1, 0.157));
  p.face(WOOD, ...hull(1, 0.157));
  for (const d of [-1, 1]) {
    p.limb(UMBER, [0.248 * d, 0.23, -0.616], [0.248 * d, 0.231, 0.391], 0.025, 0.026, 4, true);
    for (let i = 0; i < 5; i++) {
      const z = -0.573 + i * 0.237;
      p.limb(BRASS, [0.241 * d, 0.15, z], [0.246 * d, 0.241, z], 0.019, 0.018, 4);
      if (detail) p.limb(WOOD, [0.199 * d, 0.193, z], [0.488 * d, 0.003, z - 0.18], 0.014, 0.027, 4, true);
    }
  }
  const top = tower ? 0.624 : 0.392;
  p.profile(
    UMBER,
    [
      [0.156, 0.269, 0.286, -0.317],
      [top, 0.239, 0.246, -0.317]
    ],
    4
  );
  p.profile(
    0x395059,
    [
      [top, 0.346, 0.352, -0.317],
      [top + 0.103, 0.124, 0.113, -0.317]
    ],
    4
  );
  for (const x of [-0.108, 0, 0.108]) p.limb(GOLD, [x, top - 0.095, -0.141], [x, top - 0.026, -0.14], 0.024, 0.021, 4, true);
  p.limb(UMBER, [0, 0.089, 0.167], [0, 1.189, 0.167], 0.026, 0.017, 5, true);
  const sail = (i, d) => [d * (0.329 - 0.031 * i), 0.36 + i * 0.18, 0.18 + 0.114 * Math.sin(i * 0.78)];
  for (let i = 0; i < 4; i++) {
    c.cloth(i % 2 ? SILK : 0xe5d9cc, sail(i, -1), sail(i, 1), sail(i + 1, 1), sail(i + 1, -1));
    p.limb(BRASS, sail(i, -1), sail(i, 1), 0.009, 0.009, 3);
  }
  p.limb(GOLD, sail(4, -1), sail(4, 1), 0.018, 0.018, 4, true);
  c.cloth(SILK, [0, 1.174, 0.165], [0.283, 1.121, 0.066], [0.242, 1.087, 0.09], [0, 1.11, 0.165]);
  return b.finish();
}
