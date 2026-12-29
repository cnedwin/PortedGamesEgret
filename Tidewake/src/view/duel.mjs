// Boarding scene. All meshes are built once; each tick only poses the rig.
import {
  Attribute3D,
  disposeSubtree3D,
  Mesh3D,
  Object3D,
  createDirectionalLight3D,
  createHemisphereLight3D,
  createStandardMaterial3D,
  createUnlitMaterial3D,
  createWater3D,
  Texture3D,
  Water3D,
  linearColor3D,
} from '@egret/engine/world3d';
import { loft } from './ship.mjs';
import { dress, attires } from './sitters.mjs';
import { sculpt } from './sculpt.mjs';
import { tailor, weaveFabric } from './tailor.mjs';
import { seaSky, skyRows, noiseField } from './sea-sky.mjs';
import { tideSurface } from './tide.mjs';

const { sin, cos, PI } = Math;
const TAU = 2 * PI;
const brass = 0xb08a57,
  iron = 0x27313c,
  tar = 0x34242a,
  hemp = 0xb28a59;
const leather = 0x583d32,
  timber = 0x684834,
  wales = 0x1b3642,
  sides = [-1, 1];
const paint = createStandardMaterial3D({ vertexColors: true, side: 'double', roughness: 0.79, metallic: 0 });
const glint = createUnlitMaterial3D({ vertexColors: true, side: 'double' });

function part(parent, fill, material = paint) {
  const b = loft();
  fill(b);
  const piece = new Mesh3D(b.build(), material);
  piece.castShadow = material !== glint;
  return parent.addChild(piece);
}

// Elliptical cross sections, each with its own depth offset, define the
// silhouette of a coat, a face, turned oak and the bell of a bronze gun.
function rings(b, x, z, rows, tint, n = 16) {
  b.sheet(
    n,
    rows.length - 1,
    (u, v, i, j) => {
      const [y, w, d = w, dz = 0] = rows[j];
      return [x + w * sin(u * TAU), y, z + d * cos(u * TAU) + dz, 0.84 + 0.21 * v];
    },
    tint,
  );
}

// Bake the caulking and pegs into a filtered texture. At shallow angles
// separate subpixel strips would flicker against the top of each board.
function* deckSurface(parent) {
  const width = 512,
    height = 256,
    data = new Uint8Array(width * height * 4);
  const sample = noiseField();
  for (let y = 0, i = 0; y < height; y++) {
    if (y && !(y % 16)) yield;
    const row = y >> 5,
      v = (y % 32) + 0.5;
    for (let x = 0; x < width; x++) {
      const u = ((x + row * 189) % width) + 0.5;
      const end = Math.min(u, width - u),
        edge = Math.min(v, 32 - v);
      const burr = sample(x * 0.013, y * 0.053);
      const grain = sample(x * 0.041, y * 0.41 + 2.7 * burr);
      const peg = Math.hypot(end - 7, Math.abs(v - 16) - 8);
      let tone =
        0.74 +
        0.13 * burr +
        0.18 * grain +
        0.063 * cos(row * 2.3) +
        0.08 * sample(x * 0.6, y * 0.7) +
        0.027 * sin(3 * v + 8 * burr);
      if (Math.min(end, edge) < 1) tone *= 0.41;
      else if (peg < 2.1) tone *= peg < 1.35 ? 0.75 : 0.36;
      else if (edge < 2.1) tone *= 1.08;
      data[i++] = 145 * tone;
      data[i++] = 114 * tone;
      data[i++] = 86 * tone;
      data[i++] = 255;
    }
  }
  const map = new Texture3D(
    { width, height, data },
    {
      name: 'Weathered deck',
      colorSpace: 'srgb',
      mipmaps: true,
      anisotropy: 4,
    },
  );
  part(
    parent,
    (b) => b.sheet(1, 1, (u, v) => [13 * (u - 0.5), 0, 6.4 * (0.5 - v), 1, 0xffffff, [3.8 * u, 4 * v]], 0xffffff),
    createStandardMaterial3D({ map, roughness: 0.8, metallic: 0 }),
  );
}

function planking(b) {
  b.block([0, -0.12, 0], 13, 0.16, 6.4, 0x4f3128);
  for (const side of sides) {
    const z = 3.1 * side;
    b.block([0, 0.094, z], 13, 0.253, 0.18, timber);
    if (side === 1) {
      // In portrait the camera can see below the rail. Close the side.
      b.block([0, -1.07, z], 13, 2.17, 0.22, 0x54382a);
      for (const h of [-0.21, -0.42, -0.88, -1.21]) b.block([0, h, z], 13, 0.085, 0.29, wales);
      b.block([0, -0.35, z], 13, 0.033, 0.28, brass);
      continue;
    }
    for (let i = -7; i <= 7; i++) {
      b.block([i * 0.85, 0.42, z], 0.114, 0.83, 0.16, wales);
      b.block([i * 0.85, 0.63, z], 0.135, 0.055, 0.18, brass);
    }
    b.block([0, 0.77, z], 13, 0.165, 0.19, wales);
    b.block([0, 0.83, z], 13, 0.027, 0.206, brass);
    b.block([0, 0.875, z], 13, 0.061, 0.23, 0x815337);
    for (let i = -5; i <= 5; i++) {
      b.sheet(12, 1, (u, v) => [i * 1.15 + u * 1.15, 0.73 - 0.18 * sin(PI * u) + 0.044 * v, z + 0.115], hemp);
    }
  }
}

function rigging(b) {
  for (const side of sides) {
    const x = side * 4.94;
    b.beam([x, 0, 0], [x, 11, -0.23], 0.29, timber, 0.13, 24, true);
    for (const y of [0.07, 0.19, 0.89, 1.01, 2.7, 2.81, 4.2]) {
      b.beam([x, y, -0.02 * y], [x, y + 0.09, -0.02 * y], 0.316 - y * 0.015, y < 0.5 ? iron : hemp, 0.313 - y * 0.015, 18);
    }
    for (let i = 0; i < 5; i++) {
      const base = side * (2.65 + 0.35 * i);
      b.beam([base, 0.84, -3.1], [x, 7, -0.13], 0.019, tar);
      b.oval([base, 1.015, -3.05], 0.073, 0.102, 0.061, leather);
      b.oval([base, 1.015, -3], 0.038, 0.053, 0.018, hemp);
    }
    for (let i = 1; i < 12; i++) {
      const f = i / 16;
      const at = (t) => [x * f + side * t * (1 - f), 0.84 + 6.16 * f, -3.1 + 2.97 * f];
      b.beam(at(2.65), at(4.05), 0.012, hemp);
    }
    // Carved gun carriage, iron barrel, reinforcing rings and a brass cascabel.
    const cx = side * 1.92;
    for (const k of sides) {
      b.block([cx + k * 0.18, 0.25, -2.62], 0.11, 0.29, 0.79, 0x723a2f);
      for (const z of [-2.35, -2.91]) {
        b.beam([cx + k * 0.2, 0.121, z], [cx + k * 0.29, 0.121, z], 0.119, timber, 0.119, 12, true);
        b.oval([cx + k * 0.3, 0.121, z], 0.024, 0.035, 0.035, iron);
      }
    }
    const axis = (z) => [cx, 0.47 - (z + 2.5) * 0.055, z];
    b.beam(axis(-2.17), axis(-3.76), 0.185, iron, 0.119, 16, true);
    b.oval(axis(-2.17), 0.176, 0.176, 0.105, iron);
    b.oval(axis(-2.04), 0.066, 0.066, 0.065, brass);
    for (const z of [-2.21, -2.48, -2.8, -3.68]) {
      const r = 0.202 + (z + 2.2) * 0.039;
      b.beam(axis(z), axis(z - 0.048), r, z === -2.48 ? brass : 0x424958, r, 16, true);
    }
    for (let i = 0; i < 3; i++) {
      const bx = side * (4.48 + i * 0.42),
        bz = -2.3 + 0.44 * (i % 2);
      // Staves have their own edges. Iron bands follow the swelling oak.
      const barrel = (u, v, out = 0) => {
        const r = 0.26 + 0.061 * sin(PI * v) + out;
        return [bx + r * sin(TAU * u), v * 0.82, bz + r * cos(TAU * u)];
      };
      for (let k = 0; k < 18; k++) {
        b.sheet(
          4,
          8,
          (u, v) => [
            ...barrel((u + k) / 18, v),
            (u === 0 || u === 1 ? 0.42 : 0.97 + 0.14 * cos(k * 7.1)) * (0.56 + 0.5 * v),
          ],
          0x846449,
        );
      }
      b.beam([bx, 0.774, bz], [bx, 0.81, bz], 0.256, timber, 0.25, 18, true);
      for (const v of [0.054, 0.274, 0.69, 0.914]) {
        b.sheet(24, 1, (u, t) => barrel(u, v + 0.042 * t, 0.006), iron);
        for (let k = 0; k < 4; k++) b.oval(barrel((k - 1.5) / 9, v + 0.021, 0.006), 0.01, 0.01, 0.01, 0x887257, 5, 3);
      }
    }
  }
}

function horizon(parent) {
  const sea = createWater3D({
    width: 140,
    depth: 156,
    segments: 86,
    reflectionSize: 0,
    roughness: 0.24,
    amplitude: 0.135,
    wavelength: 8.6,
    speed: 0.81,
    steepness: 0.26,
    clarity: 0.58,
    rippleStrength: 0.041,
    rippleLength: 0.61,
    color: 0x2d787f,
    deepColor: 0x0e384a,
  });
  sea.setPosition(0, -1.65, -42);
  parent.addChild(sea);
  const tide = tideSurface(sea);
  // Layer wind-cut shelves and greener, sheltered crowns around the strait.
  // Keep the centre clear so distant glints sit between the two silhouettes.
  const noise = noiseField();
  const stone = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < stone.length; i += 4) {
    const x = (i / 4) % 128,
      y = i >> 9;
    const vein = noise(x / 21, y / 16);
    const crack = Math.abs(noise(x / 17, y / 5 + vein) - 0.5);
    const value = 106 + 56 * noise(x, y) + 55 * vein + 34 * Math.min(1, 15 * crack);
    stone[i] = value;
    stone[i + 1] = value;
    stone[i + 2] = value;
    stone[i + 3] = 255;
  }
  const basalt = createStandardMaterial3D({
    vertexColors: true,
    roughness: 0.93,
    metallic: 0,
    side: 'double',
    map: new Texture3D({ width: 128, height: 128, data: stone }, { colorSpace: 'srgb', name: 'Veined granite' }),
  });
  const shore = part(
    parent,
    (b) => {
      function rock(x, z, r, h, n) {
        b.sheet(
          n,
          5,
          (u, v, i, j) => {
            const a = u * TAU;
            const grain = noise(x + 2 * sin(a), z + 2 * cos(a));
            const stratum = noise(x + 0.6 * j, z + cos(a));
            const radius = r * (0.74 + 0.47 * grain + 0.25 * stratum) * (1 - 0.42 * v - 0.58 * v ** 6);
            const y = -2.43 + h * (v + 0.29 * (grain - 0.5) * sin(v * PI) + 0.041 * cos(a + x) * sin(v * PI));
            return [
              x + radius * sin(a) + 0.26 * r * v,
              y,
              z + radius * cos(a),
              0.27 + v * 0.51 + 0.48 * stratum,
              j >= 4 && r > 2 ? 0x4c633e : j < 2 ? 0x3c474a : 0x887662,
            ];
          },
          0x7d7469,
        );
      }
      for (const side of sides)
        for (let i = 0; i < 8; i++) {
          const x = side * (11.6 + i * 2.73),
            z = -36 + 4 * sin(i * 1.1 + side);
          const h = 3.1 + 2.16 * (1 + sin(0.82 * i + side));
          rock(x, z, 4.91, h, 19);
          for (let k = 0; k < 6; k++) {
            const X = x + 1.4 * (k - 2.5),
              Z = z + 4.35 + 1.37 * cos(k * 2.2 + i);
            const r = 0.68 + 1.31 * noise(X * 8, Z);
            rock(X, Z, r, 0.92 * r + 0.71, 9);
            rock(X + 0.89, Z + r, r * 0.49, 0.63 + 0.46 * r, 7);
            if (k % 2) {
              const tx = x + 0.61 * k - 0.78,
                tz = z + 1.14 * cos(k);
              const y = h - 2.61,
                top = y + 2.03 * noise(tx, tz) + 0.27;
              b.beam([tx, y - 0.71, tz], [tx + 0.11, top, tz], 0.092, timber, 0.03, 5);
              for (let m = 0; m < 3; m++)
                b.oval(
                  [tx + 0.53 * sin(m * 3 + k), top - m * 0.32, tz],
                  0.93,
                  0.39,
                  0.86,
                  m === 0 ? 0x4c743f : 0x2e5742,
                  7,
                  4,
                );
            }
          }
        }
    },
    basalt,
  );
  shore.castShadow = false;
  const positions = shore.geometry.getAttribute('position');
  const uv = new Float32Array(positions.count * 2);
  for (let i = 0, j = 0; i < positions.data.length; i += 3) {
    const x = positions.data[i],
      y = positions.data[i + 1],
      z = positions.data[i + 2];
    uv[j++] = (x + 0.51 * z) * 0.175;
    uv[j++] = (y + 0.26 * x + 0.17 * z) * 0.24;
  }
  shore.geometry.setAttribute('uv', new Attribute3D(uv, 2));
  return (time) => {
    sea.time = time;
    tide(0, 0.74);
  };
}

function costume(parent, fill) {
  const b = loft(false, true);
  fill(b);
  const piece = tailor(b);
  piece.castShadow = true;
  return parent.addChild(piece);
}

// Vary the circumference of each course along the folds of the fabric.
// A row describes height, half-width, depth, fore/aft offset and ease.
function drape(b, rows, color, count = 24) {
  b.sheet(
    count,
    rows.length - 1,
    (u, v, i, j) => {
      const [y, w, d = w, z = 0, ease = 0] = rows[j],
        a = TAU * u;
      const pleat = sin(a * 7 + 7 * y) + 0.56 * cos(11 * a - y * 14);
      const k = 1 + ease * pleat;
      return [
        k * w * sin(a),
        y + 0.11 * ease * cos(a * 3 + y * 23),
        z + k * d * cos(a),
        (0.78 + 0.21 * v) * (1 + 1.86 * ease * pleat),
      ];
    },
    color,
  );
}

const trim = 0x98764a,
  piping = 0xc3aa76,
  hide = 0x47352c,
  russet = 0x74503a;
const navy = 0x174463,
  wine = 0x792d31,
  linen = 0xd5bea0,
  red = 0x782023;
const trousers = (foe) => (foe ? 0x382932 : 0x23334a);

// All layers share the same cross sections, from the arming doublet
// out to the brocade seams. The front of a figure faces +Z.
function jacket(b, foe, close, sitter) {
  const coat = sitter?.cloth ?? (foe ? wine : navy),
    facing = foe ? 0x47212b : 0x102d47;
  const profile = [
    [-0.07, 0.171, 0.126, -0.004],
    [0.021, 0.166, 0.116, -0.003],
    [0.107, 0.145, 0.106, 0],
    [0.174, 0.137, 0.099, 0.001],
    [0.26, 0.155, 0.109, 0.004],
    [0.339, 0.175, 0.126, 0.008],
    [0.39, 0.185, 0.131, 0.009],
    [0.444, 0.193, 0.119, 0.002],
    [0.478, 0.182, 0.102, -0.002],
    [0.506, 0.145, 0.084, -0.004],
    [0.527, 0.095, 0.071, -0.005],
    [0.544, 0.066, 0.057, -0.004],
  ];
  const fit = (a, y, lift = 0, dye = 1) => {
    let i = 1;
    while (i < profile.length - 1 && y > profile[i][0]) i++;
    const lo = profile[i - 1],
      hi = profile[i],
      t = (y - lo[0]) / (hi[0] - lo[0]);
    const mix = (k) => lo[k] + (hi[k] - lo[k]) * t;
    const w = mix(1) * (foe ? 1.068 : 1),
      d = mix(2) * (foe ? 1.054 : 1);
    return [(w + lift) * sin(a), y, mix(3) + (d + lift) * cos(a), dye];
  };
  b.sheet(32, profile.length - 1, (u, v, i, j) => fit(u * TAU, profile[j][0]), facing);
  // Narrow overlapping lames and a double row of rivets in the opening.
  for (let j = 0; j < 6; j++) {
    const at = (u, v) => {
      const a = (0.69 + 0.033 * j) * (u - 0.5);
      const y = 0.099 + 0.046 * j + v * 0.051 + 0.015 * Math.abs(a);
      return fit(a, y, 0.006 + 0.006 * v - 0.002 * v ** 8, 0.63 + 0.53 * v);
    };
    b.sheet(14, 4, at, foe ? 0x49332a : 0x394454);
    b.sheet(14, 1, (u, v) => at(u, 0.92 + 0.06 * v), trim);
    for (const u of [0.337, 0.663]) b.oval(at(u, 0.63), 0.0044, 0.0044, 0.003, piping, 6, 3);
  }
  for (const s of sides) {
    const panel = (u, v, edge = 0) => {
      const y = 0.106 + v * 0.403;
      const gap = 0.23 + 0.25 * v ** 1.7;
      const a = s * (gap + u * (PI - gap));
      const grain = sin(8 * a + 7 * y) + 0.54 * sin(13 * a - 19 * y);
      const lapel = 0.008 * Math.exp(-((u * 21) ** 2)) + edge;
      const tuck = (0.035 * Math.exp(-((u * 4) ** 4))) / (1 + Math.exp((0.414 + u * 0.22 - y) * 83));
      return fit(a, y, 0.014 + 0.003 * grain + lapel - tuck - 0.016 * (1 - v) ** 16, 0.89 + 0.12 * grain);
    };
    b.sheet(23, 20, (u, v) => panel(u, v), coat);
    b.sheet(5, 20, (u, v) => panel(0.106 * u, v, 0.006), facing);
    for (const x of [0, 0.096]) {
      b.sheet(1, 20, (u, v) => panel(x + u * 0.008, v, 0.008), piping);
    }
    if (close) {
      // Vines picked out in dull gold on the portrait's lapels.
      for (const dir of sides)
        b.sheet(72, 1, (u, v) => panel(0.051 + dir * (0.032 * sin(TAU * 7 * u) + 0.004 * v), 0.16 + u * 0.83, 0.008), trim);
    }
    // Fold the facing back into the inner vest so its thickness reads in profile.
    b.sheet(1, 20, (u, v) => panel(0, v, 0.005 - u * 0.021), trim);
    for (let j = 0; j < 5; j++) {
      const v = 0.096 + 0.141 * j;
      const clover = (u, h) => panel(0.052 + 0.027 * sin(TAU * u) * h, v + 0.022 * cos(TAU * u) * h, 0.009);
      b.sheet(16, 1, (u, r) => clover(u, (0.76 + 0.13 * cos(4 * TAU * u)) * (0.65 + 0.35 * r)), trim);
      b.oval(panel(0.052, v, 0.009), 0.005, 0.006, 0.005, piping, 7, 4);
    }
  }
  // A shallow channel runs along either side of the throat. Bake the
  // two contact shadows into the neck, leaving a strip of bounce light.
  b.sheet(
    48,
    22,
    (u, v) => {
      const a = (u - 0.5) * TAU,
        x = sin(a),
        z = cos(a),
        front = Math.max(0, z);
      const y = 0.498 + 0.155 * v,
        base = (1 - v) ** 4;
      const cord = Math.exp(-(((Math.abs(x) - 0.19 - 0.69 * v) * 7) ** 2)) * front;
      const muscle = 0.007 * v ** 3 + 0.004 * cord;
      const w = (foe ? 0.06 : 0.055) + 0.036 * base + muscle;
      const d = 0.055 + 0.019 * base + muscle;
      const jaw = 0.612 - 0.041 * front - 0.003 * x;
      const throat = 0.586 - 0.033 * front ** 2 - 0.019 * x;
      const shadow = (h, falloff) => 1 / (1 + Math.exp((y - h) / falloff));
      const ao = (1 - 0.75 * shadow(throat, 0.009)) * (0.19 + 0.81 * shadow(jaw - 0.005, 0.008));
      return [w * x, y, -0.006 + 0.013 * v + d * z, ao * (0.64 + 0.17 * cord - 0.08 * x)];
    },
    sitter?.skin ?? (foe ? 0xb57151 : 0xe7a077),
  );
  scarf(b, foe, close, sitter);
  harness(b, foe, fit);
}

// Asymmetric folds descend towards the breast and curl inward over
// the nape. Only the portrait needs enough samples for the woven motifs.
function scarf(b, foe, close, sitter) {
  const n = close ? 144 : 52,
    m = close ? 56 : 24;
  const fold = (u, v) => {
    const a = (u - 0.5) * TAU,
      x = sin(a),
      z = cos(a),
      front = Math.max(0, z);
    const drop = (foe ? 0.092 : 0.116) * Math.max(0, cos(a - 0.165)) ** 2;
    const lift = (foe ? 0.077 : 0.085) * v;
    const wave = 2.29 * TAU * v + 2.38 * x + 0.89 * sin(3 * a + 3 * v);
    const ripple = 0.008 * sin(wave) + 0.0019 * sin(2 * wave) + 0.004 * cos(5 * a + 2 * v) + 0.0028 * sin(7 * a + 6 * v);
    const y = 0.499 + lift - drop * (1 - v * 0.755) + x * (0.012 - v * 0.029) + ripple * 0.125;
    const w = (foe ? 0.184 : 0.172) * (1 - v) + 0.076 * v + 0.016 * sin(PI * v);
    const d = 0.13 + 0.079 * front - v * (0.055 + 0.077 * front) + 0.013 * sin(PI * v);
    const grain = close ? 0.14 * cos(31 * a + 2 * sin(17 * v)) * cos(39 * v + 2 * sin(11 * a)) : 0;
    const shade = 0.83 + ripple * 14 - 0.26 * cos(wave) + grain;
    const contact = 1 - v ** 5 * (0.23 + 0.36 * front ** 2);
    return [(w + ripple) * x, y, (d + ripple) * z - 0.001, shade * contact];
  };
  const silk = sitter?.lining ?? (foe ? linen : red);
  b.sheet(n, m, fold, silk);
  b.sheet(
    n,
    5,
    (u, v) => {
      const [x, y, z, k] = fold(u, 1);
      return [
        x * (1 - 0.43 * v ** 1.6),
        y + 0.003 * sin(PI * v) - 0.019 * v ** 2,
        z * (1 - 0.49 * v ** 1.6),
        k * (1 - 0.91 * v),
      ];
    },
    silk,
  );
  b.sheet(
    n,
    4,
    (u, v) => {
      const [x, y, z, k] = fold(u, 0);
      return [x * (1 - 0.35 * v), y - 0.009 * sin(PI * v) + 0.017 * v, z * (1 - 0.35 * v), k * (1 - v * 0.74)];
    },
    silk,
  );
  if (close) {
    // Inlaid lozenges repeat along both woven borders.
    for (const h of [0.078, 0.86]) {
      for (const s of sides)
        b.sheet(
          288,
          1,
          (u, v) => {
            const [x, y, z, k] = fold(u, h + s * (0.022 * cos(26 * TAU * u) + 0.011 * v));
            return [x * 1.007, y, z * 1.007, k * 0.82];
          },
          0xb64b34,
        );
    }
  }
}

function harness(b, foe, fit) {
  const belt = (u, v, edge = 0) => {
    const a = TAU * u;
    return fit(a, 0.021 + 0.062 * v - 0.013 * sin(a) + 0.006 * cos(a), 0.033 + edge, 0.87 + 0.14 * v);
  };
  b.sheet(
    36,
    10,
    (u, v) => {
      const a = TAU * u,
        fold = sin(11 * v + 0.72 * sin(a * 3));
      return fit(a, 0.048 + v * 0.076 + 0.009 * sin(2 * a + v), 0.023 + 0.004 * fold, 0.88 + 0.2 * fold);
    },
    foe ? 0x402436 : 0x842a28,
  );
  b.sheet(36, 4, (u, v) => belt(u, v), hide);
  for (const h of [0.09, 0.87]) b.sheet(36, 1, (u, v) => belt(u, h + 0.036 * v, 0.001), russet);
  const front = belt(0, 0.5)[2] + 0.005;
  for (const s of sides) {
    b.block([0, 0.058 + s * 0.027, front], 0.076, 0.007, 0.012, trim);
    b.block([s * 0.035, 0.058, front], 0.007, 0.055, 0.012, trim);
    for (const a of [0.084, 0.346]) {
      b.sheet(3, 6, (u, v) => belt(s * (a + 0.022 * u), -0.09 + v * 1.18, 0.006 * sin(PI * v)), russet);
      b.oval(belt(s * (a + 0.011), 0.52, 0.008), 0.004, 0.005, 0.005, piping, 6, 3);
    }
  }
  b.beam([0.036, 0.058, front], [-0.007, 0.058, front + 0.009], 0.004, piping);
  // Suspend the scabbard from two keepers on the off side of the belt.
  const sheath = (t) => [0.201 + 0.146 * t, 0.033 - 0.47 * t, 0.04 - 0.636 * t];
  b.beam(sheath(0), sheath(1), 0.027, tar, 0.017, 10, true);
  for (const v of [0, 0.13, 0.95]) b.beam(sheath(v), sheath(v + 0.032), 0.029 - v * 0.009, trim);
  for (const t of [0.045, 0.201])
    b.sheet(
      3,
      6,
      (u, v) => {
        const top = belt(0.168 + 0.037 * u + 0.51 * t, 0.69, 0.007),
          bottom = sheath(t + 0.044 * u);
        return [
          top[0] * (1 - v) + bottom[0] * v + 0.021 * sin(v * PI),
          top[1] * (1 - v) + bottom[1] * v,
          top[2] * (1 - v) + bottom[2] * v,
        ];
      },
      russet,
    );
}

function coatSkirt(b, s, foe, sitter) {
  const tail = (u, v, lift = 0) => {
    const slit = 0.31 + 1.145 * (1 - (1 - v) ** 5);
    const a = slit + (PI - slit - 0.097 * v ** 2) * u;
    const fold = 0.011 * sin(21 * u + 3 * v + s) + 0.006 * cos(32 * u - 2 * v);
    const width = (foe ? 0.189 : 0.181) + 0.092 * v + 0.051 * sin(PI * v);
    const depth = 0.135 + v * 0.087;
    const y = -v * ((foe ? 0.465 : 0.555) - 0.176 * (1 - u) ** 3) + fold * v;
    return [
      s * (width + fold * v + lift) * sin(a),
      y,
      (depth + fold * v + lift) * cos(a) - 0.104 * v ** 2,
      0.77 + fold * 11 + u * 0.14,
    ];
  };
  b.sheet(28, 15, (u, v) => tail(u, v), sitter?.cloth ?? (foe ? wine : navy));
  for (const edge of [0, 0.958]) {
    b.sheet(2, 16, (u, v) => tail(edge + u * 0.042, v, 0.002), foe ? 0x41202b : 0x102d47);
    b.sheet(1, 16, (u, v) => tail(edge + u * 0.008, v, 0.003), trim);
  }
  b.sheet(28, 1, (u, v) => tail(u, 1 + 0.015 * v), trim);
}

const axisX = [1, 0, 0],
  axisY = [0, 1, 0],
  axisZ = [0, 0, 1];
const thighLength = 0.439,
  calfLength = 0.427,
  ankleHeight = 0.082;
function breeches(b, foe) {
  const color = trousers(foe);
  drape(
    b,
    [
      [-0.491, 0.043, 0.044],
      [-0.462, 0.056, 0.059],
      [-0.433, 0.059, 0.063, 0.004, 0.021],
      [-0.405, 0.057, 0.062, 0.005],
      [-0.387, 0.06, 0.064, 0.003, 0.034],
      [-0.366, 0.057, 0.061],
      [-0.345, 0.064, 0.069, 0.006, 0.036],
      [-0.319, 0.06, 0.071, 0.003],
      [-0.254, 0.068, 0.078, 0.006, 0.027],
      [-0.161, 0.078, 0.092, 0.004, 0.02],
      [-0.113, 0.08, 0.095, -0.004, 0.041],
      [-0.083, 0.083, 0.098, -0.007],
      [-0.053, 0.085, 0.102, -0.012, 0.028],
      [0.024, 0.075, 0.087, -0.016],
    ],
    color,
  );
  b.oval([0, -thighLength, 0.005], 0.057, 0.061, 0.064, color, 14, 8);
}

function greave(b, s) {
  drape(
    b,
    [
      [-0.456, 0.054, 0.061],
      [-0.416, 0.048, 0.058],
      [-0.391, 0.054, 0.063, 0, 0.022],
      [-0.376, 0.048, 0.054],
      [-0.353, 0.053, 0.056],
      [-0.331, 0.049, 0.056],
      [-0.225, 0.064, 0.071, -0.011],
      [-0.155, 0.066, 0.075, -0.012],
      [-0.084, 0.064, 0.067],
      [-0.043, 0.056, 0.062],
      [-0.016, 0.048, 0.052],
    ],
    hide,
  );
  rings(
    b,
    0,
    0,
    [
      [-0.142, 0.076, 0.081, -0.01],
      [-0.129, 0.074, 0.082, -0.011],
      [-0.071, 0.073, 0.074],
      [-0.038, 0.073, 0.079],
      [-0.035, 0.061, 0.064],
    ],
    russet,
  );
  for (const [y, r] of [
    [-0.118, 0.082],
    [-0.337, 0.059],
  ]) {
    rings(
      b,
      0,
      0,
      [
        [y, r, r + 0.003, -0.004],
        [y + 0.023, r, r + 0.003, -0.004],
      ],
      tar,
    );
    b.block([s * r, y + 0.012, 0.004], 0.008, 0.029, 0.038, trim);
    b.block([s * (r + 0.005), y + 0.012, 0.004], 0.004, 0.017, 0.027, hide);
  }
}

function shoe(b) {
  // Stretch the vamp toward the toes, retaining a short, squared heel.
  const sole = (rows, color) =>
    b.sheet(
      24,
      rows.length - 1,
      (u, v, i, j) => {
        const [y, w, fore, rear] = rows[j],
          a = TAU * u,
          c = cos(a);
        return [
          w * sin(a) * (1 - 0.085 * sin(2 * a) + 0.13 * c),
          y + 0.009 * Math.max(0, c) ** 6,
          c * (c < 0 ? rear : fore),
          0.78 + 0.22 * v,
        ];
      },
      color,
    );
  sole(
    [
      [-ankleHeight, 0.06, 0.191, 0.074],
      [-0.064, 0.063, 0.193, 0.075],
      [-0.058, 0.06, 0.19, 0.073],
    ],
    tar,
  );
  sole(
    [
      [-0.059, 0.059, 0.188, 0.071],
      [-0.026, 0.058, 0.179, 0.067],
      [-0.008, 0.055, 0.144, 0.063],
      [0.021, 0.052, 0.082, 0.057],
      [0.046, 0.041, 0.052, 0.044],
    ],
    hide,
  );
  b.block([0, -0.069, -0.027], 0.091, 0.026, 0.085, tar);
}

function sleeve(b, s, coat, close) {
  const foe = coat === wine;
  drape(
    b,
    [
      [-0.36, 0.003, 0.004],
      [-0.357, 0.022, 0.026],
      [-0.343, 0.043, 0.047, -0.004],
      [-0.311, 0.053, 0.054, -0.006, 0.04],
      [-0.287, 0.051, 0.054, -0.008],
      [-0.272, 0.06, 0.06, -0.006, 0.041],
      [-0.254, 0.053, 0.055, -0.004],
      [-0.235, 0.062, 0.065, -0.002, 0.045],
      [-0.21, 0.058, 0.065, 0.003],
      [-0.132, 0.067, 0.075, 0.005, 0.025],
      [-0.081, 0.07, 0.076, 0, 0.024],
      [-0.05, 0.077, 0.081],
      [-0.017, 0.078, 0.082, 0, 0.016],
      [0.021, 0.068, 0.074],
      [0.044, 0.052, 0.053],
      [0.058, 0.022, 0.03],
      [0.063, 0],
    ],
    coat,
  );
  // Shaped shoulder yoke, with a woven wave along the free edge.
  const yoke = (u, v, lift = 0) => {
    const a = (u - 0.5) * 3.8,
      h = v * 1.94,
      wave = cos(5 * a);
    const r = (0.086 + lift) * sin(h);
    return [
      s * r * cos(a),
      (0.066 + lift) * cos(h) - v ** 5 * (0.06 + 0.005 * wave),
      r * sin(a),
      1 - 0.12 * v + wave * 0.047,
    ];
  };
  b.sheet(28, 10, (u, v) => yoke(u, v), foe ? 0x4c1d2d : 0x103454);
  for (const t of [0.72, 0.956]) b.sheet(28, 1, (u, v) => yoke(u, t + 0.022 * v, 0.002), trim);
  b.sheet(48, 1, (u, v) => yoke(u, 0.821 + 0.046 * sin(14 * PI * u) + 0.015 * v, 0.002), piping);
  if (close) {
    for (let j = 0; j < 5; j++) {
      for (const dir of sides)
        b.sheet(
          18,
          1,
          (u, v) => {
            const a = 2.7 * PI * u;
            const radius = 0.05 * u + 0.006 * v;
            return yoke(0.145 + 0.175 * j + dir * (0.032 + radius * sin(a)), 0.51 + 2.1 * radius * cos(a), 0.002);
          },
          trim,
        );
    }
  }
  b.oval(yoke(0.5, 0.49, 0.002), 0.005, 0.009, 0.009, trim, 8, 4);
}

function vambrace(b, s, coat) {
  drape(
    b,
    [
      [-0.25, 0.036, 0.038],
      [-0.213, 0.043, 0.047],
      [-0.145, 0.052, 0.055, 0.002, 0.034],
      [-0.127, 0.055, 0.059, 0.002],
      [-0.112, 0.061, 0.062, 0.005, 0.038],
      [-0.092, 0.056, 0.059],
      [-0.064, 0.062, 0.065, 0, 0.036],
      [-0.028, 0.055, 0.059, -0.002],
      [-0.011, 0.053, 0.054, 0.001, 0.022],
      [0.013, 0.05, 0.053],
      [0.037, 0.039, 0.039],
      [0.049, 0.007, 0.009],
      [0.05, 0, 0],
    ],
    coat,
  );
  // Rolled cuff, flared leather bracer and three flush brass fasteners.
  rings(
    b,
    0,
    0,
    [
      [-0.267, 0.038, 0.041],
      [-0.245, 0.044, 0.046],
      [-0.182, 0.054, 0.058],
      [-0.135, 0.063, 0.067],
      [-0.129, 0.059, 0.063],
    ],
    hide,
    20,
  );
  for (const [y, r] of [
    [-0.257, 0.043],
    [-0.153, 0.061],
  ]) {
    rings(
      b,
      0,
      0,
      [
        [y, r, r + 0.005],
        [y + 0.009, r + 0.002, r + 0.007],
      ],
      trim,
      20,
    );
  }
  for (let i = 0; i < 3; i++)
    b.oval([s * (0.046 + 0.0047 * i), -0.224 + 0.023 * i, 0.006], 0.005, 0.006, 0.006, piping, 7, 4);
  drape(
    b,
    [
      [-0.281, 0.034],
      [-0.274, 0.04, 0.042, 0, 0.046],
      [-0.263, 0.038],
    ],
    linen,
  );
  rings(
    b,
    0,
    0,
    [
      [-0.328, 0.026, 0.034],
      [-0.301, 0.031, 0.034],
      [-0.284, 0.033, 0.035],
      [-0.266, 0.033, 0.034],
    ],
    hide,
  );
}

// Draw each finger around the grip with a continuous curved knuckle.
// The unarmed palm opens slightly, with the little finger tucked in.
function hand(b, s) {
  const armed = s < 0;
  b.oval([s * 0.018, 0.017, -0.003], 0.028, 0.035, 0.047, hide, 14, 10);
  for (let i = 0; i < 4; i++) {
    const z = 0.033 - 0.0215 * i,
      r = 0.0117 - 0.00056 * i;
    const reach = armed ? 0 : i === 1 ? 0.039 : 0.034 - 0.004 * i;
    b.sheet(
      7,
      10,
      (u, v) => {
        const a = -0.3 + v * (armed ? 2.79 : 1.84 + i * 0.19);
        const radius = r * (1 - v ** 21) * (1 - 0.18 * v + 0.062 * cos(4 * PI * v));
        return [
          s * cos(a) * (0.029 + radius * cos(TAU * u)),
          -sin(a) * (0.029 + radius * cos(TAU * u)) - reach * v,
          z + radius * sin(TAU * u) + (1.5 - i) * 0.002 * v,
          0.97 - 0.12 * sin(4 * PI * v) ** 2,
        ];
      },
      hide,
    );
    b.oval([s * 0.03, 0.002, z], 0.0115, 0.014, 0.011, hide, 8, 4);
  }
  b.beam([0, 0.032, -0.014], [-s * 0.024, 0.017, 0.02], 0.019, hide, 0.017, 8);
  b.beam([-s * 0.024, 0.017, 0.02], [-s * 0.026, -0.007, 0.038], 0.016, hide, 0.013, 7, true);
  b.oval([-s * 0.026, -0.007, 0.038], 0.012, 0.012, 0.013, hide, 8, 5);
  if (armed) cutlass(b);
}

function cutlass(b) {
  b.beam([0, 0, -0.105], [0, 0, 0.079], 0.018, tar, 0.018, 9);
  b.oval([0, 0, -0.102], 0.022, 0.024, 0.023, trim);
  for (const t of [-0.087, 0.053]) b.beam([0, 0, t], [0, 0, t + 0.012], 0.021, piping, 0.021, 10, true);
  // Dished guard with a rolled lip and two continuous knuckle bows.
  b.sheet(
    24,
    6,
    (u, v) => [0.046 * v * cos(u * TAU), 0.062 * v * sin(u * TAU), 0.082 - 0.026 * v ** 2, 0.78 + 0.27 * v],
    trim,
  );
  b.sheet(
    24,
    5,
    (u, v) => [
      (0.046 + 0.004 * sin(v * TAU)) * cos(u * TAU),
      (0.062 + 0.004 * sin(v * TAU)) * sin(u * TAU),
      0.056 + 0.004 * cos(v * TAU),
    ],
    piping,
  );
  for (const s of sides) {
    b.sheet(
      14,
      7,
      (u, v) => {
        const a = (1 - u) * PI * 0.5;
        const r = 0.006 * cos(TAU * v);
        return [
          s * (0.014 * sin(PI * u) + 0.006 * sin(TAU * v)),
          -(0.069 + r) * cos(a) ** 0.71,
          0.057 - (0.152 + r) * sin(a),
        ];
      },
      trim,
    );
    for (const edge of sides)
      b.sheet(
        30,
        5,
        (u, v) => {
          const width = (0.022 + 0.003 * sin(PI * u)) * (1 - u ** 10);
          const bevel = v > 0.76 ? 1 - v : 0.29 - 0.11 * sin((PI * v) / 0.76);
          return [
            s * width * bevel,
            0.137 * u ** 3 + edge * v * width,
            0.08 + u * 0.934,
            v > 0.9 ? 1.64 : v < 0.5 ? 0.82 : 1,
          ];
        },
        edge > 0 ? 0xdde8ef : 0x8f9fab,
      );
    b.sheet(
      16,
      1,
      (u, v) => {
        const a = u * 0.33;
        return [s * 0.0071, 0.137 * a ** 3 + 0.004 * v, 0.081 + a * 0.934];
      },
      trim,
    );
  }
}

function* fencer(parent, foe, close = false, id = 0) {
  const sitter = attires[id];
  const root = parent.addChild(new Object3D());
  root.name = foe ? 'Corsair' : 'Captain';
  const hips = root.addChild(new Object3D());
  hips.name = 'Hips';
  costume(hips, (b) => b.oval([0, -0.032, -0.011], 0.166, 0.103, 0.104, trousers(foe), 20, 9));
  const chest = costume(hips, (b) => jacket(b, foe, close, sitter));
  yield;
  const head = costume(chest, (b) => sculpt(b, foe, close, id)).setPosition(0, 0.687, 0.016);
  yield;
  if (sitter) head.setScale(sitter.width, sitter.height, 1);
  chest.name = 'Chest';
  head.name = 'Head';
  const coat = sitter?.cloth ?? (foe ? wine : navy);
  const limbs = [];
  for (const s of sides) {
    const tail = costume(chest, (b) => coatSkirt(b, s, foe, sitter)).setPosition(0, 0.029, 0);
    const thigh = costume(hips, (b) => breeches(b, foe)).setPosition(s * 0.086, 0, 0);
    const shin = costume(thigh, (b) => greave(b, s)).setPosition(0, -thighLength, 0);
    const foot = costume(shin, shoe).setPosition(0, -calfLength, 0);
    yield;
    const arm = costume(chest, (b) => sleeve(b, s, coat, close)).setPosition(s * (foe ? 0.201 : 0.186), 0.445, 0.002);
    const elbow = costume(arm, (b) => vambrace(b, s, coat)).setPosition(0, -0.306, 0);
    const wrist = costume(elbow, (b) => hand(b, s)).setPosition(0, -0.329, 0);
    const side = s < 0 ? 'Right ' : 'Left ';
    thigh.name = side + 'thigh';
    shin.name = side + 'shin';
    foot.name = side + 'boot';
    arm.name = side + 'arm';
    elbow.name = side + 'forearm';
    wrist.name = side + 'hand';
    limbs.push({ s, tail, thigh, shin, foot, arm, elbow, wrist });
    yield;
  }
  return (f, time, down, bound = 0) => {
    root.setPosition(f.x, 0, f.z).setRotation(0, f.yaw, 0);
    const phase = f.windup ? 1 - f.windup / f.duration : 0;
    const lift = f.windup ? Math.min(1, phase * 2.4, f.windup / 0.147) : 0;
    const finish = f.recover ? 1 - f.recover / f.recoveryTime : 1;
    const cut = f.windup ? Math.max(0, 1 - f.windup / 0.112) : Math.max(0, 1 - finish * 2.4);
    const block = Number(f.guard),
      flinch = f.hurt / 0.23,
      roll = sin((PI * f.dodge) / 0.34);
    const slump = down ? 1 : Math.max(0, Math.min(1, f.stun * 2, (1.05 - f.stun) * 5));
    const walk = f.stride * sin(f.walk),
      breath = sin(3.64 * time);
    const sway = sin(1.87 * time + (foe ? 1.22 : 0.4));
    const rise =
      (foe ? 0.847 : 0.863) +
      0.006 * breath -
      0.029 * Math.abs(walk) -
      0.065 * cut -
      0.136 * roll -
      0.033 * block -
      0.065 * slump -
      0.205 * Number(down);
    const thrust = 0.008 * sway + 0.095 * cut - 0.052 * flinch - 0.036 * lift;
    hips.setPosition(-0.016 + 0.027 * walk + 0.009 * sway, rise, thrust);
    chest.setRotation(
      0.127 + 0.131 * cut - 0.31 * flinch + 0.32 * roll + 0.43 * slump + 0.021 * breath,
      0.252 - 0.62 * lift + 0.165 * cut + 0.095 * walk + 0.025 * sway,
      0.043 - 0.12 * lift + 0.145 * roll - 0.082 * cut - 0.037 * walk,
    );
    if (head.blink) {
      const phase = Math.abs(((time + 1.63) % 4.41) - 2.205);
      head.blink(Math.max(0, 1 - phase / 0.092));
    }
    head.setRotation(
      (close ? -0.046 : -0.092) - 0.24 * flinch + 0.31 * slump,
      (close ? -0.378 : -0.191) + 0.47 * lift - 0.18 * cut,
      0.08 * flinch,
    );
    for (const { s, tail, thigh, shin, foot, arm, elbow, wrist } of limbs) {
      // A planted foot has a lateral target too. Unwind all three leg
      // rotations at the ankle before turning the sole toward the opponent.
      const step = Math.max(0, -s * cos(f.walk)) * f.stride;
      const ahead = -s * (0.243 * (1 - f.stride) + 0.25 * walk + 0.049 * cut) - thrust;
      const out = s * (0.089 - 0.041 * f.stride + 0.023 * block + 0.031 * roll);
      const drop = rise - ankleHeight - 0.089 * step;
      const reach = Math.min(thighLength + calfLength, Math.hypot(ahead, drop, out));
      const cosine = (reach * reach - thighLength ** 2 - calfLength ** 2) / (2 * thighLength * calfLength);
      const knee = Math.acos(Math.max(-1, Math.min(1, cosine)));
      const span = thighLength + calfLength * cos(knee);
      const splay = Math.asin(Math.max(-1, Math.min(1, out / span)));
      const hip = -Math.atan2(ahead, drop) - Math.atan2(calfLength * sin(knee), span * cos(splay));
      thigh.setRotation(hip, 0, splay);
      shin.setRotation(knee, 0, 0);
      foot
        .setRotation(-knee, 0, 0)
        .rotateOnAxis(axisZ, -splay)
        .rotateOnAxis(axisX, -hip + step * 0.13)
        .rotateOnAxis(axisY, s > 0 ? 0.72 - f.stride * 0.58 : -0.085);
      tail.setRotation(
        0.046 + 0.12 * f.stride - 0.088 * s * walk - 0.068 * cut + 0.021 * breath,
        0.054 * sway + 0.052 * walk,
        s * (0.025 + 0.052 * roll),
      );
      if (s < 0) {
        const shoulder =
          (foe ? -0.41 : -0.57) -
          0.92 * lift -
          0.93 * cut -
          0.34 * block +
          0.42 * slump +
          0.4 * bound +
          0.039 * breath -
          0.06 * walk;
        const bend = (foe ? -1.65 : -1.41) + 1.11 * cut - 0.14 * block + 0.39 * slump - 0.044 * sway;
        arm.setRotation(shoulder, 0.09, -0.214 - 0.39 * lift + 0.146 * block + 0.104 * cut);
        elbow.setRotation(bend, 0, 0.17 + 0.061 * block);
        const pitch =
          (foe ? -0.84 : -0.68) - 0.69 * lift + 0.66 * cut - 0.47 * block + 0.58 * slump - 1.36 * bound + 0.027 * breath;
        wrist.setRotation(pitch - shoulder - bend, -0.275 + 0.79 * block - 0.31 * lift + 0.19 * cut, 0.09 - 0.19 * cut);
      } else {
        arm.setRotation(
          0.23 + 0.58 * cut + 0.28 * walk - 0.51 * block + 0.065 * sway,
          -0.21 + 0.2 * cut,
          0.43 + 0.31 * cut - 0.13 * block,
        );
        elbow.setRotation((foe ? -1.48 : -1.17) - 0.55 * block + 0.53 * slump - 0.12 * walk, 0, -0.24);
        wrist.setRotation(0.11 - 0.3 * block, 0.23 + 0.2 * sway, -0.17);
      }
    }
  };
}

function sparks(parent, color) {
  return part(
    parent,
    (b) => {
      for (let i = 0; i < 23; i++) {
        const a = i * 2.411 + 0.28 * sin(i * 17),
          len = 0.14 + (i % 6) * 0.053;
        const tip = (r) => [cos(a) * r, sin(a) * r, 0.38 * r * sin(2.4 * i)];
        b.beam(tip(len * (0.46 + 0.29 * sin(i))), tip(len), 0.008, i % 3 ? color : 0xfff8cb, 0.001, 4);
      }
    },
    glint,
  );
}

function deckDraws(scene) {
  const requests = [];
  scene.traverse((mesh) => {
    if (!(mesh instanceof Mesh3D)) return;
    const material = mesh.materialAt(0);
    const draw = { mesh, material, fog: true, environment: true, receiveShadows: true };
    if (mesh instanceof Water3D) {
      requests.push({ ...draw, softDepth: true, transmission: true });
      return;
    }
    requests.push(draw);
    if (mesh.castShadow) requests.push({ mesh, material, pass: 'shadow' });
    else if (material.depthWrite && material.alphaMode === 'opaque')
      requests.push({ mesh, material, pass: 'depth-prepass' });
  });
  return requests;
}

export function prepareDeckPrograms(renderer, scene) {
  return renderer.preparePrograms(deckDraws(scene));
}

// Without parallel compile the driver can block on each new program. Keep
// the engine's own variant cache and stop this slice after a slow request.
export function* deckPasses(renderer, scene) {
  for (const draw of deckDraws(scene)) yield renderer.preparePrograms([draw]);
}

function finish(parts) {
  let part;
  do part = parts.next(); while (!part.done);
  return part.value;
}

export function createDuelView(scene, id = 0) {
  return finish(buildDeck(scene, id));
}

// A generator lets a voyage build the actual deck over a number of frames.
// A very early boarding request finishes this same build synchronously.
export function* buildDeck(scene, id = 0) {
  const preserved = [...scene.children];
  const previous = {
    background: scene.background,
    environment: scene.environment,
    environmentIntensity: scene.environmentIntensity,
    backgroundIntensity: scene.backgroundIntensity,
    fog: scene.fog,
  };
  scene.background = scene.environment = yield* skyRows(144);
  scene.environmentIntensity = 0.48;
  scene.backgroundIntensity = 0.78;
  scene.fog = { kind: 'linear', color: linearColor3D(0x94b9c8), near: 11, far: 85 };
  const sun = createDirectionalLight3D({ color: 0xffe2c3, intensity: 1.25, castShadow: true });
  sun.setPosition(-5, 8, 3).lookAt(0, 0, 0);
  Object.assign(sun.shadow, { extent: 7.4, mapSize: 1024, near: 0.3, far: 21 });
  scene.addChild(sun);
  scene.addChild(createHemisphereLight3D({ color: 0xb5d6fb, groundColor: 0x948681, intensity: 0.66 }));
  scene.addChild(createDirectionalLight3D({ color: 0xffebc4, intensity: 0.48 }).setPosition(4, 3, -7).lookAt(0, 0, 0));
  yield;
  const sea = horizon(scene);
  yield;
  const node = scene.addChild(new Object3D());
  yield* deckSurface(node);
  part(node, planking);
  yield;
  part(node, rigging);
  yield* weaveFabric();
  const player = yield* fencer(node, false, false, id);
  const pirate = yield* fencer(node, true);
  const ember = sparks(node, 0xff9239),
    ice = sparks(node, 0x62e5ff);
  const owned = scene.children.filter((child) => !preserved.includes(child));
  let disposed = false;
  return {
    node,
    dispose() {
      if (disposed) return;
      disposed = true;
      const keep = new Set([paint, glint, ...preserved]);
      for (const child of node.children) {
        if (child.name === 'Captain' || child.name === 'Corsair')
          child.traverse((m) => {
            if (m.material) keep.add(m.material);
          });
      }
      // Only this deck owns the granite, water, timber and current sky.
      // The next boarder reuses the face atlas and the fabric swatches.
      const released = disposeSubtree3D(scene, { keep: [...keep], detach: false });
      for (const child of owned) scene.removeChild(child);
      Object.assign(scene, previous);
      return released;
    },
    update(d, camera) {
      const { t, player: p, enemy: e, impact } = d;
      node.setRotation(0.011 * sin(t * 1.3), 0, 0.019 * sin(t * 1.7));
      sea(t);
      player(p, t, d.status === 'lost');
      const bound =
        impact && (impact.type === 'parry' || impact.type === 'block') ? Math.max(0, 1 - (t - impact.t) / 0.27) : 0;
      pirate(e, t + 1, d.status === 'won', bound);
      ember.visible = ice.visible = false;
      if (impact && t - impact.t < 0.21) {
        const k = (t - impact.t) / 0.21;
        const effect = impact.type === 'hit' ? ember : ice;
        effect.visible = true;
        effect.setPosition(impact.x, 1.19 + 0.17 * k - 0.2 * k * k, impact.z);
        effect.setScale((0.44 + 0.73 * sin(Math.PI * k)) * (impact.type === 'parry' ? 1.3 : 0.86));
        effect.setRotation(0, 0, k * 0.32);
      }
      const x = (p.x + e.x) / 2,
        z = (p.z + e.z) / 2;
      const width = 1.76 + Math.abs(p.x - e.x);
      const range = Math.max(3.84, (width * 1.46) / camera.aspect) + 0.28 * Math.abs(p.z - e.z);
      camera.near = 0.1;
      camera.far = 195;
      camera.fov = 41;
      camera.setPosition(x, 1.84 + 0.2 * range, z + range).lookAt(x, 1.016, z);
      camera.updateViewMatrices();
    },
  };
}

// Inspect the actual boarding outfit. This view spends geometry on the
// face and locks, while the combat rig and the distant watch remain lean.
let studioSky;
function crewStudy(scene, id) {
  const sitter = attires[id];
  const chest = costume(scene, (b) => dress(b, id));
  const head = costume(chest, (b) => sculpt(b, false, true, id));
  chest.name = sitter.name;
  head.name = 'Head';
  head.setPosition(0, 0.679, 0.012);
  head.setScale(sitter.width, sitter.height, 1);
  return (_, t) => {
    const breath = Math.sin(2.15 * t + id);
    const turn = 0.06 * sin(t * 0.73 + id);
    chest.setPosition(0, 0.866 + 0.0035 * breath, 0).setRotation(0.014 * breath, sitter.yaw + turn * 0.36, 0.014 * turn);
    head.setRotation(-0.023 + 0.016 * sin(t * 1.6 + id), -sitter.yaw - 0.23 + turn, 0.021 * cos(t * 0.85 + id));
    const blink = Math.abs(((t + 0.47 * id + 0.39) % 4.19) - 2.095);
    head.blink?.(Math.max(0, 1 - blink / 0.103));
  };
}
export function createStudy(scene, pose, id = 0) {
  scene.background = scene.environment = studioSky ??= seaSky(96);
  scene.backgroundIntensity = 0.68;
  scene.environmentIntensity = 0.44;
  const sun = createDirectionalLight3D({ color: 0xffead6, intensity: 0.84 });
  scene.addChild(sun.setPosition(-2, 2.1, 2.88).lookAt(0, 1.5, 0));
  scene.addChild(createHemisphereLight3D({ color: 0xb5d6ff, groundColor: 0xce9680, intensity: 0.71 }));
  scene.addChild(
    createDirectionalLight3D({ color: 0xffd09d, intensity: 1.32 }).setPosition(1.2, 2.3, -2.5).lookAt(0, 1.4, 0),
  );
  const place = id ? crewStudy(scene, id) : finish(fencer(scene, false, true));
  pose.x = pose.z = pose.yaw = 0;
  const render = (camera, t) => {
    const wide = camera.aspect >= 1.12;
    const angle = -0.46 + 0.16 * sin(t * 0.39);
    const arm = wide ? 1.065 : 1.74;
    const shift = wide ? arm * 0.112 * camera.aspect : 0;
    const x = -shift * cos(angle),
      y = wide ? 1.502 : 1.53 - arm * 0.15,
      z = 0.058 + shift * sin(angle);
    camera.fov = 32;
    camera.near = 0.07;
    camera.far = 49;
    camera.setPosition(x + sin(angle) * arm, y + 0.023, z + cos(angle) * arm).lookAt(x, y, z);
    camera.updateViewMatrices();
    place(pose, t, false);
  };
  // Swatches, skin atlases and sky are shared across separate scene graphs.
  // Returning to a crew member should only rebuild that person's geometry.
  render.dispose = () => {
    const keep = new Set([studioSky]);
    scene.traverse((node) => {
      if (node.material) keep.add(node.material);
    });
    return disposeSubtree3D(scene, { keep: [...keep] });
  };
  return render;
}
