// Character sculpt in local coordinates, for the same native instance
// streams as the coats. The face is a closed jaw, cheek and brow volume.
import { sculpt } from './figure-sculpt.mjs';

const INK = 0x1d1b1d,
  HAIR = 0x282020,
  JADE = 0x16453e,
  BURGUNDY = 0x66252a,
  BRASS = 0x93663c,
  GOLD = 0xc69c59;
const shade =
  (...rows) =>
  (_i, r) =>
    rows[r];
function sideFace(p, d, color, ...pts) {
  const vertices = pts.map(([x, y, z]) => [x * d, y, z]);
  p.face(color, ...(d === 1 ? vertices : vertices.reverse()));
}
function visage(p, style, detail) {
  const chief = style === 'guanyu',
    elder = style === 'huangzhong',
    hero = chief || elder || style === 'commander';
  const face = chief ? 0xaf5940 : elder ? 0xb98158 : 0xbb865e,
    shadow = chief ? 0x722e22 : 0x75422e,
    light = chief ? 0xcb7957 : 0xd9a071;
  const hair = elder ? 0xc2b79e : HAIR;
  const n = hero ? 14 : detail ? 9 : 7;
  p.profile(
    shade(shadow, face),
    [
      [0.464, 0.029, 0.033, 0.01],
      [0.512, 0.03, 0.035, 0.015]
    ],
    5,
    false
  );
  p.profile(
    shade(shadow, face, light, face, shadow),
    [
      [0.489, 0.019, 0.026, 0.034],
      [0.503, 0.035, 0.039, 0.027],
      [0.529, 0.043, 0.046, 0.025],
      [0.549, 0.043, 0.044, 0.023],
      [0.581, 0.04, 0.042, 0.019]
    ],
    n,
    true
  );
  for (const d of [-1, 1]) {
    if (hero || detail) p.limb(shadow, [d * 0.04, 0.511, 0.026], [d * 0.043, 0.532, 0.025], 0.007, 0.009, 5, true);
    // The eyelids and orbital shadow follow the slope of the cheek.
    sideFace(p, d, shadow, [0.004, 0.536, 0.071], [0.026, 0.54, 0.065], [0.031, 0.546, 0.061], [0.007, 0.543, 0.07]);
    sideFace(p, d, INK, [0.006, 0.533, 0.072], [0.024, 0.536, 0.066], [0.028, 0.54, 0.065], [0.009, 0.538, 0.072]);
    if (hero) {
      sideFace(p, d, 0xb58e6b, [0.007, 0.535, 0.073], [0.021, 0.537, 0.068], [0.018, 0.538, 0.069], [0.01, 0.537, 0.073]);
      sideFace(p, d, INK, [0.012, 0.534, 0.074], [0.017, 0.535, 0.071], [0.017, 0.539, 0.071], [0.012, 0.539, 0.074]);
      sideFace(p, d, 0x9b5b40, [0.014, 0.531, 0.071], [0.026, 0.532, 0.066], [0.028, 0.534, 0.065], [0.017, 0.532, 0.071]);
    }
    sideFace(p, d, hair, [0.003, 0.542, 0.071], [0.022, 0.549, 0.065], [0.03, 0.554, 0.061], [0.008, 0.549, 0.07]);
    sideFace(p, d, hair, [0.022, 0.549, 0.065], [0.036, 0.548, 0.055], [0.03, 0.554, 0.061]);
    sideFace(p, d, shadow, [0.003, 0.519, 0.078], [0.01, 0.521, 0.071], [0.006, 0.525, 0.073]);
    if (hero || detail) {
      p.limb(hair, [0.003 * d, 0.515, 0.072], [0.022 * d, 0.509, 0.066], 0.003, 0.004, 5);
      p.limb(hair, [0.022 * d, 0.509, 0.066], [0.033 * d, 0.495, 0.062], 0.004, 0.001, 5);
    }
  }
  p.face(light, [-0.005, 0.522, 0.077], [0.005, 0.522, 0.077], [0, 0.543, 0.07]);
  p.face(shadow, [-0.006, 0.52, 0.071], [0.006, 0.52, 0.071], [0, 0.523, 0.079]);
  p.face(0x642e26, [-0.013, 0.506, 0.067], [0.012, 0.506, 0.067], [0.005, 0.509, 0.069], [-0.006, 0.509, 0.069]);
  p.profile(
    shade(HAIR, INK, 0x47302a),
    [
      [0.475, 0.035, 0.037, -0.006],
      [0.533, 0.046, 0.044, -0.001],
      [0.582, 0.048, 0.047, 0.003]
    ],
    n,
    false
  );
  if (!hero) return;
  // The long whiskers are several curved locks with separate tips, pulled
  // to the lee of the cheeks. Grey and umber strands catch the sunset.
  const tip = chief ? 0.338 : elder ? 0.392 : 0.421,
    shadowHair = elder ? 0x746856 : 0x1c1717;
  p.profile(
    shade(shadowHair, hair, shadowHair, hair),
    [
      [tip + 0.016, 0.011, 0.009, 0.13, -0.023],
      [0.443, 0.027, 0.021, 0.095],
      [0.477, 0.032, 0.024, 0.073],
      [0.503, 0.032, 0.015, 0.052]
    ],
    9
  );
  for (let i = -4; i <= 4; i++) {
    const t = i / 4,
      low = tip + 0.039 * Math.abs(t) + 0.012 * Math.sin(i * 5.7),
      tone = elder ? (i % 2 ? 0xe4d4af : 0xa99a87) : i % 2 ? 0x382521 : 0x211b1b;
    p.profile(
      shade(shadowHair, tone, hair),
      [
        [low, 0.001, 0.002, 0.13 + 0.015 * Math.sin(i), t * 0.025 - 0.028],
        [0.447, 0.007, 0.009, 0.112 - 0.017 * t * t, t * 0.028 - 0.006],
        [0.496, 0.009, 0.009, 0.069 - 0.019 * t * t, t * 0.031]
      ],
      5,
      false
    );
  }
  for (const d of [-1, 1]) {
    p.limb(hair, [0.004 * d, 0.516, 0.072], [0.03 * d, 0.502, 0.077], 0.004, 0.007, 6);
    p.limb(hair, [0.03 * d, 0.502, 0.077], [0.041 * d, 0.465, 0.087], 0.007, 0.0005, 6);
    p.limb(hair, [0.04 * d, 0.541, 0.042], [0.032 * d, 0.487, 0.057], 0.008, 0.006, 6);
  }
}

function wrapping(p, hero, detail) {
  const silk = hero ? JADE : 0x552323,
    dark = hero ? 0x112f30 : 0x351d1d;
  const count = hero ? 14 : detail ? 10 : 7;
  p.profile(
    shade(HAIR, INK, 0x382623),
    [
      [0.549, 0.046, 0.057, 0.01],
      [0.589, 0.048, 0.056, 0.006],
      [0.606, 0.032, 0.039, -0.001]
    ],
    count
  );
  if (hero) {
    p.profile(
      shade(dark, JADE, 0x2d6051, 0x143a35),
      [
        [0.557, 0.057, 0.067, 0.011],
        [0.592, 0.06, 0.065, 0.005],
        [0.625, 0.05, 0.056, -0.012],
        [0.657, 0.024, 0.035, -0.026]
      ],
      14,
      true,
      ([x, y, z], _i, r) => [x - r * 0.003, y + 0.14 * x, z]
    );
  } else {
    p.profile(
      shade(INK, 0x45312a, HAIR),
      [
        [0.599, 0.018, 0.02, -0.012],
        [0.621, 0.024, 0.025, -0.015],
        [0.633, 0.015, 0.016, -0.017]
      ],
      6
    );
    if (detail) p.limb(BRASS, [-0.035, 0.611, -0.014], [0.034, 0.611, -0.014], 0.003, 0.003, 4, true);
  }
  for (let i = 0; i < (hero ? 3 : 1); i++) {
    const h = 0.552 + i * 0.014,
      r = 0.053 + (hero ? 0.009 : 0) - i * 0.001;
    p.profile(
      shade(dark, i === 1 ? 0x286051 : silk),
      [
        [h, r, r + 0.007, 0.011],
        [h + 0.02, r - 0.001, r + 0.006, 0.011]
      ],
      count,
      false,
      ([x, y, z]) => [x, y + x * (i % 2 ? -0.17 : 0.14), z]
    );
  }
  if (hero) {
    p.profile(
      BRASS,
      [
        [0.554, 0.063, 0.07, 0.011],
        [0.56, 0.063, 0.071, 0.011]
      ],
      14,
      false,
      ([x, y, z]) => [x, y - 0.14 * x, z]
    );
    p.limb(GOLD, [0, 0.569, 0.079], [0, 0.572, 0.087], 0.013, 0.009, 8, true);
    p.limb(0x337569, [0, 0.57, 0.087], [0, 0.572, 0.09], 0.007, 0.005, 6, true);
    for (const d of [-1, 1]) {
      p.limb(JADE, [0, 0.602, -0.043], [0.03 * d, 0.559, -0.092], 0.021, 0.018, 6);
      p.limb(JADE, [0.03 * d, 0.559, -0.092], [0.032 * d - 0.066, 0.462, -0.164], 0.018, 0.003, 6);
    }
  }
}

function helm(p, hero, elder, detail) {
  const n = hero ? 14 : detail ? 10 : 7;
  p.profile(
    shade(0x272f32, 0x384248, 0x5c6869, 0x303942),
    [
      [0.556, 0.058, 0.067, 0.011],
      [0.587, 0.055, 0.062, 0.008],
      [0.612, 0.042, 0.045, 0.006],
      [0.624, 0.017, 0.02, 0.002]
    ],
    n
  );
  p.profile(
    shade(0x673c29, hero ? GOLD : BRASS),
    [
      [0.551, 0.06, 0.076, 0.013],
      [0.562, 0.06, 0.068, 0.013]
    ],
    n,
    false
  );
  for (const d of [-1, 1]) {
    p.profile(
      shade(0x222c2f, 0x40494e, 0x363e42),
      [
        [0.485, 0.013, 0.036, -0.009, d * 0.038],
        [0.521, 0.014, 0.047, 0.001, d * 0.043],
        [0.561, 0.012, 0.047, 0.008, d * 0.046]
      ],
      detail ? 6 : 4,
      false
    );
    p.limb(BRASS, [d * 0.036, 0.492, 0.038], [d * 0.044, 0.555, 0.057], 0.003, 0.004, 4);
    if (hero || detail) p.limb(0x69685c, [d * 0.042, 0.563, 0.055], [0.009 * d, 0.619, 0.002], 0.003, 0.004, 4);
  }
  p.profile(
    0x88633a,
    [
      [0.613, 0.019, 0.021],
      [0.638, 0.012, 0.013]
    ],
    detail ? 6 : 4,
    false
  );
  if (hero) {
    p.limb(GOLD, [0, 0.553, 0.089], [0, 0.613, 0.048], 0.007, 0.01, 5);
    p.limb(BRASS, [0, 0.598, 0.05], [0, 0.632, 0.009], 0.013, 0.005, 5);
  }
  if (detail) {
    // A hammered bronze ridge divides the crown on both sides.
    p.limb(BRASS, [0, 0.559, 0.078], [0, 0.595, 0.065], 0.003, 0.004, 4);
    p.limb(BRASS, [0, 0.595, 0.065], [0, 0.625, 0.004], 0.004, 0.005, 4);
    for (const d of [-1, 1]) p.limb(BRASS, [d * 0.052, 0.56, -0.01], [d * 0.021, 0.62, -0.004], 0.002, 0.003, 4);
  }
  const color = elder ? 0xcabc9c : BURGUNDY;
  for (const d of hero ? [-1, 1] : [1]) {
    const high = hero ? 0.727 : 0.662,
      dx = hero ? d * 0.041 : 0.006;
    p.limb(color, [0, 0.629, 0.002], [dx, high, -0.046], 0.011, hero ? 0.021 : 0.015, detail ? 6 : 4);
    p.limb(color, [dx, high, -0.046], [dx * 1.6, high - 0.013, hero ? -0.132 : -0.093], hero ? 0.021 : 0.016, 0.011, 5);
    p.limb(color, [dx * 1.6, high - 0.013, hero ? -0.132 : -0.093], [dx - 0.021, high - 0.06, hero ? -0.198 : -0.133], 0.011, 0.001, 5);
  }
}

function insigniaOfRank(p, green, elder, detail) {
  const silk = green ? JADE : elder ? 0x633428 : BURGUNDY;
  for (const d of [-1, 1]) {
    const x = d * 0.099;
    p.profile(
      shade(0x463326, BRASS, 0x87623b, 0xb59762),
      [
        [0.399, 0.055, 0.072, 0.002, x + d * 0.01],
        [0.439, 0.056, 0.073, 0.004, x],
        [0.466, 0.046, 0.059, 0.004, x],
        [0.485, 0.028, 0.039, 0.003, d * 0.083]
      ],
      10,
      true,
      ([x, h, z]) => [x, h - 0.36 * (Math.abs(x) - 0.08), z]
    );
    for (let i = 0; i < 3; i++) {
      const h = 0.4 + i * 0.019;
      p.profile(
        i % 2 ? 0x514030 : GOLD,
        [
          [h, 0.057, 0.075, 0.004, x + d * 0.007],
          [h + 0.005, 0.057, 0.075, 0.004, x + d * 0.007]
        ],
        10,
        false,
        ([x, h, z]) => [x, h - 0.35 * (Math.abs(x) - 0.08), z]
      );
    }
    const a = [d * 0.071, 0.462, 0.057],
      b = [d * 0.084, 0.451, 0.076];
    p.limb(silk, [d * 0.069, 0.474, -0.043], a, 0.031, 0.023, 8, true);
    p.limb(silk, a, [d * 0.078, 0.359, 0.074], 0.019, 0.008, 7, true);
    p.limb(GOLD, a, b, 0.022, 0.018, 8, true);
    p.limb(BRASS, b, [d * 0.083, 0.452, 0.082], 0.014, 0.009, 7, true);
    if (detail)
      for (let j = -1; j <= 1; j++) {
        const dx = d * (0.081 + j * 0.007);
        p.limb(j ? BURGUNDY : GOLD, [dx, 0.439, 0.077], [dx - 0.004, 0.386, 0.085], 0.004, 0.002, 4);
      }
  }
}
export function portrait(style, detail) {
  const b = sculpt(),
    p = b.plain,
    green = style === 'guanyu',
    elder = style === 'huangzhong',
    hero = green || elder || style === 'commander';
  visage(p, style, detail);
  if (green || style === 'topknot') wrapping(p, green, detail);
  else helm(p, hero, elder, detail);
  if (hero) insigniaOfRank(p, green, elder, detail);
  return b.finish();
}

// A pleated mantle with two layers of brocade. Its own pivot is set at
// the nape to catch a breeze without moving the head, feet or clasp.
export function mantle(style, detail) {
  const b = sculpt(),
    p = b.plain,
    n = detail ? 16 : 10;
  const base = style === 'guanyu' ? 0x1a4b41 : style === 'huangzhong' ? 0x6e2f25 : 0x741f26;
  const dark = style === 'guanyu' ? 0x102829 : 0x3d2021;
  const section = (i, t) => {
    const x = (i / n) * 2 - 1,
      hem = t * (1 + 0.11 * Math.sin(i * 1.37) * t);
    return [
      x * (0.114 + t * 0.031) - t * t * 0.083,
      -0.018 * x * x - 0.329 * hem,
      -0.08 * t - 0.061 * (1 - x * x) - 0.116 * t * t + 0.016 * Math.sin(i * 2.41 + t * 0.61)
    ];
  };
  const heights = [0, 0.25, 0.62, 0.89, 0.912, 0.975, 1];
  for (let j = 0; j < heights.length - 1; j++) {
    for (let i = 0; i < n; i++) {
      const u = heights[j],
        v = heights[j + 1];
      p.cloth(
        j === 3 || j === 5 ? (i % 3 ? BRASS : GOLD) : i % 3 === 1 ? dark : base,
        section(i, u),
        section(i + 1, u),
        section(i + 1, v),
        section(i, v)
      );
    }
  }
  return b.finish();
}
