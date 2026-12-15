// The parade floats sit clear of the racers and cast real lake reflections.
// Their painted windows, gilt mouldings and the bridge trim share one unlit
// atlas. Lamp colours are linear values so the paper can glow at night.
import { createUnlitMaterial3D } from '@egret/engine/world3d';
import { TRACK } from './track.mjs';
import { scatterSource } from './shapes.mjs';

const sides = [-1, 1];
const gilded = [3.1, 1.03, 0.14],
  red = [1.16, 0.05, 0.012],
  ivory = [3.2, 2.1, 1.23];
const lacquer = 0x581d32,
  pine = 0x256466,
  timber = 0x34182d;

function pleasureBoat(m, roof) {
  // Outline in plan and in profile. Both the prow and stern rise clear
  // of the water, with each stripe following the sweep of the gunwale.
  const stations = [
    [-18.8, 0.06, 4.7],
    [-15.8, 3.4, 1.7],
    [-11.7, 4.42, 0.33],
    [-8, 4.65, 0],
    [8, 4.65, 0],
    [11.7, 4.42, 0.33],
    [15.8, 3.4, 1.7],
    [18.8, 0.06, 4.7],
  ];
  const ribs = [
    [-0.8, 0.54, timber],
    [0.27, 0.72, 0xad4625],
    [0.59, 0.81, lacquer],
    [1.87, 0.98, gilded],
    [2, 1, red],
    [2.29, 0.98, timber],
    [2.62, 1.04, gilded],
    [2.71, 1.04, 0x975730],
  ];
  const point = ([x, w, h], [y, r], side) => [x * (0.93 + 0.068 * r), y + h * (y > 1 ? 1 : 0.76), w * r * side];
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1],
      b = stations[i];
    for (const side of sides)
      for (let j = 1; j < ribs.length; j++) {
        const r = ribs[j - 1],
          t = ribs[j];
        m.face(point(a, r, side), point(b, r, side), point(b, t, side), point(a, t, side), r[2]);
      }
    const edge = ribs.at(-1);
    m.face(point(a, edge, 1), point(b, edge, 1), point(b, edge, -1), point(a, edge, -1), edge[2]);
  }
  // Two lit galleries and a raised lantern room amidships.
  for (const [floor, bays, radius, h] of [
    [2.69, 7, 3.08, 4.44],
    [8.03, 5, 2.33, 3.84],
    [12.7, 2, 1.64, 3.31],
  ]) {
    const width = bays * 3;
    m.block(0, floor, 0, width + 0.62, h, radius * 2, lacquer);
    for (const side of sides) {
      for (let k = 0; k < bays; k++) {
        const x = 1.5 + 3 * k - width / 2;
        m.panel(x, floor + 0.44, side * (radius + 0.04), side * 2.95, h - 1, ivory, 3);
        m.block(x - 1.5, floor, side * (radius + 0.5), 0.19, h, 0.2, red);
      }
      m.block(width * 0.5, floor, side * (radius + 0.5), 0.19, h, 0.2, red);
      const x = side * (width * 0.5 + 0.33);
      m.face(
        [x, floor + 0.46, radius],
        [x, floor + 0.46, -radius],
        [x, floor + h - 0.38, -radius],
        [x, floor + h - 0.38, radius],
        ivory,
        3,
      );
      m.block(0, floor + 0.89, side * (radius + 0.71), width + 0.48, 0.098, 0.12, gilded);
      m.block(0, floor + h - 0.46, side * (radius + 0.56), width + 0.98, 0.34, 0.34, pine);
      m.block(0, floor + h - 0.13, side * (radius + 0.56), width + 1.6, 0.094, 0.39, gilded);
    }
    roof(m, floor + h, width * 0.5 + 1.6, radius + 1.51, 2.1);
  }
  for (const side of sides) {
    m.block(side * 13.1, 3.18, 0, 0.18, 11.4, 0.18, timber);
    m.block(side * 13.1, 14.37, 0, 0.23, 0.36, 0.23, gilded);
    // Brocade pennants, bent back in the prevailing wind.
    m.face([side * 13.1, 11.86, 0], [side * 17.4, 12.35, 0.84], [side * 16.23, 13.19, 0.56], [side * 13.1, 14.24, 0], red);
  }
  return m.geometry();
}

function tideGate(m) {
  // Two narrow gilded hoops around a lacquered crescent, like a moon gate.
  for (const side of sides) {
    const x = side * 8.56;
    m.block(x, -5, 0, 1.16, 6.3, 1.45, 0x5b4651);
    m.block(x, 1.3, 0, 1.23, 0.14, 1.48, gilded);
    m.block(x, 1.44, 0, 0.86, 4.54, 1.12, lacquer);
    m.block(x, 5.7, 0, 1.12, 0.12, 1.27, gilded);
    m.block(x, 5.98, 0, 1.62, 0.33, 1.5, pine);
    m.block(x, 6.3, 0, 2.24, 0.1, 1.62, gilded);
  }
  const point = (i, r, z) => [Math.cos((i * Math.PI) / 32) * r, 5.87 + Math.sin((i * Math.PI) / 32) * r, z];
  for (let i = 0; i < 32; i++) {
    for (const [r, q, z, tint] of [
      [8.06, 8.17, 0.45, gilded],
      [8.17, 8.97, 0.44, i % 4 ? lacquer : red],
      [8.97, 9.08, 0.45, gilded],
      [9.28, 9.38, 0.41, red],
    ]) {
      for (const d of [-z, z]) m.face(point(i, r, d), point(i, q, d), point(i + 1, q, d), point(i + 1, r, d), tint);
    }
    for (const r of [8.06, 9.08])
      m.face(point(i, r, 0.45), point(i + 1, r, 0.45), point(i + 1, r, -0.45), point(i, r, -0.45), timber);
  }
  return m.geometry();
}

export function lanternFestival({ track, batch, material, Joinery, flyingEaves, attach, lamps }) {
  const lit = createUnlitMaterial3D({ vertexColors: true, side: 'double', map: material.map });
  const fleet = [];
  for (const [x, z, turn, scale] of [
    [-163, 174, 0.28, 0.86],
    [-135, 222, -0.25, 1.09],
    [-85, 164, -0.39, 1.26],
    [-51, 222, 0.28, 0.91],
  ]) {
    const pose = [x, TRACK.waterLevel, z, turn, scale];
    fleet.push(pose);
    for (const side of sides) {
      for (let k = -3; k <= 3; k++) attach(...pose, k * 3, 6, side * 4.03, 0.91);
      for (let k = -2; k <= 2; k++) attach(...pose, k * 3, 10.7, side * 3.18, 0.83);
      for (let k = 0; k < 4; k++) attach(...pose, side * 13.1, 6.74 + k * 1.25, 0, 0.98);
    }
  }
  batch('pleasure-boats', pleasureBoat(new Joinery(), flyingEaves), fleet, lit);
  const gates = [];
  for (const at of [89, 133, 180, 223, 960, 1002, 1044, 1650, 1692, 1734]) {
    const p = track.sample(at, 0, {});
    const span = track.bridge[p.index] ? 1 : 2.08;
    gates.push([p.x, p.y, p.z, p.heading, [span, 1, 1]]);
    for (let k = 1; k < 12; k++) {
      const a = (k * Math.PI) / 12;
      const q = track.sample(at, Math.cos(a) * 7.93 * span, {});
      const size = k % 3 ? 1.07 : 1.57;
      lamps.push([
        q.x,
        p.y + 5.87 + Math.sin(a) * 8.04 - size * 0.58,
        q.z,
        p.heading,
        size,
        k % 3 ? [1, 1, 1] : [1, 2.86, 0.93],
      ]);
    }
  }
  batch('moon-gates', tideGate(new Joinery()), gates, lit);
  // Small square sky lanterns share a low-poly profile and a single draw.
  const random = scatterSource(173),
    lights = [];
  for (let i = 0; i < 1300; i++) {
    const s = track.length * random(),
      side = i % 2 ? 1 : -1;
    const p = track.sample(s, side * (18 + random() * 103), {});
    lights.push([
      p.x,
      p.y + 14 + random() ** 2 * 59,
      p.z,
      random() * Math.PI,
      0.48 + random() * 0.98,
      [1, 0.58 + random() * 0.99, 0.7],
    ]);
  }
  const light = new Joinery();
  for (let i = 0; i < 5; i++) {
    const v = (j, y, r) => [Math.cos((j * 2 * Math.PI) / 5) * r, y, Math.sin((j * 2 * Math.PI) / 5) * r];
    for (const [y, a, h, b, t] of [
      [-0.72, 0.34, -0.5, 0.51, gilded],
      [-0.5, 0.51, 0.19, 0.6, [3, 0.59, 0.079]],
      [0.19, 0.6, 0.63, 0.53, red],
    ]) {
      light.face(v(i, y, a), v(i + 1, y, a), v(i + 1, h, b), v(i, h, b), t);
    }
  }
  batch('sky-lights', light.geometry(), lights, lit);
}
