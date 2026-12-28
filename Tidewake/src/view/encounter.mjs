import { findModel } from '../sim/discoveries.mjs';
// Only the lookout can see these short-lived sights. No rigid bodies or
// navigation targets are added to the voyage.
import { Mesh3D, Object3D, createLambertMaterial3D, createUnlitMaterial3D } from '@egret/engine/world3d';
import { loft } from './ship.mjs';

const { sin, cos, PI, min } = Math;
const tau = 2 * PI;
const ivory = 0xfff6cd,
  foam = 0xbdf7ff,
  gold = 0xffbd43,
  wood = 0x9c5d36,
  tar = 0x392c29;
const rainbow = [0xff7453, 0xffba32, 0x99ed96, 0x55e8ff, 0xa78bff];

function whale(b) {
  // The flukes flare from a narrow peduncle. The trailing edge dips at the notch.
  b.beam([0, -0.12, 0], [0, 0.84, 0.06], 0.31, 0x254460, 0.13, 10);
  for (const side of [-1, 1]) {
    b.sheet(
      14,
      6,
      (u, v) => {
        const span = sin(PI * u) ** 0.67;
        const x = side * (0.035 + u * 0.99);
        const y = 0.85 + u * u * 0.43 + (v - 0.53) * (0.24 * (1 - u) + 0.27 * span);
        const z = 0.04 - 0.28 * u + 0.09 * sin(v * PI);
        return [x, y, z, 0.76 + 0.38 * v, v === 1 ? 0x8eb3b8 : 0x244562];
      },
      0x274a66,
    );
    b.sheet(10, 1, (u, v) => [side * (0.045 + u * 0.36), 0.83 + u * 0.14 + sin(PI * u) * v * 0.065, 0.17 - u * 0.09], ivory);
  }
  for (let i = 0; i < 14; i++) {
    const h = (i % 5) * 0.1,
      x = (i % 2 ? 1 : -1) * (0.32 + 0.042 * i);
    b.oval([x, 0.24 + h, sin(i) * 0.21], 0.024, 0.047, 0.024, foam, 4, 3);
  }
}

function shoal(b) {
  for (let i = 0; i < 18; i++) {
    const u = i / 18,
      x = 1.84 * u - 0.93;
    const y = 0.13 + (0.36 + 0.28 * (i % 3)) * sin(PI * u);
    const z = 0.38 * sin(i * 4.4);
    const tint = i % 3 ? 0xe2f9ff : 0x85ceef;
    b.oval([x, y, z], 0.102, 0.045, 0.035, tint, 6, 4);
    b.panel([x - 0.07, y, z], [x - 0.16, y + 0.065, z], [x - 0.14, y, z], [x - 0.16, y - 0.065, z], tint);
    b.oval([x + 0.056, y + 0.01, z + 0.028], 0.014, 0.014, 0.01, 0x103346, 4, 2);
  }
}

function bows(b, twin) {
  for (let arc = 0; arc < (twin ? 2 : 1); arc++) {
    rainbow.forEach((tint, i) => {
      b.sheet(
        36,
        1,
        (u, v) => {
          const r = 1.04 - 0.31 * arc - 0.043 * (i + v);
          return [cos(PI * u) * r, 0.08 + r * sin(PI * u), -0.13, 0.58 + 0.61 * sin(PI * u)];
        },
        tint,
      );
    });
  }
  for (let i = 0; i < 14; i++)
    b.oval([(i % 2 ? 1 : -1) * (0.72 + 0.23 * sin(i)), 0.14 + 0.08 * cos(i), sin(i) * 0.14], 0.19, 0.09, 0.17, foam, 6, 3);
  if (twin) {
    b.oval([0, 0.33, 0.2], 0.065, 0.054, 0.19, ivory);
    for (const s of [-1, 1]) {
      b.panel([0, 0.33, 0.23], [s * 0.19, 0.49, 0.18], [s * 0.42, 0.43, 0.09], [s * 0.17, 0.42, 0.03], ivory);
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
    if (!sunset && i % 4 === 0) b.beam([x, y - 0.09, z], [x, y + 0.09, z], 0.018, ivory, 0.002);
  }
  if (sunset) {
    b.beam([0, 0, -1.61], [0, 0.77, -1.61], 0.045, tar);
    b.oval([0, 0.84, -1.61], 0.125, 0.17, 0.125, 0xffdc67);
    b.oval([0, 1.02, -1.61], 0.156, 0.052, 0.156, 0xbe4a26);
  }
}

function salvage(b, id) {
  const tint = [0x7debd8, 0xf2a53d, 0x4768d8, 0xd68b4b][id % 4];
  // A cork spar and split pennant mark the wreck or landing place.
  const x = id >= 12 ? 0 : 0.63;
  b.oval([x, 0.11, 0], 0.216, 0.25, 0.216, wood);
  b.oval([x, 0.16, 0], 0.225, 0.066, 0.225, ivory);
  b.beam([x, 0.12, 0], [x, 1.29, 0], 0.043, tar, 0.026);
  b.oval([x, 1.31, 0], 0.07, 0.07, 0.07, gold);
  b.panel([x, 1.24, 0], [x - 0.6, 1.22, 0.06], [x - 0.43, 1.05, 0.03], [x, 1.02, 0], tint);
  b.panel([x, 1.02, 0], [x - 0.43, 1.05, 0.03], [x - 0.6, 0.9, 0.06], [x, 0.94, 0], ivory);
  if (id >= 12) return;
  for (let j = 0; j < 4; j++) {
    const dx = -0.99 + 0.33 * j;
    b.beam([dx, -0.1, 0], [dx - 0.08, 0.62 - 0.06 * j, -0.16], 0.064, wood, 0.042);
    b.block([dx, 0.12, 0.06], 0.302, 0.105, 0.54, wood);
  }
  b.beam([-1.1, 0.46, -0.14], [0.06, 0.27, -0.13], 0.068, tar, 0.035);
  if (id === 8) {
    for (let j = 0; j < 3; j++)
      b.beam([-0.46, 0.18 + 0.114 * j, 0.18], [-0.46, 0.32 + 0.114 * j, 0.18], 0.115, tint, 0.21, 12, true);
  } else if (id === 9) {
    b.beam([-0.62, 0.1, 0.19], [-0.35, 0.86, 0.09], 0.16, wood, 0.047);
    b.oval([-0.41, 0.69, 0.19], 0.092, 0.092, 0.022, gold);
  } else if (id === 10) {
    b.block([-0.5, 0.28, 0.1], 0.59, 0.28, 0.4, tint);
    for (const dx of [-0.71, -0.29]) b.block([dx, 0.28, 0.1], 0.056, 0.31, 0.43, ivory);
  } else {
    for (let j = 0; j < 3; j++)
      b.beam([-0.82, 0.23 + 0.096 * j, 0.2], [-0.14, 0.24 + 0.087 * j, 0.09], 0.073, tint, 0.06, 7, true);
  }
}

function model(id, group, lit, luminous) {
  const b = loft();
  if (id === 0) shoal(b);
  else if (id === 1) whale(b);
  else if (id === 2 || id === 3) bows(b, id === 3);
  else if (id === 4 || id === 7) glitter(b, id === 7);
  else if (id === 5) rays(b);
  else if (id === 6) butterflies(b);
  else salvage(b, id);
  const mesh = group.addChild(new Mesh3D(b.build(), id === 1 || id >= 8 ? lit : luminous));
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
  let current,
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
    if (last !== id || lastVoyage !== v) {
      if (current) current.visible = false;
      current = pool[id] ??= model(id, group, lit, luminous);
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
      last = id;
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
    const lift = id === 1 ? 0.17 * sway : id === 0 || id === 6 ? 0.13 * sway : 0;
    group.visible = true;
    group
      .setPosition(px, water.heightAt(px, pz) + 0.05, pz)
      .setRotation(0, Math.atan2(m[8], m[10]), 0)
      .setScale(size);
    current
      .setPosition(0, lift, 0)
      .setRotation(id === 1 ? 0.28 * sway : 0, id === 6 ? 0.57 * phase : 0.09 * sway, id === 5 ? 0.18 * sway : 0.047 * sway);
    ripple.setScale(1 + 0.13 * sin(phase * 3)).setRotation(0, 0.3 * phase, 0);
  };
}
