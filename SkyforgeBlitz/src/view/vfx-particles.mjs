// Dual trails, impact particles and element-specific lights.
// 1) 双螺旋彩焰尾迹（createTrail3D 三轨螺旋盘绕 + 空气音爆烟环 + 实时飞行动态点光源 PointLight3D）；
// 2) 四阶段立体爆轰（过曝星芒核 → 3D 透明冲击波球罩 → InstancedMesh3D 翻滚体积火云 → 与 2D SDF 地形真实二次弹跳的 3D 灼热碎石！）；
// 3) 薇拉「天基轨道雷击」贯通光柱 & 雷克斯「奇点引力黑洞」吸积盘漩涡；
// 4) 拉弓瞄准的 3D 发光渐隐预测弹道珠链与环境随风气流微粒（createGpuParticles3D）。

import {
  InstancedMesh3D,
  Mesh3D,
  Object3D,
  createCylinderGeometry3D,
  createGpuParticles3D,
  createOctahedronGeometry3D,
  createPointLight3D,
  createSphereGeometry3D,
  createStandardMaterial3D,
  createTorusGeometry3D,
  createTrail3D,
  createUnlitMaterial3D,
  mat4Compose,
  quatFromEuler,
  setColor3D
} from '@egret/engine/world3d';
import { isSolidAt, sampleNormal } from '../sim/terrain-sdf.mjs';

const ELEMENT_PALETTES = Object.freeze({
  fire: {
    core: [3.4, 1.8, 0.35],
    helixA: [2.8, 0.85, 0.14],
    helixB: [0.35, 1.95, 2.8],
    light: 0xff8a2b,
    debris: [2.6, 0.72, 0.12]
  },
  plasma: {
    core: [0.6, 2.8, 3.6],
    helixA: [0.2, 2.3, 3.2],
    helixB: [2.8, 0.32, 1.65],
    light: 0x24e8ff,
    debris: [0.25, 2.2, 3.0]
  },
  cryo: {
    core: [1.4, 3.0, 3.6],
    helixA: [0.55, 2.35, 3.2],
    helixB: [0.95, 1.55, 3.1],
    light: 0x6ceeff,
    debris: [0.85, 2.4, 3.1]
  },
  singularity: {
    core: [2.6, 0.75, 3.6],
    helixA: [2.4, 0.38, 3.4],
    helixB: [0.25, 2.35, 3.2],
    light: 0xc052ff,
    debris: [2.1, 0.45, 3.2]
  },
  blink: {
    core: [0.5, 3.2, 1.6],
    helixA: [0.25, 2.6, 1.3],
    helixB: [1.6, 2.8, 0.4],
    light: 0x3dff9e,
    debris: [0.4, 2.6, 1.3]
  },
  barrel: {
    core: [3.6, 1.6, 0.25],
    helixA: [2.9, 0.65, 0.1],
    helixB: [3.0, 1.5, 0.2],
    light: 0xff701a,
    debris: [2.8, 0.68, 0.1]
  }
});

const MAX_DEBRIS = 320;
const MAX_SMOKE = 360;
const MAX_AIM_DOTS = 36;
const DYNAMIC_LIGHTS = 6;

export function createBattleVfx3D(scene) {
  const root = new Object3D();
  root.name = 'SkyforgeVfx3D';
  scene.addChild(root);

  const sphereGeom = createSphereGeometry3D({ radius: 0.36, widthSegments: 10, heightSegments: 8 });
  const rockGeom = createOctahedronGeometry3D({ radius: 0.22, detail: 0 });
  const ringGeom = createTorusGeometry3D({ radius: 0.46, tube: 0.055, radialSegments: 8, tubularSegments: 18 });
  const domeGeom = createSphereGeometry3D({ radius: 1.0, widthSegments: 20, heightSegments: 14 });
  const beamGeom = createCylinderGeometry3D({ radiusTop: 0.85, radiusBottom: 1.15, height: 28, radialSegments: 16 });

  // 1) 地形碰撞弹跳 3D 灼热碎石实例化池（InstancedMesh3D）
  const debrisMat = createStandardMaterial3D({
    color: 0xffffff,
    roughness: 0.62,
    emissive: [0.95, 0.28, 0.04],
    emissiveIntensity: 1.25
  });
  const debrisMesh = new InstancedMesh3D(rockGeom, debrisMat, MAX_DEBRIS);
  debrisMesh.count = MAX_DEBRIS;
  // Declare both instance colour streams before the first explosion so
  // preparePrograms warms exactly the variants used by the live pools.
  debrisMesh.setColorAt(0, 1, 1, 1);
  debrisMesh.frustumCulled = false;
  root.addChild(debrisMesh);

  // 2) 受光翻滚体积火云与浓烟实例化池（InstancedMesh3D）
  const smokeMat = createStandardMaterial3D({
    color: 0xffffff,
    roughness: 0.88,
    opacity: 0.86,
    alphaMode: 'blend',
    depthWrite: false
  });
  const smokeMesh = new InstancedMesh3D(sphereGeom, smokeMat, MAX_SMOKE);
  smokeMesh.count = MAX_SMOKE;
  smokeMesh.setColorAt(0, 1, 1, 1);
  smokeMesh.frustumCulled = false;
  root.addChild(smokeMesh);

  // 3) 拉弓/刻度瞄准 3D 渐隐预测弹道光珠链
  const aimDotMat = createUnlitMaterial3D({
    color: [0.42, 2.35, 3.1],
    opacity: 0.96
  });
  const aimDotsMesh = new InstancedMesh3D(
    createSphereGeometry3D({ radius: 0.119, widthSegments: 8, heightSegments: 6 }),
    aimDotMat,
    MAX_AIM_DOTS
  );
  aimDotsMesh.count = MAX_AIM_DOTS;
  aimDotsMesh.frustumCulled = false;
  root.addChild(aimDotsMesh);

  // 4) 全场随风漂浮的奥术荧光尘埃（createGpuParticles3D）
  const windMotes = createGpuParticles3D({
    count: 180,
    shape: 'box',
    extents: [25, 11, 6],
    lifetime: [3.2, 6.0],
    speed: [0.4, 1.4],
    direction: [1, 0.1, 0],
    spread: 0.45,
    startSize: [0.07, 0.17],
    endScale: 0.4,
    startColor: [0.55, 1.75, 2.4],
    endColor: [1.4, 0.95, 0.4],
    startOpacity: 0.55,
    endOpacity: 0.0,
    blending: 'additive',
    loop: true
  });
  windMotes.setPosition(0, 4, 1.5);
  root.addChild(windMotes);

  // 5) 动态战斗点光源池（照亮飞掠的岩壁与爆炸火坑）
  const lightPool = [];
  for (let i = 0; i < DYNAMIC_LIGHTS; i++) {
    const light = createPointLight3D({ color: 0xff9238, intensity: 0, range: 12 });
    light.visible = false;
    root.addChild(light);
    lightPool.push(light);
  }

  const zeroMatrix = new Float32Array(16);
  const tmpMatrix = new Float32Array(16);
  const tmpQuat = new Float32Array(4);

  const debrisPool = Array.from({ length: MAX_DEBRIS }, () => ({ alive: false }));
  const smokePool = Array.from({ length: MAX_SMOKE }, () => ({ alive: false }));
  let debrisCursor = 0;
  let smokeCursor = 0;

  // 预清零实例矩阵
  for (let i = 0; i < MAX_DEBRIS; i++) debrisMesh.setMatrixAt(i, zeroMatrix);
  for (let i = 0; i < MAX_SMOKE; i++) smokeMesh.setMatrixAt(i, zeroMatrix);
  for (let i = 0; i < MAX_AIM_DOTS; i++) aimDotsMesh.setMatrixAt(i, zeroMatrix);

  const projectileViews = new Map();
  const transientMeshes = [];

  function spawnDebris(x, y, z, vx, vy, vz, scale, color) {
    const slot = debrisPool[debrisCursor];
    const index = debrisCursor;
    debrisCursor = (debrisCursor + 1) % MAX_DEBRIS;
    Object.assign(slot, {
      alive: true,
      index,
      x,
      y,
      z,
      vx,
      vy,
      vz,
      rx: Math.random() * 6,
      ry: Math.random() * 6,
      spinX: (Math.random() - 0.5) * 14,
      spinY: (Math.random() - 0.5) * 14,
      scale,
      age: 0,
      life: 1.05 + Math.random() * 0.85,
      color
    });
    debrisMesh.setColorAt(index, color[0], color[1], color[2]);
  }

  function spawnSmoke(x, y, z, vx, vy, vz, startScale, endScale, life, color) {
    const slot = smokePool[smokeCursor];
    const index = smokeCursor;
    smokeCursor = (smokeCursor + 1) % MAX_SMOKE;
    Object.assign(slot, {
      alive: true,
      index,
      x,
      y,
      z,
      vx,
      vy,
      vz,
      startScale,
      endScale,
      age: 0,
      life,
      color
    });
    smokeMesh.setColorAt(index, color[0], color[1], color[2]);
  }

  function ensureProjectileView(proj) {
    if (projectileViews.has(proj.id)) return projectileViews.get(proj.id);
    const pal = ELEMENT_PALETTES[proj.element] ?? ELEMENT_PALETTES.fire;

    const headMat = createUnlitMaterial3D({ color: pal.core });
    const head = new Mesh3D(
      proj.element === 'singularity' ? ringGeom : sphereGeom,
      headMat
    );
    head.setScale(0.75, 0.75, 0.75);
    root.addChild(head);

    // 三条立体彩带（主火核 + 双螺旋缠绕能量丝带，精确复刻特效设定图！）
    const coreTrail = createTrail3D({
      lifetime: 0.48,
      points: 44,
      minDistance: 0.08,
      width: 0.42,
      endWidth: 0.03,
      color: pal.core,
      endColor: pal.helixA,
      opacity: 0.95,
      endOpacity: 0.0,
      blending: 'additive'
    });
    const helixA = createTrail3D({
      lifetime: 0.58,
      points: 52,
      minDistance: 0.07,
      width: 0.2,
      endWidth: 0.02,
      color: pal.helixA,
      endColor: pal.helixB,
      opacity: 0.9,
      endOpacity: 0.0,
      blending: 'additive'
    });
    const helixB = createTrail3D({
      lifetime: 0.58,
      points: 52,
      minDistance: 0.07,
      width: 0.2,
      endWidth: 0.02,
      color: pal.helixB,
      endColor: pal.helixA,
      opacity: 0.9,
      endOpacity: 0.0,
      blending: 'additive'
    });

    root.addChild(coreTrail);
    root.addChild(helixA);
    root.addChild(helixB);

    const entry = {
      id: proj.id,
      element: proj.element,
      pal,
      head,
      headMat,
      coreTrail,
      helixA,
      helixB,
      ringTimer: 0,
      fading: false,
      fadeLeft: 0.62
    };
    projectileViews.set(proj.id, entry);
    return entry;
  }

  function spawnShockRingAt(x, y, vx, vy, color) {
    const mat = createUnlitMaterial3D({ color, opacity: 0.72, blending: 'additive' });
    const ring = new Mesh3D(ringGeom, mat);
    ring.setPosition(x, y, 0);
    const angle = Math.atan2(vy, vx);
    ring.setRotation(0, Math.PI / 2, angle);
    ring.setScale(0.35, 0.35, 0.35);
    root.addChild(ring);
    transientMeshes.push({
      mesh: ring,
      mat,
      age: 0,
      life: 0.42,
      onStep(t, m, material) {
        const s = 0.35 + t * 1.45;
        m.setScale(s, s, s);
        material.opacity = 0.72 * (1 - t);
      }
    });
  }

  function spawnExplosion3D({ x, y, radius = 2.8, element = 'fire', isPow = false, reducedMotion = false }) {
    const pal = ELEMENT_PALETTES[element] ?? ELEMENT_PALETTES.fire;
    const density = reducedMotion ? 0.4 : 1.0;

    // 第 1 层：过曝白炽闪光核
    const coreMat = createUnlitMaterial3D({ color: [4.2, 3.4, 1.9], opacity: 1.0, blending: 'additive' });
    const coreMesh = new Mesh3D(domeGeom, coreMat);
    coreMesh.setPosition(x, y, 0.4);
    root.addChild(coreMesh);
    transientMeshes.push({
      mesh: coreMesh,
      mat: coreMat,
      age: 0,
      life: 0.18,
      onStep(t, m, material) {
        const s = 0.4 + Math.sin(t * Math.PI) * (radius * (isPow ? 1.35 : 0.95));
        m.setScale(s, s, s);
        material.opacity = 1 - t;
      }
    });

    // 第 2 层：透明球形扩张冲击波罩（与特效设定图右侧半透明空气球罩一一对应！）
    const domeMat = createUnlitMaterial3D({
      color: element === 'singularity' ? [1.8, 0.65, 2.9] : element === 'cryo' ? [0.8, 2.1, 2.9] : [2.4, 1.65, 1.1],
      opacity: 0.44,
      blending: 'additive',
      depthWrite: false
    });
    const shockDome = new Mesh3D(domeGeom, domeMat);
    shockDome.setPosition(x, y, 0);
    root.addChild(shockDome);
    transientMeshes.push({
      mesh: shockDome,
      mat: domeMat,
      age: 0,
      life: isPow ? 0.56 : 0.4,
      onStep(t, m, material) {
        const s = 0.45 + Math.pow(t, 0.55) * (radius * (isPow ? 2.15 : 1.65));
        m.setScale(s, s, s);
        material.opacity = 0.44 * (1 - t) * (1 - t);
      }
    });

    // 动态爆炸强光灯
    transientMeshes.push({
      mesh: null,
      mat: null,
      lightX: x,
      lightY: y,
      lightColor: pal.light,
      lightPeak: isPow ? 24 : 15,
      age: 0,
      life: 0.48,
      onStep() {}
    });

    // 第 3 层：体积感翻滚火球与蘑菇烟云
    const puffCount = Math.round((isPow ? 38 : 24) * density);
    for (let i = 0; i < puffCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (1.2 + Math.random() * 4.8) * (isPow ? 1.3 : 1.0);
      const hot = i < puffCount * 0.45;
      const col = hot
        ? pal.core
        : element === 'cryo'
          ? [0.65, 1.15, 1.45]
          : [0.76, 0.68, 0.64];
      spawnSmoke(
        x + Math.cos(ang) * 0.45,
        y + Math.sin(ang) * 0.45,
        (Math.random() - 0.5) * 1.4,
        Math.cos(ang) * spd,
        Math.abs(Math.sin(ang)) * spd + 1.6,
        (Math.random() - 0.5) * 2.2,
        0.55 + Math.random() * 0.65,
        1.75 + Math.random() * 1.45,
        0.65 + Math.random() * 0.75,
        col
      );
    }

    // 第 4 层：与地形表面真实二次弹跳滑落的 3D 灼热岩石碎片与火星！
    const rockCount = Math.round((isPow ? 44 : 26) * density);
    for (let i = 0; i < rockCount; i++) {
      const ang = Math.random() * Math.PI * 1.25 - Math.PI * 0.125;
      const spd = 5.5 + Math.random() * (isPow ? 14 : 10);
      const ember = i % 3 === 0;
      spawnDebris(
        x + (Math.random() - 0.5) * 0.6,
        y + 0.25,
        (Math.random() - 0.5) * 1.6,
        Math.cos(ang) * spd * (Math.random() < 0.5 ? -1 : 1) * 0.85,
        Math.abs(Math.sin(ang)) * spd + 3.2,
        (Math.random() - 0.5) * 4.2,
        ember ? 0.45 + Math.random() * 0.35 : 0.75 + Math.random() * 0.85,
        ember ? pal.debris : [0.28, 0.24, 0.25]
      );
    }
  }

  function spawnOrbitalLance3D(x, y) {
    const mat = createUnlitMaterial3D({ color: [0.45, 3.2, 4.2], opacity: 0.92, blending: 'additive', depthWrite: false });
    const beam = new Mesh3D(beamGeom, mat);
    beam.setPosition(x, y + 13.5, 0);
    root.addChild(beam);
    transientMeshes.push({
      mesh: beam,
      mat,
      age: 0,
      life: 0.68,
      onStep(t, m, material) {
        const w = (1 - t) * (1.25 + 0.25 * Math.sin(t * 40));
        m.setScale(Math.max(0.05, w), 1, Math.max(0.05, w));
        material.opacity = 0.95 * (1 - t);
      }
    });
  }

  function spawnSingularityVortex3D(x, y) {
    const group = new Object3D();
    group.setPosition(x, y, 0.2);

    const blackMat = createStandardMaterial3D({ color: 0x05010a, roughness: 0.1 });
    const core = new Mesh3D(domeGeom, blackMat);
    core.setScale(1.15, 1.15, 1.15);

    const ringMatA = createUnlitMaterial3D({ color: [2.6, 0.45, 3.8], opacity: 0.92, blending: 'additive' });
    const diskA = new Mesh3D(createTorusGeometry3D({ radius: 2.35, tube: 0.16, radialSegments: 10, tubularSegments: 32 }), ringMatA);
    diskA.setRotation(1.12, 0.25, 0);

    const ringMatB = createUnlitMaterial3D({ color: [0.3, 2.5, 3.6], opacity: 0.88, blending: 'additive' });
    const diskB = new Mesh3D(createTorusGeometry3D({ radius: 1.75, tube: 0.11, radialSegments: 10, tubularSegments: 28 }), ringMatB);
    diskB.setRotation(0.65, -0.45, 0);

    group.addChild(core);
    group.addChild(diskA);
    group.addChild(diskB);
    root.addChild(group);

    transientMeshes.push({
      mesh: group,
      mat: ringMatA,
      extraMats: [blackMat, ringMatB],
      ownedGeometries: [diskA.geometry, diskB.geometry],
      age: 0,
      life: 0.92,
      onStep(t, m) {
        const env = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;
        m.setScale(env, env, env);
        diskA.setRotation(1.12, 0.25, t * 14);
        diskB.setRotation(0.65, -0.45, -t * 18);
      }
    });
  }

  return {
    root,
    spawnExplosion3D,
    spawnOrbitalLance3D,
    spawnSingularityVortex3D,
    updateAimPreview(points, visible, element = 'plasma') {
      setColor3D(aimDotMat.color, element === 'fire' ? 0x652331 : 0x0b4b60);
      const count = visible ? Math.min(points.length, MAX_AIM_DOTS) : 0;
      aimDotsMesh.count = count;
      for (let i = 0; i < count; i++) {
        if (i > 0) {
          const pt = points[i];
          const fade = 1 - i / (count + 2);
          const s = (0.65 + fade * 0.75);
          quatFromEuler(tmpQuat, 0, 0, 0);
          mat4Compose(tmpMatrix, [pt.x, pt.y, 0.45], tmpQuat, [s, s, s]);
          aimDotsMesh.setMatrixAt(i, tmpMatrix);
        } else {
          aimDotsMesh.setMatrixAt(i, zeroMatrix);
        }
      }
      aimDotsMesh.instanceMatrices.touch?.();
    },
    update(dt, timeSeconds, match, reducedMotion = false) {
      windMotes.update(dt * (0.6 + Math.abs(match.wind) * 0.35));

      // 1) 更新在飞炮弹与双螺旋尾迹
      const activeIds = new Set();
      const lightCandidates = [];

      for (const proj of match.projectiles) {
        activeIds.add(proj.id);
        const view = ensureProjectileView(proj);
        view.head.visible = true;
        view.head.setPosition(proj.x, proj.y, 0);
        if (proj.element === 'singularity') {
          view.head.setRotation(0, 0, -timeSeconds * 22);
        }

        // 计算垂直于速度方向的螺旋切平面，推动双螺旋霓虹彩带！
        const speed = Math.hypot(proj.vx, proj.vy) || 1;
        const nx = -proj.vy / speed;
        const ny = proj.vx / speed;
        const phase = proj.age * 22;
        const radius = 0.28;
        const hCos = Math.cos(phase) * radius;
        const hSin = Math.sin(phase) * radius;

        view.coreTrail.push(proj.x, proj.y, 0);
        view.helixA.push(proj.x + nx * hCos, proj.y + ny * hCos, hSin);
        view.helixB.push(proj.x - nx * hCos, proj.y - ny * hCos, -hSin);

        view.coreTrail.update(dt);
        view.helixA.update(dt);
        view.helixB.update(dt);

        // 周期性喷出空气音爆烟环（还原特效效果图中的环形气浪圈！）
        if (!reducedMotion) {
          view.ringTimer += dt;
          if (view.ringTimer >= 0.14) {
            view.ringTimer = 0;
            spawnShockRingAt(proj.x, proj.y, proj.vx, proj.vy, view.pal.helixB);
          }
        }

        lightCandidates.push({
          x: proj.x,
          y: proj.y,
          z: 1.6,
          color: view.pal.light,
          intensity: 8.5,
          range: 10.5
        });
      }

      // 已命中的炮弹：隐藏弹头，让双螺旋尾迹自然消散后释放资源
      for (const [id, view] of projectileViews) {
        if (activeIds.has(id)) continue;
        view.head.visible = false;
        view.fading = true;
        view.fadeLeft -= dt;
        view.coreTrail.update(dt);
        view.helixA.update(dt);
        view.helixB.update(dt);
        if (view.fadeLeft <= 0) {
          root.removeChild(view.head);
          root.removeChild(view.coreTrail);
          root.removeChild(view.helixA);
          root.removeChild(view.helixB);
          view.headMat.dispose();
          view.coreTrail.dispose();
          view.helixA.dispose();
          view.helixB.dispose();
          projectileViews.delete(id);
        }
      }

      // 2) 更新瞬态特效网格（冲击波球罩、轨道雷击光柱、黑洞漩涡）
      for (let i = transientMeshes.length - 1; i >= 0; i--) {
        const item = transientMeshes[i];
        item.age += dt;
        const t = Math.min(1, item.age / item.life);
        if (item.mesh) {
          item.onStep(t, item.mesh, item.mat);
        }
        if (item.lightPeak) {
          lightCandidates.unshift({
            x: item.lightX,
            y: item.lightY,
            z: 2.2,
            color: item.lightColor,
            intensity: item.lightPeak * (1 - t),
            range: 15
          });
        }
        if (item.age >= item.life) {
          if (item.mesh) root.removeChild(item.mesh);
          item.mat?.dispose?.();
          if (item.extraMats) {
            for (const em of item.extraMats) em.dispose?.();
          }
          for (const geometry of item.ownedGeometries ?? []) geometry.dispose();
          transientMeshes.splice(i, 1);
        }
      }

      // 分配前 6 盏最强动态点光源
      for (let i = 0; i < DYNAMIC_LIGHTS; i++) {
        const lamp = lightPool[i];
        const cand = lightCandidates[i];
        if (cand && cand.intensity > 0.15) {
          lamp.visible = true;
          setColor3D(lamp.color, cand.color);
          lamp.intensity = cand.intensity;
          lamp.range = cand.range;
          lamp.setPosition(cand.x, cand.y, cand.z);
        } else {
          lamp.visible = false;
          lamp.intensity = 0;
        }
      }

      // 3) 更新 3D 灼热碎石物理（与 2D SDF 可破坏地形发生真实法线反弹与滚落！）
      let debrisCount = 0;
      for (let i = 0; i < MAX_DEBRIS; i++) {
        const d = debrisPool[i];
        if (!d.alive) continue;
        d.age += dt;
        if (d.age >= d.life || d.y < match.terrain.killY - 3) {
          d.alive = false;
          debrisMesh.setMatrixAt(i, zeroMatrix);
          continue;
        }
        d.vy -= 21.0 * dt;
        const nx = d.x + d.vx * dt;
        const ny = d.y + d.vy * dt;
        const nz = d.z + d.vz * dt;

        // 在岛屿厚度范围内与 2D SDF 地形做真实法线碰撞反弹！
        if (Math.abs(nz) < 1.65 && isSolidAt(match.terrain, nx, ny)) {
          const n = sampleNormal(match.terrain, d.x, d.y);
          const dot = d.vx * n.x + d.vy * n.y;
          if (dot < 0) {
            d.vx = (d.vx - 2 * dot * n.x) * 0.52;
            d.vy = (d.vy - 2 * dot * n.y) * 0.48;
            d.vz *= 0.65;
          }
          d.x += n.x * 0.08;
          d.y += n.y * 0.08;
        } else {
          d.x = nx;
          d.y = ny;
          d.z = nz;
        }

        d.rx += d.spinX * dt;
        d.ry += d.spinY * dt;
        const shrink = d.scale * (1 - Math.pow(d.age / d.life, 2));
        quatFromEuler(tmpQuat, d.rx, d.ry, 0);
        mat4Compose(tmpMatrix, [d.x, d.y, d.z], tmpQuat, [shrink, shrink, shrink]);
        debrisCount = i+1;
        debrisMesh.setMatrixAt(i, tmpMatrix);
      }
      debrisMesh.count = debrisCount;
      debrisMesh.instanceColors?.touch?.();

      // 4) 更新受光翻滚体积烟云
      let smokeCount = 0;
      for (let i = 0; i < MAX_SMOKE; i++) {
        const s = smokePool[i];
        if (!s.alive) continue;
        s.age += dt;
        if (s.age >= s.life) {
          s.alive = false;
          smokeMesh.setMatrixAt(i, zeroMatrix);
          continue;
        }
        const t = s.age / s.life;
        s.vx *= 1 - Math.min(0.9, dt * 2.8);
        s.vy = s.vy * (1 - Math.min(0.9, dt * 2.2)) + 1.4 * dt;
        s.x += (s.vx + match.wind * 0.35) * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;
        const sc = (s.startScale + (s.endScale - s.startScale) * Math.pow(t, 0.55)) * (1 - Math.pow(t, 3.2));
        quatFromEuler(tmpQuat, 0, 0, 0);
        mat4Compose(tmpMatrix, [s.x, s.y, s.z], tmpQuat, [sc, sc, sc]);
        smokeCount = i+1;
        smokeMesh.setMatrixAt(i, tmpMatrix);
      }
      smokeMesh.count = smokeCount;
      smokeMesh.instanceColors?.touch?.();
    },
    dispose() {
      for (const view of projectileViews.values()) {
        view.headMat.dispose();
        view.coreTrail.dispose();
        view.helixA.dispose();
        view.helixB.dispose();
      }
      projectileViews.clear();
      for (const item of transientMeshes) {
        item.mat?.dispose();
        for (const material of item.extraMats ?? []) material.dispose();
        for (const geometry of item.ownedGeometries ?? []) geometry.dispose();
      }
      transientMeshes.length = 0;
      sphereGeom.dispose();
      rockGeom.dispose();
      ringGeom.dispose();
      domeGeom.dispose();
      beamGeom.dispose();
      debrisMat.dispose();
      smokeMat.dispose();
      aimDotsMesh.geometry.dispose();
      aimDotMat.dispose();
      windMotes.dispose();
    }
  };
}
