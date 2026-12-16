// South-gate miniatures, in local space. Only the visited town gets this set.
// Profiles share normals around their rings. All shop boards, wares, cloth
// and lanterns are baked into one mesh, independent of the pedestrians.
import { createGeometryBuilder3D } from '@egret/engine/world3d';
import { sculpt } from './figure-sculpt.mjs';
import { UNIT, tint } from './city-architecture.mjs';

const TEAK = 0x67371d,
  INK = 0x291c1a,
  REED = 0xb07b3f,
  GOLD = 0xe1ab63,
  CREAM = 0xe5c992;
const sides = [-1, 1];
const angle = (i, n) => (2 * Math.PI * i) / n;

function addSculpt(builder, surface, position = [0, 0, 0], rotation = [0, 0, 0]) {
  const shape = surface.build();
  if (shape) {
    builder.add(shape, { keepColors: true, position, rotation });
    shape.dispose();
  }
}

function block(b, x, y, z, w, h, d, color, shape = UNIT.box, rotation) {
  b.add(shape, { position: [x, y, z], scale: [w, h, d], color, rotation });
}

// Long coats are split at the shins. Each foot can plant while the upper
// body shifts its weight. Hands and sleeves reach the handles of the cart.
export function citizen(driver) {
  const s = sculpt().plain;
  const robe = driver ? 0x93634b : 0xcbb699;
  const face = 0xbc8254;
  s.profile(
    robe,
    [
      [0.092, 0.085, 0.066],
      [0.222, 0.057, 0.048],
      [0.32, 0.085, 0.053]
    ],
    7
  );
  s.profile(
    INK,
    [
      [0.199, 0.069, 0.053],
      [0.225, 0.066, 0.051]
    ],
    7,
    false
  );
  s.limb(0xe6cd93, [-0.039, 0.223, 0.041], [0.046, 0.316, 0.033], 0.012, 0.016);
  s.limb(0x563421, [-0.047, 0.312, 0.036], [0.011, 0.272, 0.051], 0.01, 0.014);
  for (const sign of sides) {
    const hand = [sign * (driver ? 0.117 : 0.035), driver ? 0.249 : 0.255, driver ? 0.144 : 0.088];
    const elbow = [sign * 0.093, 0.237, 0.026];
    s.limb(robe, [sign * 0.052, 0.291, 0], elbow, 0.041, 0.045, 5);
    s.limb(tint(robe, 0.85), elbow, hand, 0.046, 0.032, 5, true);
    s.limb(face, hand, [hand[0] * 0.79, hand[1], hand[2] + 0.021], 0.024, 0.017, 5, true);
  }
  s.profile(
    face,
    [
      [0.309, 0.027, 0.022],
      [0.341, 0.043, 0.046, 0.011],
      [0.403, 0.046, 0.049, 0.005]
    ],
    7,
    false
  );
  s.profile(
    INK,
    [
      [0.342, 0.05, 0.034, -0.017],
      [0.396, 0.055, 0.052, -0.004],
      [0.434, 0.032, 0.032, -0.004]
    ],
    7
  );
  if (driver) {
    s.profile(
      (i) => (i % 2 ? REED : 0xc39756),
      [
        [0.389, 0.139, 0.137],
        [0.406, 0.135, 0.131],
        [0.471, 0.029, 0.029]
      ],
      10
    );
  } else {
    s.profile(
      INK,
      [
        [0.422, 0.022, 0.022],
        [0.464, 0.029, 0.027]
      ],
      6
    );
    s.limb(0x9c6527, [-0.056, 0.441, 0.002], [0.041, 0.442, 0.001], 0.005, 0.006);
  }
  return s.build();
}

export function leg() {
  const s = sculpt().plain;
  s.limb(0x432d24, [0, 0, 0], [0, -0.125, 0], 0.034, 0.023, 5);
  s.profile(
    INK,
    [
      [-0.147, 0.029, 0.055, 0.024],
      [-0.117, 0.027, 0.049, 0.015]
    ],
    5
  );
  return s.build();
}

export function wheel() {
  const s = sculpt().plain;
  for (let i = 0; i < 12; i++) {
    const pt = (t, r) => [0, Math.sin(t) * r, Math.cos(t) * r];
    const a = angle(i, 12),
      b = angle(i + 1, 12);
    s.limb(INK, pt(a, 0.137), pt(b, 0.137), 0.019, 0.019, 5);
    if (i % 3 === 0) s.limb(REED, pt(a, 0.131), pt(a, -0.131), 0.01, 0.01);
  }
  s.limb(GOLD, [-0.033, 0, 0], [0.033, 0, 0], 0.031, 0.031, 7, true);
  return s.build();
}

export function handcart(cloth) {
  const b = createGeometryBuilder3D();
  block(b, 0, 0.168, 0, 0.339, 0.046, 0.531, TEAK);
  block(b, 0, 0.15, 0, 0.481, 0.04, 0.042, INK);
  for (const sign of sides) {
    block(b, sign * 0.119, 0.23, -0.223, 0.033, 0.034, 0.924, TEAK, UNIT.box, [0.076, 0, 0]);
    block(b, sign * 0.153, 0.309, 0, 0.031, 0.036, 0.555, REED);
    for (const z of [-0.208, 0.208]) block(b, sign * 0.153, 0.245, z, 0.033, 0.176, 0.032, TEAK);
  }
  for (const z of [-0.145, 0, 0.145]) {
    block(b, 0, 0.256, z, 0.304, 0.137, 0.139, CREAM, UNIT.batter);
    block(b, 0, 0.332, z, 0.318, 0.055, 0.128, cloth);
    block(b, 0, 0.351, z, 0.034, 0.033, 0.135, TEAK);
  }
  return b.build();
}

// A double-sided woven shelter. Each strip sags on both sides of the ridge.
// Edge bands and a pieced, pointed valance follow the actual cloth profile.
function awning(s, x, z, y, dye) {
  const profile = [
    [-0.39, -0.14],
    [-0.16, -0.069],
    [-0.054, 0],
    [0.089, -0.084],
    [0.241, -0.134],
    [0.428, -0.164]
  ];
  for (let i = 0; i < 9; i++) {
    const u = x + (i - 4.5) * 0.164,
      v = u + 0.164;
    const paint = i === 1 || i === 7 ? 0xc4a369 : tint(dye, 0.79 + (i % 2) * 0.122);
    for (let j = 1; j < profile.length; j++) {
      const [a, h] = profile[j - 1],
        [b, k] = profile[j];
      s.cloth(paint, [u, y + h, z + a], [u, y + k, z + b], [v, y + k, z + b], [v, y + h, z + a]);
    }
    const hem = y - 0.164;
    s.cloth(tint(paint, 0.77), [u, hem, z + 0.428], [u, hem - 0.075, z + 0.448], [v, hem - 0.075, z + 0.448], [v, hem, z + 0.428]);
    s.face(paint, [u, hem - 0.075, z + 0.448], [(u + v) * 0.5, hem - 0.115, z + 0.442], [v, hem - 0.075, z + 0.448]);
  }
  for (const sign of sides) {
    const px = x + sign * 0.628;
    for (const dz of [-0.29, 0.313]) s.limb(TEAK, [px, 0, z + dz], [px, y - 0.126, z + dz], 0.026, 0.017, 6);
    s.limb(REED, [px, y - 0.139, z - 0.32], [px, y - 0.17, z + 0.45], 0.02, 0.019);
    s.limb(TEAK, [px, y - 0.16, z - 0.054], [px, y + 0.056, z - 0.054], 0.023, 0.017, 6, true);
  }
  s.limb(REED, [x - 0.801, y, z - 0.054], [x + 0.801, y, z - 0.054], 0.022, 0.023, 6, true);
}

function goods(s, x, z, kind, cloth) {
  for (const side of sides) s.limb(TEAK, [x + side * 0.436, 0.006, z], [x + side * 0.436, 0.193, z], 0.058, 0.05);
  s.limb(0x633119, [x - 0.555, 0.154, z], [x + 0.555, 0.154, z], 0.114, 0.114, 4, true);
  s.limb(REED, [x - 0.582, 0.228, z + 0.065], [x + 0.582, 0.228, z + 0.065], 0.019, 0.019, 5, true);
  for (const sign of sides) s.limb(TEAK, [x + sign * 0.478, 0.066, z + 0.079], [x + sign * 0.478, 0.237, z + 0.079], 0.024, 0.024);
  for (let i = 0; i < 3; i++) {
    const u = x + (i - 1) * 0.315;
    if (kind === 'fabric') {
      const dye = i === 0 ? cloth : i === 1 ? 0xac4530 : 0x38817b;
      for (const h of [0.284, 0.369]) {
        s.limb(h > 0.3 ? dye : tint(dye, 0.76), [u - 0.131, h, z], [u + 0.131, h, z], 0.062, 0.062, 8, true);
        s.limb(CREAM, [u - 0.017, h, z], [u + 0.017, h, z], 0.067, 0.067, 8, false);
      }
    } else if (kind === 'jar') {
      const glaze = [0x426360, 0x994321, 0x89582e][i];
      s.profile(
        glaze,
        [
          [0.233, 0.053, 0.053, z, u],
          [0.342, 0.103, 0.103, z, u],
          [0.39, 0.054, 0.054, z, u],
          [0.432, 0.06, 0.06, z, u]
        ],
        8
      );
      s.profile(
        REED,
        [
          [0.427, 0.067, 0.067, z, u],
          [0.449, 0.058, 0.058, z, u]
        ],
        7
      );
    } else {
      s.profile(
        0x89562a,
        [
          [0.225, 0.097, 0.079, z, u],
          [0.287, 0.134, 0.117, z, u]
        ],
        8
      );
      s.profile(
        GOLD,
        [
          [0.279, 0.136, 0.12, z, u],
          [0.299, 0.134, 0.118, z, u]
        ],
        8,
        false
      );
      const fruit = [0xc0431d, 0xe4a136, 0x789140][i];
      for (let k = 0; k < 5; k++) {
        const a = angle(k, 5),
          px = u + 0.079 * Math.cos(a),
          pz = z + 0.063 * Math.sin(a);
        s.profile(
          fruit,
          [
            [0.294, 0.044, 0.042, pz, px],
            [0.34, 0.027, 0.027, pz, px]
          ],
          5
        );
      }
      s.profile(
        tint(fruit, 1.16),
        [
          [0.304, 0.051, 0.051, z, u],
          [0.368, 0.031, 0.031, z, u]
        ],
        6
      );
    }
  }
}

function lantern(s, x, y, z) {
  s.limb(INK, [x, y + 0.112, z], [x, y + 0.235, z], 0.007, 0.006);
  s.profile(
    (i) => (i % 2 ? 0xc3481b : 0xe26924),
    [
      [y - 0.11, 0.051, 0.051, z, x],
      [y, 0.089, 0.089, z, x],
      [y + 0.11, 0.051, 0.051, z, x]
    ],
    10
  );
  for (const d of [-1, 1]) {
    const h = y + d * 0.109;
    s.profile(
      0x633b14,
      [
        [h - 0.013, 0.059, 0.059, z, x],
        [h + 0.013, 0.059, 0.059, z, x]
      ],
      8
    );
  }
  s.limb(0xb43514, [x, y - 0.108, z], [x, y - 0.184, z], 0.01, 0.021, 5);
}

// Keep the temporary fair caravan's reserved space clear when a contract
// is active. Never duplicate its charter emblem or its cargo.
export function market(f, style, day, siege, fair, low) {
  const b = createGeometryBuilder3D(),
    s = sculpt().plain;
  const high = f.a >= 3,
    wh = high ? 1.45 : 1.15;
  const lamps = [],
    keepers = [];
  const lamp = (x, y, z) => {
    lantern(s, x, y, z);
    lamps.push([x, y, z]);
  };
  const dye = (i) => style.cloth[(day + i + f.kc) % style.cloth.length];
  for (const sign of sides) {
    const x = sign * 0.941;
    block(b, x, wh - 0.148, 0.983, 0.073, 0.065, 0.48, TEAK);
    lamp(x, wh - 0.382, 1.172);
    if (siege) {
      block(b, sign * 0.209, wh * 0.433, 0.246, 0.412, wh * 0.846, 0.08, 0x552a1d);
      for (const h of [0.18, 0.49, 0.688]) {
        block(b, sign * 0.209, wh * h, 0.301, 0.407, 0.045, 0.044, INK);
        for (const u of [0.09, 0.34]) block(b, sign * u, wh * h, 0.336, 0.039, 0.036, 0.032, GOLD, UNIT.crown);
      }
      continue;
    }
    // An established caravan owns its own bay (including either side at
    // smaller towns). Its pending order takes priority over decorative stalls.
    if (fair) continue;
    const total = high && !low ? 2 : 1;
    for (let i = 0; i < total; i++) {
      const px = sign * (2.181 + i * 1.589),
        pz = 1.257 - i * 0.06;
      const colour = dye(i + (sign > 0 ? 2 : 0)),
        y = (i === 0 ? 0.997 : 0.878) + (sign === 1 ? 0.072 : 0);
      block(b, px, -0.038, pz, 1.49, 0.228, 0.852, 0x5c4a35, UNIT.coping);
      awning(s, px, pz, y, colour);
      const goodsKind = style.region === 'shu' || style.region === 'west' ? 'fabric' : style.harbour ? 'jar' : 'fruit';
      goods(s, px, pz + 0.283, i === 0 && sign === 1 ? goodsKind : ['fruit', 'jar', 'fabric'][(i + day + (sign > 0 ? 1 : 0)) % 3], colour);
      keepers.push([px, 0.078, pz - 0.046, 0.07]);
      if (i === 0) {
        keepers.push([px - sign * 0.18, 0.092, pz + 0.574, 3.14 + sign * 0.32]);
        // Display goods and a hanging banner high enough to read over the cart.
        const hx = px + sign * 0.663;
        s.limb(TEAK, [hx, 0.117, pz + 0.253], [hx, y + 0.249, pz + 0.253], 0.016, 0.012, 5);
        s.limb(REED, [hx - 0.042 * sign, y + 0.194, pz + 0.253], [hx + 0.351 * sign, y + 0.194, pz + 0.253], 0.012, 0.012, 4, true);
        const l = hx + sign * 0.053,
          r = hx + sign * 0.284;
        s.cloth(
          tint(colour, 1.08),
          [l, y + 0.191, pz + 0.26],
          [r, y + 0.191, pz + 0.26],
          [r + 0.026, y - 0.29, pz + 0.29],
          [l + 0.026, y - 0.29, pz + 0.29]
        );
        // A pierced coin on the pennant, made with the same cloth weave.
        for (let k = 0; k < 8; k++) {
          const point = (a, r) => [l + r * Math.cos(a) + 0.019 + sign * 0.116, y - 0.029 + r * Math.sin(a), pz + 0.299];
          const a = angle(k, 8),
            b = angle(k + 1, 8);
          s.cloth(GOLD, point(a, 0.038), point(a, 0.086), point(b, 0.086), point(b, 0.038));
        }
        s.cloth(
          GOLD,
          [l + 0.02, y - 0.196, pz + 0.296],
          [r + 0.02, y - 0.196, pz + 0.296],
          [r + 0.02, y - 0.23, pz + 0.297],
          [l + 0.02, y - 0.23, pz + 0.297]
        );
      }
    }
  }
  addSculpt(b, s);
  return { geometry: b.build(), lamps, keepers, cloth: dye(0) };
}
