// Length runs from the flukes (-X) to the nose (+X). Each station is
// [distance, centre height, half depth, half beam]. The two species have
// distinct head profiles, peduncles, countershading and pectoral fins.
import { Mesh3D, Object3D, createLambertMaterial3D } from '@egret/engine/world3d';
import { loft } from './ship.mjs';

const { sin, cos, PI, min, max } = Math;
const tau = 2 * PI;
const whale = [
  [-0.97, 0, 0.027, 0.045],
  [-0.84, 0, 0.065, 0.042],
  [-0.55, 0.038, 0.126, 0.105],
  [-0.24, 0.042, 0.193, 0.159],
  [0.05, 0.016, 0.248, 0.21],
  [0.32, 0.01, 0.27, 0.248],
  [0.52, 0.012, 0.251, 0.247],
  [0.67, -0.017, 0.204, 0.224],
  [0.89, -0.045, 0.132, 0.167],
  [1.025, -0.064, 0.075, 0.097],
  [1.085, -0.062, 0.02, 0.031],
  [1.094, -0.062, 0, 0],
];
const dolphin = [
  [-0.96, 0, 0.024, 0.031],
  [-0.81, 0.02, 0.058, 0.038],
  [-0.53, 0.042, 0.11, 0.074],
  [-0.14, 0.038, 0.164, 0.128],
  [0.2, 0.026, 0.201, 0.179],
  [0.46, 0.017, 0.18, 0.158],
  [0.63, 0.015, 0.151, 0.137],
  [0.71, 0.003, 0.125, 0.118],
  [0.765, -0.034, 0.076, 0.088],
  [0.79, -0.052, 0.052, 0.071],
  [0.995, -0.037, 0.032, 0.043],
  [1.024, -0.031, 0, 0],
];

function sculpt(small, calf) {
  const b = loft();
  const profile = small ? dolphin : whale;
  const blue = small ? 0x245776 : 0x25445c,
    flank = small ? 0x72a5b4 : 0x446878,
    milk = 0xe6f4e7,
    ink = 0x081828;
  function skin(x, a, lift = 0) {
    let i = 1;
    while (x > profile[i][0] && i < profile.length - 1) i++;
    const l = profile[i - 1],
      r = profile[i],
      w = (x - l[0]) / (r[0] - l[0]);
    const axis = (j) => l[j] + (r[j] - l[j]) * w;
    return [x, axis(1) + (axis(2) + lift) * cos(a), (axis(3) + lift) * sin(a)];
  }
  const segments = small ? 18 : 28;
  b.sheet(
    (profile.length - 1) * 2,
    segments,
    (u, v, i, j) => {
      const n = i >> 1;
      const x = i % 2 ? (profile[n][0] + profile[n + 1][0]) * 0.5 : profile[n][0];
      const a = tau * v,
        y = cos(a);
      const k = 1 + 0.09 * sin(4 * i + 9 * j) + 0.055 * sin(8 * i - 11 * j);
      const tint = y < -0.43 ? milk : y < -0.12 ? 0xa0c2c6 : y < 0.19 ? flank : blue;
      return [...skin(x, a + 0.18 * sin(7 * x + 0.8) * sin(a)), k * (1 + 0.21 * y), tint];
    },
    blue,
    true,
  );
  // Scimitar dorsal fin; the concave trailing edge is aft of the body.
  b.sheet(9, 8, (u, v) => {
    const span = (1 - v) ** 1.42;
    const x = (small ? -0.11 : -0.29) - 0.18 * v * v + (small ? 0.196 : 0.12) * span * cos(u * tau);
    return [x, (small ? 0.164 : 0.196) + (small ? 0.254 : 0.14) * v, 0.044 * span * sin(u * tau), 0.68 + v];
  }, blue);
  for (const side of [-1, 1]) {
    // The central notch, swept tips and scalloping are visible on a dive.
    b.sheet(10, 13, (u, v) => {
      const span = sin(PI * v) ** 0.52;
      const leading = -0.786 - 0.29 * v ** 1.6;
      const width = 0.177 * (1 - v) + 0.174 * span;
      const x = leading - width * (0.5 + 0.5 * cos(tau * u));
      const y = 0.026 * sin(PI * v) - 0.045 * v * v + (0.041 - 0.03 * v) * sin(tau * u) * (1 - v * v);
      return [x, y, side * v * (small ? 0.29 : 0.441), 0.89 + 0.19 * v, u > 0.52 && !small ? milk : blue];
    }, blue, side < 0);
    b.sheet(8, 10, (u, v) => {
      const w = (1 - v) ** 0.58;
      const x = 0.401 - (small ? 0.312 : 0.44) * v ** 1.32 + 0.098 * w * cos(tau * u);
      const y = -0.043 - (small ? 0.156 : 0.184) * sin(v * 2.51) + 0.029 * w * sin(tau * u);
      const z = side * ((small ? 0.133 : 0.192) + v * (small ? 0.214 : 0.445));
      return [x, y, z, 0.8 + 0.3 * v, !small && (v > 0.66 || u > 0.55) ? milk : flank];
    }, flank, side < 0);
    const [ex, ey, ez] = skin(small ? 0.625 : 0.535, side * 1.57);
    b.oval([ex, ey, ez], 0.045, 0.031, 0.013, ink);
    b.oval([ex + 0.01, ey + 0.006, ez + 0.012 * side], 0.009, 0.009, 0.004, milk, 4, 3);
    b.sheet(13, 1, (u, v) => {
      const x = (small ? 0.618 : 0.539) + (small ? 0.393 : 0.538) * u;
      return skin(x, side * (1.77 + 0.18 * sin(PI * u) + v * (0.037 + 0.13 * u)), 0.009);
    }, ink);
    if (!small) {
      for (let j = 0; j < 7; j++) {
        b.sheet(12, 1, (u, v) => skin(0.14 + 0.865 * u, side * (2.12 + 0.134 * j + 0.035 * v + 0.145 * u), 0.005), 0x9cbac1);
        const p = skin(0.664 + j * 0.055, side * (0.45 + 0.14 * sin(j)));
        b.oval(p, 0.016, 0.013, 0.015, 0x62899b, 4, 3);
      }
    }
  }
  // The leader's crescent and the paired blowholes are part of the skin,
  // so they follow the spine without a second material or texture lookup.
  if (!small) {
    if (!calf) b.sheet(18, 3, (u, v) => {
      const a = 1.17 * PI * (u - 0.5);
      return skin(0.095 - 0.147 * cos(a) + 0.091 * v * sin(PI * u), 0.08 + 0.792 * sin(a), 0.008);
    }, milk);
    for (const s of [-1, 1]) b.oval([0.483, 0.27, 0.026 * s], 0.037, 0.008, 0.012, ink, 6, 3);
  }
  // Unindexed extrema bound the full swim cycle. Keep the box fixed so
  // flexing the tail doesn't force a new bounds scan in either water pass.
  b.point([-1.3, -1.3, -0.46], blue);
  b.point([1.3, 1.3, 0.46], blue);
  return b.build();
}

// Integrate the tangent along the spine, then rotate each cross section
// and its normals together. Only the tail flexes strongly on a dive.
function swimmer(parent, material, small, name, calf = false) {
  const geo = sculpt(small, calf);
  const mesh = parent.addChild(new Mesh3D(geo, material));
  mesh.name = name;
  mesh.castShadow = mesh.pickable = false;
  const pos = geo.getAttribute('position'),
    normal = geo.getAttribute('normal');
  pos.dynamic = normal.dynamic = true;
  const rest = pos.data.slice(),
    normals = normal.data.slice();
  const n = 32,
    step = 1.3 / n,
    knots = new Float32Array((n + 1) * 4),
    weights = new Float32Array(geo.vertexCount - 2);
  for (let i = 0; i < weights.length; i++) weights[i] = min(n - 0.001, max(0, -rest[i * 3] / step));
  function stroke(beat, dive) {
    let x = 0,
      y = 0;
    for (let j = 0; j <= n; j++) {
      const w = j / n;
      const a = w * (0.5 * sin(beat - w * PI) - dive * (2.9 - 1.88 * w));
      const c = cos(a),
        s = sin(a);
      if (j > 0) {
        x -= step * 0.5 * (knots[j * 4 - 2] + c);
        y -= step * 0.5 * (knots[j * 4 - 1] + s);
      }
      knots[4 * j] = x;
      knots[4 * j + 1] = y;
      knots[4 * j + 2] = c;
      knots[4 * j + 3] = s;
    }
    for (let i = 0; i < weights.length; i++) {
      const w = weights[i];
      if (!w) continue;
      const j = w | 0,
        k = j * 4,
        f = w - j,
        t = 1 - f,
        p = i * 3;
      const c = t * knots[k + 2] + f * knots[k + 6],
        s = t * knots[k + 3] + f * knots[k + 7];
      pos.data[p] = t * knots[k] + f * knots[k + 4] - s * rest[p + 1];
      pos.data[p + 1] = t * knots[k + 1] + f * knots[k + 5] + c * rest[p + 1];
      normal.data[p] = c * normals[p] - s * normals[p + 1];
      normal.data[p + 1] = s * normals[p] + c * normals[p + 1];
    }
    pos.touch();
    normal.touch();
  }
  return { mesh, stroke };
}

function plume(parent, material) {
  const b = loft();
  for (let i = 0; i < 68; i++) {
    const v = (i + 1) / 68,
      d = 0.012 + 0.014 * (1 - v);
    const r = (0.048 + 0.178 * sin(i * 2.9) ** 2) * v ** 1.45;
    b.oval([r * cos(2.4 * i) - 0.1 * v, v, r * sin(2.4 * i)], d, d * (4 - 3 * v), d, i % 3 ? 0xc4f9ff : 0xffffff, 4, 2);
  }
  const m = parent.addChild(new Mesh3D(b.build(), material));
  m.name = 'Whale • breath';
  m.castShadow = m.pickable = false;
  m.setPosition(0.483, 0.257, 0);
  return m;
}

// Stagger short wakes around each animal. The spray closes around the
// peduncle as the rest of the body drops below the surface.
function whitewater(pod, material) {
  const b = loft();
  for (let j = 0; j < 30; j++) {
    const phi = 2.4 * j;
    const r = 1.04 + 0.13 * cos(j * 3.9);
    b.sheet(6, 1, (u, v) => {
      const angle = phi + u * (0.14 + 0.22 * cos(j) ** 2);
      const width = r + v * (0.04 + 0.06 * sin(j) ** 2) * sin(PI * u);
      return [
        0.89 * cos(angle) * width,
        0.019 + 0.021 * sin(PI * u) * (1 - v),
        0.28 * sin(angle) * width,
      ];
    }, j % 3 ? 0xd6fbf8 : 0x82cdce);
    const x = 0.85 * cos(phi),
      z = 0.268 * sin(phi);
    b.oval([x, 0.023 + 0.048 * sin(6.5 * j) ** 2, z], 0.014, 0.021, 0.014, 0xc2ffff, 4, 2);
  }
  const mesh = pod.addChild(new Mesh3D(b.build(), material));
  mesh.name = 'Whale • whitewater';
  mesh.castShadow = mesh.pickable = false;
  return mesh;
}

export function createWhales(group, lit, luminous) {
  const pod = group.addChild(new Object3D());
  pod.name = 'Lookout 1';
  const lead = swimmer(pod, lit, false, 'Whale • crescent');
  const calf = swimmer(pod, lit, false, 'Whale • calf', true);
  const breath = plume(lead.mesh, luminous);
  const primary = whitewater(pod, luminous);
  const secondary = primary.clone();
  pod.addChild(secondary);
  calf.mesh.setScale(0.59);
  function turn(animal, phase, young) {
    const angle = tau * phase / 7;
    const dive = max(0, -cos(angle)) ** 2;
    animal.mesh.setPosition(
      (young ? -0.39 : 0) + 0.13 * sin(angle),
      (young ? 0.57 : 1) * (-0.024 + 0.063 * cos(angle) - dive * 0.298),
      (young ? 0.64 : -0.14) + 0.073 * sin(angle),
    ).setRotation(0.086 * sin(angle), -0.216 + 0.162 * sin(angle), 0.066 * cos(angle) - 0.365 * dive);
    animal.stroke(phase * 3.13, dive);
    const wake = young ? secondary : primary;
    const length = young ? 0.59 : 1;
    const width = length * (1 + 0.088 * sin(5.9 * phase));
    const yaw = -0.216 + 0.162 * sin(angle);
    const aft = length * 0.47 * dive;
    wake.setPosition(
      animal.mesh.position[0] - aft * cos(yaw),
      0,
      animal.mesh.position[2] + aft * sin(yaw),
    ).setRotation(0, yaw, 0).setScale(length * (1 - 0.6 * dive), length * (1 + 1.07 * dive), width);
  }
  let lastPhase;
  function swim(t) {
    if (t === lastPhase) return;
    lastPhase = t;
    turn(lead, t, false);
    turn(calf, t - 1.01, true);
    const u = (t + 0.46) % 7;
    breath.visible = u < 1.52;
    if (breath.visible) {
      const w = 0.18 + 1.32 * u;
      breath.setScale(w, 0.765 * sin(PI * u / 1.52) ** 0.7 + 0.01, w);
    }
  }
  return { pod, swim };
}

// Pass alongside the bow on an independent course. The bearing and speed
// are captured below the surface; rotating the helm cannot tow a pod around.
export function createDolphins(scene, water, splash) {
  const material = createLambertMaterial3D({ side: 'double', vertexColors: true });
  const pair = [swimmer(scene, material, true, 'Dolphin • lead'), swimmer(scene, material, true, 'Dolphin • wing')];
  pair[0].mesh.setScale(1.52);
  pair[1].mesh.setScale(1.26);
  let voyage, pass, startX, startZ, hx, hz, side, dx, dz, course, speed;
  return (v, ship) => {
    pair[0].mesh.visible = pair[1].mesh.visible = false;
    if (!v) {
      voyage = null;
      return;
    }
    if (!v.roam || v.roam.anchored || v.t < 1.75 || v.spotted >= 0) return;
    const elapsed = v.t - 1.75,
      cycle = Math.floor(elapsed / 23),
      time = elapsed - cycle * 23;
    if (time > 4.24) return;
    if (v !== voyage || pass !== cycle) {
      voyage = v;
      pass = cycle;
      side = cycle % 2 ? -1 : 1;
      hx = sin(ship.yaw);
      hz = -cos(ship.yaw);
      dx = hx * (ship.speed + 1.97) + hz * side * 6.65;
      dz = hz * (ship.speed + 1.97) - hx * side * 6.65;
      course = Math.atan2(-dz, dx);
      speed = Math.hypot(dx, dz);
      startX = ship.x + hx * (ship.length * 0.5 + 2.4) - hz * side * 9.67 - dx * time;
      startZ = ship.z + hz * (ship.length * 0.5 + 2.4) + hx * side * 9.67 - dz * time;
    }
    for (let i = 0; i < 2; i++) {
      const swim = time - i * 0.51;
      if (swim < 0 || swim > 3.73) continue;
      const x = startX + dx * swim - hz * side * i * 1.63,
        z = startZ + dz * swim + hx * side * i * 1.63;
      if (obstructed(v, x, z)) continue;
      const u = (swim < 1.85 ? swim : swim - 1.85) - 0.92;
      const rise = (i ? 1.05 : 1.42) * (swim > 1.85 ? 0.78 : 1);
      const y = rise * (1 - 2.98 * u * u),
        level = water.heightAt(x, z);
      const animal = pair[i];
      animal.mesh.visible = true;
      animal.mesh.setPosition(x, level + y, z).setRotation(0, course, Math.atan2(-5.96 * rise * u, speed));
      animal.stroke(0.51 + 6.13 * u, 0.38);
      const spray = 1 - Math.abs(y);
      if (spray > 0) {
        const sx = dx / speed, sz = dz / speed;
        for (let s = -1; s <= 1; s += 2) {
          splash(x + s * sz * 0.29, level + 0.085, z - s * sx * 0.29, sx, sz, 1.26, 0.54, 0, 0.94 * spray, 0.48 * spray, -0.12);
        }
      }
    }
  };
}

function obstructed(v, x, z) {
  for (let i = 0; i < v.ships.length; i++) {
    const s = v.ships[i];
    if (s.hp > 0 && Math.hypot(s.x - x, s.z - z) < s.length * 0.52 + 1.5) return true;
  }
  const blocks = v.roam.blocks;
  if (blocks) {
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (Math.abs(x - b.x) < (b.radius ?? b.halfWidth) + 2 && Math.abs(z - b.z) < (b.radius ?? b.halfDepth) + 2) return true;
    }
  }
  return false;
}
