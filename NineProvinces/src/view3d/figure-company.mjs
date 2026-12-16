// Anatomical proportions in local space, +z forward. The hip, knee, nape
// and seat are shared by the sculpt and the motion rig in troops.
import { sculpt } from './figure-sculpt.mjs';
import { insignia } from './figure-insignia.mjs';

const INK = 0x20252a,
  BRASS = 0x996636,
  GOLD = 0xc29b5c,
  HIDE = 0x412724,
  CORD = 0x652326;
const DYE = 0xfff6e2,
  FOLD = 0x897677;
export const HIP = 0.309,
  KNEE = 0.163,
  SADDLE = 0.204,
  ELEPHANT_SEAT = 0.397;
export const SOLE_DEPTH = 0.044,
  SOLE_OFFSET = 0.023;
const shade =
  (...palette) =>
  (_i, j) =>
    palette[j];

// Overlapping, convex rows of lamellar plates. Their lower edges stand
// proud of the next row and their highlights follow the curve of the torso.
function plates(p, surface, rows, columns, palette) {
  const [shade, base, edge] = palette;
  p.paint('plates');
  for (let row = 0; row < rows; row++) {
    const band = (v, out) => Array.from({ length: columns + 1 }, (_, i) => surface(i / columns, (row + v) / rows, out));
    const low = band(1, 0.003),
      high = band(0, 0);
    p.loft((i, r) => (r ? (i % 3 === 2 ? shade : base) : i % 2 ? edge : base), [low, high], false, true);
  }
  p.paint('hide');
}
const STEEL = [0x1c2831, 0x334049, 0x696c68],
  LEATHER = [0x352624, 0x5b382b, 0x86583d];

function tunic({ plain: p, coat: c }, light, seated, detail, y) {
  const dye = light ? LEATHER : STEEL;
  // The skirt falls behind the knee, with a raised front split. Its
  // varying hem and pleat depths break the outline from every direction.
  const hem = ([x, h, z], i, r, a) => {
    const t = (2 - r) * 0.5,
      fold = (Math.sin(a * 5 + 0.7) * 0.009 + 0.004 * Math.cos(2 * a)) * t;
    return [
      x + fold * Math.sin(a) - t * 0.015,
      h + t * (0.011 * Math.sin(a) + 0.035 * Math.cos(a) + 0.015 * Math.cos(3 * a)),
      z + fold * Math.cos(a) - t * 0.037
    ];
  };
  const skirt = seated ? 0.275 : 0.205;
  c.profile(
    (i, r) => (r === 2 ? FOLD : i % 3 === 1 ? 0x938583 : DYE),
    [
      [y + skirt, 0.103, 0.092],
      [y + 0.303, 0.08, 0.069],
      [y + 0.364, 0.063, 0.048]
    ],
    detail ? 14 : 9,
    false,
    hem
  );
  if (detail)
    p.profile(
      shade(0x421c1d, 0x8b3729),
      [
        [y + skirt - 0.007, 0.104, 0.093],
        [y + skirt + 0.002, 0.104, 0.093]
      ],
      14,
      false,
      (pt, i, _r, a) => hem(pt, i, 0, a)
    );
  if (!seated) {
    for (const d of [-1, 1]) {
      const panel = (u, v, out) => {
        const t = d > 0 ? u : 1 - u;
        const a = d * (0.038 + 0.13 * v + t * 1.94),
          radius = 0.072 + 0.026 * v + out;
        return [
          radius * Math.sin(a) - 0.01 * v,
          y + 0.354 - v * (0.104 + 0.018 * Math.sin(t * 3.1)) + d * 0.008 * v,
          radius * 0.87 * Math.cos(a) - 0.01 * v
        ];
      };
      plates(p, panel, detail ? 4 : 2, detail ? 5 : 4, dye);
    }
  }
  // Deep armholes, flared ribs, a narrow waist and a folded cross collar.
  p.profile(
    shade(dye[0], dye[1], dye[1], INK),
    [
      [y + 0.337, 0.067, 0.052],
      [y + 0.402, 0.068, 0.051, 0.002],
      [y + 0.462, 0.084, 0.056, 0.005],
      [y + 0.487, 0.064, 0.042]
    ],
    detail ? 9 : 6,
    false
  );
  if (detail) {
    plates(
      p,
      (u, v, out) => {
        const a = (u - 0.5) * 2.42;
        return [
          Math.sin(a) * (0.083 - 0.018 * v + out),
          y + 0.469 - 0.115 * v - 0.012 * Math.cos(a),
          Math.cos(a) * (0.06 - 0.01 * v + out) + 0.006
        ];
      },
      5,
      7,
      dye
    );
    for (const d of [-1, 1]) {
      p.limb(HIDE, [d * 0.044, y + 0.351, 0.047], [d * 0.053, y + 0.472, 0.058], 0.005, 0.007, 4);
      p.limb(BRASS, [d * 0.044, y + 0.351, 0.05], [d * 0.052, y + 0.471, 0.061], 0.0017, 0.002, 3);
    }
  }
  p.profile(
    shade(HIDE, 0x582c20, 0x261818),
    [
      [y + 0.331, 0.071, 0.061],
      [y + 0.347, 0.074, 0.063],
      [y + 0.363, 0.07, 0.058]
    ],
    8,
    false,
    ([x, h, z]) => [x, h - 0.07 * x, z]
  );
  p.profile(
    shade(BRASS, GOLD),
    [
      [y + 0.338, 0.016, 0.008, 0.061],
      [y + 0.355, 0.018, 0.009, 0.061]
    ],
    5
  );
  p.limb(CORD, [-0.06, y + 0.341, 0.039], [-0.087, y + 0.217, 0.061], 0.01, 0.004, 4);
  p.profile(
    shade(0x492120, CORD),
    [
      [y + 0.453, 0.072, 0.063, 0.005],
      [y + 0.51, 0.036, 0.037, 0.012]
    ],
    8,
    false
  );
  p.limb(0xbca983, [-0.039, y + 0.504, 0.041], [0.017, y + 0.451, 0.074], 0.006, 0.004, 4);
  c.limb(DYE, [0.043, y + 0.503, 0.041], [-0.027, y + 0.436, 0.076], 0.012, 0.007, 4);
}

function sleeves({ plain: p, coat: c }, kind, detail, y) {
  const bow = kind === 'bow' || kind === 'bow-loose',
    loose = kind === 'bow-loose',
    shield = kind === 'sword',
    braced = kind === 'spear-braced';
  for (const d of [-1, 1]) {
    const hand =
      d > 0
        ? bow
          ? [loose ? 0.045 : 0.046, y + (loose ? 0.448 : 0.353), loose ? 0.103 : 0.091]
          : [0.12, y + (braced ? 0.34 : 0.373), 0.104]
        : bow
          ? [-0.111, y + (loose ? 0.431 : 0.369), loose ? 0.212 : 0.145]
          : shield
            ? [-0.124, y + 0.332, 0.109]
            : [-0.088, y + 0.282, 0.048];
    const elbow = [
      d * (d > 0 ? 0.115 : 0.107),
      y + (loose ? 0.424 : bow && d < 0 ? 0.384 : d > 0 ? 0.372 : 0.364),
      loose && d > 0 ? -0.055 : bow && d < 0 ? (loose ? 0.109 : 0.05) : -0.007
    ];
    const mid = hand.map((v, k) => elbow[k] * 0.42 + v * 0.58);
    c.limb(shade(DYE, FOLD), [d * 0.072, y + 0.459, 0.004], [elbow[0], elbow[1] - 0.02, elbow[2]], 0.036, 0.029, detail ? 6 : 4);
    c.limb(shade(FOLD, DYE), elbow, mid, 0.035, 0.022, detail ? 6 : 4);
    p.limb(HIDE, elbow, hand, 0.026, 0.014, detail ? 6 : 4);
    if (detail)
      p.limb(
        BRASS,
        mid,
        hand.map((v, k) => v * 0.29 + mid[k] * 0.71),
        0.022,
        0.02,
        5
      );
    p.profile(
      shade(0x492822, 0x99603f, 0xb47753),
      [
        [hand[1] - 0.017, 0.011, 0.011, hand[2], hand[0]],
        [hand[1] - 0.002, 0.015, 0.016, hand[2], hand[0]],
        [hand[1] + 0.015, 0.011, 0.014, hand[2] + 0.003, hand[0]]
      ],
      detail ? 5 : 4
    );
    if (detail) {
      p.limb(
        0x99603f,
        [hand[0] - 0.009 * d, hand[1] + 0.008, hand[2] - 0.006],
        [hand[0] - 0.01 * d, hand[1] - 0.001, hand[2] + 0.011],
        0.006,
        0.005,
        5,
        true
      );
      for (let i = -1; i <= 1; i++) {
        const [x, h, z] = hand,
          v = h + 0.006 * i;
        p.limb(
          i === -1 ? 0x74402d : 0xa46743,
          [x + 0.01 * d, v + 0.001, z + 0.006],
          [x - 0.006 * d, v - 0.001, z + 0.014],
          0.004,
          0.0035,
          4,
          false
        );
      }
    }
    // Layered shoulder pieces drape down the outer arm. The top slopes
    // from the clavicle rather than swelling up around the neck.
    const dye = bow ? LEATHER : STEEL;
    p.profile(
      shade(...dye),
      [
        [y + 0.418, 0.034, 0.049, 0, d * 0.094],
        [y + 0.467, 0.034, 0.052, 0.005, d * 0.087],
        [y + 0.487, 0.028, 0.045, 0.005, d * 0.074]
      ],
      detail ? 7 : 5,
      true,
      ([x, h, z]) => [x, h - 0.41 * (Math.abs(x) - 0.081), z]
    );
    p.paint('plates');
    if (detail)
      for (let i = 0; i < 3; i++) {
        const v = i / 3,
          h = y + 0.421 + 0.053 * v,
          x = d * (0.095 - 0.014 * v);
        p.profile(
          shade(i === 0 ? BRASS : dye[2], dye[1]),
          [
            [h, 0.038, 0.054, 0.003, x],
            [h + 0.013, 0.034, 0.052, 0.003, x]
          ],
          6,
          false,
          ([x, h, z]) => [x, h - 0.42 * (Math.abs(x) - 0.081), z]
        );
      }
    p.paint('hide');
  }
}

export function soldier(model, kind, detail, y = 0) {
  model.coat.paint('silk');
  tunic(model, kind === 'bow' || kind === 'bow-loose', y > 0, detail, y);
  sleeves(model, kind, detail, y);
  insignia(model, kind, y, detail);
}

export function thigh(detail) {
  const b = sculpt();
  b.plain.profile(
    shade(0x352727, 0x42332e, 0x302829, 0x291f22),
    [
      [KNEE - HIP - 0.017, 0.022, 0.024],
      [KNEE - HIP + 0.013, 0.031, 0.032],
      ...(detail ? [[-0.073, 0.033, 0.037]] : []),
      [0.024, 0.037, 0.042]
    ],
    detail ? 7 : 4,
    false
  );
  return b.finish();
}

export function boot(detail) {
  const b = sculpt(),
    p = b.plain,
    n = detail ? 8 : 6;
  const length = SOLE_DEPTH / Math.cos(Math.PI / n);
  // Heel and ball both meet the ground at rest. The front edge of the
  // sole projects beyond the upper so the toe can roll through a stride.
  p.profile(
    shade(0x171616, 0x362021, 0x472c22, 0x251b19),
    [
      [-KNEE, 0.021, length, SOLE_OFFSET],
      [-KNEE + 0.009, 0.022, length, SOLE_OFFSET],
      [-KNEE + 0.023, 0.02, 0.039, 0.018],
      [-KNEE + 0.044, 0.016, 0.019, 0.002]
    ],
    n
  );
  const calf = [
    [-KNEE + 0.034, 0.017, 0.019, 0.002],
    [-KNEE + 0.058, 0.016, 0.019, 0],
    [-KNEE + 0.108, 0.024, 0.027, -0.004],
    [-KNEE + 0.147, 0.023, 0.026, 0.001],
    [0.012, 0.025, 0.027, 0.003]
  ];
  if (!detail) calf.splice(1, 1);
  p.profile(shade(0x2c2020, 0x45312a, 0x372525, 0x51372b, 0x281f21), calf, detail ? 7 : 5, false);
  if (detail)
    for (let i = 0; i < 2; i++) {
      const h = -KNEE + 0.094 + i * 0.029;
      p.profile(
        i ? 0x815033 : 0x211a19,
        [
          [h, 0.025, 0.028, -0.003],
          [h + 0.008, 0.026, 0.029, -0.003]
        ],
        6,
        false,
        ([x, h, z]) => [x, h + 0.24 * x, z]
      );
    }
  return b.finish();
}
