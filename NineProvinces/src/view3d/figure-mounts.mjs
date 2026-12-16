import { sculpt } from './figure-sculpt.mjs';
import { soldier, SADDLE, ELEPHANT_SEAT } from './figure-company.mjs';

const BLACK = 0x291f22,
  DARK = 0x482820,
  HIDE = 0x8b4a2c,
  GOLD = 0xe1ac52,
  CREAM = 0xeee2bf,
  SLATE = 0x44505a;
const GRAY = 0x878582,
  WHITE = 0xffffff;
export const MOUNT_HIP = 0.335;
export const MOUNT_SPAN = 0.188;
export const MOUNT_WIDTH = 0.073;

function horse({ plain: p, coat: c }, kind, detail) {
  const pale = kind === 'whitehorse',
    heavy = kind === 'heavyhorse';
  const color = pale ? 0xe1ded0 : heavy ? 0x49342c : kind === 'horsebow' ? 0xb57440 : HIDE;
  const mane = pale ? 0xb4ae9e : BLACK;
  // Haunches, deep rib cage, arched neck, sloping forehead and muzzle.
  p.profile(
    color,
    [
      [0.259, 0.081, 0.203],
      [0.344, 0.119, 0.311],
      [0.447, 0.102, 0.297],
      [0.49, 0.069, 0.195]
    ],
    8
  );
  p.profile(
    color,
    [
      [0.355, 0.11, 0.112, 0.18],
      [0.476, 0.093, 0.108, 0.226],
      [0.632, 0.06, 0.069, 0.312]
    ],
    6
  );
  p.profile(
    color,
    [
      [0.497, 0.045, 0.049, 0.454],
      [0.568, 0.066, 0.086, 0.39],
      [0.648, 0.064, 0.073, 0.337]
    ],
    6
  );
  p.profile(
    pale ? GRAY : DARK,
    [
      [0.479, 0.042, 0.044, 0.458],
      [0.53, 0.056, 0.055, 0.439]
    ],
    6
  );
  p.limb(mane, [0, 0.437, 0.109], [0, 0.642, 0.284], 0.061, 0.045, 5, true);
  p.limb(mane, [0, 0.432, -0.234], [0, 0.327, -0.333], 0.041, 0.031, 4);
  p.limb(mane, [0, 0.327, -0.333], [0.026, 0.12, -0.397], 0.031, 0.046, 5, true);
  for (const d of [-1, 1]) {
    p.limb(color, [d * 0.041, 0.616, 0.323], [d * 0.055, 0.708, 0.34], 0.025, 0.005, 4);
    p.limb(BLACK, [d * 0.051, 0.601, 0.392], [d * 0.066, 0.599, 0.394], 0.018, 0.012, 4, true);
    p.limb(GOLD, [d * 0.055, 0.637, 0.313], [d * 0.061, 0.522, 0.455], 0.009, 0.012, 3);
    if (detail) {
      p.limb(DARK, [d * 0.058, 0.541, 0.419], [d * 0.096, 0.565, 0.067], 0.007, 0.006, 3);
      p.limb(GOLD, [d * 0.055, 0.553, 0.424], [d * 0.073, 0.547, 0.428], 0.016, 0.016, 5, true);
      p.limb(CREAM, [d * 0.057, 0.597, 0.399], [d * 0.062, 0.604, 0.403], 0.004, 0.006, 3, true);
    }
    // A saddle blanket wraps each flank, with tassels and a contrasting hem.
    const a = [d * 0.099, 0.46, -0.196],
      b = [d * 0.102, 0.458, 0.112],
      e = [d * 0.123, 0.294, -0.147],
      f = [d * 0.126, 0.305, 0.074];
    c.cloth(WHITE, a, b, f, e);
    p.limb(GOLD, e, f, 0.012, 0.012, 3);
    c.limb(WHITE, e, [d * 0.13, 0.233, -0.17], 0.016, 0.007, 3);
    if (heavy) {
      p.profile(
        SLATE,
        [
          [0.286, 0.046, 0.106, 0.164, d * 0.091],
          [0.416, 0.045, 0.094, 0.166, d * 0.088]
        ],
        5
      );
      p.limb(GOLD, [d * 0.109, 0.365, 0.258], [d * 0.104, 0.35, 0.091], 0.01, 0.01, 3);
      p.limb(GOLD, [d * 0.05, 0.585, 0.44], [0, 0.643, 0.422], 0.009, 0.012, 3);
    }
  }
  p.limb(CREAM, [0, 0.645, 0.406], [0, 0.54, 0.486], 0.017, 0.009, 3);
  if (heavy) {
    p.profile(
      SLATE,
      [
        [0.533, 0.063, 0.061, 0.444],
        [0.641, 0.072, 0.079, 0.351]
      ],
      6
    );
    c.limb(WHITE, [0, 0.624, 0.342], [0, 0.727, 0.272], 0.019, 0.027, 5, true);
  }
}

function elephant({ plain: p, coat: c }, detail) {
  p.profile(
    GRAY,
    [
      [0.268, 0.167, 0.264],
      [0.482, 0.22, 0.367],
      [0.662, 0.165, 0.243]
    ],
    8
  );
  p.profile(
    GRAY,
    [
      [0.332, 0.119, 0.131, 0.335],
      [0.525, 0.159, 0.168, 0.349],
      [0.681, 0.111, 0.113, 0.319]
    ],
    8
  );
  p.limb(GRAY, [0, 0.497, 0.452], [0, 0.179, 0.544], 0.073, 0.042, 6);
  p.limb(GRAY, [0, 0.179, 0.544], [0, 0.159, 0.643], 0.042, 0.032, 5, true);
  for (const d of [-1, 1]) {
    const x = d * 0.161;
    p.profile(
      0x706f72,
      [
        [0.339, 0.061, 0.053, 0.333, x],
        [0.554, 0.113, 0.086, 0.281, x],
        [0.627, 0.073, 0.069, 0.309, x]
      ],
      5
    );
    p.limb(CREAM, [d * 0.09, 0.405, 0.409], [d * 0.096, 0.32, 0.532], 0.035, 0.016, 5);
    p.limb(CREAM, [d * 0.096, 0.32, 0.532], [d * 0.112, 0.353, 0.646], 0.016, 0.001, 5);
    p.limb(BLACK, [d * 0.105, 0.515, 0.438], [d * 0.116, 0.516, 0.457], 0.015, 0.012, 4, true);
    c.cloth(WHITE, [x, 0.624, -0.233], [x, 0.619, 0.192], [d * 0.221, 0.297, 0.092], [d * 0.228, 0.323, -0.204]);
    p.limb(GOLD, [d * 0.221, 0.297, 0.092], [d * 0.228, 0.323, -0.204], 0.014, 0.014, 3);
    if (detail) p.limb(GOLD, [x, 0.538, 0.433], [0, 0.582, 0.518], 0.014, 0.016, 3);
  }
  c.profile(
    WHITE,
    [
      [0.618, 0.157, 0.211],
      [0.673, 0.13, 0.144]
    ],
    6
  );
  p.profile(
    GOLD,
    [
      [0.672, 0.131, 0.145],
      [0.699, 0.129, 0.139]
    ],
    6
  );
}

export function mount(kind, detail) {
  const b = sculpt(),
    tall = kind === 'elephant',
    y = tall ? ELEPHANT_SEAT : SADDLE;
  if (tall) elephant(b, detail);
  else horse(b, kind, detail);
  soldier(b, kind === 'horsebow' || kind === 'whitehorse' ? 'bow' : 'spear', detail, y);
  for (const d of [-1, 1]) {
    const knee = [d * (tall ? 0.164 : 0.128), y + 0.205, 0.071],
      heel = [d * (tall ? 0.185 : 0.14), y + 0.099, -0.02];
    b.coat.limb(WHITE, [d * 0.072, y + 0.282, 0], knee, 0.05, 0.042, 4, true);
    b.plain.limb(BLACK, knee, heel, 0.037, 0.029, 4, true);
    b.plain.limb(BLACK, heel, [heel[0], heel[1], 0.039], 0.031, 0.021, 4, true);
    if (detail) b.plain.limb(GOLD, heel, [heel[0], heel[1] - 0.015, 0.026], 0.015, 0.013, 3);
  }
  return b.finish();
}

export function mountLeg(tall, detail) {
  const b = sculpt(),
    h = MOUNT_HIP;
  if (tall)
    b.plain.profile(
      GRAY,
      [
        [-h, 0.076, 0.082],
        [-0.15, 0.065, 0.072],
        [0.044, 0.079, 0.087]
      ],
      6
    );
  else {
    b.plain.profile(
      DARK,
      [
        [-0.177, 0.029, 0.036],
        [-0.093, 0.036, 0.049],
        [0.065, 0.049, 0.065]
      ],
      5,
      false
    );
    b.plain.profile(
      BLACK,
      [
        [-h, 0.04, 0.051, 0.011],
        [-0.29, 0.033, 0.042],
        [-0.164, 0.026, 0.031]
      ],
      4
    );
    if (detail)
      b.plain.profile(
        CREAM,
        [
          [-0.284, 0.033, 0.042],
          [-0.239, 0.031, 0.042]
        ],
        4,
        false
      );
  }
  return b.finish();
}
