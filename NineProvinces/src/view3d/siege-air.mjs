import { InstancedMesh3D, createQuadGeometry3D, createUnlitMaterial3D, mat4Compose } from '@egret/engine/world3d';

// A single, bounded batch for sand lifted by marching feet and falling masonry.
// The emitter is in world space, so a unit leaves its trail behind when it turns.
// All seeds are local to the presentation: no calls to either simulation RNG.
export function createSiegeAir(scene, map, wind, low) {
  const limit = low ? 36 : 80;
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
  const m = new Float32Array(16),
    at = [0, 0, 0],
    size = [1, 1, 1];
  let next = 0,
    seed = 0;
  function puff(x, y, z, scale, angle, radius) {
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
  }

  return {
    trail(x, y, z, yaw, heavy) {
      const behind = heavy ? 0.88 : 0.66;
      const dx = Math.sin(yaw) * behind,
        dz = Math.cos(yaw) * behind;
      for (let i = 0; i < (low ? 2 : 4); i++) {
        seed += 2.4;
        puff(x - dx, y, z - dz, heavy ? 1.32 : 0.97, seed, 0.72);
      }
    },
    impact(point, large = false) {
      if (!point) return;
      const count = low ? 7 : large ? 25 : 12;
      for (let i = 0; i < count; i++) {
        seed += 2.4;
        puff(point.x, point.y, point.z, large ? 2.62 : 1.62, seed, (i % 4) * 0.24);
      }
    },
    frame(dt, camera, calm) {
      let n = 0;
      for (const p of motes) {
        if (p.life <= 0) continue;
        p.life = calm ? 0 : Math.max(0, p.life - dt);
        if (!p.life) continue;
        const t = 1 - p.life / p.duration,
          spread = t * (2 - t);
        at[0] = p.x + p.vx * spread;
        at[1] = p.y + (0.08 + 0.46 * spread) * p.scale;
        at[2] = p.z + p.vz * spread;
        size[0] = (0.51 + spread * 1.53) * p.scale;
        size[1] = (0.35 + spread * 1.34) * p.scale;
        mat4Compose(m, at, camera.quaternion, size);
        batch.setMatrixAt(n, m);
        batch.setColorAt(n++, 1, 0.65, 0.325, Math.min(1, t * 11) * (1 - t) * 0.66);
      }
      batch.count = n;
      batch.visible = n > 0;
    },
    dispose() {
      scene.removeChild(batch);
      geometry.dispose();
      material.dispose();
    }
  };
}
