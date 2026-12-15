// Small painted sprays wrap a three-dimensional skeleton, one instance per
// tree. The same branch silhouettes remain visible in the water reflection.
import { createGeometry3D, createStandardMaterial3D, createUnlitMaterial3D } from '@egret/engine/world3d';
import { BALL, build, canvasTexture, rgb, scatterSource } from './shapes.mjs';
import { TRACK } from './track.mjs';

const TAU = 2 * Math.PI;
const FLOWER = 0,
  WILLOW = 1,
  BAMBOO = 2,
  PINE = 3;

function gardenAtlas(autumn) {
  const random = scatterSource(827);
  return canvasTexture(
    1024,
    1024,
    (c) => {
      const choose = (list) => list[Math.floor(random() * list.length)];
      function brush(x, y, w, h, angle, tint) {
        c.fillStyle = tint;
        c.beginPath();
        c.ellipse(x, y, w, h, angle, 0, TAU);
        c.fill();
      }
      for (let type = 0; type < 4; type++) {
        c.save();
        c.translate((type % 2) * 512, Math.floor(type / 2) * 512);
        c.beginPath();
        c.rect(5, 5, 502, 502);
        c.clip();
        if (type === BAMBOO) {
          // Ink-brush clusters of tapered bamboo leaves.
          for (const side of [-1, 1]) {
            for (let j = 0; j < 6; j++) {
              const tx = side * (51 + random() * 157),
                ty = 107 + random() * 256;
              c.beginPath();
              c.moveTo(256, 477);
              c.quadraticCurveTo(256 + tx * 0.48, ty - 26, 256 + tx, ty);
              c.strokeStyle = '#52704f';
              c.lineWidth = 4;
              c.stroke();
              for (let k = 0; k < 9; k++) {
                const t = k / 9,
                  a = side * (0.37 + random() * 1.37);
                const x = 256 + tx * t,
                  y = 477 * (1 - t) ** 2 + 2 * t * (1 - t) * (ty - 26) + ty * t * t;
                const dx = Math.sin(a) * (40 + random() * 55);
                const dy = -Math.cos(a) * 107 + t * 85;
                c.fillStyle = choose(['#9baa5f', '#9db874', '#527448', '#69955e', '#336158']);
                c.beginPath();
                c.moveTo(x, y);
                c.quadraticCurveTo(x + dx * 0.45 + 4 * side, y + dy * 0.4 - 36, x + dx, y + dy);
                c.quadraticCurveTo(x + dx * 0.55, y + dy * 0.64 - 4, x, y);
                c.fill();
              }
            }
          }
        } else {
          const flower = type === FLOWER,
            willow = type === WILLOW;
          const dark = flower
            ? autumn
              ? ['#862f19', '#922a0f', '#c43813']
              : ['#ce6575', '#cb737d', '#bb5568']
            : willow
              ? ['#3a6c54', '#588452', '#4b805d']
              : autumn
                ? ['#a45115', '#9a4a0b', '#cf6317']
                : ['#164746', '#1b4b45', '#235857'];
          const light = flower
            ? autumn
              ? ['#ff8627', '#ea4814', '#fc591b', '#ffb945', '#e95322']
              : ['#ffcdca', '#ffd9d7', '#f9a6ad', '#f7949d', '#efa3a8']
            : willow
              ? ['#7dae5d', '#81ab70', '#9bb85e', '#70a376']
              : autumn
                ? ['#ffde68', '#ffa523', '#ffce56', '#ffc92b']
                : ['#2c665e', '#42785a', '#628d6a', '#376859'];
          if (willow)
            for (let i = 0; i < 27; i++) {
              const x = 46 + 420 * random(),
                dy = 116 + random() * 224,
                dx = random() * 31 - 10;
              c.beginPath();
              c.moveTo(x, 114);
              c.quadraticCurveTo(x + dx * 1.38, 132 + dy * 0.41, x + dx, 138 + dy);
              c.strokeStyle = choose(dark);
              c.lineWidth = 2.2;
              c.stroke();
              for (let j = 0; j < 21; j++) {
                const t = j / 21;
                brush(
                  x + dx * t * (2 - t) + (j % 2 ? 5 : -5),
                  131 + dy * t,
                  3.4 - t,
                  13 - t * 4,
                  j % 2 ? -0.46 : 0.24,
                  choose(i % 3 ? light : dark),
                );
              }
            }
          const base = willow ? 130 : 268;
          const clusters = [];
          for (let i = 0; i < 17; i++) {
            const a = i * 2.4,
              r = 174 * Math.sqrt(i / 17);
            const x = 256 + Math.cos(a) * r,
              y = base + Math.sin(a) * r * (willow ? 0.35 : 0.71);
            clusters.push([x, y]);
            c.beginPath();
            c.moveTo(256, base + 84);
            c.quadraticCurveTo(268 + (x - 256) * 0.35, base + 57, x, y);
            c.strokeStyle = flower ? '#593a3a' : '#33483a';
            c.lineWidth = 7;
            c.stroke();
            brush(x, y, 63 + random() * 12, 34 + random() * 15, random() * 0.2 - 0.1, choose(dark));
          }
          for (const [x, y] of clusters.sort((a, b) => b[1] - a[1])) {
            for (let i = 0; i < 78; i++) {
              const a = i * 2.4,
                r = 68 * Math.sqrt(random());
              const dx = Math.sin(a) * r,
                dy = Math.cos(a) * r * (willow ? 0.55 : 0.84);
              const size = 6 + random() * 13;
              const bright = dy < -9 + random() * 25;
              brush(
                x + dx,
                y + dy - 13,
                flower ? size : size * 1.43,
                flower ? size * 0.79 : size * 0.56,
                random() - 0.5,
                choose(bright ? light : dark),
              );
              if (flower && i % 3 === 0) brush(x + dx + 4, y + dy - 17, 5, 4, a, autumn ? '#ffca3f' : '#ffe2ce');
            }
          }
        }
        c.restore();
      }
      // A neutral swatch for the bark and culms in the same draw.
      c.fillStyle = '#fff';
      c.fillRect(0, 0, 7, 7);
    },
    { name: 'Garden boughs', wrapS: 'clamp', wrapT: 'clamp' },
  );
}

// A branch is a tapered five-sided stem. Leaves are staggered along the
// branch with a crease down each face to avoid a flat silhouette on turns.
function plant(type, distant = false) {
  const positions = [],
    colors = [],
    indices = [],
    uvs = [];
  function stem(a, b, r, r2, color) {
    const steps = distant ? 3 : 5,
      tint = rgb(color);
    const azimuth = Math.atan2(b[2] - a[2], b[0] - a[0]);
    const slope = Math.atan2(Math.hypot(b[2] - a[2], b[0] - a[0]), b[1] - a[1]);
    const base = positions.length / 3;
    for (let j = 0; j < steps; j++) {
      const t = (j * TAU) / steps,
        s = Math.sin(t),
        q = Math.cos(t);
      const dx = q * Math.cos(slope) * Math.cos(azimuth) - s * Math.sin(azimuth);
      const dy = -q * Math.sin(slope);
      const dz = q * Math.cos(slope) * Math.sin(azimuth) + s * Math.cos(azimuth);
      const light = 0.76 + 0.27 * dx;
      for (const [p, radius] of [
        [a, r],
        [b, r2],
      ]) {
        positions.push(p[0] + dx * radius, p[1] + dy * radius, p[2] + dz * radius);
        uvs.push(0.003, 0.997);
        colors.push(tint[0] * light, tint[1] * light, tint[2] * light);
      }
      const l = base + 2 * j,
        d = base + 2 * ((j + 1) % steps);
      indices.push(l, l + 1, d, d, l + 1, d + 1);
    }
  }
  function spray(x, y, z, w, h, theta, light) {
    const base = positions.length / 3;
    for (const u of [-1, 0, 1]) {
      const dx = (u * w) / 2,
        dz = Math.abs(u) * w * 0.19;
      for (const v of [0, 1]) {
        positions.push(
          x + dx * Math.cos(theta) - dz * Math.sin(theta),
          y + (v - (type === WILLOW ? 0.69 : type === BAMBOO ? 0.15 : 0.43)) * h - Math.abs(u) * 0.08 * h,
          z + dx * Math.sin(theta) + dz * Math.cos(theta),
        );
        uvs.push(((type % 2) + 0.5 + u * 0.49) * 0.5, (1 - Math.floor(type / 2) + 0.01 + v * 0.98) * 0.5);
        const intensity = light * (0.67 + v * 0.45);
        colors.push(intensity, intensity, intensity);
      }
    }
    for (const l of [base, base + 2]) indices.push(l, l + 2, l + 1, l + 1, l + 2, l + 3);
  }
  if (type === BAMBOO) {
    for (let i = 0; i < 5; i++) {
      const theta = i * 2.4,
        dx = Math.cos(theta),
        dz = Math.sin(theta);
      const point = (t) => [dx * (0.91 + t * t * 1.62), t * (7.14 + i * 1.24), dz * (0.91 + t * t * 1.62)];
      stem(point(-0.07), point(0.53), 0.123, 0.093, 0x587249);
      stem(point(0.52), point(1), 0.096, 0.035, 0x77905d);
      for (const t of [0.24, 0.52, 0.72, 0.87]) {
        if (!distant) stem(point(t), point(t + 0.008), 0.155 - 0.075 * t, 0.155 - 0.075 * t, 0x2d5145);
        if (t !== 0.24 || i === 0) spray(...point(t), 4.95, 3.39, theta + t * 5, 0.68 + t * 0.45);
      }
    }
  } else {
    const lean = type === PINE ? 0.49 : 0.82;
    const base = [0, -0.62, 0],
      fork = [lean, 2.62, 0.38],
      crown = [-lean * 0.43, 5.36, -0.23];
    stem(base, fork, 0.51, 0.33, 0x5a4035);
    stem([fork[0], fork[1] - 0.29, fork[2]], crown, 0.37, 0.16, 0x633f31);
    for (let j = 0; j < 8; j++) {
      const t = j / 7,
        theta = 2.4 * j,
        dx = Math.cos(theta),
        dz = Math.sin(theta);
      const r = 3.34 - t * 2.53;
      const a = [fork[0] * (1 - t) + crown[0] * t, fork[1] * (1 - t) + crown[1] * t, fork[2] * (1 - t) + crown[2] * t];
      const b = [dx * r * 0.65, a[1] + 1.24, dz * r * 0.65];
      const end = [dx * r, b[1] + 0.64, dz * r];
      // Keep every canopy card exactly in place. In the distance, use a
      // single taper for the low boughs and omit the twigs inside the crown.
      if (distant) {
        if (j < 4) stem(a, end, 0.21 - t * 0.096, 0.075, 0x594034);
      } else {
        stem(a, b, 0.22 - t * 0.096, 0.12, 0x594034);
        stem(b, end, 0.135, 0.045, 0x684337);
      }
      const height = type === WILLOW ? 5.25 : type === PINE ? 3.44 : 4.07;
      spray(...end, 5.32, height, theta + 1.6, 0.67 + t * 0.45);
      spray(...end, 4.62, height, theta + 0.08, 0.74 + t * 0.37);
    }
  }
  return createGeometry3D({ positions, indices, uvs, colors });
}

export function plantGardens(track, batch, plots, ground) {
  const autumn = track.id === 'longjing',
    night = track.id === 'qiantang';
  const random = scatterSource(6330);
  const leaves = createUnlitMaterial3D({
    map: gardenAtlas(autumn),
    color: 0xffffff,
    vertexColors: true,
    alphaMode: 'mask',
    alphaCutoff: 0.43,
    side: 'double',
  });
  const trees = [[], [], [], []],
    rocks = [];
  const taken = (x, z, margin) => plots.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < (r + margin) ** 2);
  function place(type, x, z, size) {
    const tone = 0.68 + random() * 0.39;
    trees[type].push([
      x,
      ground(x, z) - 0.06,
      z,
      random() * TAU,
      [size, size * (0.87 + random() * 0.32), size],
      night ? [tone * 0.27, tone * 0.47, tone * 0.78] : [tone, tone, tone],
    ]);
  }
  // Street corners are planted by hand to frame the grid and keep the
  // central view of the archway open.
  for (const [s, side, margin, size, type] of night
    ? [
        [-58, 1, 1.8, 1.28, WILLOW],
        [-19, -1, 1.7, 1.16, FLOWER],
        [21, -1, 2.1, 1.44, WILLOW],
        [34, 1, 2.1, 1.14, WILLOW],
      ]
    : autumn
      ? [
          [-68, 1, 2.4, 1.52, PINE],
          [-43, -1, 2.3, 1.43, FLOWER],
          [-26, 1, 3.4, 1.73, FLOWER],
          [-11, -1, 4.6, 1.68, PINE],
          [14, 1, 3.2, 1.39, PINE],
          [28, -1, 4.1, 1.68, FLOWER],
          [66, 1, 4, 1.24, FLOWER],
          [93, -1, 4.7, 1.42, PINE],
          [139, 1, 4.1, 1.58, PINE],
        ]
      : [
          [-102, -1, 3.4, 1.52, WILLOW],
          [-67, -1, 6.7, 1.74, FLOWER],
          [-56, 1, 1.7, 1.11, WILLOW],
          [-41, -1, 1.53, 0.88, FLOWER],
          [-36, 1, 1.16, 0.84, FLOWER],
          [-23, -1, 1.5, 0.88, WILLOW],
          [-69, 1, 4.7, 1.14, WILLOW],
          [7, -1, 5.3, 1.18, FLOWER],
          [7, 1, 5.5, 1.11, WILLOW],
          [25, -1, 3.7, 1.3, FLOWER],
          [38, 1, 4, 1.3, WILLOW],
          [59, -1, 4, 1.34, WILLOW],
          [79, 1, 2.8, 1.69, FLOWER],
          [92, 1, 4.5, 1.64, WILLOW],
          [99, -1, 5, 1.71, WILLOW],
          [109, -1, 5, 1.72, FLOWER],
          [138, 1, 3.2, 1.34, WILLOW],
        ]) {
    const p = track.sample(s, side * (track.limit[0] + margin), {});
    place(type, p.x, p.z, size);
  }
  const { x: cx, z: cz, rx, rz } = TRACK.lake;
  for (let i = 0; i < 46; i++) {
    const theta = (TAU * i) / 46;
    const x = cx + (rx + 1.65) * Math.cos(theta),
      z = cz + (rz + 1.65) * Math.sin(theta);
    const at = track.locate(x, z, -1, {});
    if (Math.abs(at.lateral) < at.limit + 4 || taken(x, z, -1.5)) continue;
    place(i % 5 ? WILLOW : FLOWER, x, z, 1.04 + random() * 0.74);
  }
  for (let i = 0; i < track.count; i += 2) {
    const s = i * track.step;
    if (track.bridge[i] || s < 174 || s > track.length - 150) continue;
    const bamboo = autumn
      ? (s > 1002 && s < 1114) || (s > 1711 && s < 1840)
      : (s > 258 && s < 522) || (s > 1240 && s < 1496);
    for (const side of [-1, 1]) {
      const margin = 3.3 + random() * (bamboo ? 13 : 24);
      const p = track.sample(s, side * (track.limit[i] + margin), {});
      if (track.lakeDistance(p.x, p.z) < 1.07 || taken(p.x, p.z, 1.5)) continue;
      if (autumn || night) {
        const at = track.locate(p.x, p.z, -1, {});
        if (Math.abs(at.lateral) < at.limit + 2.6) continue;
      }
      const kind = bamboo ? (i % 14 ? BAMBOO : PINE) : i % 10 ? (i % 8 ? PINE : WILLOW) : FLOWER;
      place(kind, p.x, p.z, 0.87 + random() * (kind === PINE ? 1.31 : 0.76));
      if (i % 6 === 0 && kind !== WILLOW) {
        const q = track.sample(s, side * (track.limit[i] + 2.8), {});
        rocks.push([q.x, ground(q.x, q.z), q.z, random() * TAU, 0.63 + random() * 0.83]);
      }
    }
  }
  for (let i = 0; i < 820; i++) {
    const x = random() * 830 - 415,
      z = random() * 645 - 310;
    const at = track.locate(x, z, -1, {});
    if (Math.abs(at.lateral) < at.limit + 28 || track.lakeDistance(x, z) < 1.15 || taken(x, z, 3)) continue;
    place(i % 10 === 0 ? FLOWER : PINE, x, z, 1.24 + random() * 1.69);
  }
  const stones = build([
    [BALL, [0, 0.58, 0], [1.28, 1.58, 1.18], 0x526362, [0.12, 0.13, 0.24]],
    [BALL, [-0.84, 0.16, 0.42], [0.76, 1.1, 0.74], 0x728273],
    [BALL, [0.83, 0.11, 0.54], [0.89, 0.61, 0.96], 0x6d7f6a],
  ]);
  batch('limestone', stones, rocks, createStandardMaterial3D({ vertexColors: true, roughness: 0.93, flatShading: true }));
  for (let i = 0; i < 4; i++)
    batch(['peach', 'willow', 'bamboo', 'pine'][i], plant(i), trees[i], leaves, i !== PINE, plant(i, true));
}
