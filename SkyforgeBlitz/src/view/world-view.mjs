// 2.5D World3D 战场总导演（World View & Action Camera）：
// 负责管理动态追踪相机（瞄准全景构图 / 炮弹飞行实时跟拍 / 双指缩放与拖拽侦察 / 震屏 / 高抛绝杀慢动作特写）、
// 主太阳阴影与熔岩底部补光、着色程序预热（preparePrograms & prepareGeometries）以及模拟事件到 3D 特效/音效的分发。

import {
  Scene3D,
  createAmbientLight3D,
  createDirectionalLight3D,
  createHemisphereLight3D,
  createPerspectiveCamera3D,
  createWater3D,
  linearColor3D,
  projectToViewport3D,
  setColor3D
} from '@egret/engine/world3d';
import { createPodium3D } from './podium3d.mjs';
import { getActiveActor, getAimPreviewPoints } from '../sim/match.mjs';
import { createArenaPropsView3D, createHeroActor3D, createMechaDrakeBoss3D } from './heroes3d.mjs';
import { installSkyforgePostFx } from './post-fx.mjs';
import { createArenaScenery3D } from './scenery3d.mjs';
import { createTerrainView3D } from './terrain-mesh3d.mjs';
import { createBattleVfx3D } from './vfx-particles.mjs';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function createSkyforgeWorld3D({ renderer, backend, canvas }) {
  const scene = new Scene3D();
  const camera = createPerspectiveCamera3D({ fov: 35, near: 0.4, far: 220 });
  camera.setPosition(0, 4.2, 42);
  camera.lookAt(0, 2.2, 0);
  scene.addChild(camera);
  camera.updateViewMatrices();

  const ambientLight = createAmbientLight3D({
    color: 0xd8e8ff,
    intensity: 0.42
  });
  scene.addChild(ambientLight);

  const hemiLight = createHemisphereLight3D({
    color: 0x90c6ff,
    groundColor: 0x5c4636,
    intensity: 1.08
  });
  scene.addChild(hemiLight);

  const sunLight = createDirectionalLight3D({
    color: 0xfff1d2,
    intensity: 2.65,
    castShadow: true
  });
  sunLight.shadow.extent = 28;
  sunLight.shadow.mapSize = 1024;
  sunLight.shadow.far = 90;
  sunLight.setPosition(16, 26, 24);
  scene.addChild(sunLight);
  sunLight.lookAt(0, 1, 0);

  const postFx = installSkyforgePostFx(renderer, backend.createCustomPost3D);

  let mounted = null;
  let titleFrames = 0;

  function colorProgram(mesh) {
    return {
      mesh,
      material: mesh.material,
      receiveShadows: renderer.shadowsEnabled && mesh.receiveShadow,
      softDepth: mesh.material.softness > 0,
      transmission: mesh.material.transmission > 0
    };
  }

  // Let the title render first. Prepare one empty chunk and the effects off-scene
  // without building terrain, touching dirty flags or waiting for the driver.
  async function warmBattlePrograms(match) {
    const terrain = createTerrainView3D(match.terrain, match.theme, { prepareOnly: true });
    const vfx = createBattleVfx3D(new Scene3D());
    // A single quad carries the same refraction and depth shader as the storm sea.
    const water = createWater3D({ segments: 1 });
    try {
      const meshes = [terrain.chunkMeshes[0], water, ...vfx.root.children];
      const requests = meshes.filter(mesh => mesh.geometry && mesh.material).map(colorProgram);
      await renderer.preparePrograms(requests);
    } finally {
      terrain.dispose();
      vfx.dispose();
      water.dispose();
    }
  }

  let timeSeconds = 0;
  let userZoom = 1.0; // < 1 拉近特写，> 1 拉远纵览全图
  let panOffsetX = 0;
  let panOffsetY = 0;
  let camX = 0;
  let camY = 3.2;
  let camZ = 42;
  let lookX = 0;
  let lookY = 2.0;
  let shakeAmp = 0;
  let slowMoTimer = 0;
  let tracking = 0;
  let impactTime = 0;
  let impactX = 0, impactY = 0;

  function clearMounted() {
    if (!mounted) return;
    if (mounted.showcase) {
      mounted.scenery.dispose();
      mounted.podium.dispose();
      mounted.pilot.dispose();
      mounted = null;
      return;
    }
    scene.removeChild(mounted.scenery.root);
    scene.removeChild(mounted.terrainView.root);
    scene.removeChild(mounted.propsView.root);
    scene.removeChild(mounted.vfx.root);
    for (const h of mounted.heroViews.values()) {
      scene.removeChild(h.root);
      h.dispose();
    }
    if (mounted.bossView) {
      scene.removeChild(mounted.bossView.root);
      mounted.bossView.dispose();
    }
    mounted.scenery.dispose();
    mounted.terrainView.dispose();
    mounted.propsView.dispose();
    mounted.vfx.dispose();
    mounted = null;
  }

  function mountMatch(match, { showcase = false } = {}) {
    clearMounted();
    const { theme } = match;
    const isVolcano = theme.biome === 'volcano' || theme.biome === 'boss_volcano';

    scene.background = linearColor3D(theme.skyTop);
    setColor3D(ambientLight.color, isVolcano ? 0xe5d9ff : 0xd8ebff);
    ambientLight.intensity = isVolcano ? 0.58 : 0.22;
    setColor3D(hemiLight.color, theme.ambientSky);
    setColor3D(hemiLight.groundColor, theme.ambientGround);
    hemiLight.intensity = isVolcano ? 0.73 : 0.71;
    setColor3D(sunLight.color, isVolcano ? 0xffc986 : theme.sunColor);
    sunLight.intensity = isVolcano ? 1.61 : 1.82;
    sunLight.setPosition(isVolcano ? -14 : -18, 29, 27);
    sunLight.lookAt(0, 1, 0);
    sunLight.shadow.extent = showcase ? 5 : 28;

    const scenery = createArenaScenery3D(scene, theme, showcase);
    if (showcase) {
      const actor = match.actors.find(a=>a.heroId==='buck') ?? match.actors[0];
      const podium = createPodium3D();
      const pilot = createHeroActor3D(actor, true);
      scene.addChild(podium.root);
      scene.addChild(pilot.root);
      pilot.sync(actor,0,0,false);
      mounted = { showcase, actor, scenery, podium, pilot };
      return;
    }
    const terrainView = createTerrainView3D(match.terrain, theme);
    scene.addChild(terrainView.root);

    const propsView = createArenaPropsView3D(match.props);
    scene.addChild(propsView.root);

    const heroViews = new Map();
    for (const actor of match.actors) {
      const hv = createHeroActor3D(actor);
      scene.addChild(hv.root);
      hv.sync(actor, 0.016, 0, actor.id === match.activeUnitId);
      heroViews.set(actor.id, hv);
    }

    let bossView = null;
    if (match.boss) {
      bossView = createMechaDrakeBoss3D(match.boss);
      scene.addChild(bossView.root);
      bossView.sync(match.boss, 0);
    }

    const vfx = createBattleVfx3D(scene);

    userZoom = 1.0;
    panOffsetX = 0;
    panOffsetY = 0;
    camX = 0;
    camY = 3.4;
    camZ = 43;
    lookX = 0;
    lookY = 2.0;

    // Warm static geometry and shader variants before the first shot.
    const geometries = [];
    const requests = [];
    const visit = (node) => {
      if (node.geometry && node.material) {
        geometries.push(node.geometry);
        requests.push(colorProgram(node));
      }
      for (const child of node.children ?? []) visit(child);
    };
    visit(scene);
    if (geometries.length) {
      void renderer.prepareGeometries?.(geometries)?.catch?.(() => {});
    }
    if (requests.length) {
      void renderer.preparePrograms?.(requests)?.catch?.(() => {});
    }

    tracking = impactTime = 0;
    mounted = { match, scenery, terrainView, propsView, heroViews, bossView, vfx, aim: [] };
  }

  // The terrain, units and props can change even when the controls do not.
  // Reuse the signature array, and always resample the dragon's moving parts.
  function aimChanged(match, preview) {
    const prev = mounted.aim;
    let index = 0, changed = !!match.boss;
    function sample(value) {
      if (prev[index] !== value) changed = true;
      prev[index++] = value;
    }
    sample(match.terrain.version);
    sample(match.wind);
    sample(match.activeUnitId);
    sample(preview.angleDeg);
    sample(preview.power);
    sample(preview.facing);
    sample(preview.element);
    sample(getActiveActor(match)?.activeMods.includes('blink'));
    for (const list of [match.actors, match.props]) {
      sample(list.length);
      for (const item of list) {
        sample(item.alive);
        sample(item.x);
        sample(item.y);
        sample(item.radius);
      }
    }
    return changed;
  }

  function consumeMatchEvents(match, sound, reducedMotion, onUiToast) {
    if (!mounted) return;
    while (match.events.length) {
      const ev = match.events.shift();
      if (ev.kind === 'shot_fired') {
        const hv = mounted.heroViews.get(ev.actorId);
        hv?.kickRecoil(ev.isPow ? 0.56 : 0.38, reducedMotion);
        sound?.play(ev.isBlink ? 'blink_launch' : ev.isPow ? 'pow_launch' : 'cannon_fire', { pan: clamp(ev.x / 22, -0.85, 0.85) });
      } else if (ev.kind === 'cluster_split') {
        mounted.vfx.spawnExplosion3D({ x: ev.x, y: ev.y, radius: 1.8, element: 'fire', isPow: true, reducedMotion });
        sound?.play('cluster_split', { pan: clamp(ev.x / 22, -0.85, 0.85) });
      } else if (ev.kind === 'orbital_lance') {
        mounted.vfx.spawnOrbitalLance3D(ev.x, ev.y);
        sound?.play('orbital_lance', { pan: clamp(ev.x / 22, -0.85, 0.85) });
      } else if (ev.kind === 'singularity_pull') {
        mounted.vfx.spawnSingularityVortex3D(ev.x, ev.y);
        postFx.triggerSingularity(ev.x, ev.y);
        sound?.play('singularity', { pan: clamp(ev.x / 22, -0.85, 0.85) });
      } else if (ev.kind === 'explosion') {
        if (!reducedMotion && !impactTime) {
          impactTime = 0.32;
          impactX = ev.x;
          impactY = ev.y;
        }
        mounted.vfx.spawnExplosion3D({
          x: ev.x,
          y: ev.y,
          radius: ev.radius,
          element: ev.element,
          isPow: ev.isPow,
          reducedMotion
        });
        postFx.triggerShockwave(ev.x, ev.y, ev.shockwaveStrength);
        if (!reducedMotion) {
          shakeAmp = Math.max(shakeAmp, ev.isPow ? 0.92 : clamp(ev.radius * 0.16, 0.22, 0.58));
        }
        sound?.play(ev.element === 'cryo' ? 'cryo_blast' : ev.isPow ? 'mega_explosion' : 'explosion', {
          pan: clamp(ev.x / 22, -0.85, 0.85)
        });
      } else if (ev.kind === 'blink_landed') {
        mounted.vfx.spawnExplosion3D({ x: ev.toX, y: ev.toY + 0.6, radius: 1.5, element: 'blink', isPow: false, reducedMotion });
        sound?.play('blink_arrive', { pan: clamp(ev.toX / 22, -0.85, 0.85) });
      } else if (ev.kind === 'damage') {
        onUiToast?.({ kind: 'floating_damage', ...ev });
        if (ev.killed && !reducedMotion) {
          slowMoTimer = 0.42;
          postFx.triggerKillCam();
        }
      } else if (ev.kind === 'pitfall_ko') {
        mounted.vfx.spawnExplosion3D({ x: ev.x, y: ev.y + 0.6, radius: 2.6, element: 'fire', isPow: true, reducedMotion });
        onUiToast?.({ kind: 'pitfall_ko', ...ev });
        sound?.play('pitfall_ko', { pan: clamp(ev.x / 22, -0.85, 0.85) });
        if (!reducedMotion) {
          slowMoTimer = 0.48;
          postFx.triggerKillCam();
        }
      } else if (ev.kind === 'boss_part_shattered') {
        onUiToast?.({ kind: 'boss_part_shattered', ...ev });
        sound?.play('mega_explosion', { pan: 0.6 });
      } else if (ev.kind === 'boss_staggered') {
        onUiToast?.({ kind: 'boss_staggered', ...ev });
      } else if (ev.kind === 'boss_telegraph') {
        onUiToast?.({ kind: 'boss_telegraph', ...ev });
      } else if (ev.kind === 'target_hit') {
        mounted.vfx.spawnExplosion3D({ x: ev.x, y: ev.y, radius: 1.7, element: 'plasma', isPow: false, reducedMotion });
        sound?.play('target_ding', { pan: clamp(ev.x / 22, -0.85, 0.85) });
      } else if (ev.kind === 'support_used') {
        onUiToast?.({ kind: 'support_used', ...ev });
      }
    }
  }

  function updateCamera(dt, match, reducedMotion) {
    const aspect = Math.max(0.3, canvas.clientWidth / Math.max(1,canvas.clientHeight));
    camera.aspect = aspect;
    if (mounted?.showcase) {
      const tall = aspect < 1;
      const height = tall ? Math.max(5.67,3.07/aspect) : Math.max(3.31,5.51/aspect);
      const x = tall ? -0.124 : height*aspect*0.173;
      const y = tall ? 0.99-height*0.122 : 1.017;
      mounted.pilot.root.setPosition(x,0,0);
      mounted.podium.root.setPosition(x,0,0);
      camera.setPosition(0,y+0.701,height/(2*Math.tan(35*Math.PI/360)));
      camera.lookAt(0,y,0);
      camera.updateViewMatrices();
      return;
    }
    let targetX = 0;
    let targetY = 2.2;
    let targetZ = 43.5 * userZoom;

    // In narrow views the full-field camera makes even a direct hit tiny.
    // Lead a shot into its landing, hold briefly, then restore the aiming view.
    impactTime = reducedMotion ? 0 : Math.max(0, impactTime - dt);
    const following = !reducedMotion && match && (match.projectiles.length || impactTime);
    tracking += ((following ? 1 : 0) - tracking) * (1 - Math.exp(-dt * (following ? 6 : 9)));
    if (match && match.projectiles.length > 0) {
      // 炮弹升空时电影感平滑跟拍首枚主弹头！
      const lead = match.projectiles[0];
      targetX = clamp(lead.x * 0.68, -14, 14);
      targetY = clamp(lead.y * 0.52 + 1.4, 0.5, 11.5);
      targetZ = clamp(37.5 * userZoom + Math.max(0, lead.y - 6) * 0.9, 26, 56);
    } else if (match && impactTime > 0) {
      targetX = clamp(impactX * 0.68, -14, 14);
      targetY = clamp(impactY * 0.52 + 1.4, 0.5, 11.5);
      targetZ = 38 * userZoom;
    } else if (match) {
      const active = getActiveActor(match);
      if (active) {
        // 兼顾当前射手与全场远端敌方岛屿的黄金构图
        targetX = clamp(active.x * 0.24 + panOffsetX, -12, 12);
        targetY = clamp(2.1 + active.y * 0.16 + panOffsetY, -1.5, 8.5);
      }
      targetZ = clamp(43.0 * userZoom, 25, 58);
    } else {
      // 主菜单背景巡航镜头
      targetX = Math.sin(timeSeconds * 0.24) * 5.2;
      targetY = 3.2 + Math.cos(timeSeconds * 0.19) * 0.8;
      targetZ = 40.5;
    }

    const smooth = 1 - Math.exp(-dt * 5.4);
    camX += (targetX - camX) * smooth;
    camY += (targetY + 1.4 - camY) * smooth;
    camZ += (targetZ - camZ) * smooth;
    lookX += (targetX - lookX) * smooth;
    lookY += (targetY - lookY) * smooth;

    let sx = 0;
    let sy = 0;
    if (shakeAmp > 0.005 && !reducedMotion) {
      sx = (Math.random() - 0.5) * 2 * shakeAmp;
      sy = (Math.random() - 0.5) * 2 * shakeAmp;
      shakeAmp = Math.max(0, shakeAmp - dt * 2.8);
    } else {
      shakeAmp = 0;
    }

    const follow = tracking * clamp((1.78 - aspect) * 0.9, 0, 1);
    const cameraCenter = Math.max(follow, clamp((aspect-1.61)/0.49 + (1-userZoom)*2.68,0,1));
    const dist = Math.max(camZ, Math.min(158,71*userZoom/aspect) * (1 - follow * 0.36));
    const offset = Math.max(0,dist-camZ)*0.061;
    const pan = !following && !match?.projectiles.length ? (1-cameraCenter)*panOffsetX : 0;
    camera.setPosition(camX*cameraCenter + pan + sx, camY + sy - offset, dist);
    camera.lookAt(lookX*cameraCenter + pan + sx * 0.4, lookY + sy * 0.4 - offset, 0);
    camera.updateViewMatrices();
  }

  return {
    scene,
    camera,
    mountMatch,
    clearMounted,
    adjustZoom(factor) {
      userZoom = clamp(userZoom * factor, 0.62, 1.34);
    },
    panBy(dxWorld, dyWorld) {
      panOffsetX = clamp(panOffsetX + dxWorld, -11, 11);
      panOffsetY = clamp(panOffsetY + dyWorld, -5, 6);
    },
    resetCameraFraming() {
      userZoom = 1.0;
      panOffsetX = 0;
      panOffsetY = 0;
    },
    projectWorldToCss(worldX, worldY) {
      const w = Math.max(1, canvas.clientWidth);
      const h = Math.max(1, canvas.clientHeight);
      return projectToViewport3D(camera, [worldX, worldY, 0], w, h);
    },
    consumeTimeScale(rawDt) {
      if (slowMoTimer > 0) {
        slowMoTimer = Math.max(0, slowMoTimer - rawDt);
        return rawDt * 0.34;
      }
      return rawDt;
    },
    stepAndRender({ rawDt, simDt, match, aimPreviewState, sound, reducedMotion = false, onUiToast }) {
      if (!reducedMotion || (match && match.projectiles.length > 0)) {
        timeSeconds += simDt;
      }

      if (mounted?.showcase) {
        mounted.scenery.update(simDt,timeSeconds,0,canvas.clientWidth / Math.max(1,canvas.clientHeight));
        mounted.pilot.sync(mounted.actor,simDt,timeSeconds,false);
      } else if (mounted && match) {
        consumeMatchEvents(match, sound, reducedMotion, onUiToast);
        mounted.scenery.update(simDt, timeSeconds, match.wind);
        mounted.terrainView.sync(timeSeconds, false);
        mounted.propsView.sync(match.props, timeSeconds);

        for (const actor of match.actors) {
          const hv = mounted.heroViews.get(actor.id);
          hv?.sync(actor, simDt, timeSeconds, match.phase === 'aim' && actor.id === match.activeUnitId, reducedMotion);
        }
        if (mounted.bossView && match.boss) {
          mounted.bossView.sync(match.boss, timeSeconds);
        }

        if (aimPreviewState?.visible) {
          if (aimChanged(match, aimPreviewState)) {
            const pts = getAimPreviewPoints(match, aimPreviewState);
            mounted.vfx.updateAimPreview(pts, true, aimPreviewState.element);
          }
        } else if (mounted.aim.length) {
          mounted.aim.length = 0;
          mounted.vfx.updateAimPreview([], false);
        }

        mounted.vfx.update(simDt, timeSeconds, match, reducedMotion);
      }

      updateCamera(rawDt, match, reducedMotion);
      postFx.update(
        rawDt,
        timeSeconds,
        camera,
        Math.max(1, canvas.clientWidth),
        Math.max(1, canvas.clientHeight),
        reducedMotion
      );
      renderer.render(scene, camera);
      if (mounted?.showcase && match && ++titleFrames === 12 && renderer.preparePrograms) {
        void warmBattlePrograms(match).catch(() => {});
      }
    },
    dispose() {
      clearMounted();
    }
  };
}
