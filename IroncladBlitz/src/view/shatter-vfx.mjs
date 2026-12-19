// 千级受光刚体碎块与粒子特效系统：
// - InstancedMesh3D 刚体飞溅砖块/装甲板/炽热火星池（真实重力与地面二次弹跳阻尼）
// - createTrail3D 飞行炮弹曳光双色彩带 + 动态跟随点光源池
// - createGpuParticles3D 几何跳弹金属火花束与爆轰浓烟 + 天基电磁雷柱
// Next-gen combat VFX: InstancedMesh3D rigid-body bouncing rubble, pooled Trail3D shell ribbons, GpuParticles3D spark bursts, and dynamic PointLight3D flashes.

import {
  InstancedMesh3D,
  Mesh3D,
  Object3D,
  createBoxGeometry3D,
  createCylinderGeometry3D,
  createGpuParticles3D,
  createPointLight3D,
  createRingGeometry3D,
  createSphereGeometry3D,
  createStandardMaterial3D,
  createTrail3D,
  createUnlitMaterial3D,
  mat4Compose,
  quatFromEuler,
  setColor3D
} from '@egret/engine/world3d';

const MAX_BRICK_CHUNKS = 280;
const MAX_METAL_CHUNKS = 140;
const MAX_EMBERS = 180;
const SHELL_POOL_SIZE = 28;
const FLASH_POOL_SIZE = 14;
const SPARK_EMITTERS = 8;

const TMP_MAT = new Float32Array(16);
const TMP_POS = new Float32Array(3);
const TMP_QUAT = new Float32Array(4);
const TMP_SCALE = new Float32Array(3);

export function createCombatVfx3D(scene) {
  const root = scene.addChild(new Object3D());
  root.name = 'ironclad-vfx';

  // Geometries
  const chunkGeo = createBoxGeometry3D({ width: 0.34, height: 0.24, depth: 0.3 });
  const plateChunkGeo = createBoxGeometry3D({ width: 0.44, height: 0.1, depth: 0.34 });
  const emberGeo = createBoxGeometry3D({ width: 0.14, height: 0.14, depth: 0.14 });
  const shellGeo = createSphereGeometry3D({ radius: 0.17, widthSegments: 10, heightSegments: 8 });
  const blastSphereGeo = createSphereGeometry3D({ radius: 1.0, widthSegments: 16, heightSegments: 12 });
  const shockRingGeo = createRingGeometry3D({innerRadius:0.925,outerRadius:1,thetaSegments:32});
  const orbitalBeamGeo = createCylinderGeometry3D({ radiusTop: 0.36, radiusBottom: 0.62, height: 18, radialSegments: 14 });

  // Materials
  const brickChunkMat = createStandardMaterial3D({
    color: 0xc85638,
    roughness: 0.72,
    metallic: 0.08,
    emissive: 0x551808,
    emissiveIntensity: 0.25
  });
  const metalChunkMat = createStandardMaterial3D({
    color: 0x7d92a8,
    roughness: 0.28,
    metallic: 0.82,
    emissive: 0xff6d00,
    emissiveIntensity: 0.22
  });
  const emberMat = createUnlitMaterial3D({
    color: 0xffab40,
    toneMapped: false
  });

  // 1. Instanced Rigid-Body Bouncing Debris Pools
  const brickMesh = root.addChild(new InstancedMesh3D(chunkGeo, brickChunkMat, MAX_BRICK_CHUNKS));
  brickMesh.castShadow = true;
  brickMesh.count = 0;

  const metalMesh = root.addChild(new InstancedMesh3D(plateChunkGeo, metalChunkMat, MAX_METAL_CHUNKS));
  metalMesh.castShadow = true;
  metalMesh.count = 0;

  const emberMesh = root.addChild(new InstancedMesh3D(emberGeo, emberMat, MAX_EMBERS));
  emberMesh.castShadow=false;
  emberMesh.count = 0;

  const makeChunkSlots = (n) =>
    Array.from({ length: n }, () => ({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      vrx: 0,
      vry: 0,
      vrz: 0,
      scale: 1,
      age: 0,
      life: 1
    }));

  const brickSlots = makeChunkSlots(MAX_BRICK_CHUNKS);
  const metalSlots = makeChunkSlots(MAX_METAL_CHUNKS);
  const emberSlots = makeChunkSlots(MAX_EMBERS);
  let brickCursor = 0;
  let metalCursor = 0;
  let emberCursor = 0;
  let rngSeed = 0x12345678;
  const fastRand = () => {
    rngSeed = (Math.imul(rngSeed, 1664525) + 1013904223) >>> 0;
    return rngSeed / 4294967296;
  };

  function spawnDebris(kind, x, y, z, count, speedScale = 1) {
    const slots = kind === 'metal' ? metalSlots : kind === 'ember' ? emberSlots : brickSlots;
    for (let i = 0; i < count; i++) {
      let idx;
      if (kind === 'metal') idx = metalCursor++ % MAX_METAL_CHUNKS;
      else if (kind === 'ember') idx = emberCursor++ % MAX_EMBERS;
      else idx = brickCursor++ % MAX_BRICK_CHUNKS;

      const s = slots[idx];
      const angle = fastRand() * Math.PI * 2;
      const spd = (2.4 + fastRand() * 6.8) * speedScale;
      s.active = true;
      s.x = x + (fastRand() - 0.5) * 0.45;
      s.y = y + fastRand() * 0.35;
      s.z = z + (fastRand() - 0.5) * 0.45;
      s.vx = Math.cos(angle) * spd;
      s.vy = (3.8 + fastRand() * 6.5) * speedScale;
      s.vz = Math.sin(angle) * spd;
      s.rx = fastRand() * 6.28;
      s.ry = fastRand() * 6.28;
      s.rz = fastRand() * 6.28;
      s.vrx = (fastRand() - 0.5) * 14;
      s.vry = (fastRand() - 0.5) * 14;
      s.vrz = (fastRand() - 0.5) * 14;
      s.scale = 0.65 + fastRand() * 0.7;
      s.age = 0;
      s.life = kind === 'ember' ? 0.55 + fastRand() * 0.45 : 1.25 + fastRand() * 0.9;
    }
  }

  // 2. Pooled Tracer Shells + Trail3D Additive Ribbons + Dynamic Shell Lights
  const shellPool = [];
  const activeShellMap = new Map();
  for (let i = 0; i < SHELL_POOL_SIZE; i++) {
    const mat = createUnlitMaterial3D({ color: 0xffd54f, toneMapped: false });
    const mesh = root.addChild(new Mesh3D(shellGeo, mat));
    mesh.visible = false;
    mesh.castShadow=false;
    const trail = scene.addChild(
      createTrail3D({
        width: 0.24,
        endWidth: 0.02,
        lifetime: 0.2,
        points: 24,
        minDistance: 0.08,
        color: 0xffca28,
        endColor: 0xff3d00,
        opacity: 0.92,
        endOpacity: 0,
        blending: 'additive'
      })
    );
    trail.visible = false;
    const light = i < 8 ? root.addChild(createPointLight3D({ color: 0xffb74d, intensity: 0, range: 5.5 })) : null;
    shellPool.push({ inUse: false, shellId: null, mesh, mat, trail, light });
  }

  // 3. Pooled HDR Blast Fireballs + Expanding Shockwave Rings + Orbital EMP Pillars + Dynamic Explosion Lights
  const flashes = [];
  for (let i = 0; i < FLASH_POOL_SIZE; i++) {
    const coreMat = createUnlitMaterial3D({
      color: 0xfff3c4,
      opacity: 0.95,
      alphaMode: 'blend',
      blending: 'additive',
      depthWrite: false,
      toneMapped: false
    });
    const ringMat = createUnlitMaterial3D({
      color: 0xff7043,
      opacity: 0.85,
      alphaMode: 'blend',
      blending: 'additive',
      depthWrite: false,
      toneMapped: false
    });
    const core = root.addChild(new Mesh3D(blastSphereGeo, coreMat));
    const ring = root.addChild(new Mesh3D(shockRingGeo, ringMat));
    ring.setRotation(-Math.PI/2,0,0);
    const beam = root.addChild(new Mesh3D(orbitalBeamGeo, coreMat));
    const light = i < 6 ? root.addChild(createPointLight3D({ color: 0xff8a3d, intensity: 0, range: 10 })) : null;
    core.castShadow = false;
    ring.castShadow = false;
    beam.castShadow = false;
    core.visible = false;
    ring.visible = false;
    beam.visible = false;
    flashes.push({ active: false, kind: 'blast', x: 0, z: 0, radius: 1, age: 0, duration: 0.4, core, ring, beam, coreMat, ringMat, light });
  }
  let flashCursor = 0;

  // 4. Pooled GpuParticles3D Spark Burst Emitters (for wall ricochets & shattering armor!)
  const sparkPool = [];
  for (let i = 0; i < SPARK_EMITTERS; i++) {
    const emitter = root.addChild(
      createGpuParticles3D({
        count: 44,
        lifetime: [0.18, 0.42],
        speed: [5.5, 13.5],
        direction: [0, 1, 0],
        spread: Math.PI * 0.72,
        gravity: [0, -22, 0],
        startSize: [0.09, 0.19],
        endScale: 0.15,
        startColor: 0xfff3b0,
        endColor: 0xff5722,
        startOpacity: 1,
        endOpacity: 0,
        blending: 'additive',
        loop: false,
        duration: 0.08,
        floor: 0.04,
        bounce: 0.48,
        seed: 101 + i * 17
      })
    );
    emitter.visible = false;
    sparkPool.push({ emitter, active: false });
  }
  let sparkCursor = 0;

  function triggerSparkBurst(x, y, z, colorHex = 0xffca28) {
    const slot = sparkPool[sparkCursor++ % SPARK_EMITTERS];
    slot.active = true;
    slot.emitter.visible = true;
    slot.emitter.setPosition(x, y, z);
    setColor3D(slot.emitter.material.color, colorHex);
    slot.emitter.restart();
  }

  function spawnBlastVisual(x, z, radius = 1.4, colorCore = 0xfff3c4, colorRing = 0xff6d00, kind = 'blast', angle = 0) {
    const f = flashes[flashCursor++ % FLASH_POOL_SIZE];
    f.active = true;
    f.kind = kind;
    f.x = x;
    f.z = z;
    f.radius = radius;
    f.age = 0;
    f.duration = kind === 'muzzle' ? 0.135 : kind === 'orbital' ? 0.55 : 0.34 + radius * 0.08;
    setColor3D(f.coreMat.color, colorCore);
    setColor3D(f.ringMat.color, colorRing);
    f.core.setRotation(0,-angle,0);
    if (kind==='muzzle') f.core.setPosition(x+0.395*Math.cos(angle),0.762,z+0.395*Math.sin(angle));
    else f.core.setPosition(x,0.48,z);
    f.ring.setPosition(x, 0.08, z);
    f.beam.setPosition(x, 9.0, z);
    f.core.visible = kind !== 'orbital';
    f.ring.visible = kind!=='muzzle';
    f.beam.visible = kind === 'orbital';
    if (f.light) {
      setColor3D(f.light.color, colorRing);
      f.light.setPosition(x, 1.5, z);
      f.light.intensity = 6.5 + radius * 2.2;
    }
  }

  function stepChunkPool(slots, instancedMesh, dt) {
    let count = 0;
    for (let i = 0; i < slots.length; i++) {
      const c = slots[i];
      if (!c.active) continue;
      c.age += dt;
      if (c.age >= c.life) {
        c.active = false;
        continue;
      }
      c.vy -= 24 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      if (c.y < 0.09) {
        c.y = 0.09;
        c.vy = Math.abs(c.vy) * 0.42;
        c.vx *= 0.74;
        c.vz *= 0.74;
        c.vrx *= 0.7;
        c.vrz *= 0.7;
      }
      c.rx += c.vrx * dt;
      c.ry += c.vry * dt;
      c.rz += c.vrz * dt;

      const fade = 1 - Math.max(0, (c.age - c.life * 0.65) / (c.life * 0.35));
      const s = c.scale * fade;
      TMP_POS[0] = c.x;
      TMP_POS[1] = c.y;
      TMP_POS[2] = c.z;
      quatFromEuler(TMP_QUAT, c.rx, c.ry, c.rz);
      TMP_SCALE[0] = s;
      TMP_SCALE[1] = s;
      TMP_SCALE[2] = s;
      mat4Compose(TMP_MAT, TMP_POS, TMP_QUAT, TMP_SCALE);
      instancedMesh.setMatrixAt(count++, TMP_MAT);
    }
    instancedMesh.count = count;
    instancedMesh.markInstancesDirty?.();
  }

  return {
    root,
    brickMesh,
    metalMesh,
    emberMesh,
    sparkEmitter: sparkPool[0].emitter,
    tracer: shellPool[0].trail,
    clear() {
      for (const s of brickSlots) s.active = false;
      for (const s of metalSlots) s.active = false;
      for (const s of emberSlots) s.active = false;
      brickMesh.count = 0;
      metalMesh.count = 0;
      emberMesh.count = 0;
      for (const slot of shellPool) {
        slot.inUse = false;
        slot.shellId = null;
        slot.mesh.visible = false;
        slot.trail.clear();
        slot.trail.visible = false;
        if (slot.light) slot.light.intensity = 0;
      }
      activeShellMap.clear();
      for (const slot of sparkPool) {
        slot.active = false;
        slot.emitter.visible = false;
      }
      for (const f of flashes) {
        f.active = false;
        f.core.visible = false;
        f.ring.visible = false;
        f.beam.visible = false;
        if (f.light) f.light.intensity = 0;
      }
    },
    consumeEvent(ev, arena, postFx) {
      if (ev.kind === 'fire') {
        spawnBlastVisual(ev.x,ev.z,0.45,0xffefb8,ev.color??0xffb74d,'muzzle',ev.angle);
        spawnDebris('ember', ev.x, 0.5, ev.z, 4, 0.65);
      } else if (ev.kind === 'ricochet') {
        triggerSparkBurst(ev.x, 0.52, ev.z, ev.bossShield ? 0x40e0ff : 0xffd54f);
        spawnDebris('ember', ev.x, 0.52, ev.z, 7, 0.85);
      } else if (ev.kind === 'brickShatter' || ev.kind === 'steelBreak') {
        const kind = ev.kind === 'steelBreak' ? 'metal' : 'brick';
        for (const b of ev.blocks ?? []) {
          spawnDebris(kind, b.x, b.y, b.z, 5, 0.95);
          spawnDebris('ember', b.x, b.y, b.z, 3, 0.8);
        }
        arena.addScorchMark(ev.x, ev.z, 0.95);
      } else if (ev.kind === 'armorPop' || ev.kind === 'bossPartBreak') {
        spawnDebris('metal', ev.x, 0.8, ev.z, ev.kind === 'bossPartBreak' ? 22 : 10, 1.3);
        spawnDebris('ember', ev.x, 0.8, ev.z, 14, 1.2);
        triggerSparkBurst(ev.x, 0.8, ev.z, 0xff9100);
        spawnBlastVisual(ev.x, ev.z, ev.kind === 'bossPartBreak' ? 2.2 : 1.1, 0xfff8e1, 0xff6d00);
      } else if (ev.kind === 'explosion' || ev.kind === 'barrelExplode') {
        const r = ev.radius ?? 2.2;
        spawnBlastVisual(ev.x, ev.z, r, 0xfff9c4, 0xff5722);
        triggerSparkBurst(ev.x, 0.5, ev.z, 0xff6d00);
        spawnDebris('ember', ev.x, 0.45, ev.z, 18, 1.35);
        arena.addScorchMark(ev.x, ev.z, r);
        if (ev.shockwave || ev.kind === 'barrelExplode') {
          postFx?.spawnShockwave(ev.x, ev.z, clampStrength(r * 0.28), 0.42);
        }
      } else if (ev.kind === 'tankDestroy' || ev.kind === 'bossDestroy') {
        const big = Boolean(ev.isBoss);
        spawnBlastVisual(ev.x, ev.z, big ? 4.2 : 2.1, 0xffffff, big ? 0xff3d00 : 0xff9100);
        triggerSparkBurst(ev.x, 0.65, ev.z, 0xffab40);
        spawnDebris('metal', ev.x, 0.6, ev.z, big ? 42 : 18, big ? 1.8 : 1.25);
        spawnDebris('ember', ev.x, 0.6, ev.z, big ? 45 : 22, big ? 1.7 : 1.2);
        arena.addScorchMark(ev.x, ev.z, big ? 3.2 : 1.65);
      } else if (ev.kind === 'shockwave') {
        postFx?.spawnShockwave(ev.x, ev.z, ev.strength ?? 0.6, 0.52);
      } else if (ev.kind === 'orbitalStrike') {
        spawnBlastVisual(ev.x, ev.z, 2.0, 0x80ffff, 0x00e5ff, 'orbital');
        triggerSparkBurst(ev.x, 0.4, ev.z, 0x18ffff);
        arena.addScorchMark(ev.x, ev.z, 1.4);
      } else if (ev.kind === 'tankHit') {
        spawnDebris('ember', ev.x, 0.55, ev.z, ev.crit ? 12 : 5, ev.crit ? 1.15 : 0.75);
        if (ev.crit) triggerSparkBurst(ev.x, 0.55, ev.z, 0x40e0ff);
      }
    },
    update(world, dt) {
      // Sync live projectiles to pooled 3D tracer meshes + Trail3D ribbons
      const seenIds = new Set();
      for (const s of world.shells) {
        if (!s.alive) continue;
        seenIds.add(s.id);
        let slot = activeShellMap.get(s.id);
        if (!slot) {
          slot = shellPool.find((p) => !p.inUse);
          if (slot) {
            slot.inUse = true;
            slot.shellId = s.id;
            slot.mesh.visible = true;
            setColor3D(slot.mat.color, s.color ?? 0xffd54f);
            setColor3D(slot.trail.color, s.color ?? 0xffd54f);
            slot.trail.clear();
            slot.trail.push(s.x, 0.56, s.z);
            slot.trail.visible = true;
            if (slot.light) {
              setColor3D(slot.light.color, s.color ?? 0xffb74d);
              slot.light.intensity = 2.6;
            }
            activeShellMap.set(s.id, slot);
          }
        }
        if (slot) {
          slot.mesh.setPosition(s.x, 0.56, s.z);
          slot.trail.push(s.x, 0.56, s.z);
          slot.trail.update(dt);
          if (slot.light) slot.light.setPosition(s.x, 0.85, s.z);
        }
      }
      for (const [id, slot] of activeShellMap) {
        if (!seenIds.has(id)) {
          slot.inUse = false;
          slot.shellId = null;
          slot.mesh.visible = false;
          slot.trail.clear();
          slot.trail.visible = false;
          if (slot.light) slot.light.intensity = 0;
          activeShellMap.delete(id);
        }
      }

      // Step rigid-body debris chunks
      stepChunkPool(brickSlots, brickMesh, dt);
      stepChunkPool(metalSlots, metalMesh, dt);
      stepChunkPool(emberSlots, emberMesh, dt);

      // Step blast flashes & shock rings
      for (const f of flashes) {
        if (!f.active) continue;
        f.age += dt;
        const p = f.age / f.duration;
        if (p >= 1) {
          f.active = false;
          f.core.visible = false;
          f.ring.visible = false;
          f.beam.visible = false;
          if (f.light) f.light.intensity = 0;
          continue;
        }
        const coreS = f.radius * (0.35 + Math.sin(p * Math.PI) * 0.85);
        if (f.kind==='muzzle') f.core.setScale(coreS*1.32,coreS*0.42,coreS*0.42);
        else f.core.setScale(coreS*0.76,coreS,coreS*0.76);
        f.coreMat.opacity = (1 - p) * 0.95;

        const ringS = f.radius * (0.4 + p * 1.65);
        f.ring.setScale(ringS,ringS,1);
        f.ringMat.opacity = (1 - p) * 0.85;

        if (f.kind === 'orbital') {
          const w = 1 - p * 0.75;
          f.beam.setScale(w, 1, w);
        }
        if (f.light) f.light.intensity = (1 - p) * (6.5 + f.radius * 2.0);
      }

      // Step GPU spark burst emitters
      for (const s of sparkPool) {
        if (!s.active) continue;
        s.emitter.update(dt);
        if (s.emitter.isFinished) {
          s.active = false;
          s.emitter.visible = false;
        }
      }
    },
    dispose() {
      chunkGeo.dispose();
      plateChunkGeo.dispose();
      emberGeo.dispose();
      shellGeo.dispose();
      blastSphereGeo.dispose();
      shockRingGeo.dispose();
      orbitalBeamGeo.dispose();
      brickChunkMat.dispose();
      metalChunkMat.dispose();
      emberMat.dispose();
      for (const slot of shellPool) {
        slot.mat.dispose();
        slot.trail.dispose();
      }
      for (const f of flashes) {
        f.coreMat.dispose();
        f.ringMat.dispose();
      }
      for (const s of sparkPool) s.emitter.dispose();
    }
  };
}

function clampStrength(v) {
  return v < 0.25 ? 0.25 : v > 1.0 ? 1.0 : v;
}
