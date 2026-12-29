import { attires, headwear } from './sitters.mjs';
import { Texture3D, createStandardMaterial3D } from '@egret/engine/world3d';
// A single skin from occiput to chin. Model space is in millimetres, +Z forward.
// The centre profile and the side of the jaw have independent curvature.
const { PI, cos, sin, sqrt, exp, abs, pow, max, min } = Math;
const gauss = (x) => exp(-x * x),
  sat = (x) => max(0, min(1, x)),
  mix = (a, b, t) => a + (b - a) * t;
function ease(t) {
  t = sat(t);
  return t * t * (3 - 2 * t);
}
const skull = [
  // elevation, half breadth, front plane, ear plane, back
  [-113, 1, 56, 54, 53],
  [-110, 18, 69, 48, 38],
  [-102, 29, 78, 32, 12],
  [-88, 45, 80, 9, -27],
  [-73, 57, 82, 0, -48],
  [-57, 62, 82, -2, -68],
  [-37, 68, 81, -4, -83],
  [-17, 73, 81, -4, -98],
  [0, 72, 80, -4, -106],
  [18, 72, 85, -6, -109],
  [42, 73, 85, -9, -105],
  [73, 69, 76, -11, -97],
  [97, 57, 58, -13, -82],
  [112, 39, 33, -14, -60],
  [123, 14, 5, -14, -32],
  [125, 1, -12, -14, -15],
];
function slice(y, foe, sitter) {
  let i = 1;
  while (i < skull.length - 1 && skull[i][0] < y) i++;
  const a = skull[i - 1],
    b = skull[i],
    prev = skull[max(0, i - 2)],
    next = skull[min(skull.length - 1, i + 1)];
  const dy = b[0] - a[0],
    t = sat((y - a[0]) / dy);
  const val = (k) =>
    mix(a[k], b[k], ease(t)) +
    t * (1 - t) * dy * (((1 - t) * (b[k] - prev[k])) / (b[0] - prev[0]) - (t * (next[k] - a[k])) / (next[0] - a[0]));
  return [
    val(1) * (sitter ? 1 + (sitter.jaw - 1) * gauss((y + 69) / 34) : foe ? 1.03 + 0.105 * gauss((y + 75) / 30) : 1),
    val(2),
    val(3),
    val(4),
  ];
}
// Each model has its own front-lit albedo study. Unwrap by longitude,
// never project a second pair of features onto a temple or the back.
let faceMaterial;
function checkLevel(pixels, w, h, small) {
  if (w !== (small ? 320 : 1774) || h !== (small ? 160 : 887) || pixels.byteLength !== w * h * 4)
    throw Error('Invalid portrait texture');
}
export function setPortrait(pixels, w, h, small = false) {
  checkLevel(pixels, w, h, small);
  // Reserve an unpainted strip for vertex-dyed locks, earrings and headgear.
  const strip = Math.ceil(w * 64 / 1774);
  for (let y = 0; y < h; y++) pixels.fill(255, y * w * 4, (y * w + strip) * 4);
  const source = { width: w, height: h, data: new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength) };
  if (faceMaterial) {
    if (!small) faceMaterial.map.setSource(source);
    return;
  }
  const map = new Texture3D(
    source,
    { name: 'Shen Yan and the privateer', colorSpace: 'srgb', anisotropy: 4 },
  );
  faceMaterial = createStandardMaterial3D({
    side: 'double',
    map,
    vertexColors: true,
    roughness: 0.66,
    metallic: 0,
    environmentIntensity: 0.68,
  });
}
function skinUV(x, y, z, foe) {
  const edge = sat((abs(x) - 42) / 32),
    lower = ease((-y - 48) / 54);
  const px = foe ? 1331 + x * (4.17 - 0.38 * edge + 0.23 * lower) : 449 + x * (4.37 - 0.68 * edge - 0.07 * lower);
  const py = foe ? 352 - y * (4.22 + 0.36 * lower) : 369 - y * (4.44 - 0.137 * lower);
  // Keep the ear/temple sampler inside the skin. The back of the head
  // always samples a featureless piece of cheek.
  const amount = ease((z - 9) / 41);
  const cheek = (foe ? 1331 : 449) + Math.sign(x) * (foe ? 232 : 194);
  return [
    mix(cheek, px, amount) / 1774,
    mix(476 - 0.77 * y, max(42, min(foe ? 850 : 838, py + lower * ease((abs(x) - 16) / 33) * -41)), amount) / 887,
  ];
}
const pt = (x, y, z, k = 1, c) => [x * 0.001, y * 0.001, z * 0.001, k, c];
const plane = (x, y, row) => {
  const [w, f, c] = row;
  return c + (f - c) * Math.sqrt(max(0, 1 - pow(min(1, abs(x) / w), 2.45)));
};
function facial(x, y, row, foe, sitter) {
  const X = abs(x),
    r = X / row[0],
    nose = sitter?.nose ?? (foe ? 1.08 : 1);
  // Supraorbital ridge, orbicularis, lids and a recessed inner canthus.
  const browY = 11 + (X - 24) * 0.146;
  const eyeY = -0.9 + (X - 31) * 0.085;
  const ocular = gauss((X - 31) / 17);
  const orbit = ocular * (4.4 * gauss((y - browY) / 7) - 7.3 * gauss((y - eyeY) / 11) + 3.3 * gauss((y - eyeY) / 4.2));
  const cheek = 5 * gauss((X - 46) / 23) * gauss((y + 15) / 17) - 2.1 * gauss((X - 46) / 13) * gauss((y + 46) / 18);
  const bridge = gauss(X / (10 + 2 * gauss((y + 34) / 13))) * (13 * gauss((y + 24) / 25) + 10.3 * gauss((y + 37) / 8.1));
  const ala = 7.4 * gauss((X - 11) / 5.3) * gauss((y + 42) / 6.5) - 2.3 * gauss((X - 8) / 3) * gauss((y + 46) / 2.4);
  const lips =
    gauss(X / 21) *
    (3.5 * gauss((y + 59) / 15) + 3.25 * gauss((y + 64) / 3.5) + 4.3 * gauss((y + 71) / 4) - 2.2 * gauss((y + 80) / 4));
  const jaw = 3.2 * gauss(X / 19) * gauss((y + 95) / 11);
  return plane(x, y, row) + (orbit + cheek + (bridge + ala) * nose + lips + jaw) * (1 - ease((r - 0.75) / 0.25));
}
// Coordinates in the original atlas, measured at the eyes, nose base,
// lip seam and chin. Rescaling independently above and below the mouth
// keeps the smile on the lips and leaves the brow free to catch the sun.
const studies = [
  null,
  [677, 185, 62, 62, 266, 303, 380, 135],
  [1111, 186, 60, 59, 270, 305, 379, 130],
  [1557, 170, 60, 62, 252, 291, 394, 141],
  [235, 626, 57, 58, 712, 749, 820, 135],
  [674, 605, 59, 60, 686, 725, 812, 139],
  [1112, 599, 58, 59, 677, 720, 829, 140],
  [1564, 628, 56, 59, 714, 750, 823, 130],
];
function studyUV(x, y, z, id) {
  const [cx, eyes, left, right, nose, mouth, chin] = studies[id];
  const distance = x < 0 ? left : right;
  const cheek = abs(x),
    sign = x < 0 ? -1 : 1;
  const px = cheek <= 31 ? (cheek * distance) / 31 : distance + (cheek - 31) * 1.62;
  const h = -y;
  const py =
    h < 0
      ? eyes + h * 1.91
      : h < 44
        ? mix(eyes, nose, h / 44)
        : h < 66
          ? mix(nose, mouth, (h - 44) / 22)
          : mix(mouth, chin, (h - 66) / 47);
  const blend = ease((z - 9) / 37);
  const tilt = ease((h - 54) / 50) * ease((cheek - 13) / 36);
  return [(cx + sign * mix(93, px, blend)) / 1774, mix(eyes + 49 - 0.22 * y, max(eyes - 135, py - tilt * 17), blend) / 887];
}
export function sculpt(b, foe, close = false, id = 0) {
  const sitter = attires[id];
  const uvAt = id ? (x, y, z) => studyUV(x, y, z, id) : skinUV;

  const skin = sitter?.skin ?? (foe ? 0xc28b68 : 0xe2a982),
    shade = sitter?.skin ?? (foe ? 0xae7656 : 0xc28765),
    hair = sitter?.hair ?? (foe ? 0x362831 : 0x19161a);
  const surface = (x, y) => facial(x, y, slice(y, foe, sitter), foe, sitter);
  const portrait = id ? companions : faceMaterial,
    nx = close ? 132 : 76,
    ny = close ? 124 : 70;
  const uv = [];
  const attachments = [];
  if (portrait) b.skin = { material: portrait, uv, attachments, close };
  const dye = (c, u, v) => {
    if (portrait) attachments.push([c, u / 1774, v / 887]);
  };
  let row;
  b.sheet(
    nx,
    ny,
    (u, v, i) => {
      const t = 2 * u - 1,
        a = 1.185 * t + (PI - 1.185) * t ** 9,
        y = -113 + 238 * v + 9.4 * sin(2 * PI * v);
      if (!i) row = slice(y, foe, sitter);
      const [w, , centre, back] = row,
        x = sin(a) * w,
        f = cos(a);
      const z = f > 0 ? facial(x, y, row, foe, sitter) : centre + (centre - back) * f;
      const shadow = gauss((abs(x) - 30) / 22) * gauss((y - 1) / 12);
      if (portrait) {
        uv.push(...uvAt(x, y, z, foe));
        const light = 0.75 + 0.25 * max(0, f) - 0.11 * shadow - 0.23 * gauss((y + 110) / 7) - 0.25 * gauss((y - 56) / 8);
        return pt(x, y, z, light, 0xffffff);
      }
      return pt(x, y, z, 0.76 + 0.21 * max(0, f) - 0.34 * shadow, skin);
    },
    skin,
  );
  if (portrait) {
    // Separate corneal surfaces. Their crest is in front of the orbit.
    // Each eye samples its own iris from the matching unlit texture.
    const blinks = [];
    for (const s of [-1, 1]) {
      const radius = foe ? 15.6 : 15.4;
      const contour = (u, v) => {
        const x = s * (31 + radius * (2 * u - 1));
        const arch = sin(PI * u) ** 0.76,
          y = -2.7 + (foe ? 2.45 : 3.85) * u + arch * (v * 9.35 - 3.84);
        return [x, y, arch];
      };
      b.sheet(
        24,
        8,
        (u, v) => {
          const [x, y, arch] = contour(u, v);
          const z = surface(x, y) + 0.38 + 1.47 * arch * sin(v * PI);
          uv.push(...uvAt(x, y, z, foe));
          return pt(x, y, z, 0.72 + 0.31 * sin(v * PI));
        },
        0xffffff,
        s < 0,
      );
      b.sheet(
        24,
        4,
        (u, v) => {
          const [x, y, arch] = contour(u, 1);
          const h = y + arch * v * 2.04;
          const z = surface(x, h) + 0.41 + 0.52 * sin(PI * v) * arch;
          const whenShut = h - 10.4 * arch * (1 - v);
          blinks.push([
            b.positions.length + 1,
            h * 0.001,
            z * 0.001,
            whenShut * 0.001,
            (surface(x, whenShut) + 0.41 + 2.95 * arch * sin(PI * v)) * 0.001,
            arch,
          ]);
          uv.push(...uvAt(x, h + 3.4, z, foe));
          return pt(x, h, z, 0.71 + 0.24 * v);
        },
        0xffffff,
        s < 0,
      );
    }
    b.skin.blinks = blinks;
  }
  const bead = (x, y, z, w, h, d, c, n = 8) => b.oval(pt(x, y, z), w / 1000, h / 1000, d / 1000, c, n, 7);
  // One continuous, tapering, elliptic ribbon per lock. Parallel transported
  // cross-sections avoid the broken ends made by chaining separate cylinders.
  function lock(curve, r, c, d = 0.55, n = 12, axis = [0, 0, 1], flare = 0) {
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const unit = (a) => {
      const s = Math.hypot(...a) || 1;
      return a.map((x) => x / s);
    };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    let A, B, P, R;
    if (!close) n = max(6, Math.ceil(n * 0.61));
    b.sheet(
      close ? 6 : 4,
      n,
      (u, t, i) => {
        if (!i) {
          P = curve(t);
          const p = curve(max(0, t - 0.002)),
            q = curve(min(1, t + 0.002)),
            T = unit(q.slice(0, 3).map((x, j) => x - p[j]));
          if (abs(dot(T, axis)) > 0.993) axis = abs(T[1]) < 0.93 ? [0, 1, 0] : [1, 0, 0];
          A = unit(cross(T, axis));
          B = cross(A, T);
          axis = B;
          R = r * (0.015 + (0.985 - flare) * pow(max(0, sin(PI * t)), 0.69) + flare * (1 - t));
        }
        const x = cos(u * 2 * PI) * R * 0.001,
          z = sin(u * 2 * PI) * R * 0.001 * d;
        return [
          P[0] + x * A[0] + z * B[0],
          P[1] + x * A[1] + z * B[1],
          P[2] + x * A[2] + z * B[2],
          0.83 + 0.16 * cos(PI * 4 * u) + 0.07 * cos(t * 7),
        ];
      },
      c,
      true,
    );
  }
  for (const s of [-1, 1]) {
    if (!portrait) {
      const eye = (u, v) => {
        const x = s * (16.5 + 29 * u),
          y = -3.1 + 2.8 * u + sin(PI * u) * (v * 8.6 - 3.3);
        return pt(x, y, surface(x, y) + 0.66 + 1.4 * sin(PI * u) * sin(PI * v), 0.52 + 0.25 * sin(PI * v));
      };
      b.sheet(18, 6, eye, 0xf0dbbf, s < 0);
      b.sheet(
        20,
        6,
        (u, v) => {
          const p = eye(0.473 + 0.18 * cos(PI * u * 2) * v, 0.505 + 0.48 * sin(PI * u * 2) * v);
          p[2] += 0.00074;
          p[4] = v < 0.59 || v > 0.92 ? 0x19161a : 0x513834;
          return p;
        },
        hair,
        s < 0,
      );
      const dot = eye(0.462, 0.68);
      b.oval([dot[0], dot[1], dot[2] + 0.0009], 0.00098, 0.00092, 0.00049, 0xf8e2c1, 8, 5);
      lock((t) => eye(t, 1), 1.25, 0x241822);
      lock((t) => eye(t, 0), 0.54, 0x974b43);
      lock(
        (t) => {
          const x = s * (12 + 41 * t),
            y = 7 + 7 * t + 3 * sin(PI * t);
          return pt(x, y, surface(x, y) + 1.5);
        },
        foe ? 4 : 2.86,
        hair,
      );
      bead(8 * s, -46, surface(s * 8, -46), 3.35, 1.38, 1.25, 0x805449);
    }
    // Helix and antihelix, tipped slightly back at the top.
    if (portrait) {
      const start = b.positions.length / 3;
      b.sheet(
        12,
        20,
        (u, v, i, j) => {
          const t = 2 * u - 1,
            arch = pow(sin(PI * v), 0.49);
          const x = s * (74 + arch * t * 11 + 2.57 * v),
            y = -44 + 54 * v;
          const z = 3 + arch * (7.3 * cos((t * PI) / 2) + 3 * cos(t * PI * 2)) + (1 - v) * 5 - 6 * v;
          if (id) {
            const [cx, eyes, , , , , , ear] = studies[id];
            dye(start + 13 * j + i, cx + s * (ear + 10 * t * arch - 12 * (1 - v)), eyes + 77 - 88 * v);
            return pt(x, y, z, 0.84 + 0.09 * arch);
          }
          const cx = foe ? (s < 0 ? 1014 : 1652) : s < 0 ? 119 : 770;
          dye(start + 13 * j + i, cx + s * 22 * t * arch - s * 30 * (1 - v), 537 - 189 * v);
          return pt(x, y, z, 0.88 + 0.07 * arch);
        },
        0xffffff,
        s < 0,
      );
      bead(s * 73, -17, -6, 9, 24, 8, shade, 10);
      continue;
    }
    bead(73 * s, -17, -2, 10, 26, 12, shade, 12);
    bead(79 * s, -15, 2, 3, 15, 7, 0x974b43);
    lock((t) => pt(s * (76 + 7 * sin(t * PI)), -9 + 18 * cos(PI * t) - 10 * t, 5 - 11 * sin(t * PI * 1.6)), 3.9, skin, 0.83);
    lock((t) => pt(s * (80 + cos(PI * t)), -25 + 24 * t, 3 + 5 * sin(t * PI)), 2.25, skin);
  }
  if (!portrait) {
    for (const s of [-1, 1])
      b.sheet(
        22,
        5,
        (u, v) => {
          const x = (u - 0.5) * 48,
            y = -67 + 0.93 * cos(x * 0.23) + 2 * (x / 24) ** 2 + s * sin(PI * u) * (s > 0 ? 5.3 : 6.5) * v;
          return pt(x, y, surface(x, y) + 0.3 + 0.8 * sin(PI * v), 0.67 + 0.32 * v);
        },
        s > 0 ? 0x974b43 : 0xc97462,
        s < 0,
      );
  }

  const cap = (a, t, r = 0) => {
    const f = cos(a),
      low = -77 + 148 * ease((f + 0.36) / 1.36) - 12 * cos(3 * a);
    const lat = Math.asin((low - 24) / 115) * (1 - t) + (t * PI) / 2;
    r += 0.94 * sin(35 * a + 1.3 * sin(7 * a + t * 6)) * sin(t * PI) + 1.8 * sin(7 * a - 2 * t) * sin(t * PI);
    return pt((84 + r) * sin(a) * cos(lat), 24 + (115 + r) * sin(lat), (111 + r) * f * cos(lat) - 11, 0.87 + 0.13 * t);
  };
  b.sheet(
    close ? 126 : 66,
    close ? 24 : 14,
    (u, t) => {
      const p = cap(2 * PI * u, t);
      p[3] *= 0.84 + 0.21 * sin(244 * u + 2 * t) + 0.19 * sin(565 * u + 5 * t);
      return p;
    },
    hair,
  );
  if (id) return headwear(b, id, { pt, lock, bead, cap, close });
  if (foe) {
    if (!portrait)
      for (const s of [-1, 1]) {
        for (let j = 0; j < 6; j++)
          lock(
            (t) => {
              const x = s * (1 + 32 * t),
                y = -53 - 1.52 * j - 20 * t * t;
              return pt(x, y, surface(x, y) + 5 - 2 * t);
            },
            3.5,
            j % 3 ? hair : 0x513834,
            0.97,
          );
        for (let i = 0; i < 27; i++)
          lock(
            (t) => {
              const x = s * (2 + i * 2.21) * (1 - t * 0.39),
                y = -78 + i * 1.65 - (44 + 4 * sin(i * 73)) * t,
                z = surface(x, max(-100, y));
              return pt(x, y, z + 2 + 4 * t - i * t * 0.61);
            },
            4.1 + 0.98 * sin(i * 22),
            i % 4 ? hair : 0x513834,
            0.94,
            13,
            [0, 0, 1],
            0.39,
          );
      }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 10; j++)
        lock(
          (t) => pt(s * (61 + j * 1.8 + 4 * sin(t * PI)), 58 - 96 * t + 3 * j, 57 - 54 * t - j * 2.7),
          4.2,
          j % 4 ? hair : 0x513834,
          0.64,
          12,
        );
    }
    bead(0, 98, -8, 104, 69, 110, 0x241822, 25);
    const brim = (a, t) =>
      pt(sin(a) * (85 + 78 * t), 74 + 13 * t + 55 * t * t * (0.5 + 0.5 * cos(a * 3)), cos(a) * (99 + 77 * t) - 7);
    b.sheet(56, 7, (u, v) => brim(u * PI * 2, v), 0x413739, true);
    for (const q of [1, 0.894])
      b.sheet(
        72,
        2,
        (u, v) => {
          const p = brim(u * PI * 2, q - 0.018 * v);
          p[1] -= 0.0028;
          return p;
        },
        0x98764a,
      );
    for (const s of [-1, 1]) lock((t) => pt(s * 23 * sin(PI * t), 101 + t * 32, 164 - 9 * sin(PI * t)), 2, 0xc3aa76);
    bead(0, 115, 159, 7, 11, 5, 0x98764a, 12);
  } else {
    // A high bound knot, a gold pin, a central part and locks swept round
    // the temples. The ends separate into smaller ribbons in the wind.
    for (const s of [-1, 1]) {
      for (let i = 15; i < 29; i++) {
        const a = 0.041 + i * 0.106;
        lock(
          (t) =>
            cap(s * (a + (0.06 + 0.038 * cos(a)) * sin(t * PI) + 0.041 * sin(PI * t * 2)), t, 1.28 + 0.78 * sin(PI * t)),
          5.55 + 1.75 * sin(51 * i),
          i % 5 ? 0x19161a : 0x281f26,
          0.31,
          16,
        );
      }
      // A continuous sweep follows the crown. Vary the twist toward the
      // parting so the flow does not read like evenly spaced wire ridges.
      const begin = b.positions.length / 3,
        nu = close ? 56 : 24;
      b.sheet(
        nu,
        close ? 45 : 22,
        (u, v, i, j) => {
          const q = 1.74 * u + v * 0.11,
            a = s * (0.001 + q);
          const t = v * 0.97 + 0.048 * sin(PI * u) * (1 - v);
          const wave = 8 * q - 4 * t + 1.4 * sin(3 * t + 1.75 * q);
          const p = cap(a, t, 3.9 + 1.36 * sin(wave) + 0.48 * sin(wave * 4.1));
          if (portrait) {
            dye(begin + (nu + 1) * j + i, 449 + s * (201 * u + 31 * v + 11 * sin(v * PI * 2 + 6 * u)), 88 - 84 * v);
            p[4] = 0xffffff;
          }
          p[3] = 0.74 + 0.13 * sin(wave) + 0.12 * sin(wave * 3.89) + 0.09 * sin(wave * 10.68);
          return p;
        },
        hair,
        s < 0,
      );
      for (let j = 0; j < 18; j += close ? 1 : 3)
        lock(
          (t) => {
            const a = 0.031 + j * 0.091 + 0.052 * sin(29 * j) + 0.15 * t;
            return cap(s * a, t, 4.42 + 1.2 * sin(8 * a - 4 * t + 1.4 * sin(3 * t + 1.75 * a)));
          },
          0.63 + 0.27 * sin(j * 15),
          j % 4 ? hair : 0x281f26,
          0.47,
          18,
        );
      for (let j = 0; j < 9; j += close ? 1 : 2) {
        const q = j / 9;
        lock(
          (t) =>
            pt(
              s * (26 + 42 * sin(1.71 * t) + 7 * sin(PI * t + 0.62 * j) + 6 * q),
              79 - (92 + 34 * sin(j * 51)) * t + 11 * q,
              91 - 61 * t + 9 * sin(4 * t) - j * 2.8,
            ),
          0.64 + 0.89 * q,
          0x281f26,
          0.49,
          18,
        );
      }
    }
    bead(-5, 128, -32, 44, 40, 51, hair, 18);
    for (let j = 0; j < 16; j++)
      lock(
        (t) => {
          const a = j * 0.392 + 2.35 * t;
          return pt(-6 + 46 * sin(PI * t) * cos(a), 119 + 51 * t - 6 * t * t, -32 + 51 * sin(PI * t) * sin(a));
        },
        8,
        j % 4 ? hair : 0x281f26,
        0.72,
        15,
      );
    b.beam(pt(-78, 132, -37), pt(69, 120, -43), 0.0045, 0x98764a, 0.003, 10, true);
    bead(-78, 132, -37, 6, 6, 6, 0xc3aa76);
    for (let j = 0; j < 13; j++) {
      const a = (2 * PI * j) / 13;
      lock(
        (t) =>
          pt(
            -7 + 16 * sin(a) + 51 * t * t + 10 * sin(7 * t + a),
            126 - (248 + 27 * sin(71 * j)) * t + 12 * sin(PI * t),
            -48 - 99 * sin(t * 1.61) + 19 * cos(a) - 22 * t * t,
          ),
        14,
        j % 4 ? hair : 0x281f26,
        0.56,
        18,
        [0, 0, 1],
        0.3,
      );
    }
  }
}
let companions;
export function setCompanions(pixels, w, h, small = false) {
  checkLevel(pixels, w, h, small);
  // A white patch in the unused captain tile is reserved for dyed headgear.
  for (let j = 0; j < Math.ceil(h * 0.08); j++) pixels.fill(255, j * w * 4, (j * w + Math.ceil(w * 0.06)) * 4);
  const source = { width: w, height: h, data: new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength) };
  if (companions) {
    if (!small) companions.map.setSource(source);
    return;
  }
  const map = new Texture3D(
    source,
    { name: 'Crew studies', colorSpace: 'srgb', anisotropy: 4 },
  );
  companions = createStandardMaterial3D({
    side: 'double',
    map,
    vertexColors: true,
    roughness: 0.68,
    metallic: 0,
    environmentIntensity: 0.68,
  });
}
