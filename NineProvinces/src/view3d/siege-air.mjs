import { InstancedMesh3D, createQuadGeometry3D, createUnlitMaterial3D, mat4Compose } from '@egret/engine/world3d';
import { createDustMap, createWatch } from './siege-watch.mjs';

// A single, bounded batch for sand lifted by marching feet and falling masonry.
// The emitter is in world space, so a unit leaves its trail behind when it turns.
// All seeds are local to the presentation: no calls to either simulation RNG.
export function createSiegeAir(scene, dot, wind, low, gate, wallY) {
  const limit = low ? 36 : 80;
  const map = createDustMap();
  const geometry = createQuadGeometry3D();
  const material = createUnlitMaterial3D({ map, alphaMode: 'blend', depthWrite: false });
  const batch = new InstancedMesh3D(geometry, material, limit, 4);
  batch.name = 'battle-sunset-dust';
  batch.frustumCulled = false;
  batch.pickable = batch.castShadow = batch.receiveShadow = batch.visible = false;
  batch.count = 0;
  scene.addChild(batch);

  const motes = Array.from({ length: limit }, () => ({ life: 0 }));
  const wx = Math.cos((wind * Math.PI) / 3),
    wz = Math.sin((wind * Math.PI) / 3);
  const watch = gate ? createWatch(scene, gate, wallY, dot, map, wx, wz, low) : null;
  const m = new Float32Array(16),
    at = [0, 0, 0],
    size = [1, 1, 1];
  const orientation = new Float64Array(4);
  let dirty = true,
    lastCalm = false,
    lastFocus = null,
    lastDamage = 0;
  let next = 0,
    seed = 0;
  function puff(x, y, z, scale, angle, radius, impact = false) {
    const p = motes[next];
    next = (next + 1) % limit;
    const dx = Math.cos(angle),
      dz = Math.sin(angle);
    p.x = x + dx * radius;
    p.y = y + 0.085;
    p.z = z + dz * radius;
    p.vx = wx * 0.69 + dx * scale * 0.65;
    p.vz = wz * 0.69 + dz * scale * 0.65;
    p.life = p.duration = 0.63 + scale * 0.22 + 0.11 * Math.sin(angle);
    p.scale = scale;
    p.impact = impact;
    p.tint = 0.5 + 0.5 * Math.cos(angle * 1.6);
  }

  return {
    trail(x, y, z, yaw, heavy) {
      dirty = true;
      const dx = Math.sin(yaw),
        dz = Math.cos(yaw);
      for (let i = 0; i < (low ? 2 : 4); i++) {
        seed += 2.4;
        const offset = (i % 2 ? -1 : 1) * (heavy ? 0.81 : 0.63);
        const behind = 0.39 + (i >> 1) * 0.5;
        puff(
          x - dx * behind + dz * offset,
          y,
          z - dz * behind - dx * offset,
          (heavy ? 1.53 : 1.18) * (0.95 + 0.19 * Math.sin(seed)),
          seed,
          0.31
        );
      }
    },
    contact(x, y, z) {
      dirty = true;
      watch?.contact(x, y, z);
    },
    impact(point, large = false) {
      if (!point) return;
      dirty = true;
      watch?.contact(point.x, point.y + 0.55, point.z, large ? 2.3 : 1.38);
      const count = low ? 7 : large ? 25 : 12;
      for (let i = 0; i < count; i++) {
        seed += 2.4;
        puff(point.x, point.y, point.z, large ? 2.62 : 1.62, seed, (i % 4) * 0.24, true);
      }
    },
    frame(dt, camera, calm, focus = null, damage = 0) {
      // Don't regenerate or upload identical instance data during a pause.
      // Inspection still needs fresh depth and clearance against the subject.
      if (!dirty && calm === lastCalm) {
        if (calm) return;
        if (!dt && !focus && !lastFocus && damage === lastDamage && orientation.every((value, i) => value === camera.quaternion[i])) return;
      }
      dirty = false;
      lastCalm = calm;
      lastDamage = damage;
      lastFocus = focus;
      orientation.set(camera.quaternion);
      watch?.frame(dt, camera, calm, focus, damage);
      let n = 0;
      for (const p of motes) {
        if (p.life <= 0) continue;
        p.life = calm ? 0 : Math.max(0, p.life - dt);
        if (!p.life) continue;
        const t = 1 - p.life / p.duration,
          spread = t * (2 - t);
        at[0] = p.x + p.vx * spread;
        at[1] = p.y + (0.06 + (p.impact ? 0.62 : 0.26) * spread) * p.scale;
        at[2] = p.z + p.vz * spread;
        size[0] = (0.56 + spread * 1.86) * p.scale;
        size[1] = (0.37 + spread * (p.impact ? 1.64 : 0.96)) * p.scale;
        mat4Compose(m, at, camera.quaternion, size);
        batch.setMatrixAt(n, m);
        const light = (0.5 + 0.68 * p.tint) * (p.impact ? 0.76 : 1);
        batch.setColorAt(n++, light, light * 0.54, light * 0.235, Math.min(1, t * 11) * (1 - t) * 0.86);
      }
      batch.count = n;
      batch.visible = n > 0;
    },
    dispose() {
      watch?.dispose();
      scene.removeChild(batch);
      geometry.dispose();
      material.dispose();
      map.dispose();
    }
  };
}
