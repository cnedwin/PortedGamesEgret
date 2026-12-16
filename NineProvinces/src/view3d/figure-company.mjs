// Anatomical proportions in local space, +z forward. The hip, knee, nape
// and seat are shared by the sculpt and the motion rig in troops.
import { sculpt } from './figure-sculpt.mjs';
import { insignia } from './figure-insignia.mjs';

const INK = 0x20252a,
  BRASS = 0x775037,
  GOLD = 0x917149,
  HIDE = 0x412724,
  CORD = 0x532926;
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
const STEEL = [0x1c2831, 0x303a40, 0x565856],
  LEATHER = [0x352624, 0x5b382b, 0x86583d];

function tunic({ plain: p, coat: c }, light, seated, detail, y) {
  const dye = light ? LEATHER : STEEL;
  // The skirt falls behind the knee, with a raised front split. Its
  // varying hem and pleat depths break the outline from every direction.
  const hem = ([x, h, z], i, r, a) => {
    const t = (2 - r) * 0.5,
      fold = (Math.sin(a * 5 + 0.7) * 0.009 + 0.004 * Math.cos(2 * a)) * t;
    return [
      x + fold * Math.sin(a) - t * 0.009,
      h + t * (0.009 * Math.sin(a) + 0.028 * Math.cos(a) + 0.013 * Math.cos(3 * a) + fold * 0.62),
      z + fold * Math.cos(a) - t * 0.021
    ];
  };
  const skirt = seated ? 0.275 : 0.205;
  c.profile(
    (i, r) => (r === 2 ? FOLD : i % 3 === 1 ? 0x938583 : DYE),
    [
      [y + skirt, 0.112, 0.092],
      [y + 0.303, 0.089, 0.075],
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
        [y + skirt - 0.007, 0.113, 0.093],
        [y + skirt + 0.002, 0.113, 0.093]
      ],
      14,
      false,
      (pt, i, _r, a) => hem(pt, i, 0, a)
    );
  if (!seated) {
    for (const d of [-1, 1]) {
      const panel = (u, v, out) => {
        const t = d > 0 ? u : 1 - u;
        const a = d * (0.014 + 0.105 * v + t * 2.12),
          radius = 0.072 + 0.039 * Math.sqrt(v) + out;
        return [
          radius * Math.sin(a) - 0.003 * v,
          y + 0.343 - v * (0.104 + 0.019 * Math.sin(t * 3.1) + 0.004 * Math.cos(t * 9.3)) + d * 0.008 * v,
          radius * 0.92 * Math.cos(a) + 0.003 * v
        ];
      };
      plates(p, panel, detail ? 4 : 2, detail ? 5 : 4, dye);
    }
  }
  // Keep the small-screen chest on the same riveted texture as the separate rows.
  p.paint('plates');
  p.profile(
    shade(dye[0], dye[1], dye[1], INK),
    [
      [y + 0.337, 0.067, 0.052],
      [y + 0.402, 0.068, 0.051, 0.002],
      [y + 0.462, 0.084, 0.056, 0.005],
      [y + 0.48, 0.057, 0.034]
    ],
    detail ? 9 : 6,
    false
  );
  p.paint('hide');
  if (detail) {
    plates(
      p,
      (u, v, out) => {
        const a = (u - 0.5) * 2.42;
        return [
          Math.sin(a) * (0.083 - 0.018 * v + out),
          y + 0.469 - 0.115 * v - 0.012 * (1 - v) * Math.cos(a),
          Math.cos(a) * (0.062 - 0.012 * v + out) + 0.006
        ];
      },
      5,
      7,
      dye
    );
    for (const d of [-1, 1]) {
      // Narrow, flattened bindings follow the ribs into the waist wrap.
      const seam = (w) => [
        [d * (0.039 + w), y + 0.354, 0.048 - 0.47 * w],
        [d * (0.048 + w), y + 0.428, 0.057 - 0.66 * w],
        [d * (0.056 + w), y + 0.469, 0.052 - 0.75 * w]
      ];
      p.loft(shade(HIDE, 0x5c3929), [seam(0.006 * d), seam(-0.004 * d)], false, true);
    }
  }
  p.profile(
    shade(HIDE, 0x582c20, 0x261818),
    [
      [y + 0.331, 0.089, 0.083],
      [y + 0.347, 0.084, 0.078],
      [y + 0.363, 0.078, 0.067]
    ],
    8,
    false,
    ([x, h, z]) => [x, h - 0.07 * x, z]
  );
  p.profile(
    shade(BRASS, GOLD),
    [
      [y + 0.338, 0.016, 0.008, 0.073],
      [y + 0.355, 0.018, 0.009, 0.073]
    ],
    5
  );
  c.face(FOLD, [-0.095, y + 0.209, 0.06], [-0.072, y + 0.257, 0.083], [-0.059, y + 0.342, 0.053], [-0.071, y + 0.349, 0.045]);
  p.profile(
    shade(0x301b1b, CORD),
    [
      [y + 0.452, 0.07, 0.057, 0.003],
      [y + 0.515, 0.035, 0.036, 0.009]
    ],
    8,
    false,
    ([x, h, z]) => [x, h - Math.max(0, z) * 0.23, z]
  );
  // Two tucked lapels. The inner fold disappears beneath the dyed cloth.
  const inner = (w) => [
    [-0.029 + w, y + 0.506, 0.026 + 0.6 * w],
    [-0.022 + w, y + 0.484, 0.049 + 0.42 * w],
    [0.003 + w, y + 0.463, 0.064]
  ];
  p.loft(shade(0x402820, 0x8c6445, 0x583729), [inner(-0.009), inner(0), inner(0.009)], false, true);
  const outer = (w) => [
    [0.03 + w, y + 0.506, 0.029 - 0.6 * w],
    [0.022 + w, y + 0.483, 0.05 - 0.42 * w],
    [0.004 + w, y + 0.464, 0.071],
    [-0.026 + w, y + 0.43, 0.054 + 0.4 * w]
  ];
  c.loft(shade(FOLD, DYE, 0x574342), [outer(-0.012), outer(0), outer(0.012)], false, true);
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
          ? [loose ? 0.045 : 0.046, y + (loose ? 0.448 : 0.353), loose ? 0.103 : 0.116]
          : [0.12, y + (braced ? 0.34 : 0.373), 0.104]
        : bow
          ? [-0.111, y + (loose ? 0.431 : 0.369), loose ? 0.212 : 0.145]
          : shield
            ? [-0.124, y + 0.332, 0.109]
            : [-0.088, y + 0.282, 0.048];
    const acrossChest = bow && !loose && d > 0;
    const elbow = [
      d * (acrossChest ? 0.124 : d > 0 ? 0.115 : 0.107),
      y + (loose ? 0.424 : bow && d < 0 ? 0.384 : d > 0 ? 0.372 : 0.364),
      acrossChest ? 0.028 : loose && d > 0 ? -0.055 : bow && d < 0 ? (loose ? 0.109 : 0.05) : -0.007
    ];
    const mid = hand.map((v, k) => elbow[k] * 0.42 + v * 0.58);
    // Sweep the entire sleeve around a single elbow ring. Two separate
    // cylinders would leave a slit on the outside of a bent arm.
    const n = detail ? 5 : 4;
    const dx = hand[0] - elbow[0],
      dz = hand[2] - elbow[2];
    const yaw = Math.atan2(dx, dz);
    const ring = ([x, h, z], radius, pitch, turn = yaw) =>
      Array.from({ length: n }, (_, i) => {
        const angle = (i * 2 * Math.PI) / n;
        const r = radius * Math.cos(angle);
        const u = radius * Math.sin(angle),
          v = r * Math.sin(pitch);
        return [x + u * Math.cos(turn) + v * Math.sin(turn), h + r * Math.cos(pitch), z + v * Math.cos(turn) - u * Math.sin(turn)];
      });
    const axis = Math.atan2(elbow[1] - hand[1], Math.hypot(dx, dz));
    const upper = ring([d * 0.071, y + 0.459, 0.004], 0.031, Math.PI / 2, 0);
    const joint = ring(elbow, 0.035, Math.PI / 4 + axis / 2, yaw / 2);
    const cuff = ring(mid, 0.022, axis);
    if (detail) {
      const fold = ring(
        hand.map((v, k) => v * 0.27 + elbow[k] * 0.73),
        0.03,
        axis
      );
      c.loft(shade(FOLD, 0xb3a198, DYE, FOLD), [upper, joint, fold, cuff]);
    } else c.loft(shade(FOLD, DYE, FOLD), [upper, joint, cuff]);
    const wrist = ring(hand, 0.013, axis);
    if (detail) {
      const hem = ring(
        hand.map((v, k) => v * 0.2 + mid[k] * 0.8),
        0.021,
        axis
      );
      p.loft(shade(BRASS, 0x613923), [cuff, hem]);
      p.loft(shade(HIDE, 0x281d18), [hem, wrist]);
    } else p.loft(HIDE, [cuff, wrist]);
    p.profile(
      shade(0x492822, 0x99603f, 0xb47753),
      [
        [hand[1] - 0.017, 0.012, 0.014, hand[2], hand[0]],
        [hand[1] - 0.002, 0.017, 0.018, hand[2], hand[0]],
        [hand[1] + 0.015, 0.013, 0.015, hand[2] + 0.003, hand[0]]
      ],
      detail ? 5 : 4
    );
    if (detail) {
      p.limb(
        0x99603f,
        [hand[0] - 0.012 * d, hand[1] + 0.009, hand[2] - 0.006],
        [hand[0] - 0.013 * d, hand[1] - 0.001, hand[2] + 0.014],
        0.007,
        0.006,
        5,
        true
      );
      for (let i = -1; i <= 1; i++) {
        const [x, h, z] = hand,
          v = h + 0.007 * i;
        p.limb(
          i === -1 ? 0x74402d : 0xa46743,
          [x + 0.013 * d, v + 0.001, z + 0.01],
          [x - 0.009 * d, v - 0.001, z + 0.017],
          0.004,
          0.0035,
          4,
          false
        );
      }
    }
    // A curved mantle over the deltoid, then overlapping open rows down
    // the sleeve. The left side follows the elbow forward independently.
    const dye = bow ? LEATHER : STEEL;
    const reach = acrossChest ? 0 : (elbow[2] + 0.01) * 0.6 + (shield && d < 0 ? 0.016 : 0);
    const drop = shield && d < 0 ? -0.008 : d * 0.003;
    const segments = detail ? 7 : 4;
    const arc = (t, out) =>
      Array.from({ length: segments + 1 }, (_, k) => {
        const a = d * (k / segments - 0.5) * 4.55;
        const x = 0.055 + 0.046 * Math.sqrt(t) + (0.024 + 0.011 * t + out) * Math.cos(a);
        return [
          d * x,
          y + 0.489 - 0.078 * t - 0.365 * (x - 0.069) + drop,
          0.004 + reach * t - (0.034 + 0.009 * Math.sqrt(t) + out) * Math.sin(a)
        ];
      });
    const rows = detail ? 4 : 2;
    const crest = arc(0, 0.003);
    const pin = [d * 0.04, y + 0.502 + drop, 0.004];
    for (let i = 0; i < segments; i++) p.face(dye[1], pin, crest[i], crest[i + 1]);
    if (detail) {
      // Return the hem under the sleeve to give the silhouette thickness.
      const hem = arc(1, 0.006);
      const lining = arc(1, -0.009).map(([x, h, z]) => [x, h + 0.002, z]);
      p.loft(HIDE, [lining, hem], false, true);
    }
    p.paint('plates');
    for (let row = 0; row < rows; row++) {
      const bottom = arc((row + 1) / rows, 0.006);
      const top = row === 0 ? crest : arc((row - 0.14) / rows, 0.001);
      p.loft(shade(row === rows - 1 ? BRASS : dye[2], dye[0]), [bottom, top], false, true);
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
      [KNEE - HIP + 0.013, 0.032, 0.033],
      ...(detail ? [[-0.073, 0.031, 0.033]] : []),
      [0.024, 0.032, 0.035]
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
      [-KNEE, 0.023, length, SOLE_OFFSET],
      [-KNEE + 0.009, 0.024, length, SOLE_OFFSET],
      [-KNEE + 0.023, 0.022, 0.041, 0.018],
      [-KNEE + 0.044, 0.019, 0.021, 0.002]
    ],
    n
  );
  const calf = [
    [-KNEE + 0.034, 0.022, 0.023, 0.002],
    [-KNEE + 0.058, 0.019, 0.021, 0],
    [-KNEE + 0.108, 0.026, 0.028, -0.004],
    [-KNEE + 0.147, 0.025, 0.028, 0.001],
    [0.012, 0.028, 0.03, 0.003]
  ];
  if (!detail) calf.splice(1, 1);
  p.profile(shade(0x2c2020, 0x45312a, 0x372525, 0x51372b, 0x281f21), calf, detail ? 7 : 5, false);
  if (detail)
    for (let i = 0; i < 2; i++) {
      const h = -KNEE + 0.094 + i * 0.029;
      p.profile(
        i ? 0x68472f : 0x211a19,
        [
          [h, 0.028, 0.031, -0.003],
          [h + 0.008, 0.028, 0.031, -0.003]
        ],
        6,
        false,
        ([x, h, z]) => [x, h + (i ? 0.29 : -0.22) * x, z]
      );
    }
  return b.finish();
}
