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

// Sleeves, collar and skirt keep a continuous silhouette at street scale.
// Porters brace the handles. Other travellers tuck a parcel under one arm.
export function citizen(driver) {
  const s = sculpt().plain;
  const robe = driver ? 0x886143 : 0xbeb0a3;
  const face = 0xf29f71;
  s.profile(
    (i, r) => (r === 0 ? 0x624338 : r === 2 || r === 3 ? 0x35241b : tint(robe, i % 2 === 0 ? 1.07 : 0.82)),
    [
      [0.088, 0.081, 0.073],
      [0.101, 0.081, 0.073],
      [0.198, 0.054, 0.047],
      [0.217, 0.053, 0.046],
      [0.293, 0.079, 0.049],
      [0.316, 0.044, 0.038, 0.006]
    ],
    6,
    false,
    ([x, y, z], i, r) => [x, y + (r < 2 ? 0.019 * Math.sin(i * 3) : 0), z + (r < 2 ? -0.016 : 0)]
  );
  // Overlapping lapels and the long tail of the sash.
  s.face(CREAM, [-0.051, 0.215, 0.038], [0.029, 0.315, 0.03], [0.045, 0.31, 0.031], [-0.034, 0.213, 0.041]);
  s.face(0x543020, [-0.045, 0.313, 0.036], [0.013, 0.266, 0.057], [0.024, 0.277, 0.055], [-0.03, 0.319, 0.031]);
  s.face(0x624124, [-0.044, 0.207, 0.044], [-0.07, 0.123, 0.043], [-0.046, 0.134, 0.061], [-0.032, 0.209, 0.045]);
  for (const sign of sides) {
    const hand = driver ? [sign * 0.115, 0.248, 0.141] : sign === 1 ? [0.046, 0.207, 0.083] : [-0.038, 0.255, 0.09];
    const elbow = [sign * 0.09, driver ? 0.224 : 0.193, sign > 0 ? 0.014 : 0.035];
    const cuff = hand.map((a, k) => a * 0.74 + elbow[k] * 0.26);
    s.limb(robe, [sign * 0.044, 0.298, 0], elbow, 0.033, 0.042, 4);
    s.limb(tint(robe, 0.89), elbow, cuff, 0.043, 0.031, 4);
    s.limb(INK, cuff, hand, 0.032, 0.025, 4);
    s.limb(face, hand, [hand[0] * 0.8, hand[1] + 0.003, hand[2] + 0.021], 0.018, 0.013, 3, true);
  }
  if (driver) {
    s.limb(REED, [-0.128, 0.252, 0.156], [0.128, 0.252, 0.156], 0.011, 0.011, 5, true);
  } else {
    s.limb(0xd79348, [-0.061, 0.232, 0.079], [0.065, 0.232, 0.079], 0.031, 0.03, 4, true);
  }
  s.profile(
    face,
    [
      [0.307, 0.02, 0.022],
      [0.337, 0.036, 0.037, 0.011],
      [0.377, 0.044, 0.044, 0.009],
      [0.402, 0.04, 0.043, 0.006]
    ],
    6,
    false
  );
  for (const sign of sides) {
    s.face(INK, [sign * 0.007, 0.377, 0.05], [sign * 0.034, 0.383, 0.04], [sign * 0.029, 0.374, 0.041], [sign * 0.007, 0.371, 0.05]);
    s.face(face, [0, 0.378, 0.051], [sign * 0.011, 0.356, 0.046], [0, 0.356, 0.062]);
  }
  s.profile(
    INK,
    [
      [0.33, 0.04, 0.026, -0.018],
      [0.395, 0.051, 0.05, -0.003],
      [0.427, 0.033, 0.032, -0.006]
    ],
    6,
    false
  );
  if (driver) {
    s.profile(
      (i) => (i % 2 ? REED : 0xc39756),
      [
        [0.382, 0.126, 0.128],
        [0.396, 0.131, 0.132],
        [0.46, 0.027, 0.025]
      ],
      8
    );
  } else {
    s.profile(
      INK,
      [
        [0.415, 0.018, 0.019, -0.006],
        [0.439, 0.027, 0.024, -0.015],
        [0.455, 0.014, 0.019, -0.017]
      ],
      4
    );
    s.limb(0xc88e3d, [-0.05, 0.427, -0.004], [0.037, 0.432, -0.006], 0.006, 0.004);
  }
  return s.build();
}

export function leg() {
  const s = sculpt().plain;
  s.limb(0x432d24, [0, 0, 0], [0, -0.125, 0], 0.034, 0.023, 4);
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
    s.limb(INK, pt(a, 0.137), pt(b, 0.137), 0.019, 0.019, 4);
    if (i < 5) s.limb(REED, pt(angle(i, 10), 0.131), pt(angle(i, 10), -0.131), 0.008);
  }
  s.limb(GOLD, [-0.033, 0, 0], [0.033, 0, 0], 0.031, 0.031, 7, true);
  return s.build();
}

export function handcart(cloth) {
  const b = createGeometryBuilder3D(),
    s = sculpt().plain;
  block(b, 0, 0.167, 0, 0.339, 0.045, 0.515, TEAK);
  block(b, 0, 0.15, 0, 0.47, 0.038, 0.038, INK);
  for (const sign of sides) {
    const x = sign * 0.119;
    s.limb(TEAK, [x, 0.25, -0.46], [x, 0.182, 0.268], 0.015, 0.023, 6, true);
    s.limb(REED, [x, 0.252, -0.464], [x, 0.245, -0.392], 0.018, 0.018, 6);
    s.limb(TEAK, [sign * 0.153, 0.279, -0.247], [sign * 0.153, 0.279, 0.247], 0.014, 0.015);
    for (const z of [-0.206, 0.206]) s.limb(TEAK, [sign * 0.153, 0.176, z], [sign * 0.153, 0.301, z], 0.018, 0.012, 4, true);
  }
  // Round bales of cloth, cereal sacks and crossed lashings. Unequal
  // diameters and a cinched neck break up the line of the load.
  for (const i of [-1, 0, 1]) {
    const z = i * 0.145;
    const dye = i < 0 ? cloth : i === 0 ? 0x9f4932 : 0x416258;
    s.limb(dye, [-0.143, 0.253, z], [0.143, 0.253, z], 0.075, 0.073, 8, true);
    for (const sign of sides) {
      s.limb(CREAM, [sign * 0.144, 0.253, z], [sign * 0.149, 0.253, z], 0.041, 0.041, 4, true);
    }
  }
  for (const sign of sides) {
    const z = sign * 0.091;
    s.profile(
      sign < 0 ? 0xc29d69 : 0xe4bf83,
      [
        [0.302, 0.096, 0.067, z],
        [0.351, 0.126, 0.092, z],
        [0.398, 0.078, 0.069, z],
        [0.429, 0.023, 0.017, z]
      ],
      7,
      false
    );
    s.limb(TEAK, [0, 0.419, z], [0, 0.434, z], 0.031, 0.02, 5, true);
    for (const side of sides) {
      s.limb(REED, [side * 0.155, 0.164, z], [side * 0.109, 0.369, z], 0.009);
      s.limb(REED, [side * 0.109, 0.369, z], [0, 0.423, z], 0.009);
    }
  }
  addSculpt(b, s);
  return b.build();
}

// A woven shelter seen from above. Each strip sags on both sides of the ridge.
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
    const sag = (u) => 0.047 * (1 - ((u - x) / 0.738) ** 2);
    for (let j = 1; j < profile.length; j++) {
      const [a, h] = profile[j - 1],
        [b, k] = profile[j];
      s.face(paint, [u, y + h - sag(u), z + a], [u, y + k - sag(u), z + b], [v, y + k - sag(v), z + b], [v, y + h - sag(v), z + a]);
    }
    const hem = y - 0.164,
      left = hem - sag(u),
      right = hem - sag(v);
    s.face(tint(paint, 0.77), [u, left, z + 0.428], [u, left - 0.075, z + 0.448], [v, right - 0.075, z + 0.448], [v, right, z + 0.428]);
    s.face(paint, [u, left - 0.075, z + 0.448], [(u + v) * 0.5, (left + right) * 0.5 - 0.115, z + 0.442], [v, right - 0.075, z + 0.448]);
  }
  for (const sign of sides) {
    const px = x + sign * 0.628;
    for (const dz of [-0.29, 0.313]) s.limb(TEAK, [px, 0, z + dz], [px, y - 0.126, z + dz], 0.026, 0.017, 6);
    s.limb(REED, [px, y - 0.139, z - 0.32], [px, y - 0.17, z + 0.45], 0.02, 0.019);
    s.limb(GOLD, [px, y - 0.27, z + 0.313], [px, y - 0.222, z + 0.313], 0.025, 0.024, 5);
    s.limb(TEAK, [px, y - 0.16, z - 0.054], [px, y + 0.056, z - 0.054], 0.023, 0.017, 6, true);
  }
  s.limb(REED, [x - 0.801, y - 0.016, z - 0.054], [x, y - 0.052, z - 0.054], 0.022, 0.023, 6, true);
  s.limb(REED, [x, y - 0.052, z - 0.054], [x + 0.801, y - 0.016, z - 0.054], 0.022, 0.023, 6, true);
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
        s.limb(h > 0.3 ? dye : tint(dye, 0.76), [u - 0.131, h, z], [u + 0.131, h, z], 0.062, 0.062, 6, true);
        s.limb(CREAM, [u - 0.017, h, z], [u + 0.017, h, z], 0.067, 0.067, 6, false);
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
export function market(f, style, day, siege, fair, low, street) {
  const b = createGeometryBuilder3D(),
    s = sculpt().plain;
  const high = f.a >= 3,
    wh = high ? 1.45 : 1.15;
  const lamps = [],
    keepers = [];
  const lamp = (x, y, z) => {
    lantern(s, x, y, z);
    lamps.push([x, y, z, 1]);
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
      const kinds = ['fruit', 'jar', 'fabric'];
      const choice = (kinds.indexOf(goodsKind) + (sign < 0 ? 1 + (day % 2) : 0) + i * (day % 2 ? 2 : 1)) % 3;
      goods(s, px, pz + 0.283, kinds[choice], colour);
      keepers.push([px, 0.078, pz - 0.046, 0.07]);
      if (i === 0) {
        keepers.push([px - sign * 0.18, 0.092, pz + 0.574, 3.14 + sign * 0.32]);
        // A lamp is tied to the innermost rafter, clear of the
        // shopper. Its glow follows the same clock as the gate lamps.
        const lx = px - sign * 0.583;
        const ly = y - 0.386;
        const lz = pz + 0.457;
        s.limb(TEAK, [lx, y - 0.188, lz], [lx, y - 0.139, pz + 0.213], 0.011);
        s.limb(INK, [lx, y - 0.176, lz], [lx, ly + 0.069, lz], 0.005);
        s.profile(
          0xb74d23,
          [
            [ly - 0.076, 0.03, 0.03, lz, lx],
            [ly, 0.062, 0.062, lz, lx],
            [ly + 0.076, 0.031, 0.031, lz, lx]
          ],
          7
        );
        s.limb(0xbb4324, [lx, ly - 0.074, lz], [lx, ly - 0.137, lz], 0.008, 0.014, 4);
        lamps.push([lx, ly, lz, 0.67]);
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
  street?.apron(s);
  addSculpt(b, s);
  return { geometry: b.build(), lamps, keepers, cloth: dye(0) };
}
