// All measurements relative to the soles. Local +z faces forward.
// The head/neck joint is independent so a general replaces the entire head.
import { sculpt } from './figure-sculpt.mjs';
import { insignia } from './figure-insignia.mjs';

const IRON = 0x303a40,
  BLACK = 0x1e272b,
  COPPER = 0x8a6038,
  GOLD = 0xc29b5c;
const CORD = 0x713529,
  HIDE = 0x4f3026,
  RED = 0x6b2524,
  SKIN = 0xb57c55,
  BONE = 0xcaba98;
const DYE = 0xeee5d7,
  FOLD = 0x8e8281;
export const HIP = 0.267,
  SADDLE = 0.245,
  ELEPHANT_SEAT = 0.44;
export const SOLE_DEPTH = 0.048,
  SOLE_OFFSET = 0.023;
const ringDye =
  (...palette) =>
  (_i, j) =>
    palette[j];

function tunic({ plain: p, coat: c }, light, seated, detail, y) {
  // Side gussets, an offset split and cloth gathered behind the waist.
  const skirt = seated ? 0.24 : 0.161,
    pleats = detail ? 16 : 10;
  const hem = ([x, h, z], i, r, a) => {
    const ripple = Math.sin(5 * a + 0.3) * 0.007 * (2 - r);
    return [
      x + ripple * Math.sin(a) - 0.009 * (2 - r),
      h + (r === 0 ? 0.017 * Math.sin(a - 0.4) + 0.021 * Math.cos(a) + 0.007 * Math.cos(3 * a) : 0),
      z + ripple * Math.cos(a) - 0.013 * (2 - r)
    ];
  };
  c.profile(
    (i, r) => (r === 2 ? FOLD : i % 3 === 1 ? 0xa7998c : DYE),
    [
      [y + skirt, 0.112, 0.093],
      [y + 0.263, 0.097, 0.078],
      [y + 0.347, 0.077, 0.057]
    ],
    pleats,
    false,
    hem
  );
  if (detail) {
    p.profile(
      ringDye(0x4b2423, 0x7a3027),
      [
        [y + skirt - 0.006, 0.113, 0.094],
        [y + skirt + 0.007, 0.113, 0.094]
      ],
      pleats,
      false,
      (pt, i, _r, a) => hem(pt, i, 0, a)
    );
  }
  // A flexible apron composed of curved lames. Width follows the hip
  // instead of projecting a row of flat rectangles across the knees.
  if (!seated) {
    for (const d of [-1, 1]) {
      const apron = (t, r) => {
        const a = d * (0.05 + t * 1.86),
          rad = 0.081 + r * 0.027;
        return [
          rad * Math.sin(a) - 0.006 * r,
          y + 0.334 - r * (0.107 + 0.013 * Math.sin(t * 3)) + d * 0.008 * r,
          rad * 0.86 * Math.cos(a) - r * 0.004
        ];
      };
      const rows = detail ? 4 : 2;
      for (let j = 0; j < rows; j++) {
        const h = j / rows,
          l = (j + 1) / rows;
        const band = (u) => Array.from({ length: 5 }, (_, i) => apron(d > 0 ? i / 4 : 1 - i / 4, u));
        // Open sided strips across the apron, real gaps at the side seams.
        const lower = band(l),
          upper = band(h);
        for (let i = 0; i < 4; i++) {
          const color = light ? (j % 2 ? 0x613c2d : 0x714b34) : j % 2 ? 0x3b4446 : BLACK;
          p.face(color, lower[i], lower[i + 1], upper[i + 1], upper[i]);
          if (detail && i % 2) {
            const [x, h, z] = lower[i];
            p.face(COPPER, [x - 0.004, h + 0.004, z + 0.002], [x + 0.004, h + 0.004, z + 0.002], [x, h + 0.011, z + 0.002]);
          }
        }
      }
    }
  }
  const chest = light ? [0x553124, 0x744931, 0x88563b, 0x4b3029] : [0x222b2e, 0x394549, 0x465253, 0x293138];
  p.profile(
    (_i, r) => chest[r],
    [
      [y + 0.313, 0.073, 0.064],
      [y + 0.384, 0.079, 0.061, 0.003],
      [y + 0.442, 0.094, 0.068, 0.009],
      [y + 0.474, 0.067, 0.048, 0.002]
    ],
    detail ? 10 : 6,
    false
  );
  if (detail) {
    // Horizontal lacing catches the light at grazing angles. The lower
    // edge follows a shallow arc following the chest and back.
    for (const d of [-1, 1])
      for (let j = 0; j < 5; j++) {
        const y0 = y + 0.357 + j * 0.021,
          z = d * (0.066 + j * 0.0032);
        const a = [-0.066, y0, z * 0.67],
          b = [-0.023, y0 - 0.006, z],
          e = [0.023, y0 - 0.006, z],
          f = [0.066, y0, z * 0.67];
        const pts = d > 0 ? [a, b, e, f] : [f, e, b, a];
        for (let i = 0; i < 3; i++) {
          const [x, h, v] = pts[i],
            [X, H, V] = pts[i + 1];
          p.face(light ? 0x92633e : j % 2 ? 0x67655b : 0x505959, pts[i], pts[i + 1], [X, H + 0.004, V], [x, h + 0.004, v]);
        }
      }
    for (const d of [-1, 1]) {
      p.limb(CORD, [d * 0.045, y + 0.346, 0.059], [d * 0.052, y + 0.448, 0.069], 0.004, 0.004, 4);
      p.limb(COPPER, [d * 0.041, y + 0.342, 0.059], [d * 0.05, y + 0.445, 0.069], 0.002, 0.002, 3);
    }
  }
  p.profile(
    ringDye(0x311e1a, HIDE, 0x2e1c19),
    [
      [y + 0.31, 0.081, 0.07],
      [y + 0.33, 0.084, 0.069],
      [y + 0.347, 0.079, 0.067]
    ],
    detail ? 8 : 6,
    false
  );
  p.profile(
    GOLD,
    [
      [y + 0.32, 0.025, 0.013, 0.063],
      [y + 0.339, 0.026, 0.014, 0.063]
    ],
    6,
    true
  );
  p.limb(CORD, [-0.067, y + 0.33, 0.043], [-0.097, y + 0.214, 0.088], 0.013, 0.005, 4, true);
  // Lapels run under the throat, above the coat and over the collar.
  p.profile(
    ringDye(RED, CORD),
    [
      [y + 0.444, 0.081, 0.069, 0.005],
      [y + 0.486, 0.046, 0.044, 0.012]
    ],
    8,
    false
  );
  p.limb(BONE, [-0.048, y + 0.479, 0.041], [0.018, y + 0.425, 0.079], 0.009, 0.005, 4);
  c.limb(DYE, [0.057, y + 0.472, 0.045], [-0.023, y + 0.413, 0.081], 0.014, 0.009, 4);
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
          ? [loose ? 0.045 : 0.066, y + (loose ? 0.448 : 0.336), loose ? 0.103 : 0.107]
          : [0.133, y + (braced ? 0.34 : 0.357), 0.111]
        : bow
          ? [-0.111, y + (loose ? 0.431 : 0.369), loose ? 0.212 : 0.145]
          : shield
            ? [-0.124, y + 0.332, 0.109]
            : [-0.077, y + 0.314, 0.073];
    const elbow = [d * (d > 0 ? 0.13 : 0.119), y + (loose ? 0.414 : d > 0 ? 0.344 : 0.325), loose && d > 0 ? -0.063 : -0.012];
    const mid = hand.map((v, k) => elbow[k] * 0.32 + v * 0.68),
      elbowEnd = [elbow[0], elbow[1] - 0.014, elbow[2]];
    c.limb(ringDye(DYE, FOLD), [d * 0.079, y + 0.451, 0.007], elbowEnd, 0.041, 0.034, detail ? 7 : 5, false);
    c.limb(ringDye(FOLD, DYE), elbow, mid, 0.04, 0.027, detail ? 7 : 4);
    p.limb(HIDE, elbow, hand, 0.031, 0.019, detail ? 7 : 4);
    if (detail)
      p.limb(
        COPPER,
        mid,
        hand.map((v, k) => v * 0.34 + mid[k] * 0.66),
        0.026,
        0.024,
        5
      );
    p.profile(
      ringDye(HIDE, SKIN, 0xce976d),
      [
        [hand[1] - 0.023, 0.013, 0.012, hand[2], hand[0]],
        [hand[1] - 0.004, 0.021, 0.02, hand[2], hand[0]],
        [hand[1] + 0.019, 0.016, 0.018, hand[2] + 0.003, hand[0]]
      ],
      detail ? 6 : 4
    );
    if (detail)
      p.limb(
        SKIN,
        [hand[0] - 0.014 * d, hand[1] + 0.011, hand[2] - 0.006],
        [hand[0] - 0.015 * d, hand[1] - 0.003, hand[2] + 0.018],
        0.008,
        0.007,
        5,
        true
      );
    // Curved shoulder scales overlap above a gathered sleeve.
    const n = detail ? 7 : 5;
    p.profile(
      ringDye(bow ? 0x52372b : BLACK, bow ? 0x825333 : IRON, bow ? 0x946540 : 0x526060),
      [
        [y + 0.401, 0.046, 0.059, 0, d * 0.106],
        [y + 0.438, 0.044, 0.062, 0.005, d * 0.099],
        [y + 0.466, 0.033, 0.041, 0.008, d * 0.084]
      ],
      n,
      true,
      ([x, h, z]) => [x, h - 0.24 * (Math.abs(x) - 0.1), z]
    );
    if (detail)
      for (let j = 0; j < 2; j++) {
        const h = y + 0.403 + j * 0.021;
        p.profile(
          j ? 0x635340 : COPPER,
          [
            [h, 0.048, 0.063, 0.002, d * 0.105],
            [h + 0.006, 0.047, 0.063, 0.002, d * 0.104]
          ],
          n,
          false,
          ([x, h, z]) => [x, h - 0.24 * (Math.abs(x) - 0.1), z]
        );
      }
  }
}

export function soldier(model, kind, detail, y = 0) {
  const light = kind === 'bow' || kind === 'bow-loose';
  tunic(model, light, y > 0, detail, y);
  sleeves(model, kind, detail, y);
  insignia(model, kind, y, detail);
}

export function boot(detail) {
  const b = sculpt(),
    p = b.plain,
    n = detail ? 8 : 6;
  // Curved toe, narrow heel and high instep. Project the sole analytically
  // in troops.add so every gait phase has an exact point of contact.
  const length = SOLE_DEPTH / Math.cos(Math.PI / n);
  p.profile(
    ringDye(0x1b1819, 0x462d23, 0x39251e, 0x241d1d),
    [
      [-HIP, 0.025, length, SOLE_OFFSET],
      [-HIP + 0.012, 0.027, length + 0.001, SOLE_OFFSET],
      [-HIP + 0.028, 0.026, 0.043, 0.019],
      [-HIP + 0.053, 0.022, 0.026, 0.002]
    ],
    n
  );
  const calf = [
    [-HIP + 0.04, 0.023, 0.024, 0.002],
    [-HIP + 0.072, 0.021, 0.024, 0],
    [-HIP + 0.112, 0.028, 0.031, -0.003],
    [-HIP + 0.147, 0.026, 0.03, 0.006]
  ];
  if (!detail) calf.splice(1, 1);
  p.profile(ringDye(0x342421, 0x41302b, 0x533931, 0x382927), calf, detail ? 7 : 5, false);
  p.profile(
    ringDye(0x343038, 0x554745, 0x413737),
    [
      [-HIP + 0.129, 0.028, 0.03, 0.004],
      [-HIP + 0.152, 0.033, 0.034, 0.009],
      [0.036, 0.043, 0.048, -0.003]
    ],
    detail ? 6 : 5,
    false
  );
  if (detail)
    for (let i = 0; i < 3; i++) {
      const h = -HIP + 0.086 + i * 0.017;
      p.profile(
        i === 2 ? 0x825539 : 0x352320,
        [
          [h, 0.029, 0.032],
          [h + 0.007, 0.03, 0.033]
        ],
        7,
        false,
        ([x, h, z]) => [x, h + 0.25 * x, z]
      );
    }
  return b.finish();
}
