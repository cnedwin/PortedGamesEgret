// World3D 主场景控制器：同时管理「3D 机库旋转展示台（主界面/选车）」与「3D 俯仰战术动态镜头战场」，
// 支持 WebGL2 与 ?backend=webgpu 双后端、着色器预热（preparePrograms / prepareGeometries）、自适应动态分辨率与鼠标屏幕射线瞄准反解。
// Unified World3D orchestrator: Hangar 3D turntable showcase, dynamic multi-target combat camera, shader prewarming, and ray-plane mouse aiming.

import {
  Mesh3D,
  Object3D,
  Scene3D,
  createBoxGeometry3D,
  createCylinderGeometry3D,
  createDirectionalLight3D,
  createHemisphereLight3D,
  createPerspectiveCamera3D,
  createPlaneGeometry3D,
  createPointLight3D,
  createStandardMaterial3D,
  createSurfaceMaterial3D,
  createTorusGeometry3D,
  createUnlitMaterial3D,
  linearColor3D,
  mat4Invert,
  setColor3D
} from '@egret/engine/world3d';
import { HERO_TANKS } from '../sim/catalog.mjs';
import { BIOMES } from '../sim/stages.mjs';
import { createArena3D } from './arena3d.mjs';
import { createBattlePostFx } from './post-fx.mjs';
import { createCombatVfx3D } from './shatter-vfx.mjs';
import { createTankActor3D, createTankGeometryLibrary } from './tank-models.mjs';

const INV_VP = new Float32Array(16);

function fitVerticalFov(baseFovDeg, aspect, minAspect) {
  if (aspect >= minAspect) return baseFovDeg;
  const halfRad = (baseFovDeg * Math.PI) / 360;
  return Math.min(130, (2 * Math.atan(Math.tan(halfRad) * (minAspect / Math.max(0.25, aspect))) * 180) / Math.PI);
}

export async function createBattleScene3D(canvas, { backendName = 'webgl2', quality = 'auto', reducedMotion = false } = {}) {
  const useWebGPU = backendName === 'webgpu' && typeof navigator !== 'undefined' && 'gpu' in navigator;
  const backend = await (useWebGPU ? import('@egret/engine/webgpu/world3d') : import('@egret/engine/webgl2/world3d'));

  const renderer = useWebGPU
    ? await backend.createWebGPURenderer3D({ canvas, antialias: true, toneMapping: 'aces', shadows: true })
    : backend.createWebGL2Renderer3D({ canvas, antialias: true, toneMapping: 'aces', shadows: true });

  const software = !useWebGPU && Boolean(backend.isSoftwareRendered3D?.(document));
  const postFx = createBattlePostFx(renderer, backend.createCustomPost3D);
  const resolvedTier = quality === 'auto' ? (software ? 'low' : 'high') : quality;
  postFx.applyQuality(resolvedTier, software);

  const dynamicRes =
    quality === 'auto' && !software && backend.createDynamicResolution3D
      ? backend.createDynamicResolution3D({ min: 0.68, max: 1.0 })
      : null;

  const scene = new Scene3D();
  scene.background = linearColor3D(0x0a111f);
  scene.fog = { kind: 'linear', near: 28, far: 64, color: linearColor3D(0x101c30) };

  const camera = createPerspectiveCamera3D({ fov: 36, near: 0.5, far: 110 });
  scene.addChild(camera);

  // Studio-grade 3-point lighting + Tiled combat point lights
  const hemiLight = scene.addChild(createHemisphereLight3D({ color: 0x72a6e0, groundColor: 0x3b2820, intensity: 0.92 }));
  const sunLight = scene.addChild(
    createDirectionalLight3D({
      color: 0xffdfba,
      intensity: 2.45,
      castShadow: true
    })
  );
  sunLight.shadow.extent = 22;
  sunLight.shadow.normalBias = 0.03;
  sunLight.setPosition(14, 24, 14);
  sunLight.lookAt(0, 0, 0);

  const rimLight = scene.addChild(createDirectionalLight3D({ color: 0x38b6ff, intensity: 0.75, castShadow: false }));
  rimLight.setPosition(-16, 11, -14);
  rimLight.lookAt(0, 0, 0);

  const tankLib = createTankGeometryLibrary();
  const arena = createArena3D(scene);
  const vfx = createCombatVfx3D(scene);

  // 3D Armored Hangar Bay & Turntable Pedestal (shown on Title & Settings screens!)
  const hangarGroup = scene.addChild(new Object3D());
  const bayFloorGeo = createPlaneGeometry3D({ width: 26, height: 18 });
  const bayFloorMat = createSurfaceMaterial3D({
    surface: 'metal',
    color: 0x162032,
    scale: 1.8,
    bump: 0.55,
    strength: 0.42,
    metallic: 0.65,
    roughness: 0.36
  });
  const bayFloor = hangarGroup.addChild(new Mesh3D(bayFloorGeo, bayFloorMat));
  bayFloor.setPosition(0, -0.28, -1.5);
  bayFloor.setRotation(-Math.PI / 2, 0, 0);
  bayFloor.receiveShadow = true;

  const pillarGeo = createBoxGeometry3D({ width: 0.68, height: 5.5, depth: 0.68 });
  const stripGeo = createBoxGeometry3D({ width: 0.14, height: 3.4, depth: 0.72 });
  const padGeo = createCylinderGeometry3D({ radiusTop: 2.15, radiusBottom: 2.42, height: 0.28, radialSegments: 36 });
  const padRingGeo = createTorusGeometry3D({ radius: 2.16, tube: 0.045, radialSegments: 12, tubularSegments: 40 });
  const padMat = createSurfaceMaterial3D({
    surface: 'metal',
    color: 0x243248,
    scale: 3.2,
    bump: 0.6,
    strength: 0.45,
    metallic: 0.76,
    roughness: 0.3
  });
  const padGlowMat = createUnlitMaterial3D({ color: 0x38bdf8, toneMapped: false });
  const amberStripMat = createUnlitMaterial3D({ color: 0xffa726, toneMapped: false });

  for (const px of [-3.4, 0, 3.4]) {
    const pillar = hangarGroup.addChild(new Mesh3D(pillarGeo, padMat));
    pillar.setPosition(px, 2.2, -3.8);
    pillar.receiveShadow = true;
    const strip = hangarGroup.addChild(new Mesh3D(stripGeo, px === 0 ? padGlowMat : amberStripMat));
    strip.setPosition(px, 1.8, -3.45);
  }

  const padMesh = hangarGroup.addChild(new Mesh3D(padGeo, padMat));
  padMesh.setPosition(0, -0.14, 0);
  padMesh.receiveShadow = true;
  const padRing = hangarGroup.addChild(new Mesh3D(padRingGeo, padGlowMat));
  padRing.setPosition(0, 0.01, 0);
  padRing.setRotation(Math.PI / 2, 0, 0);
  const hangarSpot = hangarGroup.addChild(createPointLight3D({ color: 0xffb74d, intensity: 4.6, range: 12 }));
  hangarSpot.setPosition(2.4, 3.6, 2.8);
  const hangarBackLight = hangarGroup.addChild(createPointLight3D({ color: 0x38bdf8, intensity: 3.4, range: 10 }));
  hangarBackLight.setPosition(-1.8, 2.5, -2.6);

  let hangarActor = null;
  let hangarChassis = '';
  let hangarSpin = 0.55;
  let hangarFramesLeft = 3;

  function setHangarChassis(chassisId = 'bulldog') {
    const spec = HERO_TANKS[chassisId] ?? HERO_TANKS.bulldog;
    if (hangarChassis === spec.id && hangarActor) return;
    if (hangarActor) {
      hangarGroup.removeChild(hangarActor.root);
      hangarActor.dispose();
    }
    hangarChassis = spec.id;
    hangarActor = createTankActor3D(tankLib, {
      id: 'hangar-preview',
      team: 'ally',
      chassis: spec.id,
      color: spec.color,
      accent: spec.accent,
      glow: spec.glow,
      stars: 3,
      maxPlates: 0,
      plates: 0,
      isBoss: false
    });
    hangarGroup.addChild(hangarActor.root);
    setColor3D(padGlowMat.color, spec.glow);
    hangarFramesLeft = 3;
  }
  setHangarChassis('bulldog');

  // Prewarm geometries and shader programs during startup so the very first cannon blast never hitches!
  await renderer.prepareGeometries?.([
    tankLib.standardHullGeo,
    tankLib.heavyHullGeo,
    tankLib.standardTurretGeo,
    tankLib.bossHullGeo
  ]);
  if (hangarActor && renderer.preparePrograms) {
    const hullChild = hangarActor.suspension.children[0];
    if (hullChild?.material) {
      await renderer.preparePrograms(
        [
          { mesh: hullChild, material: hullChild.material, fog: true, receiveShadows: true },
          { mesh: arena.floor, material: arena.floor.material, fog: true, receiveShadows: true }
        ],
        { includeAutoInstancing: true }
      );
    }
  }

  // Active combat tank 3D actors keyed by tank.id
  const tankActors = new Map();
  const trackAcc = new Map();
  let mode = 'hangar'; // 'hangar' | 'battle'
  let camX = 0;
  let camZ = 4.5;
  let camHeight = 22.5;
  let shakeAmount = 0;
  let shakePhase = 0;
  let reduced = reducedMotion;

  function clearTankActors() {
    for (const actor of tankActors.values()) {
      scene.removeChild(actor.root);
      actor.dispose();
    }
    tankActors.clear();
    trackAcc.clear();
  }

  function applyBiomeLighting(theme = BIOMES.refinery) {
    scene.background = linearColor3D(theme.skyColor);
    scene.fog = { kind: 'linear', near: 28, far: 64, color: linearColor3D(theme.fogColor) };
    setColor3D(sunLight.color, theme.sunColor);
    sunLight.intensity = theme.sunIntensity;
    setColor3D(hemiLight.color, theme.ambientSky);
    setColor3D(hemiLight.groundColor, theme.ambientGround);
  }

  return {
    renderer,
    scene,
    camera,
    postFx,
    arena,
    vfx,
    software,
    backendName: useWebGPU ? 'webgpu' : 'webgl2',
    setReducedMotion(on) {
      reduced = Boolean(on);
    },
    setQuality(tier) {
      const resolved = tier === 'auto' ? (software ? 'low' : 'high') : tier;
      postFx.applyQuality(resolved, software);
      hangarFramesLeft = 3;
    },
    enterHangar(chassisId = 'bulldog') {
      mode = 'hangar';
      hangarFramesLeft = 3;
      arena.root.visible = false;
      vfx.root.visible = false;
      vfx.clear();
      clearTankActors();
      hangarGroup.visible = true;
      setHangarChassis(chassisId);
      scene.background = linearColor3D(0x09111f);
      scene.fog = { kind: 'linear', near: 12, far: 36, color: linearColor3D(0x09111f) };
    },
    enterBattle(world) {
      mode = 'battle';
      hangarGroup.visible = false;
      arena.root.visible = true;
      vfx.root.visible = true;
      vfx.clear();
      clearTankActors();
      applyBiomeLighting(world.biomeTheme);
      arena.loadStage(world);
      camX = (world.hero?.x ?? 0) * 0.42;
      camZ = (world.hero?.z ?? 0) * 0.36;
      camHeight = 23.5;
      shakeAmount = 0;
    },
    /** Unproject CSS client coordinates onto the y = 0.45 battle plane so mouse aiming is razor-accurate! */
    screenToBattlePlane(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = 1 - ((clientY - rect.top) / rect.height) * 2;
      if (!mat4Invert(INV_VP, camera.viewProjectionMatrix)) return null;

      const unproj = (zNdc) => {
        const x = INV_VP[0] * ndcX + INV_VP[4] * ndcY + INV_VP[8] * zNdc + INV_VP[12];
        const y = INV_VP[1] * ndcX + INV_VP[5] * ndcY + INV_VP[9] * zNdc + INV_VP[13];
        const z = INV_VP[2] * ndcX + INV_VP[6] * ndcY + INV_VP[10] * zNdc + INV_VP[14];
        const w = INV_VP[3] * ndcX + INV_VP[7] * ndcY + INV_VP[11] * zNdc + INV_VP[15] || 1;
        return [x / w, y / w, z / w];
      };
      const nearPt = unproj(-1);
      const farPt = unproj(1);
      const dy = farPt[1] - nearPt[1];
      if (Math.abs(dy) < 1e-6) return null;
      const t = (0.45 - nearPt[1]) / dy;
      if (t < 0) return null;
      return {
        x: nearPt[0] + (farPt[0] - nearPt[0]) * t,
        z: nearPt[2] + (farPt[2] - nearPt[2]) * t
      };
    },
    renderFrame(dt, world, { freezeTurntable = false } = {}) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const scale = dynamicRes ? dynamicRes.update(dt) : 1;
      const resized = renderer.resizeToDisplaySize(dpr * scale);
      if (resized) hangarFramesLeft = Math.max(hangarFramesLeft, 2);
      // On CPU software rendering (SwiftShader), retain the rendered 3D hangar image while static so menu p95 stays < 5ms!
      if (mode === 'hangar' && (software || reduced || freezeTurntable)) {
        if (hangarFramesLeft <= 0) return;
        hangarFramesLeft--;
      }
      const { width, height } = renderer.renderSize ?? canvas;
      const aspect = Math.max(0.4, width / Math.max(1, height));

      if (mode === 'hangar') {
        camera.fov = fitVerticalFov(30, aspect, 1.35);
        camera.aspect = aspect;
        // Position showroom tank cleanly on the right-center stage so left/center UI cards stay crystal legible
        hangarGroup.setPosition(aspect >= 1 ? 1.35 : 0, -0.35, 0);
        if (!reduced && !freezeTurntable) hangarSpin += dt * 0.55;
        else hangarSpin = 0.62;
        if (hangarActor) {
          hangarActor.sync(
            {
              alive: true,
              x: 0,
              z: 0,
              hullAngle: hangarSpin,
              turretAngle: hangarSpin + 0.32,
              pitch: 0,
              roll: 0,
              barrelRecoil: 0,
              hitFlash: 0,
              overclockTimer: 0,
              empTimer: 0,
              concealed: false,
              plates: 0,
              accent: (HERO_TANKS[hangarChassis] ?? HERO_TANKS.bulldog).accent,
              stars: 3,
              shieldTimer: 0,
              isBoss: false
            },
            hangarSpin
          );
        }
        camera.setPosition(0, 2.35, 6.2);
        camera.lookAt(aspect >= 1 ? 0.45 : 0, 0.32, 0);
        postFx.update(dt, camera, width, height, { reducedMotion: true, chronoActive: false });
      } else if (world) {
        camera.fov = fitVerticalFov(38, aspect, 1.45);
        camera.aspect = aspect;

        // Consume deterministic simulation events into VFX, Scorch Decals, Post-Process Shockwaves & Camera Shake!
        for (const ev of world.events) {
          vfx.consumeEvent(ev, arena, postFx);
          if (!reduced) {
            if (ev.kind === 'bossDestroy' || ev.kind === 'shockwave') shakeAmount = Math.max(shakeAmount, 0.55);
            else if (ev.kind === 'tankDestroy' || ev.kind === 'barrelExplode' || ev.kind === 'explosion') shakeAmount = Math.max(shakeAmount, 0.32);
            else if (ev.kind === 'fire' && ev.team === 'ally') shakeAmount = Math.max(shakeAmount, 0.09);
          }
        }

        // Sync tank 3D actors & tread marks
        const presentIds = new Set();
        for (const t of world.tanks) {
          presentIds.add(t.id);
          let actor = tankActors.get(t.id);
          if (!actor) {
            actor = createTankActor3D(tankLib, t);
            scene.addChild(actor.root);
            tankActors.set(t.id, actor);
          }
          actor.sync(t, world.time);

          if (t.alive && t.speed > 0.8) {
            const prevTrack = trackAcc.get(t.id) ?? 0;
            if (t.trackPhase - prevTrack >= 1.15) {
              trackAcc.set(t.id, t.trackPhase);
              const perpX = -Math.sin(t.hullAngle) * (t.radius * 0.68);
              const perpZ = Math.cos(t.hullAngle) * (t.radius * 0.68);
              arena.addTrackMark(t.x + perpX, t.z + perpZ, t.hullAngle);
              arena.addTrackMark(t.x - perpX, t.z - perpZ, t.hullAngle);
            }
          }
        }
        for (const [id, actor] of tankActors) {
          if (!presentIds.has(id)) {
            scene.removeChild(actor.root);
            actor.dispose();
            tankActors.delete(id);
          }
        }

        arena.sync(world, world.time, { showLaser: !world.autoBotP1 || world.mode === 'trial' });
        vfx.update(world, dt);

        // Dynamic Tactical Elevated Camera: frames P1 & P2 smoothly while keeping the arena legible
        const p1 = world.hero;
        const p2 = world.player2?.alive ? world.player2 : null;
        const focusX = p2 ? (p1.x + p2.x) * 0.5 : (p1?.x ?? 0) * 0.42;
        const focusZ = p2 ? (p1.z + p2.z) * 0.5 : (p1?.z ?? 0) * 0.36;
        const spread = p2 ? Math.hypot(p1.x - p2.x, p1.z - p2.z) : 0;
        const targetHeight = Math.min(31, 23.5 + spread * 0.28);

        camX += (focusX - camX) * Math.min(1, dt * 5.5);
        camZ += (focusZ - camZ) * Math.min(1, dt * 5.5);
        camHeight += (targetHeight - camHeight) * Math.min(1, dt * 4.0);

        shakeAmount = Math.max(0, shakeAmount - dt * 1.9);
        shakePhase += dt * 46;
        const sx = reduced ? 0 : Math.sin(shakePhase * 1.3) * shakeAmount;
        const sz = reduced ? 0 : Math.cos(shakePhase * 1.7) * shakeAmount;

        camera.setPosition(camX + sx, camHeight, camZ + 14.8 + sz);
        camera.lookAt(camX * 0.85 + sx * 0.4, 0, camZ * 0.82 - 0.6 + sz * 0.4);

        postFx.update(dt, camera, width, height, {
          reducedMotion: reduced,
          chronoActive: world.chronoTimer > 0
        });
      }

      renderer.render(scene, camera);
    },
    dispose() {
      clearTankActors();
      if (hangarActor) hangarActor.dispose();
      bayFloorGeo.dispose();
      bayFloorMat.dispose();
      pillarGeo.dispose();
      stripGeo.dispose();
      amberStripMat.dispose();
      padGeo.dispose();
      padRingGeo.dispose();
      padMat.dispose();
      padGlowMat.dispose();
      arena.dispose();
      vfx.dispose();
      tankLib.dispose();
      renderer.dispose();
    }
  };
}
