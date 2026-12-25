// The jelly pandas: a coloured translucent core, a glossy candy shell,
// contrasting opaque face/limbs, and a pattern painted on the belly.
// Native jelly deformation and a volume-balanced animation rig give each
// jump, impact and roll a readable anticipation, contact and recovery.
import {
  Attribute3D,
  Mesh3D,
  Object3D,
  Texture3D,
  createGeometry3D,
  createGlassMaterial3D,
  createJelly3D,
  createSdfGeometry3D,
  sdfSweep,
  createSphereGeometry3D,
  createTorusGeometry3D,
  createStandardMaterial3D,
  createUnlitMaterial3D,
  mat4Compose,
  quatFromEuler,
} from '@egret/engine/world3d';

import { gelFinish } from './panda-gel.mjs';
import { earCharm } from './panda-charms.mjs';

/** Colours are written as they look on screen and converted to the linear values the renderer lights. */
export const linear = (v) => Math.pow(v, 2.2);
const rgb = (hex) => [linear(((hex >> 16) & 255) / 255), linear(((hex >> 8) & 255) / 255), linear((hex & 255) / 255)];

/**
 * Merge shapes into one geometry with a colour per part. Each part is
 * `[geometry, position, scale, colour, rotation]`; rotation is optional Euler
 * angles in radians. Only positions, normals and colours are kept.
 */
export function buildShape(parts) {
  const positions = [],
    normals = [],
    colors = [],
    indices = [];
  const matrix = new Float32Array(16),
    turn = [0, 0, 0, 1];
  for (const [geometry, at, scale, color, rotation] of parts) {
    const p = geometry.getAttribute('position').data,
      n = geometry.getAttribute('normal').data,
      index = geometry.index?.data,
      base = positions.length / 3;
    const s = typeof scale === 'number' ? [scale, scale, scale] : scale,
      c = typeof color === 'number' ? rgb(color) : [linear(color[0]), linear(color[1]), linear(color[2])];
    quatFromEuler(turn, rotation?.[0] ?? 0, rotation?.[1] ?? 0, rotation?.[2] ?? 0);
    mat4Compose(matrix, at, turn, s);
    const m = matrix;
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i],
        y = p[i + 1],
        z = p[i + 2];
      positions.push(
        m[0] * x + m[4] * y + m[8] * z + m[12],
        m[1] * x + m[5] * y + m[9] * z + m[13],
        m[2] * x + m[6] * y + m[10] * z + m[14],
      );
      // Normals take the rotation and the inverse of the scale.
      const nx = n[i] / s[0],
        ny = n[i + 1] / s[1],
        nz = n[i + 2] / s[2];
      const rx = (m[0] * nx) / s[0] + (m[4] * ny) / s[1] + (m[8] * nz) / s[2],
        ry = (m[1] * nx) / s[0] + (m[5] * ny) / s[1] + (m[9] * nz) / s[2],
        rz = (m[2] * nx) / s[0] + (m[6] * ny) / s[1] + (m[10] * nz) / s[2];
      const length = Math.hypot(rx, ry, rz) || 1;
      normals.push(rx / length, ry / length, rz / length);
      colors.push(c[0], c[1], c[2]);
    }
    if (index) for (let i = 0; i < index.length; i++) indices.push(index[i] + base);
    else for (let i = 0; i < p.length / 3; i++) indices.push(base + i);
  }
  return createGeometry3D({ positions, normals, colors, indices });
}

// ---- belly patterns, painted into a small texture ---------------------------------
const ellipse = (x, y, rx, ry) => (x / rx) ** 2 + (y / ry) ** 2 < 1;
const fract = (v) => v - Math.floor(v);
const PATTERNS = {
  // Each returns the ink strength in local coordinates on the belly, from 0 to 1.
  spots: (x, y) =>
    Number(
      ellipse(x, y - 0.32, 0.14, 0.16) ||
        ellipse(Math.abs(x) - 0.39, y - 0.06, 0.15, 0.16) ||
        ellipse(Math.abs(x) - 0.22, y + 0.3, 0.14, 0.15),
    ),
  stripes: (x, y) => Number(Math.abs(x) < 0.68 && Math.abs(Math.abs(y - x * 0.12) - 0.21) < 0.1),
  checks: (x, y) => {
    if (Math.abs(x) >= 0.66 || Math.abs(y) >= 0.45) return 0;
    return (Math.floor((x + 0.66) / 0.33) + Math.floor((y + 0.45) / 0.3)) % 2 ? 1 : 0.26;
  },
  waves: (x, y) => Number(Math.abs(x) < 0.66 && Math.abs(Math.abs(y - Math.sin(x * 6) * 0.11) - 0.19) < 0.092),
  swirl: (x, y) => {
    const radius = Math.hypot(x, y);
    if (radius < 0.09 || radius > 0.68) return 0;
    const turn = fract(Math.atan2(y, x) / (Math.PI * 2) + 2 - radius * 2.15);
    return Number(Math.abs(turn - 0.5) < 0.125);
  },
  hearts: (x, y) => {
    const hx = x * 1.6,
      hy = y * 1.85 + 0.12,
      a = hx * hx + hy * hy - 1;
    return Number(a * a * a - hx * hx * hy * hy * hy < 0);
  },
  stars: (x, y) => {
    const angle = Math.atan2(x, y),
      reach = 0.46 + 0.18 * Math.cos(angle * 5);
    return Number(Math.hypot(x, y) < reach);
  },
  leaves: (x, y) => {
    const a = ellipse(x + 0.32, y - 0.21 - (x + 0.32) * 0.51, 0.377, 0.087);
    const b = ellipse(x + 0.153 - (y - 0.007) * 0.62, y - 0.007, 0.093, 0.407);
    const c = ellipse(x - 0.213 + (y + 0.033) * 0.38, y + 0.033, 0.092, 0.47);
    const d = ellipse(x - 0.367, y - 0.184 + (x - 0.367) * 0.68, 0.333, 0.088);
    return Number(a || b || c || d);
  },
};
const patternCache = new WeakMap();
/** Paint a large belly mark and a softer matching mark visible from behind.
 * Reuse the immutable texture across title previews, parties and restarts.
 * Four sub-pixel samples keep the small stamped edges from stair-stepping
 * without increasing the texture dimensions or geometry budget.
 */
function patternTexture(skin) {
  const cached = patternCache.get(skin);
  if (cached && cached.patch === skin.patch && cached.pattern === skin.pattern && !cached.texture.isDisposed)
    return cached.texture;
  const width = 384,
    height = 192,
    data = new Uint8Array(width * height * 4),
    paint = PATTERNS[skin.pattern] ?? PATTERNS.spots,
    ink = [((skin.patch >> 16) & 255) / 255, ((skin.patch >> 8) & 255) / 255, (skin.patch & 255) / 255];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      // The sphere faces +Z at u = 1/4 and -Z at u = 3/4.
      const front = x < width / 2,
        sx = (front ? 10.2 : 9.6) / width,
        sy = 6.7 / height;
      const u = (x + 0.5) * sx - (front ? 0.25 : 0.75) * sx * width;
      const v = (y + 0.5) * sy - (front ? 0.464 : 0.563) * sy * height;
      let mark = 0;
      if (Math.abs(u) < 0.93 && Math.abs(v) < 0.88) {
        const sample = (dx, dy) => {
          const px = u + dx * sx,
            py = v + dy * sy;
          return Math.abs(px) < 0.9 && Math.abs(py) < 0.85 ? paint(px, py) : 0;
        };
        mark =
          ((sample(-0.25, -0.25) + sample(0.25, -0.25) + sample(-0.25, 0.25) + sample(0.25, 0.25)) * (front ? 0.94 : 0.68)) / 4;
      }
      const soft = 0.96 + 0.04 * (1 - y / height),
        o = (y * width + x) * 4;
      data[o] = 255 * soft * (1 + (ink[0] - 1) * mark);
      data[o + 1] = 255 * soft * (1 + (ink[1] - 1) * mark);
      data[o + 2] = 255 * soft * (1 + (ink[2] - 1) * mark);
      data[o + 3] = 255; // stored as sRGB bytes
    }
  const texture = new Texture3D(
    { width, height, data },
    {
      wrapS: 'repeat',
      wrapT: 'clamp',
      minFilter: 'linear',
      magFilter: 'linear',
      mipmaps: true,
      anisotropy: 4,
    },
  );
  patternCache.set(skin, { patch: skin.patch, pattern: skin.pattern, texture });
  return texture;
}

// The portraits' expressions also read in 3D through ear shape, eyes and posture.
const FEATURES = {
  bamboo: { earTilt: 0.19, earSpan: 0.383, earY: 0.402, eyeOpen: 0.92, eyeTilt: 0.13, smile: .027, bellyWidth: 0.683, cheek: 0xff8482 },
  peach: {
    earSize: 1.07,
    earY: 0.39,
    earTilt: 0.13,
    eyeOpen: 0.62,
    eyeTilt: -0.13,
    headTilt: 0.08,
    smile: 0.024,
    cheek: 0xff9cab,
  },
  ocean: { earSpan: 0.39, earTilt: 0.37, eyeOpen: 0.96, eyeTilt: 0.18, headTilt: -0.06, smile: 0.017, cheek: 0xffa7bf },
  mango: { earSize: 1.04, earTilt: 0.05, eyeOpen: 0.58, eyeTilt: -0.19, headTilt: -0.07, bellyWidth: 0.69, cheek: 0xff9b92 },
  grape: { earY: 0.42, earTilt: 0.12, eyeOpen: 1.08, wink: 1, headTilt: 0.12, bellyWidth: 0.62, smile: 0.024, cheek: 0xffccdf },
  classic: { earSpan: 0.4, earSize: 1.08, eyeOpen: 1.08, headTilt: -0.03, bellyWidth: 0.67, cheek: 0xffaabf },
  cherry: { earSpan: 0.37, earTilt: 0.24, eyeOpen: 1.08, wink: -1, headTilt: -0.11, smile: 0.023, cheek: 0xffdfd0 },
  mint: {
    earSpan: 0.38,
    earY: 0.38,
    earTilt: 0.17,
    eyeOpen: 0.63,
    eyeTilt: -0.14,
    bellyWidth: 0.69,
    smile: 0.028,
    cheek: 0xffb3bd,
  },
};

const ball = createSphereGeometry3D({ radius: 1, widthSegments: 28, heightSegments: 18 });
const smallBall = createSphereGeometry3D({ radius: 1, widthSegments: 14, heightSegments: 8 });
const bead = createSphereGeometry3D({ radius: 1, widthSegments: 10, heightSegments: 6 });
const fleck = createSphereGeometry3D({ radius: 1, widthSegments: 6, heightSegments: 4 });
const headWidth = 0.729,
  headHeight = 0.566,
  headDepth = 0.566;
const cheekCurve = 0.104;

// Broader at the cheeks, narrower at the crown. Transform smooth normals
// with the inverse transpose of the same taper, including both UV poles.
function mochiHead() {
  const geometry = createSphereGeometry3D({ radius: 1, widthSegments: 36, heightSegments: 22 });
  const p = geometry.getAttribute('position').data,
    n = geometry.getAttribute('normal').data;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i],
      y = p[i + 1],
      z = p[i + 2],
      taper = 1 - y * cheekCurve;
    p[i] *= taper;
    p[i + 2] *= taper;
    const ny = y * taper + cheekCurve * (x * x + z * z),
      d = Math.hypot(x, ny, z);
    n[i] = x / d;
    n[i + 1] = ny / d;
    n[i + 2] = z / d;
  }
  geometry.invalidateBounds();
  return geometry;
}
const face = mochiHead();
function faceZ(x, y) {
  const h = y / headHeight;
  return headDepth * Math.sqrt(Math.max(0, (1 - h * h) * (1 - h * cheekCurve) ** 2 - (x / headWidth) ** 2));
}

// Bend markings around the cheek instead of balancing flat discs at
// different angles. Their rear halves are embedded in the gel.
function marking(x, y, width, height, depth, tilt) {
  const geometry = buildShape([[smallBall, [x, y, 0], [width, height, depth], 0xffffff, [0, 0, tilt]]]);
  const p = geometry.getAttribute('position').data;
  for (let i = 0; i < p.length; i += 3) p[i + 2] += faceZ(p[i], p[i + 1]);
  geometry.computeNormals();
  geometry.invalidateBounds();
  return geometry;
}
const patches = [-1, 1].map((side) => marking(side * 0.309, -0.019, 0.22, 0.166, 0.022, -side * 0.55));
const blush = [-1, 1].map((side) => {
  const shape = marking(side * 0.394, -0.197, 0.159, 0.096, 0.032, side * 0.12);
  const rgba = new Float32Array(shape.vertexCount * 4).fill(1);
  const sphere = smallBall.getAttribute('position').data;
  for (let i = 0; i < shape.vertexCount; i++) rgba[i * 4 + 3] = Math.max(0, sphere[i * 3 + 2]) ** 3;
  return shape.setAttribute('color', new Attribute3D(rgba, 4));
});

// A single multi-coloured silhouette per limb. Each skin owns one set,
// reused on both quality paths and across all preview / round changes.
const scarfColors = {
  bamboo: 0xf8201e,
  peach: 0xe40d4c,
  ocean: 0xff5815,
  mango: 0x008e83,
  grape: 0xff446a,
  classic: 0xf8201e,
  cherry: 0x007577,
  mint: 0xed2c49,
};
const loop = createTorusGeometry3D({ radius: 1, tube: 0.154, radialSegments: 8, tubularSegments: 24 });
function collar(tint) {
  return buildShape([
    [loop, [0, 0.017, 0], [0.43, 0.407, 0.49], tint, [Math.PI / 2, 0, 0]],
    [loop, [0, -0.025, 0], [0.41, 0.41, 0.42], tint, [Math.PI / 2, 0, 0.08]],
    [bead, [0, 0.012, 0.449], [0.13, 0.086, 0.058], tint],
    [smallBall, [0, -0.045, 0.496], 0.093, 0xffb012],
    [bead, [-0.033, -0.007, 0.573], [0.027, 0.017, 0.012], 0xfff6c4, [0, 0, 0.6]],
    [fleck, [0, -0.054, 0.588], 0.016, 0x51231c],
    [fleck, [0, -0.079, 0.581], [0.007, 0.029, 0.01], 0x51231c, [0.38, 0, 0]],
  ]);
}

// Mesh two folded scarf tails once for the cast. Both bend from the
// shoulder, carrying the blossom on the rear face of the longer wave.
const silkWave = createSdfGeometry3D(sdfSweep([
  [0,0,0],[-.17,-.06,.01],[-.38,.05,-.045],[-.54,.12,-.14],[-.65,.035,-.15]
], [.066,.088,.11,.101,.075], { facing: [0,0,1], aspect: .50 }), { resolution: 15, occlusion: 0 });
const silkFold = createSdfGeometry3D(sdfSweep([
  [0,0,0],[-.15,-.095,.046],[-.33,-.125,.01],[-.48,-.09,-.035]
], [.055,.075,.091,.06], { facing: [0,0,1], aspect: .58 }), { resolution: 11, occlusion: 0 });
function silk(tint) {
  return buildShape([
    [silkWave, [0,0,0], 1, tint],
    [silkFold, [0,0,0], 1, tint],
    ...[0, 1, 2, 3, 4].map((i) => [
      fleck,
      [-0.536 + 0.044 * Math.cos(i * 1.257), 0.116 + 0.044 * Math.sin(i * 1.257), -0.187],
      0.028,
      0xffd657,
    ]),
  ]);
}

const trimmings = new WeakMap();
function trim(skin) {
  const cached = trimmings.get(skin);
  if (cached && !Object.values(cached).some((g) => g.isDisposed)) return cached;
  const ear = [
    [smallBall, [0, 0, 0], [0.223, 0.219, 0.151], skin.patch],
    [bead, [0, 0.018, 0.112], [0.139, 0.138, 0.055], skin.body],
    [fleck, [-0.061, 0.092, 0.151], [0.042, 0.018, 0.013], skin.accent ?? 0xffffff, [0, 0, 0.55]],
  ];
  const silkColor = scarfColors[skin.key] ?? scarfColors.bamboo;
  const pieces = {
    collar: collar(silkColor),
    silk: silk(silkColor),
    nose: nose(skin.key === 'bamboo'),
    left: buildShape(ear),
    right: buildShape([...ear, ...earCharm(skin.key, bead)]),
    paw: buildShape([
      [smallBall, [0, -0.126, 0], [0.172, 0.242, 0.17], skin.patch],
      [bead, [0, -0.305, 0.081], [0.08, 0.061, 0.081], skin.body, [-0.55, 0, 0]],
      ...[-1, 0, 1].map((i) => [fleck, [i * 0.079, -0.355 + 0.019 * Math.abs(i), -0.037], 0.036, skin.body]),
    ]),
    foot: buildShape([
      [smallBall, [0, -0.083, 0.044], [0.206, 0.176, 0.242], skin.patch],
      [bead, [0, -0.132, 0.254], [0.085, 0.068, 0.042], skin.body],
      ...[-1, 0, 1].map((i) => [
        fleck,
        [i * 0.075, -0.044 + 0.02 * (1 - Math.abs(i)), 0.249 - Math.abs(i) * 0.009],
        [0.032, 0.037, 0.021],
        skin.body,
      ]),
    ]),
  };
  trimmings.set(skin, pieces);
  return pieces;
}

// Dark limbal rim and warm reflected light across the lower iris.
function amberEyes() {
  const shape = buildShape([[smallBall, [0, 0, 0], [0.113, 0.124, 0.05], 0x150b1e]]);
  const positions = smallBall.getAttribute('position').data;
  const colors = shape.getAttribute('color').data;
  for (let i = 0; i < positions.length; i += 3) {
    const y = positions[i + 1],
      z = positions[i + 2];
    const honey = Math.max(0, -y) * Math.max(0, 1 - Math.abs(z - 0.51) * 2);
    colors[i] += honey * 0.32;
    colors[i + 1] += honey * 0.122;
    colors[i + 2] += honey * 0.008;
  }
  return shape;
}
const iris = amberEyes();
const lid = buildShape(
  [-1, 1].map((side) => [bead, [side * 0.042, 0, 0.019], [0.059, 0.017, 0.019], 0x201021, [0, 0, -side * 0.43]]),
);
const spark = buildShape([
  [bead, [-0.019, 0.041, 0.049], [0.031, 0.03, 0.011], [1.62, 1.58, 1.5]],
  [fleck, [0.034, -0.035, 0.049], 0.015, 0xffffff],
]);
// A four-point reflection replaces the two round catchlights during a trick.
// Shared by the whole party, using the existing draw and material.
const star = buildShape([
  [fleck, [-.014, .026, .051], [.024, .067, .011], [1.8, 1.58, .95]],
  [fleck, [-.014, .026, .051], [.054, .025, .011], [1.8, 1.58, .95]],
  [fleck, [.036, -.037, .049], .017, 0xffffff],
]);
function nose(sprout) {
  return buildShape([
    ...[-1, 1].map((side) => [
      bead,
      [side * 0.224, 0.219, faceZ(0.224, 0.219)],
      [0.056, 0.021, 0.022],
      0x572c1c,
      [-0.6, side * 0.23, side * 0.09],
    ]),
    ...(sprout
      ? [
          [bead, [0, 0.563, 0.009], [0.034, 0.097, 0.034], 0x6abb0c],
          [bead, [-0.113, 0.663, 0.018], [0.067, 0.16, 0.033], 0x9edb17, [0, 0, 1.13]],
          [bead, [0.105, 0.694, 0.018], [0.074, 0.171, 0.036], 0x6bcd13, [0, 0, -0.79]],
        ]
      : []),
    [smallBall, [0, -0.125, 0.543], [0.166, 0.113, 0.064], 0xfff3dc],
    [bead, [0, -0.076, 0.606], [0.061, 0.039, 0.029], 0x2a1028],
    [fleck, [-0.019, -0.062, 0.63], [0.019, 0.008, 0.006], 0xfce1c6],
  ]);
}
function smileGeometry() {
  const geometry = buildShape([
    [smallBall, [0, 0, 0], [1, 1, 0.012], 0x450f23],
    [smallBall, [0, -0.4, 0.009], [0.7, 0.48, 0.006], 0xfe6282],
  ]);
  const p = geometry.getAttribute('position').data;
  for (let i = 0; i < p.length; i += 3) p[i + 1] += p[i] * p[i] * 0.86;
  geometry.invalidateBounds();
  return geometry;
}
const grin = smileGeometry();
const GLOW = 0.059;
const shine = createUnlitMaterial3D({ vertexColors: true, opacity: 0.96, alphaMode: 'blend', depthWrite: false });
const eyeWhite = createUnlitMaterial3D({ color: 0xfff5e6 });
const ink = createUnlitMaterial3D({ vertexColors: true });
const enamel = createStandardMaterial3D({ vertexColors: true, roughness: 0.37, environmentIntensity: 0.75 });
enamel.clearcoat = 0.32;
enamel.clearcoatRoughness = 0.28;

const TURN = 2 * Math.PI;
const RESTED = 0.62;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

/** The contact pose reads for roughly one frame, then the gel springs through rest. */
function rebound(age, frequency, damping, hold = .025) {
  if (age >= RESTED) return 0;
  const recovery = Math.max(0, age - hold);
  return Math.exp(-damping * recovery) * Math.cos(TURN * frequency * recovery);
}

/**
 * Build one panda. With `jelly` false the body uses a plain glossy material,
 * for devices where the see-through pass is too slow.
 */
export function createPanda(skin, jelly = true) {
  const {
    bellyWidth = 0.64,
    earSpan = 0.36,
    earY = 0.36,
    earSize = 1,
    earTilt = 0.2,
    eyeOpen = 1,
    eyeTilt = 0,
    headTilt = 0,
    smile = 0.014,
    wink = 0,
    cheek = 0xffa9be,
  } = FEATURES[skin.key] ?? {};
  const tint = rgb(skin.body),
    map = patternTexture(skin);
  const cheekMaterial = createUnlitMaterial3D({
    color: cheek,
    vertexColors: true,
    opacity: 0.9,
    alphaMode: 'blend',
    depthWrite: false,
  });
  // A gummy has both a coloured core and a soft lacquer highlight. Limit
  // transmission to the body/head/tail; opaque chocolate-like patches and
  // limbs stay readable against the refracting head and reduce blend draws.
  const bodyMaterial = jelly
    ? createGlassMaterial3D({
        color: skin.body,
        map,
        roughness: 0.22,
        thickness: 0.48,
        ior: 1.39,
        transmission: 0.61,
        environmentIntensity: 1.2,
      })
    : createStandardMaterial3D({ color: skin.body, map, roughness: 0.3, environmentIntensity: 1.1 });
  const headMaterial = jelly
    ? createGlassMaterial3D({
        color: skin.body,
        roughness: 0.24,
        thickness: 0.37,
        ior: 1.39,
        transmission: 0.38,
        environmentIntensity: 1.2,
      })
    : createStandardMaterial3D({ color: skin.body, roughness: 0.26, environmentIntensity: 1.1 });
  const patchMaterial = createStandardMaterial3D({ color: skin.key === 'bamboo' ? 0x399853 : skin.patch, roughness: 0.66, environmentIntensity: 0.4 });
  if (jelly) {
    for (const material of [bodyMaterial, headMaterial]) {
      material.attenuationColor.set(tint);
      material.attenuationDistance = 1.35;
    }
  }
  // Native clearcoat adds a second, soft highlight without extra geometry.
  for (const material of [bodyMaterial, headMaterial]) {
    material.clearcoat = 0.62;
    material.clearcoatRoughness = 0.18;
    material.setEmissive(tint);
    material.emissiveIntensity = GLOW;
  }
  patchMaterial.clearcoat = 0.06;
  patchMaterial.clearcoatRoughness = 0.22;

  // root: where the panda stands and which way it faces.
  // pose: slow, held shapes (crouching to charge a jump, lying down).
  // pivot: the middle of the body, so a roll spins around it.
  const root = new Object3D(),
    pose = new Object3D(),
    pivot = new Object3D();
  root.addChild(pose);
  pose.addChild(pivot);
  pivot.setPosition(0, 0.78, 0);
  /** Add one scaled ball to the panda. */
  const piece = (geometry, material, x, y, z, sx, sy = sx, sz = sx, parent = pivot) => {
    const mesh = new Mesh3D(geometry, material);
    mesh.setPosition(x, y, z);
    mesh.setScale(sx, sy, sz);
    mesh.castShadow = true;
    parent.addChild(mesh);
    return mesh;
  };
  const detail = (...args) => {
    const mesh = piece(...args);
    mesh.castShadow = false;
    return mesh;
  };
  const decorations = trim(skin);
  const glowing = [piece(ball, bodyMaterial, 0, -0.2, 0, bellyWidth * 0.853, 0.5, 0.493)];
  const head = new Object3D();
  head.setPosition(0, 0.626, 0.028);
  pivot.addChild(head);
  glowing.push(piece(face, headMaterial, 0, 0, 0, headWidth, headHeight, headDepth, head));
  const earL = piece(decorations.left, enamel, -earSpan - 0.095, earY + 0.012, -0.026, earSize, earSize, 1, head);
  const earR = piece(decorations.right, enamel, earSpan + 0.095, earY + 0.012, -0.026, earSize, earSize, 1, head);
  const ears = [earL,earR];
  const eyes = [];
  for (const side of [-1, 1]) {
    const i = side > 0 ? 1 : 0;
    piece(patches[i], patchMaterial, 0, 0, 0, 1, 1, 1, head);
    const eye = new Object3D();
    eye.setPosition(side * 0.251, -0.016, faceZ(0.251, -0.016) + 0.022);
    eye.setRotation(-0.045, side * 0.242, side * eyeTilt * 0.18);
    head.addChild(eye);
    const white = detail(smallBall, eyeWhite, 0, 0, 0, 0.129, 0.141, 0.036, eye);
    const pupil = detail(iris, ink, 0, 0, 0.023, 1, 1, 1, eye);
    const light = detail(spark, shine, 0, 0, 0.023, 1, 1, 1, eye);
    eyes.push({ side, eye, white, pupil, light, winks: side === wink });
    detail(blush[i], cheekMaterial, 0, 0, 0, 1, 1, 1, head);
  }
  detail(decorations.nose, enamel, 0, 0, 0, 1, 1, 1, head);
  const mouth = detail(grin, ink, 0, -0.173, 0.6, 0.088, 0.046, 1, head);
  const scarf = detail(decorations.collar, enamel, 0, 0.136, 0, 1, 1, 1);
  const ribbon = detail(decorations.silk, enamel, -0.325, 0.148, -0.285, 1, 1, 1);
  ribbon.name = 'Festival scarf tails';
  const armL = new Object3D(),
    armR = new Object3D(),
    legL = new Object3D(),
    legR = new Object3D();
  for (const limb of [armL, armR, legL, legR]) pivot.addChild(limb);
  const paws = [armL, armR].map((arm) => piece(decorations.paw, enamel, 0, 0, 0, 1, 1, 1, arm));
  const feet = [legL, legR].map((leg) => piece(decorations.foot, enamel, 0, 0, 0, 1, 1, 1, leg));
  glowing.push(piece(smallBall, headMaterial, 0, -0.333, -0.464, 0.143));
  // The engine's jelly reshapes every mesh under the panda: it flattens along
  // each knock, springs back and lets the head trail behind sudden moves.
  // Feed lateral velocity explicitly. Launch and contact supply their own
  // vertical impulses. Inferring Y again from the root would cancel takeoff
  // and double the landing compression, especially across hit-stop frames.
  const linearVelocity = new Float32Array(3);
  const wobble = createJelly3D(root, {
    body: {linearVelocity},
    stiffness: 3.4,
    damping: 0.24,
    squash: 0.25,
    sensitivity: 0.028,
    wobble: 0.019,
    height: 1.75,
    base: 0,
    idle: 0.021,
    idleRate: 0.55,
  });
  gelFinish(wobble, [...glowing, earL, earR, ...paws, ...feet]);
  // The jelly gave each mesh its own material; these are the ones that flash when hurt.
  const glowMaterials = glowing.map((mesh) => mesh.material);
  const prism = [0, 0, 0];
  const UP = [0, 1, 0],
    knock = [0, 0, 0];

  let seen = false,
    wasGrounded = true,
    gait = 0,
    forwardLean = 0,
    turnBank = 0,
    rollTuck = 0,
    headFollowPitch = 0,
    headFollowSway = 0,
    pirouette = 1,
    spinSign = 1,
    shining = false,
    momentum = 0,
    takeoffAge = RESTED,
    takeoffStretch = 0,
    landingAge = RESTED,
    landingSquash = 0,
    hurtAge = RESTED,
    hurtStrength = 0,
    hurtX = 0,
    hurtZ = 0;

  const panda = {
    node: root,
    skin,
    jelly: wobble,
    // Held pose: vertical stretch, 1 at rest.
    stretch: 1,
    roll: 0,
    step: 0,
    lie: 0,
    yaw: 0,
    blink: 2 + Math.random() * 3,
    lastX: 0,
    lastY: 0,
    lastZ: 0,
    /** Knock the jelly up (positive) or down (negative); `amount` is a change of speed in metres per second. */
    kick(amount) {
      wobble.impact(UP, amount);
    },
    /** Knock the jelly along the ground, away from a blow at (fromX, fromZ). */
    shove(fromX, fromZ, x, z, amount) {
      knock[0] = x - fromX;
      knock[2] = z - fromZ;
      if (knock[0] || knock[2]) wobble.impact(knock, amount);
    },
    /** Release a loaded jump into a short, taller silhouette. */
    launch(power) {
      const charge = Math.min(1, Math.max(0, power));
      takeoffAge = 0;
      takeoffStretch = 0.16 + 0.11 * charge;
      landingAge = RESTED;
      this.stretch = Math.max(this.stretch, 1);
      wobble.impact(UP, -1.3 - charge);
    },
    /** Ground contact compresses the body before it rebounds. */
    land(fall, slammed = false) {
      landingAge = 0;
      landingSquash = slammed ? 0.36 + Math.min(0.05, fall * 0.012) : Math.min(0.32, 0.16 + fall * 0.035);
      takeoffAge = RESTED;
      this.stretch = Math.min(this.stretch, 1);
      wobble.impact(UP, slammed ? 1.8 : Math.min(1.6, .8 + fall * .3));
    },
    /** Briefly bend away from a hit, using its world-space direction. */
    hurt(dx, dz, amount) {
      const speed = Math.hypot(dx, dz);
      hurtAge = 0;
      hurtStrength = 0.58 + Math.min(0.42, amount / 60);
      hurtX = speed > 0 ? dx / speed : 0;
      hurtZ = speed > 0 ? dz / speed : 0;
      if (speed > 0) this.shove(0, 0, hurtX, hurtZ, 4 + hurtStrength * 2.6);
      else wobble.impact(UP, 2.6);
    },
    /**
     * Follow a simulated panda. `state` carries x, y, z, facing, speedNow,
     * grounded, rolling, slamming, charge, down, hurtFlash and iframe.
     */
    update(dt, state, time) {
      // Turn toward the heading the short way round.
      let turn = state.facing - this.yaw;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      this.yaw += turn * ease(14, dt);
      // Teleports clear the previous movement rather than giving the rig an artificial collision.
      if (seen && Math.hypot(state.x - this.lastX, state.y - this.lastY, state.z - this.lastZ) > 2.5) {
        wobble.reset();
        takeoffAge = landingAge = hurtAge = RESTED;
        gait = forwardLean = turnBank = rollTuck = headFollowPitch = headFollowSway = this.roll = 0;
        pirouette = 1;
        momentum = 0;
        wasGrounded = state.grounded;
      }
      seen = true;
      this.lastX = state.x;
      this.lastY = state.y;
      this.lastZ = state.z;
      root.setPosition(state.x, state.y, state.z);
      root.setRotation(0, this.yaw, 0);

      const moving = state.grounded && state.speedNow > 0.8 && !state.down,
        stepping = moving && !state.rolling,
        pace = Math.min(1, state.speedNow / 6.8),
        loading = state.grounded && state.charge > 0,
        dive = state.slamming && !state.down;
      const motionEase = ease(16, dt);
      // Momentum lingers briefly when braking. Compress along the horizontal
      // contact normal, letting the back of the body catch up before settling.
      const coast = Math.min(1.2, state.speedNow / 10);
      const braking = state.grounded && !state.down ? Math.max(0, momentum - coast) : 0;
      momentum += (coast - momentum) * ease(9, dt);
      const collision = state.impact > 0 ? rebound(.32 - state.impact, 5.2, 12, .034) : 0;
      const trick = state.combo > 0 && !state.grounded && !state.rolling && !dive && !state.down;
      if (takeoffAge === 0 && trick && pirouette === 1) {
        pirouette = 0;
        spinSign = state.combo % 2 ? 1 : -1;
      }
      // Face the camera near the apex. Complete the turn promptly on a slam.
      pirouette = Math.min(1, pirouette + dt * (trick ? 1.12 : 5));
      const spin = pirouette < 1 ? spinSign * TURN *
        (pirouette + .063 * Math.sin(pirouette * TURN) - .043 * Math.sin(pirouette * TURN * 2)) : 0;
      gait += ((stepping ? pace : 0) - gait) * motionEase;
      this.step = (this.step + dt * gait * (6 + state.speedNow * 0.9)) % TURN;
      const swing = Math.sin(this.step) * gait,
        footfall = Math.cos(this.step * 2);
      forwardLean += ((dive ? 0.5 : moving ? pace * 0.3 : 0) - forwardLean) * motionEase;
      turnBank += ((moving ? -Math.max(-0.3, Math.min(0.3, turn * 0.28)) * pace : 0) - turnBank) * motionEase;
      this.lie += ((state.down ? 1 : 0) - this.lie) * ease(6, dt);
      rollTuck += ((state.rolling && !state.down ? 1 : 0) - rollTuck) * ease(state.rolling ? 20 : 10, dt);
      if (state.rolling && !state.down) this.roll = ((this.roll + dt * state.speedNow * 1.6 + Math.PI) % TURN) - Math.PI;
      else this.roll *= Math.exp(-9.5 * dt);

      takeoffAge = Math.min(RESTED, takeoffAge + dt);
      landingAge = Math.min(RESTED, landingAge + dt);
      hurtAge = Math.min(RESTED, hurtAge + dt);
      if (state.grounded && !wasGrounded && !state.down && landingAge > 0.15) {
        // Short drops below the game's landing-SFX threshold still touch down softly.
        landingAge = 0;
        landingSquash = 0.11;
        takeoffAge = RESTED;
      }
      wasGrounded = state.grounded;

      // Hold the two extreme poses through a 50 ms frame. The next lobe
      // returns through rest and settles with the engine's vertex wobble.
      const takeoff = takeoffStretch * rebound(takeoffAge, 3.7, 10.5, .05),
        landing = -landingSquash * rebound(landingAge, 4.6, 8.6, .05),
        flinch = hurtStrength * rebound(hurtAge, 4.2, 10.5);
      const rising = Math.max(0, state.motor?.velocity[1] ?? 0);
      const rest = state.down
        ? 0.6
        : dive
          ? 1.28
          : state.rolling
            ? 0.82
            : loading
              ? 1 - Math.min(0.41, state.charge * 0.56)
              : state.grounded
                ? 1 - 0.018 * gait
                : 1 + Math.min(0.1, rising * 0.008);
      this.stretch += (rest - this.stretch) * motionEase;
      const cosYaw = Math.cos(this.yaw), sinYaw = Math.sin(this.yaw);
      const knockSide = collision ? (state.impactX * cosYaw - state.impactZ * sinYaw) * collision : 0;
      const knockForward = collision ? (state.impactX * sinYaw + state.impactZ * cosYaw) * collision : 0;
      const inertia = collision * .095 - braking * .095;
      const stride = gait * (loading ? 0.017 : 0.066),
        height = Math.max(0.55, Math.min(1.42, this.stretch - stride * footfall + takeoff + landing - flinch * 0.11 + inertia)),
        wide = 1 / Math.sqrt(height),
        // Preserve approximate volume while letting the forward axis
        // stretch slightly in flight/roll, rather than only scaling a sphere.
        directional = 1 + rollTuck * 0.11 + Math.max(0, takeoff) * 0.22 - Math.max(0, -landing) * 0.18
          - braking * .15 + (Math.abs(knockSide) - Math.abs(knockForward)) * .28;
      const spread = Math.max(0, -landing) * .46;
      glowing[0].setScale(bellyWidth * .853 * (1 + spread), .5 / (1 + spread), .493);
      pose.setScale(wide / Math.sqrt(directional), height, wide * Math.sqrt(directional));

      const awaySide = hurtX * cosYaw - hurtZ * sinYaw,
        awayForward = hurtX * sinYaw + hurtZ * cosYaw,
        pitch = forwardLean + awayForward * flinch * 0.34 + knockForward * .24 + braking * .17,
        sway = swing * 0.1 + (1 - gait) * Math.sin(time * 1.8) * 0.02 + turnBank - awaySide * flinch * 0.34 - knockSide * .24,
        bob = gait * (1 - footfall) * 0.028;
      pivot.setRotation(this.roll + pitch - this.lie * 1.45, spin, sway);
      pivot.setPosition(0, 0.78 + bob + landing * 0.07 - this.lie * 0.42, 0);
      // The head's inertia follows the torso instead of moving as a joined
      // solid toy. It recovers fast enough to keep the face readable.
      headFollowPitch += (-pitch * 0.56 + landing * 0.5 - takeoff * 0.48 - headFollowPitch) * ease(11, dt);
      headFollowSway += (-sway * 1.5 - headFollowSway) * ease(10, dt);
      head.setRotation(
        -0.13 + Math.sin(time * 2.3) * 0.045 - (state.charge > 0.1 ? 0.2 : 0) + headFollowPitch - rollTuck * 0.22,
        0,
        headFollowSway + (moving ? headTilt * 0.5 : headTilt),
      );
      const charge = loading ? Math.min(1, state.charge) : 0;
      const reach = dive ? -2.6 : state.grounded ? -0.52 - charge * 0.48 : -1.9;
      // Tuck the paws substantially into the rolling silhouette, then
      // release them through the spring on braking/contact.
      armL.setPosition(-0.507 + rollTuck * 0.14, 0.025 - rollTuck * 0.13, 0.118 + rollTuck * 0.22);
      armR.setPosition(0.507 - rollTuck * 0.14, 0.025 - rollTuck * 0.13, 0.118 + rollTuck * 0.22);
      legL.setPosition(-0.3 + rollTuck * 0.08, -0.52 + rollTuck * 0.09, 0.04 + rollTuck * 0.15);
      legR.setPosition(0.3 - rollTuck * 0.08, -0.52 + rollTuck * 0.09, 0.04 + rollTuck * 0.15);
      const airborneSplay = state.grounded ? 0 : trick ? 1.2 : 0.6;
      armL.setRotation(swing * 0.8 + reach - rollTuck * 0.8, 0, -0.36 - airborneSplay + rollTuck * 0.55);
      const greet =
        !state.grounded || state.down || state.hurtFlash > 0
          ? 0
          : Math.max(0, Math.cos(time * 1.72 + headTilt * 20)) ** 6 *
            (1 - gait) *
            (1 - this.lie) *
            (1 - charge) *
            (1 - rollTuck);
      armR.setRotation(
        -swing * 0.8 + reach - rollTuck * 0.8 - greet * 1.54,
        0,
        0.36 + airborneSplay - rollTuck * 0.55 + greet * (0.68 + Math.sin(time * 14) * 0.26),
      );
      legL.setRotation(-swing * 0.7 - rollTuck * 0.85 - (trick ? .5 : 0), 0, trick ? -.28 : 0);
      legR.setRotation(swing * 0.7 - rollTuck * 0.85 + (trick ? .33 : 0), 0, trick ? .28 : 0);
      // The wave travels from feet to ear tips. The extra delay is in
      // seconds, so at 20 Hz the second motion still gets a distinct frame.
      // Both ears carry their own decorations, including the bamboo sprout.
      const contactWave = landingAge < .067 ? 0 :
        -landingSquash * rebound(landingAge - .067, 4.35, 7.9, .049);
      const earSpring = contactWave * .31 - takeoff * .21;
      const earHeight = 1 + earSpring, earWidth = 1 / Math.sqrt(earHeight);
      for(const ear of ears){
        ear.setScale(earSize * earWidth,earSize * earHeight,earWidth);
        ear.setPosition(ear.position[0],earY + .012 + earSpring * .28,-.026);
      }
      const earRoll = earTilt + wobble.amount * .93 - contactWave * .65 + takeoff * .42 + charge * .16 + rollTuck * .24;
      earL.setRotation(0, -earTilt * 0.5, earRoll);
      earR.setRotation(0, earTilt * 0.5, -earRoll);
      // Let the pupils lead a turn before the head follows. At rest, share
      // one gaze target across both eyes, with brief, separated glances.
      this.blink -= dt;
      if (this.blink < -0.12) this.blink = 2 + Math.random() * 4;
      const shut = state.down || state.hurtFlash > 0 || this.blink < 0;
      const eyelid = Math.min(1, Math.abs(this.blink + 0.06) / 0.124);
      const close = (landingAge < 0.07 ? 0.34 : 1) * eyelid;
      const open = (state.grounded ? 0.59 + eyeOpen * 0.42 : 1.16) * close * (1 - charge * 0.32) * (1 - rollTuck * 0.5);
      const idleLook = Math.sin(time * 1.3) * Math.max(0, Math.sin(time * 2.1) - 0.42);
      const gaze = Math.min(1, Math.max(-1, turn * 0.82 + idleLook * (1 - gait))) * 0.019;
      for (const { side, eye, pupil, light, white, winks } of eyes) {
        const winkNow = shut || (winks && state.grounded && !moving && !loading);
        eye.setScale(1, winkNow ? 0.56 : Math.max(0.23, open), 1);
        const focus = gaze - side * 0.011,
          lift = (state.grounded ? 0.005 : 0.018) - charge * 0.019;
        pupil.geometry = winkNow ? lid : iris;
        pupil.setPosition(focus, lift, 0.023);
        pupil.setScale(0.951, winkNow ? 1.68 : 0.95, 1);
        light.geometry = trick || state.rainbow > 0 ? star : spark;
        light.setPosition(focus, lift, 0.023);
        light.visible = white.visible = !winkNow;
      }
      const delight = !state.grounded && !state.rolling && !dive;
      const smileHeight = shut || dive ? 0.05 : delight ? 0.091 : (0.042 + smile * 1.54 + gait * 0.014) * (1 - charge * 0.6);
      const cheering = trick && !shut;
      mouth.setScale(shut || dive ? 0.047 : cheering ? .127 : 0.110 - 0.013 * charge, smileHeight, 1);
      mouth.setPosition(0, -0.145 - smileHeight * 0.72, 0.603);
      mouth.setRotation(0.26, 0, 0);
      scarf.setRotation(0, swing * 0.04, -0.048 * sway);
      ribbon.setRotation(
        0,
        -0.12 - gait * 0.68 - rollTuck * 0.7,
        0.42 - gait * 0.52 + landing * 0.8 + 0.135 * Math.sin(time * 6),
      );
      // A quick bloom follows the hit without obscuring the recovery or the face.
      const flash = Math.max(0, 1 - hurtAge / 0.22);
      // Swept colour on the three existing gel cores. No extra transparent
      // layers and no new shader permutations on low-end phones.
      const rainbow = state.rainbow > 0 ? Math.min(1, state.rainbow * 3.5) : 0;
      if (rainbow) {
        const phase = time * 7;
        for (let i = 0; i < 3; i++) prism[i] = .5 + .5 * Math.cos(phase - i * TURN / 3);
        for (const material of glowMaterials) material.setEmissive(prism);
        shining = true;
      } else if (shining) {
        for (const material of glowMaterials) material.setEmissive(tint);
        shining = false;
      }
      const glow = GLOW + 0.88 * hurtStrength * flash * flash + rainbow * .21 + (state.spark || 0) * 1.65
        + (state.rebound > 0 ? state.rebound * .95 : 0);
      for (const material of glowMaterials) material.emissiveIntensity = glow;
      root.visible = state.down || !(state.iframe > 0.5 && Math.floor(time * 14) % 2 === 0);
      if (dt > 0) {
        linearVelocity[0] = state.motor?.velocity[0] ?? 0;
        linearVelocity[2] = state.motor?.velocity[2] ?? 0;
        wobble.update(dt);
      }
    },
  };
  return panda;
}
