// Jaw, crown and shoulders are measured from the soles. A ranker has
// one head mesh. Officers replace that instance with a bespoke portrait.
import { sculpt } from './figure-sculpt.mjs';

const INK = 0x171416,
  HAIR = 0x241c1b,
  JADE = 0x16453e,
  BURGUNDY = 0x702226,
  BRASS = 0x926037,
  GOLD = 0xc59853;
const shade =
  (...palette) =>
  (_i, r) =>
    palette[r];
function side(p, d, color, ...vertices) {
  const half = vertices.map(([x, y, z]) => [d * x, y, z]);
  p.face(color, ...(d === 1 ? half : half.reverse()));
}

function visage(p, style, hero, detail) {
  const green = style === 'guanyu',
    elder = style === 'huangzhong';
  const shadow = green ? 0x633627 : 0x633928,
    face = green ? 0x93442d : elder ? 0x854d35 : 0x965839,
    light = green ? 0xad6347 : 0xb47854;
  const hair = elder ? 0xb8ad98 : HAIR;
  p.profile(
    shade(shadow, face),
    [
      [0.486, 0.023, 0.022, 0.009],
      [0.537, 0.022, 0.024, 0.014]
    ],
    6,
    false
  );
  // The forehead pitches back from the brow. A narrower lower face
  // follows the jaw line up towards the ears. Pull the eyes behind the
  // cheek bones, leaving a well defined plane at the bridge of the nose.
  const jaw = green ? 0.027 : 0.024;
  const sections = hero
    ? [
        [0.519, 0.011, 0.014, 0.036],
        [0.526, jaw, 0.023, 0.027],
        [0.537, 0.027, 0.03, 0.021],
        [0.55, 0.03, 0.033, 0.019],
        [0.558, 0.03, 0.031, 0.018],
        [0.566, 0.031, 0.034, 0.018],
        [0.58, 0.03, 0.034, 0.016],
        [0.595, 0.023, 0.027, 0.012]
      ]
    : [
        [0.52, 0.014, 0.017, 0.032],
        [0.535, jaw, 0.029, 0.022],
        [0.551, 0.029, 0.033, 0.018],
        [0.569, 0.03, 0.032, 0.018],
        [0.589, 0.029, 0.031, 0.013]
      ];
  const tone = hero ? [shadow, face, face, light, shadow, light, face, shadow] : [shadow, face, light, face, shadow];
  p.profile(
    (i, r) => tone[r],
    sections,
    hero ? 14 : detail ? 9 : 7,
    true,
    ([x, y, z], i, r) => [x, r < 2 ? y + Math.max(0, 0.05 - z) * 0.23 : y, z]
  );
  for (const d of [-1, 1]) {
    if (hero || detail) p.limb(face, [d * 0.028, 0.541, 0.016], [d * 0.031, 0.557, 0.014], 0.004, 0.006, 4, true);
    // Upper lid, arched eyebrow and a broken catchlight. The iris sits
    // in the shadow cast by the brow, above the under-eye crease.
    side(p, d, shadow, [0.003, 0.556, 0.052], [0.022, 0.558, 0.044], [0.025, 0.566, 0.042], [0.006, 0.563, 0.053]);
    side(p, d, INK, [0.005, 0.555, 0.053], [0.018, 0.557, 0.048], [0.022, 0.561, 0.045], [0.008, 0.56, 0.054]);
    if (hero) {
      side(p, d, 0xd1ad82, [0.006, 0.557, 0.054], [0.017, 0.558, 0.049], [0.019, 0.56, 0.048], [0.009, 0.559, 0.054]);
      side(p, d, INK, [0.009, 0.556, 0.0545], [0.014, 0.557, 0.0525], [0.014, 0.56, 0.0525], [0.009, 0.56, 0.0545]);
      side(p, d, 0xf1c38a, [0.01, 0.558, 0.055], [0.0115, 0.558, 0.055], [0.011, 0.5595, 0.055]);
      side(p, d, shadow, [0.006, 0.552, 0.053], [0.017, 0.553, 0.048], [0.022, 0.556, 0.044], [0.014, 0.554, 0.051]);
      side(p, d, shadow, [0.01, 0.542, 0.052], [0.016, 0.535, 0.049], [0.012, 0.542, 0.052]);
      if (elder) side(p, d, 0x6b432e, [0.014, 0.549, 0.05], [0.022, 0.551, 0.044], [0.027, 0.554, 0.038]);
    }
    side(p, d, hair, [0.002, 0.562, 0.054], [0.017, 0.565, 0.05], [0.021, 0.571, 0.047], [0.005, 0.567, 0.054]);
    side(p, d, hair, [0.017, 0.565, 0.05], [0.027, 0.566, 0.039], [0.021, 0.571, 0.047]);
    // A convex ridge, side wall, nostril and shaded underside.
    side(p, d, face, [0.002, 0.546, 0.06], [0.007, 0.546, 0.053], [0.004, 0.561, 0.052], [0.001, 0.563, 0.054]);
    side(p, d, shadow, [0.001, 0.542, 0.055], [0.007, 0.543, 0.052], [0.007, 0.546, 0.054], [0.002, 0.546, 0.06]);
    if (hero || (detail && style === 'helm'))
      side(p, d, hair, [0, 0.54, 0.054], [0.017, 0.534, 0.049], [0.01, 0.539, 0.052], [0.003, 0.542, 0.055]);
  }
  if (hero) {
    p.profile(
      shade(shadow, light, face, light),
      [
        [0.542, 0.005, 0.003, 0.053],
        [0.546, 0.006, 0.005, 0.055],
        [0.551, 0.004, 0.005, 0.053],
        [0.567, 0.002, 0.002, 0.052]
      ],
      6,
      false
    );
  }
  p.face(light, [-0.003, 0.546, 0.06], [0.003, 0.546, 0.06], [0.001, 0.564, 0.054], [-0.001, 0.564, 0.054]);
  p.face(0x441f1c, [-0.011, 0.533, 0.051], [0.011, 0.533, 0.051], [0.005, 0.535, 0.054], [-0.005, 0.535, 0.054]);
  if (hero) p.face(0xb8694e, [-0.007, 0.531, 0.052], [0.006, 0.531, 0.052], [0.008, 0.533, 0.053], [-0.01, 0.533, 0.053]);
  p.profile(
    shade(HAIR, INK, 0x3a2521),
    [
      [0.494, 0.025, 0.027, -0.006],
      [0.546, 0.032, 0.033, -0.004],
      [0.584, 0.033, 0.034, 0.001]
    ],
    hero ? 12 : detail ? 8 : 6,
    false
  );
  if (!hero) return;
  const tip = green ? 0.369 : elder ? 0.424 : 0.456;
  p.paint('hair');
  const deep = elder ? 0x645746 : 0x161416;
  // Curved, overlapping beard locks with independent tips; white hair
  // has a darker ochre under-layer, with the longest strand off centre.
  p.profile(
    shade(deep, hair, deep, hair),
    [
      [tip + 0.009, 0.009, 0.007, 0.106, -0.016],
      [0.476, 0.022, 0.017, 0.072],
      [0.507, 0.026, 0.018, 0.054],
      [0.525, 0.022, 0.017, 0.037]
    ],
    9,
    false
  );
  for (let i = -4; i <= 4; i++) {
    const u = i / 4,
      low = tip + 0.044 * Math.abs(u) + 0.017 * Math.sin(i * 4.53);
    const colour = elder ? (i % 2 ? 0xd2c29e : 0xa69882) : i % 2 ? 0x3f2820 : 0x1d1718;
    p.profile(
      shade(deep, colour, hair, deep),
      [
        [low, 0.0004, 0.001, 0.101 + 0.015 * Math.sin(i), u * 0.022 - 0.021],
        [(low + 0.483) * 0.5, 0.005, 0.007, 0.099 - 0.012 * u * u, u * 0.023 - 0.01 + 0.005 * Math.sin(i)],
        [0.49, 0.006, 0.008, 0.081 - 0.018 * u * u, u * 0.023 - 0.003 + 0.003 * Math.cos(i)],
        [0.525 + 0.006 * u * u + 0.002 * Math.cos(i * 3), 0.006, 0.003, 0.053 - 0.013 * u * u, u * 0.023]
      ],
      4,
      false
    );
  }
  for (const d of [-1, 1]) {
    p.profile(
      shade(hair, deep, hair, hair, deep),
      [
        [0.474, 0.0003, 0.001, 0.081, d * 0.031 - 0.004],
        [0.515, 0.003, 0.005, 0.059, d * 0.024],
        [0.532, 0.004, 0.005, 0.053, d * 0.018],
        [0.538, 0.004, 0.004, 0.054, d * 0.01],
        [0.54, 0.003, 0.003, 0.054, d * 0.003]
      ],
      5,
      false
    );
    p.limb(hair, [d * 0.027, 0.563, 0.023], [d * 0.024, 0.513, 0.035], 0.005, 0.005, 5);
  }
}

function wrapping(p, green, detail) {
  p.paint('silk');
  const dark = green ? 0x0d2827 : 0x361d1d;
  const n = green ? 14 : detail ? 10 : 7;
  if (green) {
    p.profile(
      shade(dark, JADE, 0x285747, 0x13372f, 0x102e28),
      [
        [0.573, 0.039, 0.048, 0.012],
        [0.597, 0.041, 0.045, 0.007],
        [0.613, 0.037, 0.045, -0.002],
        [0.633, 0.03, 0.038, -0.012],
        [0.645, 0.016, 0.027, -0.022]
      ],
      n,
      true,
      ([x, h, z], i, r, a) => [x - 0.002 * r, h + 0.14 * x + 0.003 * Math.sin(4 * a), z]
    );
  } else {
    p.profile(
      shade(HAIR, 0x372723, INK),
      [
        [0.57, 0.033, 0.038, 0.011],
        [0.594, 0.033, 0.039, 0.006],
        [0.607, 0.021, 0.027, 0]
      ],
      n
    );
    p.profile(
      shade(INK, 0x402c25, HAIR),
      [
        [0.603, 0.013, 0.014, -0.01],
        [0.621, 0.015, 0.015, -0.013],
        [0.628, 0.01, 0.011, -0.015]
      ],
      6
    );
    if (detail) p.limb(BRASS, [-0.025, 0.611, -0.014], [0.025, 0.611, -0.014], 0.002, 0.002, 4, true);
  }
  for (let i = 0; i < (green ? 3 : 1); i++) {
    const h = 0.574 + i * 0.01,
      r = green ? 0.043 - i * 0.0008 : 0.035;
    p.profile(
      shade(dark, green ? (i === 1 ? 0x21604e : JADE) : 0x632726),
      [
        [h, r, r + 0.008, 0.012],
        [h + 0.014, r - 0.001, r + 0.007, 0.01]
      ],
      n,
      false,
      ([x, h, z]) => [x, h + x * (i % 2 ? -0.19 : 0.13), z]
    );
  }
  if (green) {
    p.profile(
      BRASS,
      [
        [0.575, 0.044, 0.052, 0.012],
        [0.578, 0.044, 0.052, 0.012]
      ],
      n,
      false,
      ([x, h, z]) => [x, h + 0.13 * x, z]
    );
    p.limb(GOLD, [0, 0.585, 0.061], [0, 0.586, 0.066], 0.009, 0.007, 8, true);
    p.limb(0x347761, [0, 0.586, 0.066], [0, 0.587, 0.069], 0.005, 0.004, 6, true);
    for (const d of [-1, 1]) {
      const a = [0, 0.601, -0.036],
        b = [d * 0.023, 0.561, -0.083],
        end = [d * 0.025 - 0.091, 0.468, -0.189];
      p.limb(JADE, a, b, 0.014, 0.013, 5);
      p.limb(JADE, b, end, 0.013, 0.001, 5);
    }
  }
}

function helm(p, hero, elder, detail) {
  p.paint('hide');
  const n = hero ? 14 : detail ? 9 : 7;
  p.profile(
    shade(0x17222b, 0x34404a, 0x4c595d, 0x222d36),
    [
      [0.573, 0.04, 0.049, 0.011],
      [0.593, 0.039, 0.046, 0.009],
      [0.612, 0.03, 0.033, 0.005],
      [0.622, 0.011, 0.013, 0.002]
    ],
    n
  );
  p.profile(
    shade(0x633524, hero ? GOLD : BRASS),
    [
      [0.57, 0.041, 0.055, 0.013],
      [0.577, 0.042, 0.05, 0.011]
    ],
    n,
    false,
    ([x, h, z]) => [x, h + 0.004 - 0.16 * Math.abs(x), z]
  );
  for (const d of [-1, 1]) {
    p.profile(
      shade(0x1f282c, 0x40494e, 0x2e383d),
      [
        [0.506, 0.012, 0.036, -0.006, d * 0.033],
        [0.537, 0.009, 0.036, 0, d * 0.035],
        [0.574, 0.009, 0.035, 0.007, d * 0.034]
      ],
      hero ? 6 : 4,
      false
    );
    p.limb(BRASS, [d * 0.029, 0.514, 0.029], [d * 0.033, 0.572, 0.043], 0.002, 0.0025, 4);
    if (hero || detail) p.limb(0x76634c, [d * 0.032, 0.58, 0.041], [0.006 * d, 0.62, 0.002], 0.002, 0.002, 4);
    if (hero)
      for (let j = 0; j < 3; j++) {
        const h = 0.511 + j * 0.015;
        p.profile(
          shade(BRASS, 0x353434),
          [
            [h, 0.011, 0.036, 0, d * 0.035],
            [h + 0.006, 0.012, 0.035, 0, d * 0.035]
          ],
          5,
          false
        );
      }
  }
  p.profile(
    BRASS,
    [
      [0.617, 0.014, 0.015],
      [0.634, 0.009, 0.01]
    ],
    detail ? 6 : 4,
    false
  );
  if (hero || detail) {
    p.limb(hero ? GOLD : BRASS, [0, 0.575, 0.067], [0, 0.605, 0.048], hero ? 0.006 : 0.002, hero ? 0.008 : 0.003, 4);
    p.limb(BRASS, [0, 0.605, 0.048], [0, 0.626, 0.006], hero ? 0.009 : 0.003, hero ? 0.004 : 0.003, 4);
  }
  const colour = elder ? 0xc8bfa7 : BURGUNDY;
  for (const d of hero ? [-1, 1] : [1]) {
    const high = hero ? 0.716 + 0.008 * d : 0.652,
      dx = hero ? 0.038 * d : 0.004;
    // The broadest part of each plume is just behind the crest.
    const path = [
      [0, 0.63, 0, 0.005],
      [dx * 0.56, high - 0.013, -0.032, 0.011],
      [dx, high, -0.071, 0.014],
      [dx * 1.21, high - 0.018, -0.118, 0.011],
      [dx * 1.09 - 0.018, high - 0.063, -0.165, 0.0004]
    ];
    if (!hero) path.splice(1, 1);
    else path.splice(1, 0, [dx * 0.27, high - 0.036, -0.009, 0.009]);
    const rings = path.map(([x, h, z, r], j) =>
      Array.from({ length: hero ? 6 : 4 }, (_, i) => {
        const a = (i * 2 * Math.PI) / (hero ? 6 : 4),
          v = Math.cos(a) * r;
        return [x + Math.sin(a) * r * 0.62, h + v * (j ? 1 : 0.1), z + v * (j === 0 ? -1 : j === 1 ? -0.6 : 0.35)];
      })
    );
    p.loft((i, j) => (j === 0 ? BRASS : i === 2 ? (elder ? 0x81705e : 0x4d1518) : colour), rings);
  }
}

function regalia(p, green, elder, detail) {
  const silk = green ? JADE : elder ? 0x6d3026 : BURGUNDY;
  for (const d of [-1, 1]) {
    // Four overlapping lames slope from a narrow clavicle, expanding
    // towards the arm. Dark burnished scales with fine broken gold piping.
    p.paint('plates');
    for (let i = 0; i < 4; i++) {
      const v = i / 3,
        h = 0.412 + 0.061 * v,
        x = d * (0.098 - 0.021 * v);
      p.profile(
        shade(i === 0 ? GOLD : 0x86522e, 0x42352c, i === 3 ? 0x775939 : 0x594339),
        [
          [h, 0.046, 0.061, 0.002, x],
          [h + 0.005, 0.046, 0.061, 0.002, x],
          [h + 0.024, 0.04, 0.057, 0.002, x - 0.006 * d]
        ],
        9,
        false,
        ([x, h, z]) => [x, h - 0.37 * (Math.abs(x) - 0.078) + 0.002 * d, z]
      );
    }
    p.paint('silk');
    const a = [d * 0.056, 0.482, 0.046],
      b = [d * 0.065, 0.468, 0.063];
    p.limb(silk, [d * 0.052, 0.491, -0.035], a, 0.023, 0.02, 7, true);
    p.limb(silk, a, [d * 0.059, 0.368, 0.061], 0.019, 0.005, 6);
    p.limb(GOLD, a, b, 0.017, 0.015, 8, true);
    p.limb(BRASS, b, [d * 0.065, 0.469, 0.068], 0.012, 0.007, 6, true);
    if (detail)
      for (let j = -1; j <= 1; j++) {
        const dx = d * (0.064 + j * 0.006);
        p.limb(j ? BURGUNDY : GOLD, [dx, 0.455, 0.064], [dx - 0.004, 0.393, 0.074], 0.003, 0.001, 4);
      }
  }
}

export function portrait(style, detail) {
  const b = sculpt(),
    p = b.plain,
    green = style === 'guanyu',
    elder = style === 'huangzhong',
    hero = green || elder || style === 'commander';
  visage(p, style, hero, detail);
  if (green || style === 'topknot') wrapping(p, green, detail);
  else helm(p, hero, elder, detail);
  if (hero) regalia(p, green, elder, detail);
  return b.finish();
}

// A single light silk mesh for all commanders. Its instance tint varies
// by rank, and the free hem billows behind the planted shoulder clasp.
export function mantle(detail) {
  const b = sculpt(),
    p = b.plain,
    n = detail ? 12 : 8;
  p.paint('silk');
  const section = (i, t) => {
    const x = (i / n) * 2 - 1,
      hem = t * (1 + 0.063 * Math.sin(i * 1.37) * t);
    return [
      x * (0.094 + t * 0.065) - t * t * 0.136,
      -0.014 * x * x - 0.357 * hem + 0.049 * t * t * x * x,
      -0.094 * t - 0.04 * (1 - x * x) - 0.14 * t * t + 0.02 * Math.sin(i * 2.41 + t * 0.61)
    ];
  };
  const rows = [0, 0.26, 0.66, 0.91, 0.93, 0.985, 1];
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const u = rows[j],
        v = rows[j + 1];
      p.cloth(
        j === 3 || j === 5 ? 0xffdc92 : i % 3 === 1 ? 0x847273 : 0xe5d7c9,
        section(i, u),
        section(i + 1, u),
        section(i + 1, v),
        section(i, v)
      );
    }
  return b.finish();
}
