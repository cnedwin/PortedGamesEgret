import { InstancedMesh3D, Texture3D, createQuadGeometry3D, createUnlitMaterial3D, mat4Compose } from '@egret/engine/world3d';

const fract = (x) => x - Math.floor(x);
const fade = (t) => 4 * t * (1 - t);
const saturate = (x) => Math.max(0, Math.min(x, 1));
const origin = [0, 0, 0],
  unit = [1, 1, 1];

// Reuse a small field of value noise in both the marching dust and the smoke.
// Fade before the boundary so rotated quads leave no rectangular edge.
export function createDustMap() {
  const n = 64,
    data = new Uint8Array(n * n * 4);
  let seed = 91;
  const grid = Float32Array.from({ length: 1024 }, () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  function noise(x, y) {
    const i = Math.floor(x) + 32 * Math.floor(y),
      u = fract(x),
      v = fract(y);
    return (1 - v) * (grid[i] * (1 - u) + grid[i + 1] * u) + v * (grid[i + 32] * (1 - u) + grid[i + 33] * u);
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const r = Math.hypot(x - 31.5, y - 31.5) / 32;
      const cloud = noise(x / 12, y / 12) * 0.56 + noise(x / 5, y / 5) * 0.29 + noise(x / 2.3, y / 2.3) * 0.15;
      const i = (y * n + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.max(0, 1 - r) ** 1.28 * Math.min(255, Math.max(0, 480 * cloud - 78));
    }
  return new Texture3D({ width: n, height: n, data }, { colorSpace: 'srgb' });
}

// Two streams for the whole wall, including its plumes, gate lamps, sparks
// and the ash between the ranks. Nothing is parented to the camera.
export function createWatch(scene, gate, wallY, dot, dust, wx, wz, low) {
  const geometry = createQuadGeometry3D();
  const basis = new Float32Array(16);
  function stream(name, map, capacity, additive) {
    const material = createUnlitMaterial3D({
      map,
      alphaMode: 'blend',
      depthWrite: false,
      blending: additive ? 'additive' : 'normal',
      fog: false
    });
    const mesh = new InstancedMesh3D(geometry, material, capacity, 4);
    mesh.name = 'battle-sunset-' + name;
    mesh.frustumCulled = mesh.castShadow = mesh.receiveShadow = mesh.pickable = mesh.visible = false;
    mesh.count = 0;
    scene.addChild(mesh);
    const m = mesh.instanceMatrices,
      colors = (mesh.instanceColors = new Float32Array(capacity * 4));
    function draw(x, y, z, w, h, roll, r, g, b, a) {
      if (a < 0.002 || mesh.count >= capacity) return;
      const i = mesh.count++,
        start = i * 16;
      const c = Math.cos(roll),
        s = Math.sin(roll);
      for (let j = 0; j < 3; j++) {
        m[start + j] = (basis[j] * c + basis[j + 4] * s) * w;
        m[start + 4 + j] = (basis[j + 4] * c - basis[j] * s) * h;
        m[start + 8 + j] = basis[j + 8];
      }
      m[start + 12] = x;
      m[start + 13] = y;
      m[start + 14] = z;
      colors[i * 4] = r;
      colors[i * 4 + 1] = g;
      colors[i * 4 + 2] = b;
      colors[i * 4 + 3] = a;
    }
    return {
      mesh,
      draw,
      flush() {
        mesh.visible = mesh.count > 0;
        if (mesh.visible) mesh.instanceVersion++;
      }
    };
  }
  const smoke = stream('haze', dust, low ? 24 : 48, false);
  const glow = stream('embers', dot, low ? 88 : 168, true);
  const sx = Math.sin(gate.yaw),
    sz = Math.cos(gate.yaw);
  const behind = (across, depth) => ({ x: gate.x + sz * across - sx * depth, z: gate.z - sx * across - sz * depth });
  const lamps = [-1, 1].map((sign) => behind(sign * 0.87, -0.32));
  const towers = [-1, 1].map((sign) => behind(sign * 4.85, 0.89));
  // Unique instances for transient contacts. Marching never evicts a hit.
  const flashes = Array.from({ length: low ? 20 : 44 }, () => ({ life: 0 }));
  let next = 0,
    seed = 0,
    time = 0;
  function contact(x, y, z, strength = 1) {
    const count = Math.ceil((low ? 4 : 9) * strength);
    for (let i = 0; i < count; i++) {
      const p = flashes[next];
      next = (next + 1) % flashes.length;
      const angle = ++seed * 2.4;
      p.x = x;
      p.y = y;
      p.z = z;
      p.flash = i === 0;
      p.scale = strength;
      const speed = strength * (1.6 + 1.4 * fract(angle));
      p.dx = Math.cos(angle) * speed;
      p.dz = Math.sin(angle) * speed;
      p.dy = (1.3 + 2.2 * fract(seed * 0.61)) * strength;
      p.life = p.duration = p.flash ? 0.17 : 0.28 + 0.19 * fract(seed * 0.31);
    }
  }
  function sparks(dt) {
    for (const p of flashes) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) continue;
      const age = p.duration - p.life,
        fade = p.life / p.duration;
      if (p.flash) {
        const d = p.scale * (1.1 + age * 6);
        glow.draw(p.x, p.y, p.z, d, d * 0.8, 0, 3.5, 1.12, 0.19, 0.62 * fade * fade);
      } else {
        const vy = p.dy - 8 * age;
        const dx = basis[0] * p.dx + basis[1] * vy + basis[2] * p.dz;
        const dy = basis[4] * p.dx + basis[5] * vy + basis[6] * p.dz;
        glow.draw(
          p.x + p.dx * age,
          p.y + (p.dy - age * 4) * age,
          p.z + p.dz * age,
          (0.12 + 0.048 * Math.hypot(dx, dy)) * p.scale,
          0.086 * p.scale,
          Math.atan2(dy, dx),
          5,
          1.12 + 0.89 * fade,
          0.21,
          fade
        );
      }
    }
  }
  function beacons(damage) {
    const n = low ? 6 : 12;
    for (let i = 0; i < towers.length; i++) {
      const tower = towers[i],
        lamp = lamps[i];
      const phase = time * 7.3 + i * 3.7;
      const pulse = 0.8 + 0.11 * Math.sin(phase) + 0.08 * Math.sin(phase * 1.65);
      const lantern = wallY - 0.36;
      glow.draw(lamp.x, lantern, lamp.z, 1.54, 1.64, 0, 2.4, 0.48, 0.036, 0.37 * pulse);
      glow.draw(lamp.x, lantern, lamp.z, 0.16, 0.25, 0, 5, 1.42, 0.19, pulse);
      // Wind shear bends the upper plume. A damaged gate feeds thicker smoke
      // and hotter coals at the wall without altering the game's fire cells.
      const heat = (1 + damage * 0.59) * pulse;
      const y = wallY + 0.25;
      glow.draw(tower.x, y, tower.z, 1.8, 2.12, 0, 2, 0.34, 0.024, 0.47 * heat);
      glow.draw(tower.x, y, tower.z, 0.29, 0.82 * pulse, 0, 4, 0.94, 0.082, 0.95 * heat);
      for (let k = 0; k < n; k++) {
        const t = fract(time / (i ? 7.3 : 8.7) + k / n + i * 0.41);
        const gust = t * t * 8.9 + t * 0.73 + 0.37 * Math.sin(t * 7 + time * 0.64);
        const x = tower.x + wx * gust + 0.28 * Math.sin(k * 17 + t * 7),
          z = tower.z + wz * gust + 0.29 * Math.cos(k * 2.1 + t * 11);
        const width = (1.21 + 4.91 * t) * (1 + 0.25 * damage);
        const alpha = saturate(t * 8) * saturate(1.34 - t * 1.34);
        smoke.draw(
          x,
          y + t * (i ? 6.4 : 5.5),
          z,
          width * 1.36,
          width,
          k * 2.51 + t * 1.4,
          0.065 + 0.095 * t,
          0.042 + 0.053 * t,
          0.037 + 0.029 * t,
          alpha * (0.76 + 0.21 * damage)
        );
        if (k % 2 === 0) {
          glow.draw(
            tower.x + wx * t * 0.93 + 0.13 * Math.sin(phase + t * 2),
            y + t * 1.37,
            tower.z + wz * t,
            0.066,
            0.13,
            0.27,
            4,
            1.35,
            0.17,
            fade(t) * 0.94
          );
        }
      }
    }
  }
  function crosswind(p, camera) {
    const n = low ? 28 : 61;
    const subject = p.portrait ?? p;
    const [cx, cy, cz] = camera.position;
    const hx = subject.x - cx,
      hy = subject.y + 1.13 - cy,
      hz = subject.z - cz;
    const length2 = Math.max(0.01, hx * hx + hy * hy + hz * hz);
    // Material drifts across a volume centred on the inspected company.
    // Leave a clear lane in front of the face. Depth testing hides specks
    // behind the soldiers, even as the view changes bearing.
    for (let i = 0; i < n; i++) {
      const t = fract(time * (0.112 + 0.074 * fract(i * 0.31)) + i * 0.61803);
      const across = (fract(i * 0.733) - 0.59) * 8.8,
        along = (t - 0.5) * 11.8;
      const x = p.x + wx * along + wz * across;
      const z = p.z + wz * along - wx * across;
      const y = p.y + 0.075 + fract(i * 0.431) * 2.85 + 0.32 * Math.sin(t * 9 + i) + t * 0.47;
      const dx = x - cx,
        dy = y - cy,
        dz = z - cz;
      const depth = (dx * hx + dy * hy + dz * hz) / length2;
      if (depth <= 0) continue;
      const distance = Math.hypot(dx - hx * depth, dy - hy * depth, dz - hz * depth);
      const clear = saturate((distance / depth - 0.29) * 2.8);
      const d = (0.016 + 0.033 * fract(i * 0.177)) * Math.min(1, depth * 1.6);
      const flicker = 0.79 + 0.21 * Math.sin(i * 2.72 + time * 4);
      const alpha = fade(t) * flicker * clear;
      glow.draw(x, y, z, d * (i % 4 ? 1.25 : 2.38), d, -0.32 + 0.48 * Math.sin(i + time), 4.5, 0.97, 0.084, alpha);
      if (i % 3 === 0) glow.draw(x, y, z, d * 4.8, d * 4.8, 0, 2, 0.35, 0.04, alpha * 0.24);
    }
    const layers = low ? 6 : 14;
    for (let i = 0; i < layers; i++) {
      const t = fract(time * 0.134 + i * 0.382);
      const along = (t - 0.5) * 13,
        across = (fract(i * 0.72) - 0.31) * 6.8;
      const x = p.x + along * wx + wz * across,
        z = p.z + along * wz - wx * across;
      const back = saturate((p.x - x) * basis[8] + (p.z - z) * basis[10]);
      const scale = 2.6 + fract(i * 0.35) * 3;
      // A camera-facing cloud centred at ankle height cuts a sharp
      // horizontal seam into the ground. Keep its soft edge above the
      // soil even at full roll, and the foreground below the faces.
      const height = scale * (0.086 + 0.19 * back);
      const roll = 0.048 * Math.cos(i + time);
      const lift = 0.5 * (height + scale * Math.abs(roll));
      smoke.draw(
        x,
        p.y + lift + 0.062 + 0.05 * Math.cos(t * 6.28 + i),
        z,
        scale,
        height,
        roll,
        1.08,
        0.54,
        0.22,
        fade(t) * (0.093 + 0.23 * back)
      );
    }
  }
  return {
    contact,
    frame(dt, camera, calm, focus, damage) {
      smoke.mesh.count = glow.mesh.count = 0;
      if (calm) {
        for (const p of flashes) p.life = 0;
      } else {
        time += dt;
        mat4Compose(basis, origin, camera.quaternion, unit);
        sparks(dt);
        beacons(damage);
        if (focus) crosswind(focus, camera);
      }
      glow.flush();
      smoke.flush();
    },
    dispose() {
      for (const { mesh } of [smoke, glow]) {
        scene.removeChild(mesh);
        mesh.material.dispose();
      }
      geometry.dispose();
    }
  };
}
