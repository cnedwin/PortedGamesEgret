// The close camera sees the upper torso. These seven fittings are made in
// chest space, with a neckline that meets the jaw even at full head turn.
const { PI, sin, cos, max, abs, exp } = Math;
const TAU = 2 * PI;
const gilt = 0xe0c087,
  amber = 0xb08a57,
  pearl = 0xf5e3bf;
const profile = (name, width, height, jaw, nose, yaw, skin, hair, light, cloth, lining, trim) => ({
  name,
  width,
  height,
  jaw,
  nose,
  yaw,
  skin,
  hair,
  light,
  cloth,
  lining,
  trim,
});
export const attires = [
  null,
  profile('Amani', 0.974, 0.974, 0.93, 0.9, 0.24, 0x985533, 0x20151a, 0x553026, 0xf0e4d3, 0xecd6b5, 0xb07929),
  profile('Inés', 0.971, 0.979, 0.91, 0.98, -0.5, 0xe8a682, 0x7c3118, 0xb65c2a, 0x85232c, 0x192941, 0xd0ab58),
  profile('Ravi', 1.024, 1.012, 1.114, 1.06, 0.13, 0xb26a46, 0x21191b, 0x51352c, 0x633d6a, 0xe3b56d, 0xcf9751),
  profile('Soyun', 0.98, 0.983, 0.93, 0.92, -0.57, 0xdca07a, 0x1e1b22, 0x302a2f, 0x26375c, 0xe6d8c5, 0xa6b2b4),
  profile('Nale', 1.036, 1.01, 1.085, 1.0, 0.17, 0xba6943, 0x2c1d19, 0x463126, 0xae4028, 0xd68f48, 0xefbe6b),
  profile('Samir', 1.045, 1.031, 1.128, 1.11, -0.62, 0xb97652, 0x444348, 0x8b8881, 0xe2cbac, 0x0c4453, 0xb78846),
  profile('Rin', 0.966, 0.94, 0.947, 0.89, 0.39, 0xe6a581, 0x251e22, 0x4c3730, 0x202a53, 0xeedfc4, 0xa8764b),
];
export function dress(b, id) {
  const p = attires[id];
  const { skin, cloth, lining, trim } = p;
  const broad = [3, 5, 6].includes(id);
  const w = broad ? 1.075 : 0.927;
  const sides = [-1, 1];
  const body = [
    [0.04, 0.146, 0.123],
    [0.18, 0.145, 0.114],
    [0.27, 0.165, 0.122],
    [0.35, 0.176, 0.136],
    [0.412, 0.181, 0.125],
    [0.461, 0.192, 0.107],
    [0.483, 0.189, 0.097],
    [0.505, 0.151, 0.083],
    [0.525, 0.094, 0.067],
    [0.538, 0.065, 0.055],
  ];
  const fit = (a, y, d = 0, brightness = 1) => {
    let i = 1;
    while (i < body.length - 1 && y > body[i][0]) i++;
    const row = body[i - 1],
      hi = body[i];
    const t = (y - row[0]) / (hi[0] - row[0]);
    const r = (k) => row[k] + Math.min(1, t) * (hi[k] - row[k]);
    const ripple = 0.0021 * sin(21 * a + y * 8) + 0.0013 * cos(13 * a - y * 15);
    return [(r(1) * w + d + ripple) * sin(a), y, (r(2) + d + ripple) * cos(a), brightness * (0.93 + 22 * ripple)];
  };
  b.sheet(
    100,
    50,
    (u, v) => {
      const p = fit(TAU * u, 0.04 + 0.488 * v, 0, 1 - 0.27 * v ** 9);
      if (id === 5) p[3] *= 0.91 - 0.17 * v ** 6;
      return p;
    },
    id === 5 ? skin : cloth,
  );
  // Soft neck with tendon relief. Hair, jaw and neck all move together
  // within the overlapping opening of the collar.
  b.sheet(
    62,
    26,
    (u, v) => {
      const a = TAU * u,
        f = cos(a),
        s = sin(a);
      const y = 0.466 + v * 0.195;
      const tendon = exp(-(((abs(s) - 0.1 - 0.82 * v) * 7) ** 2)) * max(0, f);
      const ease = (1 - v) ** 4;
      const r = (broad ? 0.052 : 0.045) + 0.039 * ease + v ** 4 * 0.009 + 0.003 * tendon;
      const light =
        0.79 - 0.56 * exp(-(((y - 0.604 + 0.024 * max(f, 0)) / 0.037) ** 2)) - 0.18 * exp(-(((y - 0.53) / 0.023) ** 2));
      return [r * s, y, (r + 0.008) * f - 0.004, light];
    },
    skin,
  );
  for (const s of sides) {
    const shoulder = (u, v, lift = 0) => {
      const a = TAU * u,
        y = 0.061 + v * 0.428;
      const r =
        (0.066 + 0.01 * sin(v * PI) + 0.0032 * cos(32 * v + 4 * sin(a * 3)) + 0.003 * sin(13 * a + 3 * v)) *
          Math.sqrt(Math.min(1, Math.max(0, (1 - v) * 9))) +
        lift;
      return [
        s * w * (0.163 + 0.071 * (1 - v)) + r * sin(a),
        y - 0.012 * sin(a) * s,
        (r + 0.012 * (1 - v)) * cos(a),
        0.9 + 0.11 * sin(v * 33 + a * 4),
      ];
    };
    b.sheet(52, 48, (u, v) => shoulder(u, v), id === 5 && s < 0 ? skin : cloth);
    if (id === 2 || id === 3 || id === 6) {
      for (const k of [0.74, 0.765, 0.882]) b.sheet(52, 2, (u, v) => shoulder(u, k + v * 0.012, 0.002), trim);
    }
  }
  // The collar has a turned-under inside lip. The overlap hides the
  // lower neck seam from all three-quarter views and catches the rim light.
  const raised = id === 1 ? 0.049 : id === 4 ? 0.045 : id === 7 ? 0.04 : 0.038;
  if (id !== 5) {
    const baseDye = id === 2 ? 0xd1bf97 : id === 4 || id === 7 ? lining : id === 6 ? lining : cloth;
    const opening = (u, v, d = 0) => {
      const a = TAU * u,
        f = cos(a),
        s = sin(a);
      const radius = (broad ? 0.065 : 0.057) + 0.012 * (1 - v) ** 2 + 0.001 * cos(5 * a + 3 * v) + d;
      const y = 0.523 + (raised - 0.011) * v - 0.001 * max(0, f) ** 3 + 0.001 * sin(2 * a + v);
      return [radius * s, y, (radius + 0.008) * f - 0.003, 0.7 + 0.25 * v + 0.07 * cos(a * 12 + v * 3)];
    };
    b.sheet(64, 12, (u, v) => opening(u, v), baseDye);
    b.sheet(
      64,
      4,
      (u, v) => {
        const [x, y, z, k] = opening(u, 0);
        return [x * (1 - 0.21 * v), y - 0.0035 * v, z * (1 - 0.28 * v), k * (1 - 0.3 * v)];
      },
      baseDye,
      true,
    );
    b.sheet(
      64,
      4,
      (u, v) => {
        const [x, y, z, k] = opening(u, 1);
        return [x * (1 - 0.27 * v), y + 0.002 * sin(v * PI) - 0.004 * v, z * (1 - 0.26 * v), k * (1 - 0.91 * v)];
      },
      baseDye,
    );
    for (const k of [0.69, 0.83]) b.sheet(76, 1, (u, v) => opening(u, k + 0.036 * v, 0.00065), trim);
  }
  // Pleated wrap collars, braided contrast binding and woven edges.
  if (id === 1 || id === 6) {
    const c = id === 1 ? 0xeee0c9 : lining;
    const fold = (u, v, lift = 0) => {
      const a = TAU * u,
        x = sin(a),
        z = cos(a),
        front = max(0, cos(a - 0.36));
      const wave = 4.7 * PI * v + 3.3 * x + 1.3 * sin(a * 3 + v * 3);
      const ripple = 0.007 * sin(wave) + 0.0017 * sin(2 * wave) + 0.003 * cos(6 * a + 2 * v);
      const dx = (0.198 - 0.116 * v + 0.018 * sin(PI * v) + ripple + lift) * w;
      const dy = 0.499 + (id === 1 ? 0.065 : 0.083) * v - 0.126 * front ** 2 * (1 - 0.83 * v) + 0.017 * x;
      const dz = 0.136 + 0.069 * front - v * (0.073 + 0.059 * front) + ripple + lift;
      return [dx * x, dy, dz * z, 0.85 - 0.24 * cos(wave) + 11 * ripple - 0.22 * v ** 8];
    };
    b.sheet(112, 52, (u, v) => fold(u, v), c);
    for (const v of [0.066, 0.122, 0.813, 0.854])
      b.sheet(152, 2, (u, h) => fold(u, v + h * 0.017, 0.001), id === 6 ? 0x498a91 : 0xe3b96e);
    // Narrow front sash hangs over the working shirt.
    for (const s of sides) {
      const edge = (u, v, d = 0) =>
        fit(s * (0.054 + 0.29 * v + 0.31 * u), 0.083 + v * 0.378, 0.014 + d, 0.92 + 0.1 * sin(12 * u));
      b.sheet(24, 30, (u, v) => edge(u, v), id === 6 ? 0x154452 : 0xc59432);
      for (const k of [0.038, 0.91]) b.sheet(2, 30, (u, v) => edge(k + 0.03 * u, v, 0.002), gilt);
    }
  } else if (id === 4 || id === 7) {
    // Overlapping bias-cut collars. Indigo apron or narrow striped binding.
    for (const s of sides) {
      const strip = (u, v, d = 0) => {
        const y = 0.249 + 0.281 * v;
        const a = s * (0.87 * (v - 0.57) + 0.294 * (u - 0.48));
        return fit(a, y, (s < 0 ? 0.005 : 0.01) + 0.002 * sin(PI * u) + d - 0.002 * v ** 17);
      };
      b.sheet(24, 42, (u, v) => strip(u, v), lining);
      for (const k of [0.06, 0.16, 0.87]) b.sheet(2, 42, (u, v) => strip(k + 0.034 * u, v, 0.0015), trim);
      if (id === 4) {
        const cinch = (u, v, d = 0) => fit(s * (0.69 + 0.27 * v + 0.207 * u), 0.23 + 0.265 * v, 0.008 + d);
        b.sheet(8, 26, (u, v) => cinch(u, v), 0x594238);
        for (const k of [0.041, 0.91]) b.sheet(2, 26, (u, v) => cinch(k + 0.031 * u, v, 0.002), amber);
        b.oval(cinch(0.5, 0.452, 0.005), 0.009, 0.009, 0.009, gilt);
      }
    }
    if (id === 4) {
      const apron = (u, v, l = 0) => fit((u - 0.5) * 2.64, 0.055 + v * 0.312, 0.031 + l, 0.81 + 0.08 * cos(18 * u));
      b.sheet(52, 24, (u, v) => apron(u, v), 0x3b3a42);
      for (const k of [0.92, 0.97]) b.sheet(52, 1, (u, v) => apron(u, k + 0.01 * v, 0.001), 0xc4a584);
    }
  } else if (id === 5) {
    const sash = (u, v, r = 0) => {
      const a = TAU * u;
      const h = 0.232 + 0.184 * sin(a) + 0.126 * v;
      const ripple = 0.0033 * sin(v * 17 + a * 4);
      return fit(a, h, r + 0.017 + ripple, 0.92 + 27 * ripple);
    };
    b.sheet(124, 26, (u, v) => sash(u, v), cloth);
    for (const k of [0.07, 0.14, 0.89]) b.sheet(136, 1, (u, v) => sash(u, k + v * 0.022, 0.002), trim);
    for (const s of sides)
      b.sheet(304, 2, (u, v) => sash(u, 0.49 + 0.215 * cos(u * TAU * 38) * s + v * 0.07, 0.002), lining);
    // Braided cord follows the slope of the neck into the shoulder.
    // Each strand is offset in section, so the twist survives a side view.
    const cord = (u, v, d = 0) => {
      const a = u * TAU,
        f = cos(a),
        s = sin(a);
      const y = 0.526 + 0.023 * v;
      const r = 0.069 + 0.051 * (1 - v) ** 2 + d;
      return [s * r, y, (0.073 + 0.018 * (1 - v) ** 2 + d) * f - 0.003, 0.84 + 0.13 * cos(v * 18 + a * 2)];
    };
    b.sheet(82, 12, (u, v) => cord(u, v), 0x653720);
    b.sheet(
      82,
      5,
      (u, v) => {
        const [x, y, z, k] = cord(u, 0);
        return [x * (1 - 0.3 * v), y - 0.005 * v, z * (1 - 0.4 * v), k * (1 - 0.7 * v)];
      },
      0x653720,
      true,
    );
    b.sheet(
      82,
      4,
      (u, v) => {
        const [x, y, z, k] = cord(u, 1);
        return [x * (1 - 0.23 * v), y + 0.002 * Math.sin(PI * v), z * (1 - 0.29 * v), k * (1 - 0.51 * v)];
      },
      0x653720,
    );
    for (const k of [0.09, 0.8]) b.sheet(96, 2, (u, v) => cord(u, k + v * 0.066, 0.001), amber);
    for (const s of sides)
      b.sheet(184, 2, (u, v) => cord(u, 0.44 + 0.19 * sin(u * TAU * 27) * s + v * 0.066, 0.001), 0xdca460);
    // Shell necklace and a carved branching reef charm.
    for (let i = 0; i < 52; i++) {
      const a = (i * TAU) / 52;
      b.oval(fit(a, 0.511 - 0.089 * max(cos(a), 0) ** 4, 0.014), 0.009, 0.0095, 0.009, i % 4 ? pearl : 0x845336);
    }
    for (const s of sides) {
      b.beam([0, 0.422, 0.139], [s * 0.02, 0.393, 0.159], 0.0054, pearl, 0.0035, 8, true);
      b.beam([s * 0.009, 0.408, 0.149], [s * 0.03, 0.411, 0.141], 0.004, pearl, 0.002, 8, true);
    }
  } else {
    // Braided, standing collars on the officer and the merchant.
    const stand = (u, v, d = 0) => {
      const a = (u - 0.5) * TAU;
      const flare = 0.012 * v;
      return [
        (0.071 + flare + d) * sin(a),
        0.473 + v * 0.105 - 0.118 * max(cos(a), 0) ** 8,
        (0.103 + flare + d) * cos(a),
        0.89 + 0.12 * v,
      ];
    };
    b.sheet(96, 22, (u, v) => stand(u, v), id === 2 ? 0xe3d1b6 : cloth);
    for (const k of [0.69, 0.89]) b.sheet(100, 2, (u, v) => stand(u, k + v * 0.042, 0.0015), gilt);
    for (const s of sides) {
      const lapel = (u, v, d = 0) => fit(s * (0.066 + 0.33 * v ** 2 + u * 0.68), 0.101 + v * 0.413, 0.011 + 0.008 * v + d);
      b.sheet(28, 38, (u, v) => lapel(u, v), id === 2 ? lining : 0x713755);
      for (const k of [0.042, 0.16, 0.94]) b.sheet(2, 44, (u, v) => lapel(k + 0.04 * u, v, 0.002), trim);
      if (id === 3) {
        for (const dir of sides)
          b.sheet(2, 120, (u, v) => lapel(0.54 + 0.26 * dir * sin(47 * v) + u * 0.058, v, 0.002), gilt);
      }
      for (let j = 0; j < 7; j++) {
        const stud = lapel(0.52, 0.14 + j * 0.12, 0.006);
        b.oval(stud, 0.011, 0.011, 0.009, amber, 12);
        b.oval([stud[0], stud[1], stud[2] + 0.006], 0.007, 0.007, 0.005, gilt, 9);
      }
    }
  }
}
// Each silhouette has its own construction. Millimetres, measured from
// the eye-line. A single atlas and a single draw serve the entire head.
export function headwear(b, id, { pt, lock, bead, cap, close }) {
  const { hair, light } = attires[id];
  const n = close ? 112 : 44,
    sides = [-1, 1];
  const wrap = id === 1 || id === 3 || id === 6;
  if (wrap) {
    const cloth = id === 1 ? 0xc58125 : id === 3 ? 0xe0be88 : 0x115465;
    const detail = id === 1 ? 0x273d49 : id === 3 ? 0xb28965 : 0x60949a;
    const turn = id === 3 ? -1 : 1;
    const band = (u, v, lift = 0) => {
      const a = u * TAU,
        f = cos(a),
        x = sin(a);
      const v0 = 7 + 43 * f + turn * 11 * sin(a * 2) * Math.max(0, f) ** 2;
      const phase = TAU * v * (id === 1 ? 4.3 : 3.45) + turn * (2.65 * x + 1.2 * sin(2 * a + 1.86 * v));
      const fold = 4.7 * sin(phase) + 1.2 * cos(phase * 2 + 1.7) + 2 * sin(8 * a + 3 * v);
      const h = v0 * (1 - v) + v * (128 + 5 * sin(4 * a) + 5 * cos(7 * a) + 8 * x * turn);
      const r = 0.977 + 0.156 * sin(PI * v) - 0.09 * v ** 3;
      return pt(
        (94 * r + fold + lift) * x,
        h,
        (113 * r + fold + lift) * f - 9,
        0.76 + 0.11 * sin(phase) + 0.28 * cos(phase) + 0.12 * sin(2 * a + v * 3) + 0.09 * v,
      );
    };
    // Crossing bands wind upward from the nape; the top closes at a gathered knot.
    b.sheet(n, close ? 66 : 28, (u, v) => band(u, v), cloth);
    b.sheet(
      n,
      close ? 18 : 9,
      (u, v) => {
        const p = band(u, 1),
          k = cos((v * PI) / 2);
        p[0] *= k;
        p[2] = k * (p[2] + 0.014) - 0.014;
        p[1] = p[1] * (1 - v) + v * 0.175 + 0.018 * sin(PI * v) + k * 0.004 * sin(38 * u + 5 * v);
        p[3] = 0.94 + 0.12 * cos(68 * u + 9 * v);
        return p;
      },
      cloth,
    );
    // The upper and lower selvedges are picked out separately.
    for (const k of [0.05, 0.13, 0.68, 0.75]) {
      b.sheet(n, 2, (u, v) => band(u, k + v * 0.021 + 0.045 * sin(u * TAU * 2), 1.2), detail);
    }
    if (id === 1) {
      for (const d of sides)
        b.sheet(
          close ? 244 : 108,
          2,
          (u, v) => band(u, 0.405 + 0.145 * cos(TAU * 19 * u) * d + 0.051 * v + 0.035 * sin(TAU * 2 * u), 1.2),
          detail,
        );
    }
    // Fabric gathered behind one ear and falling over the back.
    const side = id === 1 ? -1 : 1;
    const veil = (u, v, r = 0) => {
      const wave = sin(u * 17 + v * 3) + 0.5 * cos(31 * u - v * 7);
      return pt(
        side * (72 + (u - 0.5) * (73 + 48 * v) + 29 * v + 8 * sin(6 * v)),
        58 - 299 * v + 13 * cos(3.6 * u) * v,
        -69 - 52 * v + 14 * wave - 52 * sin(v * PI) + r,
        0.78 + wave * 0.14,
      );
    };
    b.sheet(close ? 36 : 14, 18, (u, v) => veil(u, v), cloth);
    for (const edge of [0.09, 0.89]) b.sheet(1, 18, (u, v) => veil(edge + 0.025 * u, v, 1.8), detail);
    if (id === 1) {
      bead(-81, 108, -37, 45, 33, 42, cloth, 18);
      for (let i = 0; i < 10; i++) {
        const a = (TAU * i) / 10;
        lock(
          (t) => pt(-81 + 47 * sin(PI * t) * cos(a + 1.72 * t), 80 + 60 * t, -37 + 45 * sin(PI * t) * sin(a + 1.72 * t)),
          9,
          i % 4 ? cloth : detail,
          0.53,
          11,
        );
      }
    }
  } else {
    // Hair is swept from offset partings and finished with narrower flyaways.
    for (const s of sides) {
      const locks = close ? 36 : 15;
      for (let i = 0; i < locks; i++) {
        const a = ((i + 0.4) * PI) / locks;
        lock(
          (t) =>
            cap(
              s * (a + (0.26 + 0.052 * cos(i * 5)) * sin(t * PI)) + 0.048 * t,
              t,
              3.08 + 1.84 * sin(PI * t) + 1.1 * sin(8 * a),
            ),
          close ? 6.4 : 9.2,
          i % 7 ? hair : light,
          0.48,
          16,
        );
      }
      if (close)
        for (let i = 0; i < 16; i++) {
          const a = 0.062 + i * 0.118;
          lock(
            (t) => cap(s * (a + 0.144 * sin(t * PI)) + 0.124 * t, t, 6.8 + 0.61 * sin(8 * a + 6 * t)),
            0.65,
            i % 5 ? hair : light,
            0.63,
            16,
          );
        }
    }
  }
  if (id === 2) {
    // Tricorne, upturned corners, rolled golden braid, rosette and pin.
    const ink = 0x192237;
    bead(0, 104, -12, 107, 63, 121, ink, 32);
    b.sheet(
      n,
      10,
      (u, v) => {
        const a = TAU * u;
        return pt((94 + 4 * v) * sin(a), 59 + 35 * v - 9 * sin(a), (110 + 3 * v) * cos(a) - 12, 0.67 + 0.17 * v);
      },
      ink,
    );
    const brim = (a, v, r = 0) => {
      const roll = (0.5 + 0.5 * cos(3 * a + 0.65)) ** 1.65;
      const x = sin(a) * (85 + 91 * v - 20 * roll * v ** 3 + r);
      return pt(
        x,
        71 - 0.12 * x + v * (6 + roll * 60 * v ** 1.6) + 8 * sin(a * 2 + v),
        cos(a) * (95 + 72 * v - 14 * roll * v ** 3 + r) - 14,
        0.67 + 0.37 * v,
      );
    };
    b.sheet(n, close ? 19 : 9, (u, v) => brim(u * TAU, v), ink, true);
    for (const k of [0.88, 0.98]) b.sheet(n, 2, (u, v) => brim(u * TAU, k - 0.044 * v, 0.8), gilt);
    bead(-71, 108, 137, 18, 17, 9, 0x75212c, 15);
    bead(-71, 108, 145, 9, 9, 6, gilt, 12);
  }
  if (id === 4) {
    bead(-13, 52, -107, 65, 61, 58, hair, 22);
    for (let i = 0; i < (close ? 23 : 10); i++) {
      const a = (TAU * i) / (close ? 23 : 10);
      lock(
        (t) => pt(-13 + 66 * cos(a + 2 * t) * sin(PI * t), 7 + 105 * t, -107 + 58 * sin(a + 2 * t) * sin(PI * t)),
        9,
        i % 5 ? hair : light,
        0.72,
        16,
      );
    }
    b.beam(pt(-112, 55, -102), pt(73, 69, -103), 0.0043, amber, 0.0034, 9, true);
    bead(-112, 55, -102, 7, 7, 7, 0x285f60, 10);
  }
  if (id === 7) {
    const band = (u, v, l = 0) => {
      const a = u * TAU,
        c = cos(a),
        dy = 5 * sin(a * 3 + v);
      const r = 4 * sin(PI * v) + 2 * cos(11 * v + 2 * a) + l;
      return pt((90 + r) * sin(a), 30 + 29 * c + 35 * v + dy, (112 + r - v * 16) * c - 9, 0.88 + 0.12 * cos(9 * v + 2 * a));
    };
    b.sheet(n, 14, (u, v) => band(u, v), 0x98282e);
    for (const s of sides)
      b.sheet(close ? 228 : 96, 2, (u, v) => band(u, 0.49 + 0.34 * s * cos(31 * TAU * u) + 0.042 * v, 1.3), 0xf4c29f);
    for (const s of sides)
      b.sheet(
        12,
        18,
        (u, v) =>
          pt(
            -61 - v * 62 + s * 16 * cos(v * PI) + 29 * u,
            42 - 138 * v + 43 * s * v ** 2,
            -65 - 77 * v + 11 * sin(u * 9 + v),
            0.89 + 0.14 * sin(u * 12 + v),
          ),
        0x98282e,
      );
  }
  if (!wrap) {
    const loose = id === 2 || id === 5;
    for (const s of sides) {
      const count = close ? (loose ? 24 : 17) : 9;
      for (let i = 0; i < count; i++) {
        const a = (id === 4 ? 1.53 : 1.14) + ((id === 4 ? 1.6 : 2) * i) / count;
        const len = loose ? (id === 5 ? 284 : 273) + 65 * sin(7 * i + s) : (id === 4 ? 83 : 156) + 23 * sin(21 * i);
        const curl = (t, d) => {
          const phase = (id === 2 ? 20 : 14) * t + 4 * a + 2 * s + 0.62 * i;
          const drift = loose ? 34 * max(0, t - 0.24) : 7 * t;
          const bend = loose ? 16 : 7;
          const root = 1 - Math.min(1, t * 5);
          return pt(
            s * ((81 + drift + d - 28 * root * root) * sin(a) + bend * cos(phase) * t) + drift * 0.53,
            72 + 17 * root + 7 * root * sin(9 * i) - len * t,
            -7 + (124 + d) * cos(a) + bend * sin(phase) * t - 42 * t + (loose && i < 6 ? 181 * t * t : 0),
          );
        };
        lock((t) => curl(t, 0), close ? (loose ? 12 : 8) : 17, i % 7 ? hair : light, 0.82, close ? 26 : 13, [0, 0, 1], 0.76);
        if (close && loose) {
          lock((t) => curl(t, 9), 1.3, i % 3 ? hair : light, 0.53, 23);
          lock((t) => curl(t, 12.1), 0.63, i % 4 ? light : hair, 0.69, 22);
        }
      }
      for (let i = 0; i < (close ? 8 : 4); i++) {
        const f = i / 9;
        lock(
          (t) =>
            pt(
              s * (11 + 57 * sin(1.74 * t) + 10 * f + 2 * sin(10 * t + f)),
              94 + 16 * f - (109 + 30 * sin(i * 3)) * t,
              82 - 63 * t + 13 * sin(t * 4.2 + f),
            ),
          1.3 + 0.7 * f,
          i % 4 ? hair : light,
          0.67,
          19,
        );
      }
    }
  }
  if (id === 1 || id === 2) {
    for (const s of sides) {
      bead(77 * s, -35, 13, 4, 4, 4, gilt);
      b.sheet(
        24,
        7,
        (u, v) => {
          const a = TAU * u,
            k = TAU * v,
            r = 12 + 2.42 * cos(k);
          return pt(s * (79 + 0.55 * r * cos(a)) + 2 * sin(k), -48 + 1.24 * r * sin(a), 14 + 0.89 * r * cos(a) - s * sin(k));
        },
        gilt,
      );
      if (id === 2) bead(79 * s, -66, 14, 4, 7, 4, pearl);
    }
  }
}
