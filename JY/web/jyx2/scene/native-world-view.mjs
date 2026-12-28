import { loadDreamActor } from '../actors/dream-loader.mjs';
import {
  AnimationMixer3D, Object3D, Raycaster3D, Scene3D, colorFromHex, createDirectionalLight3D,
  createHemisphereLight3D, createPerspectiveCamera3D, createSprite3D, vec3TransformMat4,
} from '@egret/engine/world3d';
import { createAtmosphere3D } from '@egret/engine/webgl2/world3d';
import { bindWorldCameraInput, createWorldCameraMotion, placeWorldCamera, projectWorldTile, worldCameraStops } from './world-camera.mjs';
import { lightProbe } from './scene-lighting.mjs';
import { createRiverSkies } from './river-skies.mjs';
import { createWorldRenderer, phoneSceneRatio } from './world3d-renderer.mjs';
import { createWorldTerrainData, worldMist } from './world-map-data.mjs';
import { createFishingFleet } from './river-ferries.mjs';
import { createRiverLife } from './river-life.mjs';
import { createRiverGarden } from './river-garden.mjs';
import { createRiverRegions } from './river-regions.mjs';
import { chunkSize } from './world-terrain-stream.mjs';
import { clearLandmarkY } from './dream-landscape.mjs';
import { createNativeWorldTerrain } from './native-world-terrain.mjs';
import { createNativeWorldScenery } from './native-world-scenery.mjs';
import { createSailMark } from './river-sail-mark.mjs';
import { createNativeWorldShip, worldHeadings } from './native-world-ship.mjs';
import { createWorldCanvasTexture } from './native-world-canvas-texture.mjs';
import { palette as uiColor, skin as uiSkin, layerBehind, displayFont } from '../ui/native/theme.mjs';

const shadowSpan = 44;
const normalize = value => { const length = Math.hypot(...value); return value.map(v => v / length); };
const cross = ([ax, ay, az], [bx, by, bz]) => [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
const sunDirection = normalize([-18, 25, -12]);
const shadowRight = normalize(cross([0, 1, 0], sunDirection));
const shadowUp = normalize(cross(sunDirection, shadowRight));
const mistColor = Array.from(colorFromHex(new Float32Array(3), worldMist.color));

function createMarker(name) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  const font = '600 26px "Microsoft JhengHei", "Noto Serif CJK TC", serif';
  context.font = font;
  const width = Math.ceil(context.measureText(name).width + 44), height = 51;
  const density = globalThis.devicePixelRatio > 2 ? 2 : 1;
  canvas.width = width * density;
  canvas.height = height * density;
  context.scale(density, density);
  context.font = font;
  context.fillStyle = '#192c24';
  context.strokeStyle = '#d9c697';
  context.lineWidth = 1.3;
  context.beginPath();
  context.roundRect(2, 2, width - 4, 39, 7);
  context.moveTo(width / 2 - 5, 41);
  context.lineTo(width / 2, 48);
  context.lineTo(width / 2 + 5, 41);
  context.closePath();
  context.fill();
  context.stroke();
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#f2e7c4';
  context.fillText(name, width / 2, 23);
  const texture = createWorldCanvasTexture(canvas);
  const sprite = createSprite3D({ map: texture, depthTest: false, depthWrite: false, fog: false, alphaMode: 'blend' });
  sprite.setScale(width * .026, height * .026, 1);
  sprite.castShadow = false;
  sprite.renderOrder = 4;
  sprite.visible = false;
  return sprite;
}

export async function createNativeWorldView(viewport, overlay, { world, places, canEnter, uiGame, language = () => 'zh', canUseCamera = () => true }) {
  const data = createWorldTerrainData(world);
  const loaded = await Promise.allSettled([
    createNativeWorldTerrain(data),
    loadDreamActor('home3d-actors/0'),
  ]);
  const [terrain, heroAsset] = loaded.map(result => result.value);
  const cleanup = [];
  function own(value) {
    if (value) cleanup.push(() => value.dispose());
    return value;
  }
  function release() {
    while (cleanup.length) {
      try { cleanup.pop()(); }
      catch (error) { console.warn('World map cleanup failed',error); }
    }
  }
  own(terrain);
  own(heroAsset);
  try {
    const failure = loaded.find(result => result.status === 'rejected');
    if (failure) throw failure.reason;
    return assembleWorld(viewport,overlay,{ world, places, canEnter, uiGame, language,
      data, terrain, heroAsset, cleanup, own, release, canUseCamera });
  } catch (error) {
    release();
    throw error;
  }
}

function assembleWorld(viewport,overlay,{ world, places, canEnter, uiGame, language,
  data, terrain, heroAsset, cleanup, own, release, canUseCamera }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'scene3d-canvas world3d-canvas native-world3d-canvas';
  canvas.dataset.engine = 'egret-world3d';
  canvas.dataset.camera = 'perspective';
  canvas.setAttribute('aria-hidden', 'true');
  const scene = new Scene3D();
  own(lightProbe(scene,[83,137,157],[227,222,185],[66,86,69],.82));
  const skies = own(createRiverSkies(scene,worldMist.color));
  scene.background = mistColor;
  const nearFog = { kind: 'linear', color: mistColor, near: worldMist.near, far: worldMist.far };
  scene.fog = nearFog;
  const overviewMist = createAtmosphere3D({ fogColor: worldMist.color, fogDensity: .004, skyFog: 0,
    fogHeight: .25, fogFalloff: .085, shaftIntensity: 0 });
  scene.addChild(createHemisphereLight3D({ color: 0xc4e2ff, groundColor: 0x928675, intensity: 1.72 / Math.PI }));
  const sun = scene.addChild(createDirectionalLight3D({ color: 0xffe9bc, intensity: 3.92 / Math.PI, castShadow: true }));
  Object.assign(sun.shadow, { extent: shadowSpan / 2, near: .5, far: 90, bias: .0004, normalBias: .018, radius: 2.22 });
  scene.addChild(createDirectionalLight3D({ color:0xfff6dc, intensity:.33 })).setPosition(10,7,19).lookAt(0,0,0);

  const hero = scene.addChild(new Object3D());
  hero.addChild(heroAsset.scene);
  const mixer = new AnimationMixer3D(heroAsset.scene);
  const actions = new Map(heroAsset.animations.map(clip => [clip.name, mixer.clipAction(clip)]));
  if (actions.has('walk')) actions.get('walk').timeScale = 1.36;
  let activeAction;
  const landmarks = places.flatMap(place => {
    const point = place.worldEntrances.find(([x, y]) => (x || y) && x >= 0 && x < data.width && y >= 0 && y < data.height);
    if (!point) return [];
    const [x, y] = point;
    const anchor = [x, data.heightAt(x, y) + ([1, 61, 70].includes(place.id) ? 4.35 : 3.45), y];
    return [{ place, x, y, sprite: undefined, anchor, hit: {} }];
  });
  const scenery = own(createNativeWorldScenery(world, data));
  const sail = own(createSailMark());
  const vessel = own(createNativeWorldShip({ sail }));
  scene.addChild(vessel.ship);
  scene.addChild(vessel.wake);
  canvas.dataset.shipModel = 'river-junk';
  const camera = createPerspectiveCamera3D({ fov: 39, aspect: 16 / 9, near: .15, far: 180 });
  const ray = new Raycaster3D();
  const projected = new Float32Array(3), cameraSpace = new Float32Array(3);
  const regions = own(createRiverRegions(scene,terrain,scenery));
  const {chunks} = regions;
  const garden = own(createRiverGarden(scene,data,world));
  const life = own(createRiverLife(scene,data,world));
  const fleet = own(createFishingFleet(scene,data,world));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const haze = new Float32Array([0, 0, 1 / chunkSize, 0, ...mistColor]);
  const motion = createWorldCameraMotion();
  let overview, cameraInput, focusLayer;
  function updateCameraFocus() {
    // A modal may restore focus to a map action. Keep its keyboard and
    // gamepad focus ring separate from the touch artwork.
    const alpha = uiGame.device === 'keyboard' || uiGame.device === 'gamepad' ? 1 : 0;
    if (focusLayer.alpha !== alpha) {
      focusLayer.alpha = alpha;
      uiGame.invalidate();
    }
  }
  function installOverview() {
    if (!uiGame) return;
    const en = language() === 'en';
    const actions = [
      ['wider', en ? 'Wider view' : '拉遠鏡頭', () => motion.step(true)],
      ['standard', en ? 'Reset view' : '還原鏡頭', () => motion.setRange(1)],
      ['closer', en ? 'Closer view' : '拉近鏡頭', () => motion.step(false)]
    ];
    const panel = (children, options) => ({ type:'panel', width:'fill', height:'fill', children, ...options });
    const group = (name, children) => panel(children, { name, layout:'row', gap:0 });
    const controls = group('camera-controls', actions.map(([key, label]) =>
      panel([], { name:'camera-'+key, role:'button', label })));
    const art = group('camera-art', actions.map(([key]) => panel(key === 'standard' ? [
      { type:'text', name:'camera-caption', semantic:false, anchor:'center', width:'fill', height:26,
        text:'1×', fontFamily:displayFont, align:'center', color:uiColor.cream, size:16 }
    ] : [], { name:'camera-touch-'+key, semantic:false })));
    const root = panel([panel([controls, art], {
      anchor:'top-right', x:5, y:2, width:156, height:54
    })]);
    const limit = () => motion.target === worldCameraStops.near ? 'closer'
      : motion.target === worldCameraStops.far ? 'wider' : '';
    const caption = () => (Math.round(10 / motion.target) / 10) + '×';
    let icons, lastLimit, lastCaption;
    function paint() {
      lastLimit = limit();
      lastCaption = caption();
      icons.forEach((g,i) => {
        const alpha = lastLimit === (i ? 'closer' : 'wider') ? .42 : 1;
        g.clear().lineStyle(1.7,uiColor.gold,alpha).drawCircle(24,25,8.5)
          .moveTo(30,31).lineTo(36,37).lineStyle()
          .lineStyle(1.7,uiColor.cream,alpha).moveTo(20,25).lineTo(28,25);
        if (i) g.moveTo(24,21).lineTo(24,29);
        g.lineStyle();
      });
    }
    const changed = () => {
      if (lastLimit === limit() && lastCaption === caption()) return;
      paint();
      overview.refresh();
      uiGame.invalidate();
    };
    const bind = { 'camera-caption': { text:caption } };
    for (const [key, label, run] of actions) {
      const tap = () => { run(); changed(); };
      bind['camera-'+key] = { label:() => label, disabled:() => key === limit(), tap };
      bind['camera-touch-'+key] = { pointerOnly:true, tap };
    }
    overview = uiGame.show({ label:en ? 'World camera' : '江湖鏡頭', area:'safe', skin:uiSkin, root }, {
      built(view) {
        focusLayer = view.get('camera-controls');
        updateCameraFocus();
        const shade = layerBehind(view.get('camera-art')).graphics;
        shade.beginRadialGradientFill(160,0,212,[
          {offset:0,color:uiColor.night,alpha:.86},{offset:.62,color:uiColor.night,alpha:.59},
          {offset:1,color:uiColor.night,alpha:0}
        ],82).drawEllipse(-52,-82,424,164).endFill();
        icons = ['wider','closer'].map(key=>layerBehind(view.get('camera-touch-'+key)).graphics);
        paint();
      },
      bind
    });
    cameraInput = bindWorldCameraInput(uiGame, overlay, motion,
      () => visible && !disposed && !lost && chunks.size > 0 && canUseCamera(), changed);
  }
  let renderer, width, height, visible = true, lost = false, disposed = false;
  let lastDraw = -Infinity, lastFocus, lastHeading, lastSailing;
  // Only coast arrivals need the sail and foam programs before the first
  // step. Keep an inland arrival independent of these water-only shaders.
  function nearWater(x,y) {
    const {width,height,biomes} = data;
    for (let z=Math.max(0,Math.floor(y)-14); z<=Math.min(height-1,y+14); z++) {
      for (let a=Math.max(0,Math.floor(x)-14); a<=Math.min(width-1,x+14); a++) {
        if (biomes[(z*width+a)*4]===255) return true;
      }
    }
    return false;
  }

  // Keep the loading view responsive while the CPU builds the local
  // window and WebGL uploads only the geometry selected for this lens.
  const warming = new AbortController();
  cleanup.push(() => warming.abort());
  async function prepareFirstFrame({x,y}) {
    await regions.prepare({x,y});
    if (disposed || lost) return;
    const rect = overlay.getBoundingClientRect();
    const focus = {x, z:y, height:data.heightAt(x,y), range:motion.target};
    placeWorldCamera(camera,focus,Math.max(1,rect.width)/Math.max(1,rect.height));
    regions.reveal(camera);
    const geometries=new Set();
    for(const {land,props} of chunks.values()) {
      if(land.mesh.visible) geometries.add(land.mesh.geometry);
      if(props.root.visible) for(const batch of props.root.children) {
        if(batch.visible) geometries.add(batch.geometry);
      }
    }
    try {
      if (nearWater(x,y) && renderer.context.getExtension('KHR_parallel_shader_compile')) {
        const programs=[];
        for (const mesh of [...vessel.ship.children,vessel.wake,fleet.batch]) {
          const material=mesh.material;
          geometries.add(mesh.geometry);
          programs.push({mesh,material,fog:true,environment:true,receiveShadows:renderer.shadowsEnabled});
          if (mesh.castShadow && renderer.shadowsEnabled) programs.push({mesh,material,pass:'shadow'});
        }
        await renderer.preparePrograms(programs);
        if (disposed || lost) return;
      }
      await renderer.prepareGeometries([...geometries],{budgetMs:3,maxPerSlice:12,signal:warming.signal});
      canvas.dataset.preparedGeometries=String(geometries.size);
    } catch(error) {
      if(!disposed && !lost) throw error;
    }
  }

  function trackChunks(x, y) {
    if (!regions.track(x,y)) return;
    const props = [...chunks.values()].map(entry => entry.props);
    canvas.dataset.chunks = String(chunks.size);
    canvas.dataset.instances = String(props.reduce((total, entry) => total + entry.instances, 0));
    canvas.dataset.vegetationInstances = String(props.reduce((total, entry) => total + entry.windInstances, 0));
    canvas.dataset.buildings = String(props.reduce((total, entry) => total + entry.buildings, 0));
  }

  function positionSun(x, y) {
    const center = [x - 1.7, 0, y - 1.7];
    const texel = shadowSpan / 2048;
    for (const axis of [shadowRight, shadowUp]) {
      const offset = center.reduce((sum, value, i) => sum + value * axis[i], 0);
      const shift = Math.round(offset / texel) * texel - offset;
      axis.forEach((value, i) => { center[i] += value * shift; });
    }
    sun.setPosition(...center.map((value, i) => value + sunDirection[i] * 43)).lookAt(...center);
  }

  function placeLandmarks(x, y, viewportWidth, viewportHeight) {
    const view = camera.viewMatrix;
    const horizontal = camera.projectionMatrix[0], vertical = camera.projectionMatrix[5];
    const screen = uiGame?.screen ?? { x:0, y:0, width:viewportWidth, height:viewportHeight };
    const safe = uiGame?.safe ?? screen;
    const dx = 2 / screen.width, dy = 2 / screen.height;
    const left = -1 + (safe.x - screen.x + 8) * dx;
    const rightEdge = left + (safe.width - 16) * dx;
    const top = 1 - (safe.y - screen.y + 8) * dy;
    const bottom = top - (safe.height - 16) * dy;
    camera.worldToScreenPoint(projected,hero.position);
    const feet = projected[1];
    camera.worldToScreenPoint(projected,[hero.position[0],hero.position[1]+1.97*hero.scale[1],hero.position[2]]);
    const head = projected[1], heroX = projected[0];
    const radius = (head-feet)*.33/camera.aspect;
    for (const landmark of landmarks) {
      const { x: lx, y: ly, place, anchor, hit } = landmark;
      if (landmark.sprite) landmark.sprite.visible = false;
      const distance = Math.hypot(lx - x, ly - y);
      if (distance >= 20 || !canEnter(place)) continue;
      vec3TransformMat4(cameraSpace, anchor, view);
      const depth = -cameraSpace[2];
      if (depth <= camera.near || depth >= camera.far) continue;
      const sx = cameraSpace[0] * horizontal / depth, sy = cameraSpace[1] * vertical / depth;
      // Only rasterise a high-density nameplate when it enters the nearby set.
      const sprite = landmark.sprite ??= scene.addChild(createMarker(place.name));
      // Preserve each nameplate's aspect while bounding its projected
      // height. Near settlements should not grow over a neighbouring gate.
      const shape = landmark.shape ??= sprite.scale[0] / sprite.scale[1];
      const natural = 51 * .026 * vertical / (depth * dy);
      const size = Math.min(34, safe.width * .44 / shape, Math.max(23, natural));
      const scale = size * depth * dy / vertical;
      sprite.setScale(shape * scale, scale, 1);
      const halfWidth = shape * scale * horizontal / (depth * 2);
      const halfHeight = scale * vertical / (depth * 2);
      if (Math.abs(sx) >= 1 + halfWidth || Math.abs(sy) >= 1 + halfHeight) continue;

      // Keep partially visible names readable without changing their world
      // entrance. The same camera-plane adjustment feeds rendering and hits.
      const clampedX = Math.max(left + halfWidth, Math.min(rightEdge - halfWidth, sx));
      const clearY = clearLandmarkY(clampedX,sy,halfWidth,halfHeight,heroX,feet,head,radius);
      const sideGap = Math.min(clampedX - left, rightEdge - clampedX) - halfWidth;
      const corner = uiGame ? Math.max(0, Math.min(1, (162 - sideGap / dx) / 18)) : 0;
      const ceiling = top - corner * 48 * dy;
      const clampedY = Math.max(bottom + halfHeight, Math.min(ceiling - halfHeight, clearY));
      const right = (clampedX - sx) * depth / horizontal;
      const up = (clampedY - sy) * depth / vertical;
      sprite.setPosition(anchor[0] + view[0] * right + view[1] * up,
        anchor[1] + view[4] * right + view[5] * up, anchor[2] + view[8] * right + view[9] * up);
      sprite.material.opacity = Math.min(1, (20 - distance) / 4);
      sprite.visible = true;
      Object.assign(hit, { x: clampedX, y: clampedY, halfWidth, halfHeight, depth });
    }
  }

  function update({ x, y, direction, moving, elapsedMs, sailing, force, opacity = 1 }) {
    if (!visible || lost || disposed) return;
    if (focusLayer) updateCameraFocus();
    canvas.style.opacity = opacity;
    const bounds = overlay.getBoundingClientRect();
    // A taller view changes the camera aspect while keeping the landscape pixel budget.
    const aspect = Math.max(1, bounds.width) / Math.max(1, bounds.height);
    const pixelScale = aspect < 1.6 ? Math.sqrt(aspect / (16 / 9)) : 1;
    const phone = phoneSceneRatio(bounds.width, bounds.height);
    const ratio = phone || Math.max(1, Math.min(2, window.devicePixelRatio || 1) * pixelScale);
    const nextWidth = Math.max(1, Math.round(bounds.width * ratio));
    const nextHeight = Math.max(1, Math.round(bounds.height * ratio));
    if (nextWidth !== width || nextHeight !== height) {
      width = nextWidth;
      height = nextHeight;
      renderer.setSize(width, height);
      canvas.dataset.renderSize = width + 'x' + height;
    } else if (!force && !moving && elapsedMs - lastDraw < 30
      && lastHeading === direction && lastSailing === sailing && !vessel.wake.visible
      && lastFocus?.range === motion.target && lastFocus.x === x && lastFocus.z === y) {
      // Use otherwise idle display ticks to prepare the next strip in small slices.
      terrain.pump();
      return;
    }
    const delta = Number.isFinite(lastDraw) ? Math.max(0, Math.min(.1, (elapsedMs - lastDraw) / 1000)) : 0;
    lastDraw = elapsedMs;
    trackChunks(x, y);
    positionSun(x, y);
    const heightAtHero = data.heightAt(x, y);
    const time = reducedMotion.matches ? 0 : elapsedMs / 1000;
    const focus = motion.sample(x, heightAtHero, y, elapsedMs, reducedMotion.matches);
    lastFocus = focus;
    lastHeading = direction;
    lastSailing = sailing;
    const { range } = focus;
    placeWorldCamera(camera, focus, aspect);
    regions.reveal(camera);
    canvas.dataset.regionCount = String(regions.drawn);
    canvas.dataset.lodInstances = regions.levels.join(',');
    canvas.dataset.setupSteps = String(regions.periods);
    skies.place(camera, focus.x, focus.height, focus.z, range, time);
    const deck = vessel.update({ x, y, yWorld: heightAtHero, direction, sailing: Boolean(sailing), moving, elapsedMs });
    hero.setPosition(...(deck ?? [x, heightAtHero + .025, y])).setScale(deck ? .98 : 1.19 + .19 * Math.max(0,range - 1))
      .setRotation(0, worldHeadings[direction] ?? 0, 0);
    const clip = moving && !sailing ? 'walk' : 'idle';
    const action = actions.get(clip) ?? actions.get('idle');
    if (activeAction !== action) {
      activeAction?.stop();
      activeAction = action?.reset().play();
    }
    mixer.update(delta);
    placeLandmarks(x, y, bounds.width, bounds.height);
    // Dense phones keep the same direct program and framebuffer when
    // zooming. Blend the height haze with the camera's travel instead of
    // allocating a second full-screen post chain on the first tap.
    haze[0] = x;
    haze[1] = y;
    const farBlend = Math.max(0, (range - 1) / (worldCameraStops.far - 1));
    haze[3] = phone ? farBlend * .063 : 0;
    terrain.tick(time, haze, sailing ? worldHeadings[direction] : undefined);
    garden.update(x,y,range,time,Boolean(sailing),reducedMotion.matches);
    life.update(x,y,range,time,Boolean(sailing),reducedMotion.matches);
    canvas.dataset.ferries = String(fleet.update(x,y,time));
    scenery.tick(time, haze, hero.position[1], camera);
    const post = renderer.postProcess;
    post.enabled = farBlend > .01 && !phone;
    post.custom = post.enabled ? overviewMist.post : undefined;
    nearFog.near = worldMist.near + 12 * farBlend;
    if (post.enabled) {
      overviewMist.fogDensity = .004 * farBlend;
      overviewMist.update(camera);
    }
    renderer.render(scene, camera);
    regions.stage(terrain.prefetch(x, y));
    canvas.dataset.prefetched = String(regions.prepared);
    canvas.dataset.haze = farBlend > .01 ? 'height' : 'linear';
    canvas.dataset.sceneReady = 'true';
    canvas.dataset.sailing = String(Boolean(sailing));
    canvas.dataset.wake = String(vessel.wake.visible);
    canvas.dataset.cameraRange = range > 1.21 ? 'far' : range < .835 ? 'near' : 'middle';
    canvas.dataset.cameraDistance = range.toFixed(4);
    canvas.dataset.cameraPose = [...camera.position, ...camera.quaternion].join(',');
    canvas.dataset.projectionMatrix = Array.from(camera.projectionMatrix).join(',');
    canvas.dataset.viewProjection = Array.from(camera.viewProjectionMatrix).join(',');
    canvas.dataset.nativeFrame = String(renderer.info.frame);
    canvas.dataset.drawCalls = String(renderer.info.drawCalls);
    canvas.dataset.triangles = String(renderer.info.triangles);
    canvas.dataset.shadowMaps = String(renderer.info.shadowMaps);
    canvas.dataset.wind = String(scenery.windEnabled);
    canvas.dataset.actors = 'hero';
    canvas.dataset.actorClips = 'hero:' + clip;
    return true;
  }

  function pick(u, v) {
    if (!visible || disposed || lost || !chunks.size) return;
    const nx = u * 2 - 1, ny = 1 - v * 2;
    let marker;
    for (const landmark of landmarks) {
      const { sprite, hit } = landmark;
      if (!sprite?.visible) continue;
      if (Math.abs(nx - hit.x) <= hit.halfWidth && Math.abs(ny - hit.y) <= hit.halfHeight
        && (!marker || hit.depth < marker.hit.depth)) marker = landmark;
    }
    if (marker) return { x: marker.x, y: marker.y };
    ray.setFromCamera(nx, ny, camera);
    let hit;
    for (const { land } of chunks.values()) {
      const candidate = ray.intersect(land.mesh, { firstHitOnly: true })[0];
      if (candidate && (!hit || candidate.distance < hit.distance)) hit = candidate;
    }
    if (hit) return { x: Math.round(hit.point[0]), y: Math.round(hit.point[2]) };
  }

  function projectTile(x, y) {
    if (!visible || disposed || lost) return;
    return projectWorldTile(camera, projected, x, data.heightAt(x, y), y);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;


    for (const { sprite } of landmarks) if (sprite) {
      own(sprite.material);
      own(sprite.material.map);
    }
    release();
  }

  renderer = createWorldRenderer({ canvas, shadowAtlasSize: 4096, toneMapping: 'none',
    onContextLost() { lost = true; cameraInput?.reset(); }, onContextRestored() { lost = false; } });
  // Dispose GPU resources after the last shared geometry and texture.
  cleanup.unshift(() => renderer.dispose());
  cleanup.push(() => overview?.close(), () => canvas.remove(), () => cameraInput?.dispose());
  viewport.insertBefore(canvas, overlay);
  installOverview();
  return { update, pick, projectTile, propSlots: [], dispose, prepareFirstFrame,
    setVisible(value) {
      visible = value;
      canvas.hidden = !value;
      if (value) overview?.show();
      else { cameraInput?.reset(); overview?.hide(); }
    }
  };
}
