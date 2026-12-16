import { sculpt } from './figure-sculpt.mjs';

const UMBER = 0x422729,
  BRASS = 0xbc8037,
  GOLD = 0xf5c770,
  SILK = 0xfffef2,
  WOOD = 0x7a442d;

// A folded silk standard with a bronze solar disc and a bird in profile.
// All markings follow the same curved surface and share two instanced draws.
export function standard(detail) {
  const b = sculpt(),
    p = b.plain,
    c = b.coat;
  const dark = 0x3d2421,
    old = 0xb58a50,
    burnished = 0xd7b675,
    red = 0x832b24;
  p.limb(dark, [0, 0, 0], [0, 1.655, 0], 0.019, 0.014, 6, true);
  p.limb(old, [-0.078, 1.57, 0.003], [0.571, 1.535, -0.034], 0.013, 0.011, 6, true);
  p.profile(
    old,
    [
      [1.568, 0.03, 0.029],
      [1.633, 0.023, 0.025],
      [1.679, 0.009, 0.008]
    ],
    7
  );
  p.profile(
    burnished,
    [
      [1.635, 0.014, 0.014],
      [1.693, 0.027, 0.027],
      [1.768, 0.001, 0.001]
    ],
    7
  );
  const silk = (u, v, s = 0) => [
    0.013 + 0.54 * u + 0.108 * v * v + 0.027 * v * Math.sin(u * 3.14),
    1.553 - 0.032 * u - 0.733 * v + 0.017 * v * Math.cos(u * 8),
    -0.032 * u - 0.155 * v + 0.047 * Math.sin(8 * u + 2 * v) * (0.27 + 0.73 * v) + s
  ];
  const patch = (sheet, color, a, r, t, z, offset = 0) => {
    sheet.cloth(color, silk(a, t, offset), silk(r, t, offset), silk(r, z, offset), silk(a, z, offset));
  };
  const n = detail ? 10 : 7;
  for (let i = 0; i < n; i++) {
    const a = i / n,
      r = (i + 1) / n;
    for (let j = 0; j < 5; j++) patch(c, i % 4 === 1 ? 0xc4bbb2 : 0xeee5dc, a, r, j * 0.2, (j + 1) * 0.2);
    for (const d of [-1, 1]) {
      for (const t of [0.036, 0.925]) {
        patch(p, dark, a, r, t - 0.016, t + 0.034, d * 0.0045);
        patch(p, old, a, r, t, t + 0.01, d * 0.009);
      }
    }
  }
  for (let j = 0; j < 5; j++) {
    for (const a of [0.015, 0.945]) {
      for (const d of [-1, 1]) {
        patch(p, dark, a, a + 0.043, j * 0.2, (j + 1) * 0.2, d * 0.005);
        patch(p, old, a + 0.014, a + 0.027, j * 0.2, (j + 1) * 0.2, d * 0.009);
      }
    }
  }
  for (const d of [-1, 1]) {
    const field = (x, y, depth) => silk(0.5 + x, 0.47 - y * 0.72, d * depth);
    const radial = (i, r) => field(r * Math.cos((i * Math.PI) / 10), r * Math.sin((i * Math.PI) / 10), 0.016);
    for (let i = 0; i < 20; i++) {
      p.face(i % 3 ? old : burnished, radial(i, 0.356), radial(i + 1, 0.356), radial(i + 1, 0.316), radial(i, 0.316));
      p.face(i % 3 ? old : burnished, radial(i, 0.316), radial(i + 1, 0.316), radial(i + 1, 0.356), radial(i, 0.356));
      p.face(red, field(0, 0, 0.019), radial(i, 0.309), radial(i + 1, 0.309));
      p.face(red, field(0, 0, 0.019), radial(i + 1, 0.309), radial(i, 0.309));
    }
    const stroke = (...pts) => {
      const projected = pts.map(([x, y]) => field(d * x, y, 0.046));
      p.face(burnished, ...projected);
      p.face(burnished, ...projected.reverse());
    };
    stroke([-0.246, 0.09], [-0.119, 0.131], [-0.033, 0.062], [0.104, 0.051], [0.032, -0.094], [-0.11, -0.027], [-0.14, 0.081]);
    stroke([-0.01, 0.011], [0.142, 0.258], [0.087, 0.047]);
    stroke([0.053, 0.019], [0.25, 0.159], [0.127, -0.016]);
    stroke([0.021, -0.064], [0.387, -0.143], [0.118, -0.154]);
    stroke([-0.011, -0.072], [0.267, -0.263], [0.061, -0.172]);
    stroke([-0.029, -0.057], [-0.061, -0.207], [-0.114, -0.199]);
  }
  for (let j = 0; j < 4; j++) {
    const a = 0.052 + j * 0.276,
      end = silk(a, 1),
      w = 0.043;
    p.cloth(j % 2 ? red : dark, end, silk(a + w * 2, 1), [end[0] + 0.152, 0.665, -0.316], [end[0] + 0.082, 0.618 - 0.053 * Math.sin(j), -0.346]);
  }
  for (const d of [-1, 1]) {
    const x = -0.044 + d * 0.035;
    p.cloth(red, [x, 1.63, -0.018], [x + 0.026, 1.6, -0.017], [x - 0.106, 1.469, -0.115], [x - 0.138, 1.527, -0.107]);
    p.cloth(
      red,
      [x - 0.138, 1.527, -0.107],
      [x - 0.106, 1.469, -0.115],
      [x - 0.36, 1.348 + d * 0.023, -0.215],
      [x - 0.28, 1.436 + d * 0.025, -0.194]
    );
  }
  return b.finish();
}

// One deforming mesh per material for the whole formation. The pole and
// top crosspiece are pinned. Move the brocade, disc and fringe together.
export function breezeFor(shape) {
  const patches = [shape.plain, shape.coat].map((geometry) => {
    const pos = geometry.getAttribute('position');
    pos.dynamic = true;
    const bind = pos.data.slice(),
      weights = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const x = bind[i * 3],
        h = bind[i * 3 + 1];
      weights[i] = x < -0.07 && h < 1.54 ? Math.min(1, -x * 2.8) : x > 0.012 && h > 0.5 && h < 1.54 ? Math.min(1, (1.54 - h) * 1.23) : 0;
    }
    return { pos, bind, weights };
  });
  let last = NaN;
  return (time) => {
    const frame = Math.floor(time * 24);
    if (last === frame) return;
    last = frame;
    for (const { pos, bind, weights } of patches) {
      for (let i = 0; i < weights.length; i++) {
        const w = weights[i];
        if (!w) continue;
        const k = i * 3,
          x = bind[k],
          y = bind[k + 1],
          t = (frame / 24) * 3.9 + x * 5 + y * 4;
        pos.data[k] = x + w * 0.039 * Math.cos(t);
        pos.data[k + 1] = y + w * 0.032 * Math.sin(t * 0.7);
        pos.data[k + 2] = bind[k + 2] + w * 0.106 * Math.sin(t);
      }
      pos.touch();
    }
  };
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
