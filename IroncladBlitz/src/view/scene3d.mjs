// World3D 主场景控制器：同时管理「3D 机库旋转展示台（主界面/选车）」与「3D 俯仰战术动态镜头战场」，
// 支持 WebGL2 与 ?backend=webgpu 双后端、着色器预热（preparePrograms / prepareGeometries）、自适应动态分辨率与鼠标屏幕射线瞄准反解。
// Unified World3D orchestrator: Hangar 3D turntable showcase, dynamic multi-target combat camera, shader prewarming, and ray-plane mouse aiming.

import {
  Scene3D,
  Mesh3D,
  InstancedMesh3D,
  createDirectionalLight3D,
  createHemisphereLight3D,
  createPerspectiveCamera3D,
  linearColor3D,
  mat4Invert,
  setColor3D
} from '@egret/engine/world3d';
import { HERO_TANKS } from '../sim/catalog.mjs';
import { BIOMES } from '../sim/stages.mjs';
import { serviceBay } from './hangar.mjs';
import { createArena3D, createCanalTile } from './arena3d.mjs';
import { createBattlePostFx } from './post-fx.mjs';
import { createCombatVfx3D } from './shatter-vfx.mjs';
import { createTankActor3D, createTankGeometryLibrary } from './tank-models.mjs';

const INV_VP = new Float32Array(16);

function fitVerticalFov(baseFovDeg, aspect, minAspect) {
  if (aspect >= minAspect) return baseFovDeg;
  const halfRad = (baseFovDeg * Math.PI) / 360;
  return Math.min(130, (2 * Math.atan(Math.tan(halfRad) * (minAspect / Math.max(0.25, aspect))) * 180) / Math.PI);
}

export async function createBattleScene3D(canvas, {
  backendName = 'webgl2', quality = 'auto', reducedMotion = false, compat = false, onProgress
} = {}) {
  const useWebGPU = backendName === 'webgpu' && typeof navigator !== 'undefined' && 'gpu' in navigator;
  const backend = await (useWebGPU ? import('@egret/engine/webgpu/world3d') : import('@egret/engine/webgl2/world3d'));

  const renderer = useWebGPU
    ? await backend.createWebGPURenderer3D({ canvas, antialias: true, toneMapping: 'aces', shadows: true })
    : backend.createWebGL2Renderer3D({ canvas, antialias: !compat, toneMapping: 'aces', shadows: !compat });
  onProgress?.(0.2);

  const touchLayout = new URLSearchParams(location.search).has('touch') || matchMedia('(pointer: coarse)').matches;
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
  const bay = serviceBay(scene);
  const hangarGroup = bay.root;
  let hangarActor = null;
  let hangarChassis = '';
  let hangarSpin = 1.034;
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
    hangarFramesLeft = 3;
  }
  setHangarChassis('bulldog');

  // A tank crossing grass switches both the ordinary body and the instanced
  // track shoes to blended armor. Prepare both before the first encounter.
  const chassis = hangarActor.suspension.children.filter(node => node.geometry);
  // A driver may never report parallel shader completion. In recovery, draw
  // on demand without starting a background batch that could outlive startup.
  if (!compat && renderer.prepareGeometries) {
    onProgress?.(0.4);
    await renderer.prepareGeometries(chassis.map(node => node.geometry));
  }
  if (!compat && (renderer.preparePrograms || renderer.preparePipelines)) {
    onProgress?.(0.6);
    const armor = chassis[0].material;
    const hidden = armor.clone();
    hidden.alphaMode = 'blend';
    const programs = [];
    const include = (mesh, material = mesh.material) => {
      programs.push({ mesh, material, fog: true, receiveShadows: true });
      if (mesh.castShadow) programs.push({ mesh, material, pass: 'shadow' });
    };
    for (const part of chassis) {
      include(part);
      if (part.material === armor) include(part, hidden);
    }
    // The bay and stage have different combinations of instancing, maps and
    // vertex colors. Batch them in the same compiler pass as the chassis.
    for (const node of [hangarGroup, arena.root]) node.traverse(mesh => {
      if (mesh.geometry && mesh.material?.shading === 'standard') include(mesh);
    });
    // The preview tank has no reactive plates. The first heavy enemy and
    // first ricochet still need the plain metal and GPU billboard programs.
    const plate = new Mesh3D(tankLib.plateGeo, hangarActor.accentMat);
    plate.castShadow = true;
    include(plate);
    for (const pool of [vfx.brickMesh, vfx.metalMesh, vfx.emberMesh, vfx.sparkEmitter]) include(pool);
    try {
      if (renderer.preparePrograms) {
        // Water first appears several stages into the campaign. It needs both
        // the captured scene color and scene depth when lighting the surface.
        const canal = createCanalTile('foundry');
        try {
          // The first frame uses per-team badge colors, a translucent shield
          // and laser, followed by an unlit shell trail without scene fog.
          include(arena.badges);
          include(hangarActor.shieldMesh);
          programs.push({ mesh: hangarActor.shieldMesh, material: hangarActor.shieldMat, pass: 'depth-prepass' });
          programs.push({ mesh: vfx.tracer, material: vfx.tracer.material });
          programs.push({ mesh: arena.floor, material: arena.floor.material, pass: 'depth-prepass' });
          programs.push({ mesh: canal, material: canal.material, fog: true, receiveShadows: true,
            transmission: true, softDepth: true });
          await renderer.preparePrograms(programs, { includeAutoInstancing: true });
        } finally {
          canal.dispose();
        }
      } else {
        // WebGPU derives pipeline layouts from visible meshes. Before the first
        // draw, expose one pooled effect of each kind and both cloaked layouts.
        const samples = [plate];
        for (const part of chassis) {
          if (part.material !== armor) continue;
          const sample = part.isInstanced
            ? new InstancedMesh3D(part.geometry, hidden, 1)
            : new Mesh3D(part.geometry, hidden);
          sample.castShadow = part.castShadow;
          sample.receiveShadow = part.receiveShadow;
          samples.push(sample);
        }
        for (const sample of samples) scene.addChild(sample);
        const effects = [vfx.sparkEmitter, vfx.tracer];
        const visibility = effects.map(node => node.visible);
        try {
          for (const node of effects) node.visible = true;
          await renderer.preparePipelines(scene, camera);
        } finally {
          effects.forEach((node, i) => { node.visible = visibility[i]; });
          for (const sample of samples) scene.removeChild(sample);
        }
      }
    } finally {
      hidden.dispose();
    }
  }

  // Active combat tank 3D actors keyed by tank.id
  const tankActors = new Map();
  const trackAcc = new Map();
  let mode = 'hangar'; // 'hangar' | 'battle'
  let camX = 0;
  let camZ = 4.5;
  let camHeight = 22.5;
  let scale = 1;
  let shakeAmount = 0;
  let effectsTick = -1;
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
    setColor3D(sunLight.color, theme.id==='foundry'?0xd3e8ff:theme.sunColor);
    sunLight.intensity = theme.sunIntensity*0.72;
    sunLight.shadow.extent = 22;
    sunLight.shadow.normalBias = 0.03;
    setColor3D(rimLight.color,0x92c6e5);
    rimLight.intensity=0.35;
    setColor3D(hemiLight.color, theme.id==='refinery' ? 0xb1c8d9 : 0x8fb8d6);
    setColor3D(hemiLight.groundColor, theme.id==='refinery'?0x8d7561:0x5d5155);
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
      scene.background = linearColor3D(0x1c2d3a);
      scene.fog = { kind: 'linear', near: 7.6, far: 18, color: linearColor3D(0x24313b) };
      setColor3D(sunLight.color,0xffedd0);
      sunLight.intensity=1.27;
      sunLight.shadow.extent=3;
      sunLight.shadow.normalBias=0.009;
      setColor3D(hemiLight.color,0xb9cedd);
      setColor3D(hemiLight.groundColor,0x87746a);
      setColor3D(rimLight.color,0x92c6e5);
      rimLight.intensity=1.07;
    },
    enterBattle(world) {
      mode = 'battle';
      effectsTick = -1;
      hangarGroup.visible = false;
      arena.root.visible = true;
      vfx.root.visible = true;
      vfx.clear();
      clearTankActors();
      applyBiomeLighting(world.biomeTheme);
      arena.loadStage(world);
      camX = (world.hero?.x ?? 0) * 0.42;
      camZ = world.isBossStage ? 1.02 : (world.hero?.z ?? 0) * 0.31;
      camHeight = world.isBossStage ? 27.6 : 25.3;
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
    renderFrame(dt, world, { freezeTurntable = false, paused = false } = {}) {
      const dpr = Math.min(compat ? 1 : 2, window.devicePixelRatio || 1);
      if (!paused) scale = dynamicRes ? dynamicRes.update(dt) : 1;
      const resized = renderer.resizeToDisplaySize(dpr * scale);
      // Keep the last 3D image under the pause overlay. A rotation still
      // needs a fresh projection, with zero time passed for particles.
      if (paused && mode === 'battle') {
        if (!resized && effectsTick === world?.tick) return;
        dt = 0;
      }
      if (resized) hangarFramesLeft = Math.max(hangarFramesLeft, 2);
      // On CPU software rendering (SwiftShader), retain the rendered 3D hangar image while static so menu p95 stays < 5ms!
      if (mode === 'hangar' && (software || reduced || freezeTurntable)) {
        if (hangarFramesLeft <= 0) return;
        hangarFramesLeft--;
      }
      const { width, height } = renderer.renderSize ?? canvas;
      const aspect = Math.max(0.4, width / Math.max(1, height));

      if (mode === 'hangar') {
        const landscape = aspect >= 1;
        const span = landscape ? Math.max(3.06,5.79/aspect) : Math.max(7.28,3.76/aspect);
        camera.fov = Math.atan(span/13.6)*360/Math.PI;
        camera.aspect = aspect;
        const offsetX = landscape ? -span*aspect*0.174 : 0;
        const offsetY = landscape ? -0.087 : -span*0.209;
        if (!reduced && !freezeTurntable && !software) hangarSpin += dt*0.213;
        else hangarSpin = 1.034;
        if (hangarActor) {
          hangarActor.sync(
            {
              alive: true,
              x: 0,
              z: 0,
              hullAngle: hangarSpin,
              turretAngle: hangarSpin - 0.177,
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
        camera.setPosition(offsetX, (landscape ? 2.764 : 3.56)+offsetY, landscape ? 6.424 : 6.08);
        camera.lookAt(offsetX, 0.526+offsetY, 0);
        postFx.update(dt, camera, width, height, { reducedMotion: true, chronoActive: false });
      } else if (world) {
        const wideTouch = touchLayout && aspect >= 1;
        camera.fov = fitVerticalFov(world.isBossStage ? 47.4 : wideTouch ? 46.5 : 43.5, aspect, 1.405);
        camera.aspect = aspect;

        // The arena keeps rendering behind pause and results. Consume a tick only once.
        if (world.tick !== effectsTick) {
          effectsTick = world.tick;
          for (const ev of world.events) {
            vfx.consumeEvent(ev, arena, postFx);
            if (!reduced) {
              if (ev.kind === 'bossDestroy' || ev.kind === 'shockwave') shakeAmount = Math.max(shakeAmount, 0.55);
              else if (ev.kind === 'tankDestroy' || ev.kind === 'barrelExplode' || ev.kind === 'explosion') shakeAmount = Math.max(shakeAmount, 0.32);
              else if (ev.kind === 'fire' && ev.team === 'ally') shakeAmount = Math.max(shakeAmount, 0.09);
            }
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
          actor.sync(t, world.time, reduced);

          if (t.alive && t.speed > 0.8) {
            const prevTrack = trackAcc.get(t.id) ?? 0;
            if (t.trackPhase - prevTrack >= 0.52) {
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
        const focusZ = p2 ? (p1.z + p2.z) * 0.146 : (p1?.z ?? 0) * (world.isBossStage ? 0.10 : 0.31);
        const spread = p2 ? Math.hypot(p1.x - p2.x, p1.z - p2.z) : 0;
        const targetHeight = Math.min(34, (world.isBossStage ? 27.6 : wideTouch ? 26.5 : 25.3) + spread * 0.25);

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
      bay.dispose();
      arena.dispose();
      vfx.dispose();
      tankLib.dispose();
      renderer.dispose();
    }
  };
}
