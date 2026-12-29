import { findModel } from '../sim/discoveries.mjs';
// Only the lookout can see these short-lived sights. No rigid bodies or
// navigation targets are added to the voyage.
import { Mesh3D, Object3D, createLambertMaterial3D, createUnlitMaterial3D } from '@egret/engine/world3d';
import { coastalFind, shipwreck, weathered } from './relics.mjs';
import { loft } from './ship.mjs';
import { createWhales } from './cetaceans.mjs';

const { sin, cos, PI, min } = Math;
const tau = 2 * PI;
const ivory = 0xfff6cd,
  foam = 0xbdf7ff,
  gold = 0xffbd43,
  tar = 0x392c29;
const rainbow = [0xff7453, 0xffba32, 0x99ed96, 0x55e8ff, 0xa78bff];

function shoal(b) {
  for (let i = 0; i < 18; i++) {
    const u = i / 18,
      x = 1.84 * u - 0.93;
    const y = 0.19 + (0.36 + 0.28 * (i % 3)) * sin(PI * u);
    const z = 0.38 * sin(i * 4.4);
    const tint = i % 3 ? 0xe2f9ff : 0x85ceef;
    b.oval([x, y, z], 0.102, 0.045, 0.035, tint, 6, 4);
    b.panel([x - 0.07, y, z], [x - 0.16, y + 0.065, z], [x - 0.14, y, z], [x - 0.16, y - 0.065, z], tint);
    b.panel([x - 0.085, y + 0.02, z], [x - 0.049, y + 0.084, z],
      [x + 0.018, y + 0.048, z], [x + 0.052, y + 0.026, z], 0x3799ba);
    b.line([x - 0.068, y + 0.014, z + 0.025], [x + 0.041, y + 0.012, z + 0.034], 0.006, ivory);
    b.oval([x + 0.056, y + 0.01, z + 0.028], 0.014, 0.014, 0.01, 0x103346, 4, 2);
  }
}

function star(b, x, y, z, r, c) {
  for (const sign of [-1, 1]) {
    b.panel([x, y + r, z], [x + sign * r * 0.16, y + r * 0.14, z],
      [x + sign * r * 0.75, y, z], [x, y, z], c);
    b.panel([x, y, z], [x + sign * r * 0.75, y, z],
      [x + sign * r * 0.16, y - r * 0.14, z], [x, y - r, z], c);
  }
}

function bows(b, twin) {
  for (let arc = 0; arc < (twin ? 2 : 1); arc++) {
    b.sheet(40, 6, (u, v, i, j) => {
      const r = 1.07 - 0.325 * arc - 0.235 * v;
      const wave = sin(PI * u);
      const tint = j === 0 || j === 6 ? foam : rainbow[arc ? 5 - j : j - 1];
      return [cos(PI * u) * r, 0.075 + r * wave, -0.12 - wave * (0.32 - arc * 0.18) + 0.07 * sin(PI * v),
        0.78 + 0.44 * wave, tint];
    });
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const x = s * (0.86 + 0.15 * sin(i * 2.7)), z = 0.26 * sin(i);
      b.oval([x, 0.1 + 0.058 * cos(i), z], 0.104, 0.071, 0.119, i % 3 ? foam : 0x62cadb, 6, 3);
      if (i % 2) star(b, 0.82 * x, 0.19 + 0.64 * sin(1.3 * i) ** 2, z, 0.044 + 0.017 * cos(i), ivory);
    }
  }
  if (twin) {
    b.oval([0, 0.36, 0.21], 0.071, 0.056, 0.22, ivory);
    b.beam([0, 0.38, 0.37], [0, 0.36, 0.53], 0.037, gold, 0.002);
    for (const s of [-1, 1]) {
      b.sheet(10, 3, (u, v) => [
        s * 0.51 * u, 0.35 + 0.17 * sin(2.4 * u), 0.28 - 0.27 * u - v * (0.155 + 0.08 * sin(PI * u)) * (1 - u),
        0.8 + 0.22 * u, u > 0.75 ? 0x5c7788 : ivory,
      ]);
    }
  } else {
    // White sails in front of the arc and behind its two banks of spray.
    b.sheet(14, 2, (u, v) => {
      const side = 2 * u - 1;
      return [side * (0.296 + 0.143 * v), 0.066 + v * (0.119 + 0.115 * side * side), -0.036, 0.68 + 0.38 * v,
        v === 1 ? 0x96502d : tar];
    });
    b.line([-0.33, 0.11, 0], [0.33, 0.11, 0], 0.01, foam);
    for (let i = 0; i < 5; i++) b.oval([i * 0.106 - 0.212, 0.146, 0], 0.023, 0.018, 0.012, gold, 5, 3);
    for (const s of [-1, 1]) {
      const x = s * 0.056;
      b.line([x, 0.17, 0], [x, 0.71, 0], 0.014, tar);
      b.line([x, 0.696, 0], [x + s * 0.32, 0.287, 0], 0.007, 0x8f592c);
      b.sheet(5, 3, (u, v) => [
        x + 0.312 * s * u, 0.25 + 0.43 * v * (1 - u) + u * 0.047,
        0.06 * sin(PI * u), 0.7 + 0.35 * v, s < 0 ? ivory : 0x67e7ee,
      ]);
    }
  }
}

function rays(b) {
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.59,
      z = i ? -0.35 : 0.37,
      y = i ? 0.22 : 0.36;
    const size = i ? 0.44 : 0.63;
    for (const side of [-1, 1]) {
      b.sheet(
        9,
        5,
        (u, v) => [
          x + side * size * u,
          y + size * (0.49 * u * u - 0.13 * sin(PI * u) + 0.11 * sin(PI * v)),
          z + size * (0.88 * (v - 0.5) * (1 - u) - 0.25 * u),
          0.56 + 0.7 * u,
          v > 0.92 ? ivory : gold,
        ],
        gold,
      );
    }
    b.oval([x, y + size * 0.036, z], size * 0.242, size * 0.105, size * 0.42, 0xd47c22);
    for (const s of [-1, 1]) {
      b.beam([x + s * 0.118 * size, y, z + size * 0.29],
        [x + s * 0.193 * size, y + 0.075, z + size * 0.58], size * 0.062, ivory, size * 0.022);
      b.oval([x + s * size * 0.153, y + size * 0.08, z + size * 0.28], 0.017, 0.022, 0.022, tar, 5, 3);
    }
    b.beam([x, y, z - 0.15], [x - 0.08, y - 0.14, z - 0.92], 0.024, 0x7e4026, 0.003);
  }
}

function butterflies(b) {
  for (let i = 0; i < 16; i++) {
    const x = 0.94 * sin(i * 2.4),
      y = 0.39 + (i % 6) * 0.16,
      z = 0.57 * cos(i * 2.4);
    const tint = [0xff823d, 0x69ccfb, 0xffd269, 0xfc7987][i % 4];
    for (const side of [-1, 1]) {
      const dx = side * (0.096 + 0.03 * sin(i * 3));
      b.panel([x, y, z], [x + dx, y + 0.03, z], [x + dx, y + 0.14, z - 0.06], [x, y + 0.04, z], tint);
      b.line([x, y + 0.04, z], [x + dx, y + 0.14, z - 0.06], 0.009, 0x352147);
      b.line([x, y + 0.078, z], [x + 0.029 * side, y + 0.116, z + 0.019], 0.005, tar);
      b.oval([x + dx * 0.49, y - 0.02, z], 0.042, 0.047, 0.018, tint, 5, 3);
      b.oval([x + dx * 0.74, y + 0.08, z + 0.02], 0.019, 0.017, 0.016, ivory, 4, 2);
    }
    b.line([x, y - 0.036, z], [x, y + 0.085, z], 0.011, tar);
  }
}

function glitter(b, sunset) {
  for (let i = 0; i < 53; i++) {
    const x = sin(i * 2.4) * (sunset ? 0.42 : 1.02),
      z = cos(i * 0.7) * (sunset ? 1.6 : 0.72);
    const y = 0.15 + (sunset ? 0.05 : (i % 5) ** 2 * 0.043) * (1 + sin(i));
    const c = sunset ? (i % 2 ? 0xff7341 : gold) : i % 2 ? 0x54ffff : 0x669dff;
    b.oval([x, y, z], sunset ? 0.15 : 0.037, 0.019, 0.033, c, 5, 3);
    if (i % 3 === 0) star(b, x, y, z, 0.073 + 0.042 * sin(i), ivory);
  }
  if (sunset) {
    for (let i = 0; i < 4; i++) {
      const z = -0.94 + 0.59 * i, x = 0.16 * sin(i * 2.6);
      b.beam([x, 0.14, z], [x, 0.288, z], 0.06, 0xff7628, 0.084, 6);
      b.beam([x, 0.288, z], [x, 0.317, z], 0.083, ivory, 0.067, 6, true);
      star(b, x, 0.37, z, 0.081, gold);
    }
    for (const s of [-1, 1]) {
      b.beam([0, 0.84, -1.61], [0.24 * s, 0.84, -1.61], 0.018, gold, 0.003);
      b.line([s * 0.119, 0.719, -1.54], [s * 0.119, 0.976, -1.54], 0.014, tar);
    }
    b.beam([0, 0, -1.61], [0, 0.77, -1.61], 0.045, tar);
    b.oval([0, 0.84, -1.61], 0.125, 0.17, 0.125, 0xffdc67);
    b.oval([0, 1.02, -1.61], 0.156, 0.052, 0.156, 0xbe4a26);
    b.beam([0, 1.04, -1.61], [0, 1.22, -1.61], 0.159, tar, 0.021, 8);
    b.oval([0, 1.231, -1.61], 0.04, 0.05, 0.04, gold, 6, 3);
    for (const h of [0.18, 0.25, 0.61, 0.673]) {
      b.beam([0, h, -1.61], [0, h + 0.027, -1.61], 0.053, 0xe8b159, 0.053, 8);
    }
    for (const s of [-1, 1]) {
      b.line([0.17 * s, 0.83, -1.61], [0.17 * s, 0.563, -1.61], 0.011, gold);
      b.oval([0.17 * s, 0.626, -1.61], 0.061, 0.083, 0.064, 0xff4323, 7, 4);
    }
  } else {
    for (let i = 0; i < 3; i++) {
      b.sheet(28, 1, (u, v) => {
        const t = 2.9 * u + 0.28 * i;
        return [0.9 * cos(t), 0.2 + 0.32 * i + sin(t) * (0.36 + 0.022 * v), 0.45 * sin(2 * t), 0.65 + 0.46 * u];
      }, i === 1 ? foam : 0x37cdff);
    }
  }
}

function model(id, group, quay, luminous) {
  const b = loft(false, id >= 8);
  if (id === 0) shoal(b);
  else if (id === 2 || id === 3) bows(b, id === 3);
  else if (id === 4 || id === 7) glitter(b, id === 7);
  else if (id === 5) rays(b);
  else if (id === 6) butterflies(b);
  else if (id < 12) shipwreck(b, id);
  else coastalFind(b, id - 12);
  const mesh = group.addChild(new Mesh3D(id >= 8 ? weathered(b) : b.build(), id >= 8 ? quay : luminous));
  mesh.name = 'Lookout ' + id;
  mesh.pickable = mesh.castShadow = false;
  return mesh;
}

// Cast through the current camera so the lookout stays off the sailing line
// in portrait, landscape and the wider duel approach. Prefer the same side
// until a hull or a beacon occupies it.
const patches = [
  [0.55, -0.22],
  [-0.55, -0.22],
  [0.62, -0.04],
  [-0.62, -0.04],
];
export function createEncounter(parent, water) {
  const group = parent.addChild(new Object3D());
  group.name = 'Tidewake | lookout';
  group.visible = false;
  const lit = createLambertMaterial3D({ side: 'double', vertexColors: true });
  const luminous = createUnlitMaterial3D({ side: 'double', vertexColors: true, fog: false });
  const pool = [];
  let whales,
    current,
    ripple,
    last = -1,
    lastVoyage,
    start = 0,
    selected = -1;
  return (v, camera, t, survey) => {
    const id = findModel(v?.spotted);
    if (!Number.isInteger(id) || id < 0 || id > 15) {
      group.visible = false;
      last = -1;
      lastVoyage = null;
      return;
    }
    // Keep the exact port for ruins. Off-shore stories can share a model.
    const key = id >= 12 ? v.spotted : id;
    if (last !== key || lastVoyage !== v) {
      if (current) current.visible = false;
      if (id === 1) {
        whales ??= createWhales(group, lit, luminous);
        current = whales.pod;
      } else current = pool[key] ??= model(key, group, water.materials.quay, luminous);
      current.visible = true;
      if (!ripple) {
        const b = loft();
        for (let j = 0; j < 12; j++) {
          b.sheet(
            9,
            1,
            (u, w) => {
              const a = (tau * (j + 0.8 * u)) / 6;
              const r = 0.88 + 0.25 * (j % 2) + 0.042 * w * sin(u * PI);
              return [r * cos(a), 0.046, 0.72 * r * sin(a)];
            },
            j % 2 ? foam : 0x79e9dc,
          );
        }
        ripple = group.addChild(new Mesh3D(b.build(), luminous));
        ripple.name = 'Breaking foam';
        ripple.pickable = ripple.castShadow = false;
      }
      start = t;
      last = key;
      lastVoyage = v;
      selected = -1;
    }
    const m = camera.matrixWorld,
      h = Math.tan((camera.fov * PI) / 360);
    let best = -Infinity,
      px,
      pz,
      size,
      choice;
    for (let j = 0; j < patches.length; j++) {
      const u = patches[j][0] * h * camera.aspect,
        w = patches[j][1] * h;
      const dy = m[9] - m[1] * u - m[5] * w;
      if (dy < 0.015) continue;
      const depth = m[13] / dy;
      const x = m[12] + depth * (m[0] * u + m[4] * w - m[8]);
      const z = m[14] + depth * (m[2] * u + m[6] * w - m[10]);
      const scale = min(3.8, depth * h * min(camera.aspect * 0.186, 0.242));
      let gap = 3 * scale;
      for (const s of v.ships) {
        if (s.hp <= 0) continue;
        gap = min(gap, Math.hypot(x - s.x, z - s.z) - s.length * 0.55 - scale);
      }
      if (survey) gap = min(gap, Math.hypot(x - survey.x, z - survey.z) - 2 - scale);
      if (v.goal) gap = min(gap, Math.hypot(x - v.goal.x, z - v.goal.z) - 2 - scale);
      const score = min(1, gap / scale) + (selected === j ? 0.55 : 0) - (j >= 2 ? 0.14 : 0);
      if (score > best) {
        best = score;
        px = x;
        pz = z;
        size = scale;
        choice = j;
      }
    }
    if (!size) {
      group.visible = false;
      return;
    }
    selected = choice;
    const phase = t - start;
    const sway = sin(phase * 2.4);
    const lift = id === 0 || id === 6 ? 0.13 * sway : 0;
    group.visible = true;
    group
      .setPosition(px, water.heightAt(px, pz) + 0.05, pz)
      .setRotation(0, Math.atan2(m[8], m[10]), 0)
      .setScale(size);
    if (id === 1) whales.swim(phase);
    else if (id >= 12) current.setRotation(0, 0.25 * sin(phase * 0.45), 0);
    else current
      .setPosition(0, lift, 0)
      .setRotation(0, id === 6 ? 0.57 * phase : 0.09 * sway, id === 5 ? 0.18 * sway : 0.047 * sway);
    ripple.visible = id !== 1;
    ripple.setScale(1 + 0.13 * sin(phase * 3)).setRotation(0, 0.3 * phase, 0);
  };
}
