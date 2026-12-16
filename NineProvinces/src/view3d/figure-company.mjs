// Original Han-inspired miniatures. Local +z faces forward. The standing
// height is .62, with a common hip anchor so every outfit can use one stride.
import { sculpt } from './figure-sculpt.mjs';

const INK = 0x20222b,
  STEEL = 0x394454,
  EDGE = 0x88969c,
  GOLD = 0xe4af54,
  BRASS = 0xa27035;
const SKIN = 0xe0a276,
  HAIR = 0x281d20,
  RED = 0xb12e22,
  IVORY = 0xf4e5c0,
  HIDE = 0x663c2c;
const DYE = 0xffffff,
  FOLD = 0xb5abc0;
export const HIP = 0.215;
export const SADDLE = 0.245;
export const ELEPHANT_SEAT = 0.44;

function head({ plain: p, coat: c }, light, detail, y) {
  // The flat brow and nose are visible even from a steep play camera.
  p.profile(
    SKIN,
    detail
      ? [
          [y + 0.414, 0.051, 0.051, 0.044],
          [y + 0.46, 0.07, 0.065, 0.043],
          [y + 0.537, 0.074, 0.069, 0.038]
        ]
      : [
          [y + 0.414, 0.061, 0.065, 0.042],
          [y + 0.537, 0.074, 0.069, 0.038]
        ],
    6,
    false
  );
  // A dark nape in rear view separates a turning head from the collar.
  const nape = light ? HAIR : STEEL;
  p.face(nape, [0.062, y + 0.448, -0.055], [-0.062, y + 0.448, -0.055], [-0.066, y + 0.534, -0.066], [0.066, y + 0.534, -0.066]);
  if (detail)
    p.face(light ? HIDE : BRASS, [0.062, y + 0.456, -0.058], [-0.062, y + 0.456, -0.058], [-0.063, y + 0.463, -0.059], [0.063, y + 0.463, -0.059]);
  for (const d of [-1, 1]) {
    const guard = [
      [d * 0.062, y + 0.448, -0.055],
      [d * 0.064, y + 0.444, 0.046],
      [d * 0.072, y + 0.529, 0.049],
      [d * 0.066, y + 0.534, -0.066]
    ];
    p.face(nape, ...(d === 1 ? guard.reverse() : guard));
    const eye = [
      [d * 0.009, y + 0.473, 0.105],
      [d * 0.035, y + 0.476, 0.104],
      [d * 0.041, y + 0.491, 0.103],
      [d * 0.011, y + 0.489, 0.105]
    ];
    p.face(HAIR, ...(d === 1 ? eye : eye.reverse()));
    if (detail) {
      const brow = [
        [d * 0.005, y + 0.491, 0.105],
        [d * 0.041, y + 0.501, 0.103],
        [d * 0.046, y + 0.512, 0.101],
        [d * 0.006, y + 0.503, 0.105]
      ];
      p.face(HAIR, ...(d === 1 ? brow : brow.reverse()));
      const cheek = [
        [d * 0.05, y + 0.438, 0.082],
        [d * 0.074, y + 0.451, 0.067],
        [d * 0.078, y + 0.533, 0.081],
        [d * 0.052, y + 0.526, 0.098]
      ];
      p.face(light ? HAIR : STEEL, ...(d === 1 ? cheek : cheek.reverse()));
    }
  }
  if (detail) {
    p.face(0xc07654, [-0.012, y + 0.461, 0.105], [0.012, y + 0.461, 0.105], [0, y + 0.486, 0.115]);
    p.face(HAIR, [-0.021, y + 0.441, 0.098], [0.021, y + 0.441, 0.098], [0.01, y + 0.448, 0.099], [-0.012, y + 0.448, 0.099]);
  }
  if (!detail) {
    p.profile(
      light ? HAIR : STEEL,
      [
        [y + 0.511, 0.093, 0.099, 0.015],
        [y + 0.593, 0.055, 0.059]
      ],
      6
    );
    c.profile(
      DYE,
      [
        [y + 0.513, 0.098, 0.109, 0.014],
        [y + 0.544, 0.087, 0.097, 0.01]
      ],
      6,
      false
    );
    if (light) p.limb(HAIR, [0, y + 0.582, -0.01], [0, y + 0.631, -0.026], 0.034, 0.035, 4, true);
    else c.limb(DYE, [0, y + 0.579, 0], [0.01, y + 0.65, -0.093], 0.034, 0.014, 4, true);
  } else if (light) {
    p.profile(
      HAIR,
      [
        [y + 0.514, 0.078, 0.08, 0.014],
        [y + 0.58, 0.064, 0.067, 0.001],
        [y + 0.59, 0.03, 0.035, -0.006]
      ],
      6
    );
    c.profile(
      DYE,
      [
        [y + 0.514, 0.084, 0.085, 0.013],
        [y + 0.548, 0.08, 0.082, 0.011]
      ],
      6,
      false
    );
    p.profile(
      HAIR,
      [
        [y + 0.576, 0.03, 0.027, -0.019],
        [y + 0.626, 0.038, 0.037, -0.026]
      ],
      5
    );
    p.limb(GOLD, [-0.053, y + 0.6, -0.021], [0.053, y + 0.6, -0.021], 0.007, 0.008, 3, true);
    c.limb(DYE, [0, y + 0.541, -0.062], [0.049, y + 0.482, -0.151], 0.019, 0.011, 3);
  } else {
    p.profile(
      [STEEL, 0x4e5864, STEEL, 0x29333d],
      [
        [y + 0.518, 0.087, 0.094, 0.015],
        [y + 0.574, 0.077, 0.08, 0.01],
        [y + 0.606, 0.032, 0.033]
      ],
      8
    );
    p.profile(
      GOLD,
      [
        [y + 0.514, 0.093, 0.102, 0.017],
        [y + 0.529, 0.09, 0.099, 0.017]
      ],
      6,
      false
    );
    p.profile(
      BRASS,
      [
        [y + 0.598, 0.028, 0.028],
        [y + 0.625, 0.019, 0.019]
      ],
      5
    );
    c.limb(DYE, [0, y + 0.616, 0], [0, y + 0.657, -0.066], 0.021, 0.029, 4);
    c.limb(DYE, [0, y + 0.657, -0.066], [0.014, y + 0.618, -0.133], 0.029, 0.003, 4);
    p.limb(BRASS, [0, y + 0.532, 0.098], [0, y + 0.604, 0.026], 0.01, 0.008, 3);
    p.face(GOLD, [-0.02, y + 0.53, 0.108], [0, y + 0.508, 0.11], [0.02, y + 0.53, 0.108], [0, y + 0.551, 0.1]);
  }
}

function jerkin({ plain: p, coat: c }, light, seated, detail, y) {
  c.profile(
    [DYE, FOLD, DYE, 0xd0c8d8],
    [
      [y + 0.161, 0.131, 0.099],
      [y + 0.301, 0.086, 0.066]
    ],
    6
  );
  p.profile(
    light ? HIDE : STEEL,
    detail
      ? [
          [y + 0.284, 0.09, 0.076],
          [y + 0.394, 0.117, 0.084],
          [y + 0.424, 0.073, 0.06]
        ]
      : [
          [y + 0.284, 0.09, 0.076],
          [y + 0.424, 0.114, 0.084]
        ],
    6,
    false
  );
  p.profile(
    INK,
    [
      [y + 0.267, 0.103, 0.078],
      [y + 0.304, 0.101, 0.079]
    ],
    6,
    false
  );
  p.face(GOLD, [-0.027, y + 0.27, 0.072], [0.027, y + 0.27, 0.072], [0.027, y + 0.302, 0.072], [-0.027, y + 0.302, 0.072]);
  if (!seated) {
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.055;
      p.face(
        i === 0 ? STEEL : INK,
        [x - 0.026, y + 0.186, 0.088],
        [x + 0.026, y + 0.186, 0.088],
        [x + 0.021, y + 0.275, 0.075],
        [x - 0.021, y + 0.275, 0.075]
      );
      if (detail)
        p.face(BRASS, [x - 0.026, y + 0.194, 0.091], [x + 0.026, y + 0.194, 0.091], [x + 0.025, y + 0.201, 0.091], [x - 0.025, y + 0.201, 0.091]);
    }
  }
  if (detail) {
    for (const d of [-1, 1]) {
      for (let row = 0; row < 3; row++) {
        const z = d * (0.07 + row * 0.003),
          h = y + 0.315 + row * 0.025;
        const points = [
          [-0.054, h, z],
          [0.054, h, z],
          [0.054, h + 0.006, z],
          [-0.054, h + 0.006, z]
        ];
        p.face(light ? 0xb47a49 : EDGE, ...(d === 1 ? points : points.reverse()));
      }
    }
    for (const x of [-0.038, 0, 0.038]) p.limb(BRASS, [x, y + 0.303, 0.072], [x, y + 0.393, 0.077], 0.004, 0.004, 3);
  }
  // Crossed lapels, a broad dyed collar, and silk knots at the waist.
  c.profile(
    DYE,
    [
      [y + 0.404, 0.092, 0.079],
      [y + 0.449, 0.061, 0.063]
    ],
    6,
    false
  );
  p.limb(IVORY, [-0.056, y + 0.431, 0.055], [0.019, y + 0.373, 0.081], 0.011, 0.01, 3);
  c.limb(DYE, [0.066, y + 0.43, 0.046], [-0.026, y + 0.357, 0.083], 0.018, 0.01, 3);
  if (detail) c.limb(DYE, [-0.077, y + 0.291, -0.038], [-0.122, y + 0.233, -0.14], 0.018, 0.008, 3);
}

function arms({ plain: p, coat: c }, kind, detail, y) {
  const bow = kind === 'bow' || kind === 'bow-loose',
    loose = kind === 'bow-loose',
    shield = kind === 'sword',
    braced = kind === 'spear-braced';
  for (const d of [-1, 1]) {
    const hand =
      d > 0
        ? bow
          ? [loose ? 0.045 : 0.068, y + (loose ? 0.448 : 0.336), loose ? 0.103 : 0.107]
          : [0.133, y + (braced ? 0.34 : 0.357), 0.106]
        : bow
          ? [-0.111, y + (loose ? 0.431 : 0.369), loose ? 0.212 : 0.145]
          : shield
            ? [-0.124, y + 0.332, 0.109]
            : [-0.092, y + 0.298, 0.058];
    const elbow = [d * 0.139, y + (loose ? 0.388 : 0.296), loose && d > 0 ? -0.024 : 0.033];
    c.limb(DYE, [d * 0.082, y + 0.39, 0], elbow, 0.052, 0.04, 4, detail);
    p.limb(HIDE, elbow, hand, 0.037, 0.022, detail ? 4 : 3);
    if (detail) p.limb(SKIN, hand, [hand[0], hand[1] + 0.011, hand[2] + 0.023], 0.029, 0.026, 4, true);
    const x = d * 0.11;
    if (detail)
      p.profile(
        bow ? HIDE : STEEL,
        [
          [y + 0.355, 0.06, 0.083, 0, x],
          [y + 0.426, 0.045, 0.064, 0, d * 0.095]
        ],
        4
      );
    if (detail)
      p.profile(
        bow ? BRASS : EDGE,
        [
          [y + 0.363, 0.061, 0.084, 0, x],
          [y + 0.377, 0.061, 0.084, 0, x]
        ],
        4,
        false
      );
  }
}

function insignia({ plain: p, coat: c }, kind, y, detail) {
  // Each class has its own silhouette, including above the shoulder line.
  const braced = kind === 'spear-braced',
    mounted = y > 0;
  if (kind === 'bow' || kind === 'bow-loose') {
    const loose = kind === 'bow-loose',
      h = y + (loose ? 0.431 : 0.369),
      z = loose ? 0.212 : 0.145;
    for (const s of [-1, 1]) {
      const elbow = [-0.108 + s * 0.041, h + s * 0.146, z - 0.022],
        end = [-0.108 + s * 0.075, h + s * 0.234, z - 0.104];
      p.limb(BRASS, [-0.108, h, z], elbow, 0.013, 0.013, 4);
      p.limb(HIDE, elbow, end, 0.013, 0.007, 4);
      if (detail) p.limb(IVORY, end, [loose ? 0.045 : -0.108, h, loose ? 0.104 : z - 0.104], 0.003, 0.003, 3);
    }
    p.limb(HIDE, [0.022, y + 0.251, -0.081], [0.117, y + 0.485, -0.098], 0.044, 0.051, 5, true);
    if (detail) p.limb(GOLD, [0.111, y + 0.461, -0.096], [0.119, y + 0.481, -0.098], 0.052, 0.053, 5);
    for (const d of [-1, 1]) p.limb(IVORY, [0.111 + d * 0.021, y + 0.476, -0.097], [0.148 + d * 0.021, y + 0.549, -0.1], 0.011, 0.015, 3, true);
  } else if (kind === 'sword') {
    const outer = [
      [-0.23, 0.19],
      [-0.111, 0.145],
      [-0.01, 0.19],
      [-0.012, 0.421],
      [-0.113, 0.488],
      [-0.228, 0.42]
    ];
    const panel = (scale, z) => outer.map(([x, h]) => [-0.12 + (x + 0.12) * scale, y + 0.315 + (h - 0.315) * scale, z + (x + 0.12) * 0.16]);
    const rim = panel(1, 0.15),
      back = panel(1, 0.118);
    p.face(HIDE, ...back.slice().reverse());
    p.band(INK, back, rim);
    p.face(GOLD, ...rim);
    c.face(DYE, ...panel(0.9, 0.155));
    p.face(INK, ...panel(0.69, 0.16));
    const centre = [-0.12, y + 0.316, 0.207];
    const diamond = panel(0.43, 0.166);
    for (let i = 0; i < 6; i++) p.face(i % 2 ? GOLD : BRASS, diamond[i], diamond[(i + 1) % 6], centre);
    p.limb(0xc5d5d4, [0.133, y + 0.349, 0.123], [0.171, y + 0.562, 0.233], 0.017, 0.009, 4, true);
    p.limb(GOLD, [0.089, y + 0.38, 0.139], [0.181, y + 0.366, 0.132], 0.01, 0.01, 4, true);
  } else {
    const angle = braced ? 1.43 : mounted ? 0.76 : 0.19,
      rise = Math.cos(angle),
      reach = Math.sin(angle);
    const point = (t) => [0.134 + t * 0.071, y + (braced ? 0.344 : 0.361) + t * rise, 0.109 + t * reach];
    p.limb(HIDE, point(-0.34), point(0.515), 0.014, 0.01, 4, true);
    p.limb(0xd5d9c6, point(0.483), point(0.605), 0.024, 0.001, 4);
    p.limb(RED, point(0.435), point(0.487), 0.029, 0.021, 4, true);
    if (kind === 'halberd') p.limb(EDGE, point(0.465), [0.244, y + 0.862, 0.232], 0.033, 0.004, 4, true);
    if (detail) p.limb(RED, point(0.46), [0.168, y + 0.359 + 0.33 * rise, 0.064 + 0.44 * reach], 0.017, 0.002, 3);
  }
}

export function soldier(model, kind, detail, y = 0) {
  const light = kind === 'bow' || kind === 'bow-loose';
  jerkin(model, light, y > 0, detail, y);
  head(model, light, detail, y);
  arms(model, kind, detail, y);
  insignia(model, kind, y, detail);
}

export function boot(detail) {
  const b = sculpt(),
    p = b.plain;
  if (!detail) {
    p.profile(
      INK,
      [
        [-HIP, 0.048, 0.063, 0.018],
        [0.016, 0.049, 0.05]
      ],
      4
    );
    return b.finish();
  }
  p.profile(
    0x42353a,
    [
      [-HIP + 0.062, 0.039, 0.043],
      [-0.06, 0.046, 0.048],
      [0.015, 0.045, 0.041]
    ],
    4,
    false
  );
  p.profile(
    INK,
    [
      [-HIP, 0.047, 0.074, 0.021],
      [-HIP + 0.044, 0.046, 0.067, 0.018],
      [-0.102, 0.042, 0.043]
    ],
    4
  );
  p.profile(
    BRASS,
    [
      [-0.127, 0.043, 0.047],
      [-0.114, 0.044, 0.046]
    ],
    4,
    false
  );
  return b.finish();
}

// Only a commander's mantle and headdress are added to the common body.
// This preserves the pose, class outfit, and mount of every leader.
export function commandDress(style, detail) {
  const b = sculpt(),
    p = b.plain;
  const green = style === 'guanyu',
    elder = style === 'huangzhong';
  const brocade = green ? 0x115249 : elder ? 0x872821 : 0x853022;
  const hair = elder ? 0xdad1b7 : HAIR;
  const face = green ? 0xb7674b : 0xce8d62;
  p.face(face, [-0.038, 0.441, 0.106], [0.038, 0.441, 0.106], [0.041, 0.517, 0.106], [-0.041, 0.517, 0.106]);
  for (const d of [-1, 1]) {
    const eye = [
      [d * 0.008, 0.471, 0.109],
      [d * 0.035, 0.475, 0.109],
      [d * 0.037, 0.486, 0.109],
      [d * 0.01, 0.486, 0.109]
    ];
    p.face(INK, ...(d === 1 ? eye : eye.reverse()));
    p.limb(hair, [d * 0.005, 0.493, 0.112], [d * 0.051, 0.506, 0.111], 0.007, 0.01, 4);
  }
  const mantle = (x, h, t) => [x * (0.131 + t * 0.023), h, -0.081 - t * 0.146 - (1 - Math.abs(x)) * 0.061];
  for (let i = -2; i < 2; i++) {
    const l = i / 2,
      r = (i + 1) / 2;
    const high = (x) => mantle(x, 0.443 - Math.abs(x) * 0.021, 0);
    const mid = (x) => mantle(x, 0.185 + Math.abs(x) * 0.028, 0.91);
    const low = (x) => mantle(x, 0.153 + Math.abs(x) * 0.027, 1);
    p.cloth(i % 2 ? brocade : 0x501e24, high(l), high(r), mid(r), mid(l));
    p.cloth(i % 2 ? GOLD : BRASS, mid(l), mid(r), low(r), low(l));
  }
  for (const d of [-1, 1]) {
    p.profile(
      BRASS,
      [
        [0.36, 0.074, 0.097, 0, d * 0.115],
        [0.42, 0.066, 0.094, 0, d * 0.11]
      ],
      5
    );
    p.profile(
      GOLD,
      [
        [0.404, 0.073, 0.098, 0, d * 0.11],
        [0.446, 0.05, 0.069, 0, d * 0.091]
      ],
      5
    );
    if (detail) {
      p.limb(brocade, [d * 0.099, 0.401, 0.083], [d * 0.102, 0.306, 0.079], 0.023, 0.014, 4);
      p.limb(GOLD, [d * 0.095, 0.414, 0.074], [d * 0.1, 0.406, 0.101], 0.018, 0.015, 5, true);
    }
    p.limb(hair, [d * 0.016, 0.453, 0.112], [d * 0.046, 0.427, 0.119], 0.014, 0.01, 4, true);
  }
  p.profile(
    hair,
    [
      [green ? 0.238 : 0.338, 0.011, 0.018, 0.153],
      [0.392, 0.045, 0.037, 0.121],
      [0.44, 0.051, 0.022, 0.091]
    ],
    6
  );
  if (detail) for (const d of [-1, 1]) p.limb(hair, [d * 0.037, 0.43, 0.116], [d * 0.02, green ? 0.302 : 0.349, 0.149], 0.018, 0.004, 3);
  p.profile(
    green ? brocade : 0x9d642e,
    [
      [0.514, 0.099, 0.113, 0.012],
      [0.596, 0.096, 0.105, 0.005],
      [0.65, 0.069, 0.069]
    ],
    8
  );
  p.profile(
    GOLD,
    [
      [0.523, 0.101, 0.116, 0.016],
      [0.541, 0.101, 0.111, 0.016]
    ],
    8,
    false
  );
  p.face(GOLD, [-0.027, 0.552, 0.123], [0, 0.51, 0.134], [0.027, 0.552, 0.123], [0, 0.591, 0.114]);
  if (green) {
    p.profile(
      brocade,
      [
        [0.589, 0.097, 0.11],
        [0.651, 0.074, 0.086, -0.018],
        [0.663, 0.042, 0.067, -0.028]
      ],
      6
    );
    p.limb(brocade, [0, 0.649, -0.055], [-0.112, 0.495, -0.25], 0.049, 0.011, 4);
  } else {
    p.profile(
      GOLD,
      [
        [0.629, 0.046, 0.042],
        [0.704, 0.026, 0.026]
      ],
      6
    );
    for (const d of [-1, 1]) {
      p.limb(elder ? IVORY : RED, [0, 0.681, 0], [d * 0.065, 0.777, -0.084], 0.028, 0.04, 5);
      p.limb(elder ? IVORY : RED, [d * 0.065, 0.777, -0.084], [d * 0.088, 0.701, -0.222], 0.04, 0.003, 5);
    }
  }
  return b.finish();
}
