import { createGeometry3D, createUnlitMaterial3D } from '@egret/engine/world3d';
import { canvasTexture, rgb, scatterSource } from './shapes.mjs';

// Paint paired leaf tips into the rounded crowns. The swatch repeats at
// the back and its darker bottom edge disappears below the plucking table.
function teaLeaves() {
  const random = scatterSource(1988);
  return canvasTexture(
    512,
    256,
    (c) => {
      c.fillStyle = '#9fae83';
      c.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 5900; i++) {
        const x = random() * 512,
          y = random() * 256;
        c.fillStyle = ['#596743', '#859c64', '#dbe297', '#abbf73', '#f5ffdd'][i % 5];
        for (const side of [-1, 1]) {
          c.beginPath();
          c.ellipse(x + 4 * side, y + random() * 3, 3 + random() * 2, 5 + random() * 6, side * 0.8, 0, Math.PI * 2);
          c.fill();
        }
      }
    },
    { name: 'Longjing leaf tips' },
  );
}

function hedge(distant = false) {
  const positions = [],
    colors = [],
    uvs = [],
    indices = [];
  const rings = distant
    ? [
        [-1.9, 0.91, 0x1e3828],
        [1.19, 1, 0x45823a],
        [1.97, 0.66, 0xc2d943],
        [2.14, 0, 0xecfa69],
      ]
    : [
        [-1.9, 0.82, 0x1e3828],
        [0.86, 1, 0x327239],
        [1.48, 0.91, 0x749e37],
        [1.98, 0.61, 0xc2d943],
        [2.14, 0, 0xecfa69],
      ];
  const n = distant ? 5 : 8;
  for (const [j, [height, radius, tint]] of rings.entries()) {
    for (let i = 0; i <= n; i++) {
      const angle = (i * 2 * Math.PI) / n;
      positions.push(Math.sin(angle) * radius * 1.54, height, Math.cos(angle) * radius * 2.89);
      colors.push(...rgb(tint));
      uvs.push((i * 2) / n, j === 0 ? -0.3 : j * 0.29);
      if (i && j) {
        const a = positions.length / 3 - 1;
        indices.push(a - n - 2, a - n - 1, a - 1);
        if (j < rings.length - 1) indices.push(a - n - 1, a, a - 1);
      }
    }
  }
  return createGeometry3D({ positions, colors, uvs, indices });
}

// Follow the contour in world metres. On bends each outer row is longer
// than its inner neighbour. Resampling its chord keeps the leaves touching
// without multiplying the number of shrubs on the inside of hairpins.
function terraces(track, batch, ground, plots) {
  const bushes = [],
    random = scatterSource(152);
  for (const [start, end, side, rows] of [
    [-108, 274, 1, 8],
    [78, 318, -1, 6],
    [348, 482, 1, 5],
    [480, 676, -1, 5],
    [543, 676, 1, 6],
    [823, 992, 1, 6],
    [891, 1105, -1, 7],
    [1080, 1346, 1, 6],
    [1275, 1430, -1, 5],
    [1732, 1880, -1, 4],
    [1830, 1990, 1, 6],
    [2047, 2180, -1, 6],
    [2154, 2280, 1, 4],
  ]) {
    for (let row = 0; row < rows; row++) {
      let prev;
      const shade = 0.85 + random() * 0.29;
      for (let s = start + random() * 13; s < end; s += 2) {
        const offset = side * (21.7 + row * 4.63 + Math.sin(s * 0.036) * 2.18 + Math.cos(s * 0.062 + row * 0.36) * 0.76);
        const p = track.sample(s, offset, {});
        if (prev && Math.hypot(p.x - prev.x, p.z - prev.z) < 2.45) continue;
        const at = track.locate(p.x, p.z, -1, {});
        if (
          Math.abs(track.delta(s, at.s)) > 4 ||
          Math.abs(at.lateral) < at.limit + 1.9 ||
          track.lakeDistance(p.x, p.z) < 1.12
        )
          continue;
        if (plots.some(([x, z, r]) => (p.x - x) ** 2 + (p.z - z) ** 2 < (r + 0.84) ** 2)) continue;
        if (s > 31 && s < 87 && side < 0 && row < 3) continue;
        const y = ground(p.x, p.z);
        const gain = shade * (0.86 + 0.25 * random());
        bushes.push([p.x, y - 0.06, p.z, p.heading, [1 + 0.1 * random(), 0.88 + random() * 0.19, 1], [gain, gain, shade]]);
        prev = p;
      }
    }
  }
  batch('terraces', hedge(), bushes, createUnlitMaterial3D({ vertexColors: true, map: teaLeaves() }), false, hedge(true));
}

// A two-storey tea works. The broad undercroft, projecting beam and the
// two rims of its wooden wheel are legible from the road in silhouette.
function factory(m, roof) {
  const timber = 0x614127,
    trim = 0xc48d51,
    green = 0x295b48;
  m.block(0, -4.9, 0, 16, 5.6, 10, 0x706355);
  m.block(0, 0.63, 0, 15, 10, 8.8, 0xe6c98c);
  m.panel(0, 0.68, 4.43, 15, 10, 0xfff4d6, 1);
  m.panel(0, 0.67, 4.45, 15, 4.87, 0xcab598, 6);
  for (const x of [-6, -3, 0, 3, 6]) {
    m.panel(x, 6.32, 4.49, 2.63, 3.55, [1.4, 1.12, 1], 4);
    m.panel(x, 1.22, 4.48, 2.6, 3.89, [1.7, 1.4, 0.93], 3);
  }
  for (const x of [-7.34, -4.5, -1.5, 1.5, 4.5, 7.34]) {
    m.block(x, 0.64, 4.76, 0.33, 10.3, 0.42, timber);
    m.block(x, 10.12, 4.89, 0.91, 0.43, 1.28, green);
  }
  for (const sign of [-1, 1]) {
    for (const z of [-4.25, -1.55, 1.55, 4.25]) m.block(sign * 7.44, 0.54, z, 0.38, 10.4, 0.38, timber);
    for (const z of [-2.71, 0, 2.71]) {
      const x = sign * 7.54;
      m.face([x, 6.4, z - 1.12], [x, 6.4, z + 1.12], [x, 9.85, z + 1.12], [x, 9.85, z - 1.12], 0xffdda6, 4);
    }
    m.block(sign * 7.6, 5.21, 0, 0.53, 0.47, 9.37, green);
  }
  m.block(0, 5.22, 4.79, 15.29, 0.41, 0.72, green);
  m.block(0, 10.18, 4.86, 15.98, 0.33, 0.79, timber);
  roof(m, 10.77, 8.6, 6.64, 3.81);
  m.block(-3.36, 6.53, 5.34, 7.57, 2.61, 0.38, trim);
  m.panel(-3.36, 6.61, 5.55, 7.39, 2.46, [1.78, 1.54, 1.32], 14, 0, 2 / 3, 1, 1);
  m.block(3.4, 4.85, 6.64, 0.84, 0.84, 4.25, timber);
  const v = (i, r, d) => [3.82 + Math.cos((i * Math.PI) / 12) * r, 5.24 + Math.sin((i * Math.PI) / 12) * r, d];
  for (let i = 0; i < 24; i++) {
    for (const z of [6.19, 7.92]) {
      for (const [a, b, tint] of [
        [0.24, 0.9, trim],
        [0.9, 1.12, timber],
        [4.28, 4.62, timber],
        [4.62, 4.72, trim],
      ]) {
        m.face(v(i, a, z), v(i, b, z), v(i + 1, b, z), v(i + 1, a, z), tint);
      }
      if (i % 2 === 0)
        m.face(v(i - 0.42, 0.68, z), v(i - 0.12, 4.54, z), v(i + 0.12, 4.54, z), v(i + 0.42, 0.68, z), timber);
    }
    m.face(v(i, 4.36, 6.19), v(i, 4.36, 7.92), v(i, 5.12, 7.92), v(i, 5.12, 6.19), trim);
    m.face(v(i, 4.54, 6.19), v(i, 4.54, 7.92), v(i + 1, 4.54, 7.92), v(i + 1, 4.54, 6.19), timber);
  }
  return m.geometry();
}

export function teaEstates({ track, batch, material, Joinery, flyingEaves, ground, plots, beside, attach }) {
  const mills = [];
  for (const [s, side, scale] of [
    [27, 1, 1.13],
    [158, -1, 1.21],
    [521, -1, 1.04],
    [860, 1, 1.31],
    [1186, 1, 1.08],
    [1846, -1, 1.21],
    [2226, 1, 1.16],
  ]) {
    const [x, y, z, heading] = beside(s, side, 13.5 * scale);
    const turn = heading + side * 0.48;
    const pose = [x, y, z, turn, scale];
    mills.push(pose);
    plots.push([x, z, 10.6 * scale]);
    for (const dx of [-6.13, -0.36]) attach(...pose, dx, 9.64, 5.9, 1.13);
  }
  batch('tea-mills', factory(new Joinery(), flyingEaves), mills, material, true);
  terraces(track, batch, ground, plots);
}
