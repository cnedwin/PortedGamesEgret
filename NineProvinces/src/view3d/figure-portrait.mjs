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

// Close studies use thousandths of a figure unit. The temple, socket, cheek,
// bridge and chin all belong to a single skin surface. The small reliefs
// below use that same surface, including its undercuts, as a reference.
const mm = ([x, y, z]) => [x * 0.001, y * 0.001, z * 0.001];
const bell = (t) => Math.exp(-t * t);
const arc = (n, sample) => Array.from({ length: n + 1 }, (_, i) => sample(i / n, i));
function studyFace(p, style, hero, variant, detail) {
  const green = style === 'guanyu',
    elder = style === 'huangzhong';
  const spare = elder || variant === 3,
    broad = green || variant === 2;
  const warm = green ? 0xb56043 : spare ? 0x9b6247 : broad ? 0xa66848 : 0xb57955;
  const shadow = green ? 0x713522 : 0x673e30,
    dark = elder ? 0x574131 : 0x281c1c;
  const cheek = green ? 0xab543e : 0xa66346;
  const grey = elder ? 0xd7cdb8 : 0x302220;
  p.profile(
    shade(0x351f19, shadow, 0x93553b, 0x492920),
    [
      [0.49, 0.032, 0.032, 0.007],
      [0.505, 0.025, 0.026, 0.009],
      [0.519, 0.023, 0.024, 0.012],
      [0.543, 0.023, 0.024, 0.012]
    ],
    12,
    false
  );
  p.profile(
    shade(0x562122, 0x742827, 0x3e1d1a),
    [
      [0.504, 0.038, 0.038, 0.009],
      [0.512, 0.034, 0.035, 0.01],
      [0.516, 0.028, 0.029, 0.01]
    ],
    12,
    false,
    ([x, h, z]) => [x, h + 0.09 * x - 0.11 * z, z]
  );
  for (const d of [-1, 1]) {
    p.limb(0x74422d, [0.012 * d, 0.498, 0.026], [0.019 * d, 0.54, 0.016], 0.004, 0.006, 5);
  }
  const jaw = broad ? 27 : spare ? 22 : 24,
    half = broad ? 32 : 30;
  // [height, radius, centre, facial plane]
  const keys = [
    [516, 9, 34, 46],
    [519, 16, 27, 50],
    [525, jaw - 2, 21, 51],
    [532, jaw, 19, 51],
    [542, half - 2, 18, 50],
    [549, half, 17, 51],
    [556, half, 17, 50],
    [564, half, 16, 52],
    [577, half, 15, 51],
    [589, 27, 12, 43]
  ];
  function section(y) {
    const i = keys.findIndex((k) => k[0] >= y);
    if (i <= 0) return keys[0];
    const a = keys[i - 1],
      b = keys[i];
    return a.map((v, j) => v + ((b[j] - v) * (y - a[0])) / (b[0] - a[0]));
  }
  const eye = broad ? 13.1 : spare ? 11.6 : 12.1,
    slope = green ? 0.18 : elder ? 0.065 : variant === 3 ? 0.036 : 0.113;
  const eyeLine = (x) => 555 + (x - eye) * slope;
  function features(x, y) {
    const socket = y - eyeLine(x);
    const ridge = bell(x / (elder ? 4.5 : 3.85)) * (6.4 * bell((y - 551) / 9.1) + (elder ? 7.5 : 5.6) * bell((y - 545) / 3.6));
    const ala = 4.5 * bell((x - 5) / 2.8) * bell((y - 544) / 2.5);
    const lid = (-2.95 * bell(socket / 3.4) + 2 * bell((socket - 6) / 2.7)) * bell((x - eye) / 9);
    const cheeks = 2.25 * bell((x - 17) / 8) * bell((y - 548) / 4.6) - (spare ? 3 : 1.3) * bell((x - 19) / 6) * bell((y - 538) / 6);
    const lip = bell(x / 10) * (2.7 * bell((y - 536) / 4) - 0.9 * bell((y - 529) / 1.5));
    return ridge + ala + lid + cheeks + lip;
  }
  function surface(x, y) {
    const [, width, c, plane] = section(y);
    return c + (plane - c) * Math.sqrt(Math.max(0, 1 - (x / width) ** 2)) + features(Math.abs(x), y);
  }
  const ys = hero
    ? [
        516, 519, 522, 525, 528, 530, 532, 534, 536, 538, 540, 542, 543, 544, 545, 547, 549, 551, 553, 555, 557, 559, 561, 563, 565,
        569, 573, 579, 589
      ]
    : [516, 519, 525, 529, 532, 536, 540, 542, 545, 549, 552, 555, 558, 561, 565, 574, 589];
  const n = hero ? 18 : detail ? 10 : 8;
  const rings = ys.map((y) => {
    const [, width, c] = section(y);
    const front = arc(n * 2, (t) => {
      const x = width * Math.sin((t - 0.5) * Math.PI);
      return mm([x, y, surface(x, y)]);
    });
    for (let j = 1; j < 6; j++) {
      const a = (j * Math.PI) / 6;
      front.push(mm([width * Math.cos(a), y, c - width * Math.sin(a)]));
    }
    return front;
  });
  function complexion(i, r) {
    const [vx, vy] = rings[r][i],
      x = Math.abs(vx * 1000),
      y = vy * 1000;
    const lid = y - eyeLine(x);
    if (i > 2 * n || y < 520 || y > 572 || x > 27) return shadow;
    if (x > 4 && x < 22 && Math.abs(lid) < 4) return lid > 0 ? 0x633c2e : 0x885441;
    if (y > 541 && y < 544 && x < 8) return shadow;
    if (x < 4 && y >= 545 && y < 560) return green ? 0xcb7855 : 0xcd8d67;
    if (x > 13 && y > 543 && y < 551) return cheek;
    if (y < 531 && variant === 2) return 0x624037;
    return warm;
  }
  p.loft(complexion, rings, true);
  // Evaluate the tessellated cheek, so even the coarser guards have
  // eyelids and a mouth that follow their individual profile.
  function anchor(x, y, lift) {
    const row = ys.findIndex((h) => h >= y);
    const depth = (r) => {
      const ring = rings[r],
        j = ring.findIndex((pt) => pt[0] * 1000 >= x);
      const a = ring[j - 1],
        b = ring[j];
      return a[2] + ((b[2] - a[2]) * (x * 0.001 - a[0])) / (b[0] - a[0]);
    };
    const a = depth(row - 1),
      b = depth(row);
    return [x * 0.001, y * 0.001, a + ((b - a) * (y - ys[row - 1])) / (ys[row] - ys[row - 1]) + lift * 0.001];
  }
  function stroke(colors, d, fn, count = hero ? 12 : 7) {
    p.loft(
      shade(...colors),
      colors.map((_, j) =>
        arc(count, (t) => {
          const [x, y, w, z = 0.46] = fn(d > 0 ? t : 1 - t);
          return anchor(d * x, y + w * (j / (colors.length - 1) - 0.5), z);
        })
      ),
      false,
      true
    );
  }
  for (const d of [-1, 1]) {
    const open = green ? 2.9 : elder ? 3.1 : variant === 3 ? 2.5 : 3.3;
    function lens(t) {
      const x = eye + (t - 0.5) * (hero ? 13.2 : 11.8);
      return [x, eyeLine(x) + 0.48 * Math.sin(Math.PI * t) + d * 0.19, 0.18 + open * Math.sin(Math.PI * t) ** 0.76];
    }
    stroke([0x4e271e, 0xb67856], d, (t) => {
      const [x, h, w] = lens(t);
      return [x, h - w * 0.5 - 0.49, 1.22, 0.65];
    });
    stroke([0x966b51, 0xc4a080, 0x775441], d, (t) => [...lens(t), 0.75]);
    stroke(
      [0x39201a, 0x190f10, 0x190f10],
      d,
      (t) => {
        const [x, y, w] = lens(0.245 + 0.39 * t);
        return [x, y, w * (0.64 + 0.36 * Math.sin(t * Math.PI)), 1.07];
      },
      6
    );
    stroke([0x231514, 0x281817, 0x7a4430], d, (t) => {
      const [x, y, w] = lens(t);
      return [x, y + w * 0.5 + 0.32, 0.3 + 1.56 * Math.sin(Math.PI * t) ** 0.5, 1.31];
    });
    if (hero) {
      stroke([0xffedc9, 0xdda779], d, (t) => [eye - 0.8 * d - 1.3 + t * 1.35, 555.62, 0.22 + 1.03 * Math.sin(Math.PI * t), 1.55], 3);
      stroke([shadow, 0xb77352], d, (t) => [
        9 + 14 * t,
        551 - 1.48 * Math.sin(Math.PI * t) + 2.96 * t,
        0.11 + 1.07 * Math.sin(Math.PI * t)
      ]);
      stroke([shadow, 0xb06d4b], d, (t) => [8.2 + 6.4 * t, 543 - 9 * t, 0.1 + 1.25 * Math.sin(Math.PI * t)]);
    }
    const brow = (t) => [
      3.4 + 20 * t,
      560.1 + (green ? 6 : 4) * t + 1.56 * Math.sin(Math.PI * t) + 0.29 * d,
      0.18 + (hero ? 4.24 : 3.4) * (1 - t) ** 0.55 * (0.63 + 0.65 * Math.sin(Math.PI * t)),
      0.79
    ];
    stroke([dark, elder ? 0xa9997d : INK, grey, elder ? 0xb9a586 : 0x53362b], d, brow);
    if (hero) {
      for (let k = 0; k < 4; k++)
        stroke([dark, grey], d, (t) => {
          const [x, y] = brow(t);
          return [
            x,
            y + (k - 1.5) * (0.81 - t) + 0.64 * Math.sin(Math.PI * (2 * t + k * 0.5)),
            0.11 + 0.49 * Math.sin(Math.PI * t),
            1.06
          ];
        });
      if (elder)
        for (let j = 0; j < 3; j++)
          stroke([shadow, warm], d, (t) => [18 + t * 7, 555 - j + (3 - j * 2.3) * t, 0.1 + 0.78 * Math.sin(Math.PI * t)]);
    }
    stroke(
      [0x54241a, 0x32191a],
      d,
      (t) => [2.1 + 4.1 * t, 543 + 0.68 * Math.sin(Math.PI * t), 0.3 + 1.07 * Math.sin(Math.PI * t), 0.84],
      5
    );
    stroke([0x763926, 0xcd7858, 0x62241d, 0x321417, 0x823829], d, (t) => [
      12.85 * t,
      534.3 + 0.46 * Math.sin(Math.PI * t * 1.53) - t,
      0.42 + 3.56 * (1 - t * t),
      0.8
    ]);
    p.profile(
      shade(shadow, warm, cheek, warm, shadow),
      [
        [0.539, 0.002, 0.003, 0.017, 0.028 * d],
        [0.544, 0.004, 0.005, 0.014, 0.031 * d],
        [0.555, 0.005, 0.006, 0.013, 0.032 * d],
        [0.559, 0.004, 0.004, 0.013, 0.032 * d],
        [0.56, 0.001, 0.001, 0.014, 0.031 * d]
      ],
      6
    );
    p.limb(shadow, [0.032 * d, 0.544, 0.019], [0.035 * d, 0.554, 0.018], 0.001, 0.002, 5);
  }
  p.paint('hair');
  p.profile(
    shade(INK, HAIR, dark, HAIR),
    [
      [0.503, 0.023, 0.025, -0.006],
      [0.537, 0.032, 0.031, -0.004],
      [0.565, 0.033, 0.035, 0],
      [0.588, 0.034, 0.033, 0.006]
    ],
    16,
    false
  );
  for (const d of [-1, 1]) {
    p.profile(
      shade(dark, HAIR, grey, HAIR),
      [
        [0.538, 0.001, 0.002, 0.029, 0.027 * d],
        [0.551, 0.004, 0.006, 0.024, 0.029 * d],
        [0.568, 0.005, 0.011, 0.02, 0.029 * d],
        [0.585, 0.008, 0.013, 0.017, 0.029 * d]
      ],
      7,
      false
    );
    if (variant === 2) {
      stroke([dark, grey, dark], d, (t) => [0.6 + 16 * t, 539.65 - 6.27 * t * t, 0.34 + 4.7 * Math.sin(Math.PI * t) ** 0.51, 1.42]);
    }
  }
  if (hero) beard(p, green, elder, detail);
}

function beard(p, green, elder, detail) {
  p.paint('strand');
  const deep = elder ? 0x58463b : 0x151417,
    main = elder ? 0xa19786 : 0x251b19,
    glint = elder ? 0xe1d7bd : 0x533a2b;
  const tip = green ? 359 : elder ? 420 : 468;
  // Sculpt a full beard first. The roots trace the line between the lower
  // lip and the sideburns. The ends turn downwind under their own weight.
  function sweep(u, t) {
    const a = Math.abs(u),
      wave = Math.sin(Math.PI * t);
    const width = 27 + 5 * wave - 17 * t ** 4;
    const y = 526 + 8 * a ** 1.32 + 11 * a ** 8;
    return [
      width * u - 22 * t * t + 4 * wave * Math.sin(5 * t),
      y + (tip - y + 32 * a ** 3) * t,
      53 - 26 * u * u + 53 * t + 21 * wave + (1.8 + wave) * Math.sin(10 * u + 6 * t) + wave * 2.7 * Math.cos(8 * u - 7 * t)
    ];
  }
  const n = detail ? 28 : 18;
  const rings = arc(14, (r) => {
    const t = 1 - r,
      front = arc(n, (v) => mm(sweep(2 * v - 1, t)));
    for (let j = 1; j < 10; j++) {
      const a = (j * Math.PI) / 10;
      const [x, y, z] = sweep(Math.cos(a), t);
      front.push(mm([x, y, z - (46 - 23 * t) * Math.sin(a)]));
    }
    return front;
  });
  p.loft((i, r) => (i > n || r > 12 || r < 1 ? deep : i % 5 === 1 ? deep : main), rings);
  // Broken strokes nest in the waves of the larger locks. Alternate their
  // length and taper, so the silhouette and sheen vary along the full fall.
  function stroke(path, color, width) {
    const band = [-0.5, 0, 0.5].map((v) =>
      arc(14, (t) => {
        const [x, y, z] = path(1 - t);
        const w = 0.1 + width * Math.sin(Math.PI * t) ** 0.65;
        return mm([x - v * w, y, z + w * (v === 0 ? 0.24 : 0)]);
      })
    );
    p.loft((i, r) => (r === 1 ? color : main), band, false, true);
  }
  const count = detail ? 50 : 27;
  for (let i = 0; i < count; i++) {
    const u = (2 * i) / count - 1,
      phase = Math.sin(3.7 * i),
      end = 0.82 + 0.27 * Math.sin(i * 1.45);
    const color = i % 8 === 2 ? glint : phase < 0 ? deep : main;
    stroke(
      (t) => {
        const v = t * end + 0.024 * (1 - t);
        const [x, y, z] = sweep(u + 0.036 * Math.sin(t * 6 + i) * Math.sin(t * Math.PI), v);
        return [x + v * v * 5 * phase, y, z + 1.48 + 0.51 * Math.sin(t * 5 + i)];
      },
      color,
      1.65 + phase * 0.63
    );
  }
  for (const d of [-1, 1]) {
    // Moustache: flat where it meets the cheek, loose over the beard.
    const lock = (t, v) => [
      d * (0.26 + 19 * Math.sin(t * 1.74) + v * 5 * t - 7 * t ** 4),
      539 - 49 * t * t + v * (1.8 + 4 * t),
      55.3 - 4 * t + 21 * t * t + 8 * t ** 3 - 2 * v * t
    ];
    const fan = arc(15, (t) => arc(8, (u) => mm(lock(1 - t, d * (u * 2 - 1)))));
    p.loft((i, r) => (r === 15 ? deep : i % 3 === 2 ? glint : main), fan, false, true);
    for (let i = 0; i < 8; i++) {
      const v = i / 4 - 1;
      stroke(
        (t) => {
          const [x, y, z] = lock(t * (0.89 + 0.22 * Math.sin(i * 4.6)), v);
          return [x, y, z + 0.55 + 0.27 * Math.sin(3 * t + i)];
        },
        i % 3 ? deep : glint,
        1.05
      );
    }
  }
}
// A chased bronze setting shared by the folded kerchief and the crested
// helmet. Small beads and curled wings frame the lens of polished jade.
function frontlet(p, h, z, green) {
  p.paint('hide');
  for (const d of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const root = mm([d * 6, h - 3 + 3 * k, z - 1]),
        tip = mm([d * (16 + 4 * k), h - 5 + 4 * k, z - 3 - 1.35 * k]);
      p.limb(k === 0 ? BRASS : GOLD, root, tip, 0.002, 0.00047, 5, true);
    }
    p.limb(BRASS, mm([17 * d, h, z - 6]), mm([17 * d, h, z - 4]), 0.0028, 0.0021, 6, true);
    p.limb(GOLD, mm([17 * d, h, z - 4]), mm([17 * d, h, z - 3]), 0.0018, 0.001, 6, true);
  }
  const head = (color, y, r, tip) => p.limb(color, mm([0, h, z + y]), mm([0, h, z + y + 2]), 0.001 * r, 0.001 * tip, 12, true);
  head(0x593720, -3, 10.7, 10.9);
  head(GOLD, -1, 11.2, 9.6);
  head(0x593720, 1, 7.7, 7);
  head(green ? 0x165b4b : 0x6b201a, 3, 6.4, 5.7);
  head(green ? 0x369179 : 0x963428, 5, 5.7, 3.6);
  p.limb(0xe3d5a2, mm([-2, h + 2, z + 6]), mm([-2, h + 2, z + 7.3]), 0.00087, 0.00054, 5, true);
}
function kerchief(p) {
  p.paint('silk');
  const n = 36;
  p.profile(
    shade(0x112523, 0x184038, 0x174b3e, 0x22604f, 0x134336, 0x1e5447, 0x10322c),
    [
      [0.573, 0.037, 0.044, 0.011],
      [0.595, 0.04, 0.045, 0.007],
      [0.613, 0.038, 0.041, 0],
      [0.629, 0.033, 0.036, -0.008],
      [0.64, 0.027, 0.029, -0.015],
      [0.647, 0.015, 0.023, -0.021],
      [0.65, 0.006, 0.015, -0.023]
    ],
    n,
    true,
    ([x, h, z], i, r, a) => [
      x - 0.0014 * r + 0.0013 * Math.sin(6 * a + 0.36 * r),
      h + 0.12 * x + 0.002 * Math.sin(5 * a + 0.46 * r),
      z + 0.002 * Math.cos(7 * a - 0.48 * r)
    ]
  );
  for (let k = 0; k < 4; k++) {
    const h = 0.573 + 0.011 * k,
      r = 0.042 - k * 0.00037,
      z = 0.012 - 0.0031 * k;
    p.profile(
      shade(k === 0 ? BRASS : 0x0e2925, k === 0 ? 0xbc894d : 0x2c6754, k === 2 ? 0x124136 : 0x185545, 0x184434, 0x0b2a25),
      [
        [h, r - 0.002, r + 0.009, z],
        [h + 0.0019, r, r + 0.01, z],
        [h + 0.005, r + 0.0008, r + 0.01, z],
        [h + 0.013, r - 0.001, r + 0.008, z],
        [h + 0.018, r - 0.003, r + 0.005, z]
      ],
      n,
      false,
      ([x, y, z], i, j, a) => [
        x,
        y + (k % 2 ? 0.17 : -0.15) * x + 0.003 * Math.sin(2 * a + k) + 0.0015 * Math.sin(5 * a + k + j * 0.33),
        z
      ]
    );
  }
  frontlet(p, 585, 65, true);
  p.paint('silk');
  for (const d of [-1, 1]) {
    const bands = arc(10, (t) =>
      arc(4, (u) => {
        const width = 16 * Math.sin(0.56 + 2.46 * t);
        return mm([
          d * 17 - 93 * t * t + 2 * width * (u - 0.5),
          603 - 121 * t + 9 * Math.sin(4 * t) + d * 12 * t + 4 * u,
          -39 - 126 * t + 9 * Math.sin(t * 8 + d) + 3 * Math.sin(7 * u + t)
        ]);
      })
    );
    p.loft([JADE, 0x265d4e, 0x173b34], bands, false, true);
    p.loft([JADE, 0x265d4e, 0x173b34], bands.reverse(), false, true);
  }
}
function studyHelm(p, hero, elder, variant, detail) {
  p.paint('hide');
  const n = hero ? 24 : detail ? 14 : 10;
  const base = variant === 3 ? 0x392728 : 0x19242d;
  const steel = variant === 3 ? 0x644037 : 0x35424d;
  const bronze = hero ? GOLD : 0x996939;
  // Hem rolls out over the brow. Raised ribs follow the dome, ending
  // under a compact, fluted socket at the back of the crown.
  const dome = [
    [0.571, 0.038, 0.045, 0.01],
    [0.582, 0.04, 0.046, 0.01],
    [0.597, 0.037, 0.041, 0.009],
    [0.609, 0.032, 0.035, 0.006],
    [0.618, 0.024, 0.026, 0.003],
    [0.623, 0.013, 0.014],
    [0.624, 0.007, 0.009]
  ];
  p.profile(shade(base, base, steel, steel, steel, base, base), dome, n);
  const curl = ([x, y, z]) => [x, y - 0.12 * Math.abs(x) + 0.016 * z, z];
  p.profile(
    shade(base, bronze, 0x6b472c, base, steel, BRASS, bronze),
    [
      [0.572, 0.036, 0.047, 0.011],
      [0.574, 0.042, 0.054, 0.013],
      [0.576, 0.043, 0.053, 0.013],
      [0.578, 0.042, 0.05, 0.012],
      [0.583, 0.041, 0.046, 0.011],
      [0.585, 0.041, 0.046, 0.011],
      [0.586, 0.04, 0.045, 0.011]
    ],
    n,
    false,
    curl
  );
  for (const a of hero ? [-1.88, -0.96, 0, 0.96, 1.88] : [-0.92, 0, 0.92]) {
    const bands = dome.slice(1).map(([h, rx, rz, z = 0]) =>
      arc(4, (t) => {
        const b = a + (t - 0.5) * (a === 0 ? 0.24 : 0.115),
          rise = 0.0007 + 0.00165 * Math.sin(t * Math.PI);
        return [(rx + rise) * Math.sin(b), h, z + (rz + rise) * Math.cos(b)];
      })
    );
    p.loft([base, BRASS, bronze, BRASS, base], bands, false, true);
  }
  for (const d of [-1, 1]) {
    const panels = hero ? 5 : detail ? 3 : 2;
    for (let j = 0; j < panels; j++) {
      const v = j / panels;
      const h = 0.507 + 0.068 * v,
        r = 0.036 + 0.004 * (1 - v);
      p.profile(
        shade(0x745035, hero ? 0xc89d63 : 0x68543b, base, steel),
        [
          [h, 0.009, r, -0.001 + 0.009 * v, d * 0.035],
          [h + 0.002, 0.01, r + 0.001, 0.009 * v, d * 0.035],
          [h + 0.004, 0.01, r, 0.009 * v, d * 0.035],
          [h + 0.085 / panels, 0.009, r - 0.002, 0.012 * v, d * 0.034]
        ],
        hero ? 10 : 6,
        false,
        ([x, y, z]) => [x, y + 0.16 * z, z]
      );
      if (hero || j === panels - 1) {
        const z = r + 0.009 * v;
        p.limb(bronze, [d * 0.035, h + 0.012, z - 0.002], [d * 0.035, h + 0.012, z + 0.001], 0.0018, 0.00125, 6, true);
      }
    }
    p.limb(BRASS, [d * 0.028, 0.512, 0.034], [d * 0.031, 0.575, 0.044], 0.0018, 0.0028, 5);
    if (hero) p.limb(GOLD, [d * 0.029, 0.513, 0.035], [d * 0.032, 0.575, 0.045], 0.0009, 0.0012, 4);
  }
  if (hero) frontlet(p, 586, 62, false);
  p.profile(
    shade(base, bronze, BRASS, bronze, 0x77432a),
    [
      [0.621, 0.012, 0.012],
      [0.625, 0.014, 0.014],
      [0.628, 0.008, 0.009],
      [0.634, 0.009, 0.009],
      [0.637, 0.006, 0.006]
    ],
    hero ? 14 : 7,
    false
  );
  const color = elder ? 0xbfb19d : variant === 3 ? 0x52362c : BURGUNDY;
  const highlight = elder ? 0xe8d7b9 : variant === 3 ? 0x8c6648 : 0xa2382a;
  // Fan the streamers just above the socket. Shorter outer barbs fray
  // away from the curve towards the downwind tip.
  const count = hero ? 9 : detail ? 3 : 2;
  for (let k = 0; k < count; k++) {
    const u = (2 * k) / (count - 1) - 1;
    const length = 0.88 + 0.11 * Math.sin(k * 2.62);
    const rise = hero ? 77 : variant === 3 ? 18 : variant === 2 ? 38 : 29;
    const rings = arc(hero ? 13 : 8, (t) => {
      const v = t * length;
      const width = (hero ? 5.6 : 4.25) * (0.35 + Math.sin(2.92 * t)) * (1 - t ** 5);
      const x = u * (hero ? 37 : 5) * Math.sin(2 * v) - (hero ? 30 : 14) * v ** 3;
      const y = 634 + rise * (1 - 0.17 * u * u) * Math.sin(v * 3.08) - 20 * v * v + 10 * u * v;
      const z = -(hero ? 170 : 115) * v ** 1.74;
      return Array.from({ length: 5 }, (_, i) => {
        const a = i * Math.PI * 0.4,
          r = 0.1 + width;
        return mm([x + r * Math.sin(a), y + Math.sin(2.2 * v) * r * Math.cos(a), z + Math.cos(2.2 * v) * r * Math.cos(a)]);
      });
    });
    p.loft((i, j) => (j === 0 ? BRASS : i === 1 || k % 3 === 1 ? highlight : color), rings);
  }
}

function boundHair(p, variant) {
  const n = 16;
  p.paint('hair');
  p.profile(
    shade(INK, 0x322321, HAIR, INK),
    [
      [0.57, 0.034, 0.038, 0.011],
      [0.589, 0.035, 0.04, 0.009],
      [0.602, 0.027, 0.032, 0.005],
      [0.611, 0.012, 0.019, -0.004]
    ],
    n,
    true,
    ([x, h, z], i, r, a) => [x, h + 0.0015 * Math.cos(a * 5 + r * 0.5), z]
  );
  const height = variant === 3 ? 0.006 : 0;
  p.profile(
    shade(INK, BRASS, 0x412b24, HAIR, INK),
    [
      [0.605, 0.013, 0.014, -0.01],
      [0.612, 0.014, 0.014, -0.01],
      [0.618, 0.017, 0.018, -0.012],
      [0.626 + height, 0.014, 0.015, -0.016],
      [0.631 + height, 0.007, 0.009, -0.02]
    ],
    n
  );
  p.limb(BRASS, [-0.025, 0.614, -0.014], [0.024, 0.621, -0.014], 0.0012, 0.002, 5, true);
  p.paint('silk');
  const red = variant === 2 ? 0x633228 : 0x772729;
  p.profile(
    0x442020,
    [
      [0.57, 0.035, 0.042, 0.011],
      [0.585, 0.035, 0.042, 0.01]
    ],
    n,
    false
  );
  for (const d of [-1, 1]) {
    p.profile(
      shade(0x3a161b, red, 0x532021, 0x33151a),
      [
        [0.571, 0.035, 0.044, 0.011],
        [0.573, 0.036, 0.044, 0.011],
        [0.58, 0.037, 0.043, 0.01],
        [0.583, 0.035, 0.041, 0.01]
      ],
      n,
      false,
      ([x, h, z]) => [x, h + 0.115 * x * d + 0.0046 * d, z]
    );
  }
}

export function portrait(style, detail, close = 0) {
  const b = sculpt(),
    p = b.plain,
    green = style === 'guanyu',
    elder = style === 'huangzhong',
    hero = green || elder || style === 'commander';
  if (close) {
    studyFace(p, style, hero, close, detail);
    if (green) kerchief(p);
    else if (style === 'topknot') boundHair(p, close);
    else studyHelm(p, hero, elder, close, detail);
  } else {
    visage(p, style, hero, detail);
    if (green || style === 'topknot') wrapping(p, green, detail);
    else helm(p, hero, elder, detail);
  }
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
