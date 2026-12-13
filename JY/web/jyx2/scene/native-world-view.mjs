import {
  AnimationMixer3D, Object3D, Raycaster3D, Scene3D, colorFromHex, createDirectionalLight3D,
  createHemisphereLight3D, createPerspectiveCamera3D, createSprite3D, vec3TransformMat4,
} from '@egret/engine/world3d';
import { createAtmosphere3D, loadGltfFromUrl3D } from '@egret/engine/webgl2/world3d';
import { createWorldRenderer, phoneSceneRatio } from './world3d-renderer.mjs';
import { createWorldTerrainData, worldMist } from './world-map-data.mjs';
import { chunkSize } from './world-terrain-stream.mjs';
import { createNativeWorldTerrain } from './native-world-terrain.mjs';
import { createNativeWorldScenery } from './native-world-scenery.mjs';
import { createNativeWorldShip, worldHeadings } from './native-world-ship.mjs';
import { shadeSceneHero } from './native-scene-actor.mjs';
import { createWorldCanvasTexture } from './native-world-canvas-texture.mjs';
import { palette as uiColor, skin as uiSkin, drawIcon, layerBehind, displayFont } from '../ui/native/theme.mjs';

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

export async function createNativeWorldView(viewport, overlay, { world, places, canEnter, uiGame, language = () => 'zh' }) {
  const data = createWorldTerrainData(world);
  const loaded = await Promise.allSettled([
    createNativeWorldTerrain(data),
    loadGltfFromUrl3D(new URL('world-scenery-detail.glb', import.meta.url).href),
    loadGltfFromUrl3D('/jyx2/home3d-actors/0.glb'),
    loadGltfFromUrl3D(new URL('world-ship.glb', import.meta.url).href),
  ]);
  const [terrain, library, heroAsset, shipAsset] = loaded.map(result => result.value);
  const assets = [library, heroAsset, shipAsset].filter(Boolean);
  const failure = loaded.find(result => result.status === 'rejected');
  if (failure) {
    for (const asset of assets) asset.dispose();
    terrain?.dispose();
    throw failure.reason;
  }

  const canvas = document.createElement('canvas');
  canvas.className = 'scene3d-canvas world3d-canvas native-world3d-canvas';
  canvas.dataset.engine = 'egret-world3d';
  canvas.dataset.camera = 'perspective';
  canvas.setAttribute('aria-hidden', 'true');
  const scene = new Scene3D();
  scene.background = mistColor;
  const nearFog = { kind: 'linear', color: mistColor, near: worldMist.near, far: worldMist.far };
  const overviewFog = { ...nearFog, near: worldMist.near + 12 };
  scene.fog = nearFog;
  const overviewMist = createAtmosphere3D({ fogColor: worldMist.color, fogDensity: .004,
    fogHeight: .25, fogFalloff: .085, shaftIntensity: 0 });
  scene.addChild(createHemisphereLight3D({ color: 0xf2eee1, groundColor: 0x79786a, intensity: 1.85 / Math.PI }));
  const sun = scene.addChild(createDirectionalLight3D({ color: 0xffebcb, intensity: 2.85 / Math.PI, castShadow: true }));
  Object.assign(sun.shadow, { extent: shadowSpan / 2, near: .5, far: 90, bias: .0004, normalBias: .018, radius: 1.9 });

  const hero = scene.addChild(new Object3D());
  heroAsset.scene.traverse(shadeSceneHero);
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
  const scenery = createNativeWorldScenery(world, data, library.scene);
  const vessel = createNativeWorldShip(shipAsset.scene);
  scene.addChild(vessel.ship);
  scene.addChild(vessel.wake);
  canvas.dataset.shipModel = 'jyx2-oldship';
  const camera = createPerspectiveCamera3D({ fov: 39, aspect: 16 / 9, near: .15, far: 110 });
  const ray = new Raycaster3D();
  const projected = new Float32Array(3), cameraSpace = new Float32Array(3);
  const chunks = new Map();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const haze = new Float32Array([0, 0, 1 / chunkSize, 0, ...mistColor]);
  let distant = false, range = 1, overview;
  const cameraLabel = () => language() === 'en' ? (distant ? 'Closer view' : 'Wider view') : (distant ? '拉近鏡頭' : '拉遠鏡頭');
  function cameraControl() {
    return { type: 'panel', width: 'fill', height: 'fill', children: [
      { type: 'panel', name: 'camera-range', role: 'button', label: cameraLabel(),
        anchor: 'top-right', x: 10, y: 9, width: 142, height: 50, children: [
          { type: 'text', name: 'camera-caption', semantic: false, anchor:'right', x: 6,
            width: 98, height: 26, text: cameraLabel(), fontFamily: displayFont, align: 'center', color: uiColor.cream, size: 15 }
        ] }
    ] };
  }
  function installOverview() {
    if (!uiGame) return;
    let icon;
    function paintRange() {
      icon.clear();
      icon.beginFill(uiColor.night,.85).drawRoundRect(0,0,142,50,10).endFill()
        .lineStyle(.9,uiColor.gold,.75).drawRoundRect(.5,.5,141,49,9).lineStyle();
      drawIcon(icon, distant ? 'shrink' : 'expand', 23, 25, 21, uiColor.gold, 1.75);
    }
    overview = uiGame.show({ label: language() === 'en' ? 'World camera' : '江湖鏡頭', area: 'safe', skin: uiSkin,
      root: cameraControl() }, {
      built(view) {
        icon = layerBehind(view.get('camera-range')).graphics;
        paintRange();
      },
      bind: {
        'camera-caption': { text: cameraLabel },
        'camera-range': { label: cameraLabel,
          tap() { distant = !distant; paintRange(); overview?.refresh(); uiGame.invalidate(); }
        }
      }
    });
  }
  let renderer, centerX, centerY, width, height, visible = true, lost = false, disposed = false;
  let lastDraw = -Infinity;

  function removeChunk({ land, props }) {
    scene.removeChild(land.mesh);
    scene.removeChild(props.root);
    land.dispose();
  }

  function trackChunks(x, y) {
    const column = Math.floor(x / chunkSize), row = Math.floor(y / chunkSize);
    if (column === centerX && row === centerY) return;
    centerX = column;
    centerY = row;
    // Consume any cached return strip before retiring the outgoing one.
    // New GPU uploads happen at render time, after the old meshes are gone.
    for (let j = row - 2; j <= row + 1; j++) for (let i = column - 2; i <= column + 1; i++) {
      const key = `${i},${j}`;
      if (chunks.has(key)) continue;
      const left = i * chunkSize, top = j * chunkSize, right = left + chunkSize, bottom = top + chunkSize;
      const land = terrain.chunk(left, top);
      const props = scenery.chunk(left, top, right, bottom);
      chunks.set(key, { land, props, i, j });
      scene.addChild(land.mesh);
      scene.addChild(props.root);
    }
    for (const [key, entry] of chunks) {
      if (entry.i >= column - 2 && entry.i <= column + 1 && entry.j >= row - 2 && entry.j <= row + 1) continue;
      removeChunk(entry);
      chunks.delete(key);
    }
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
    camera.updateViewMatrices();
    const view = camera.viewMatrix;
    const horizontal = camera.projectionMatrix[0], vertical = camera.projectionMatrix[5];
    const marginX = 16 / Math.max(1, viewportWidth), marginY = 16 / Math.max(1, viewportHeight);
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
      const halfWidth = sprite.scale[0] * horizontal / (depth * 2);
      const halfHeight = sprite.scale[1] * vertical / (depth * 2);
      const limitX = 1 - halfWidth - marginX, limitY = 1 - halfHeight - marginY;
      if (limitX < 0 || limitY < 0 || Math.abs(sx) >= 1 + halfWidth || Math.abs(sy) >= 1 + halfHeight) continue;

      // Keep partially visible names readable. Move in the camera plane so their size stays the same.
      const clampedX = Math.max(-limitX, Math.min(limitX, sx));
      const clampedY = Math.max(-limitY, Math.min(limitY, sy));
      const right = (clampedX - sx) * depth / horizontal;
      const up = (clampedY - sy) * depth / vertical;
      sprite.setPosition(anchor[0] + view[0] * right + view[1] * up,
        anchor[1] + view[4] * right + view[5] * up, anchor[2] + view[8] * right + view[9] * up);
      sprite.material.opacity = Math.min(1, (20 - distance) / 4);
      sprite.visible = true;
      Object.assign(hit, { x: clampedX, y: clampedY, halfWidth, halfHeight, depth });
    }
  }

  function update({ x, y, direction, moving, elapsedMs, sailing, opacity = 1 }) {
    if (!visible || lost || disposed) return;
    canvas.style.opacity = opacity;
    const bounds = overlay.getBoundingClientRect();
    // A taller view changes the camera aspect while keeping the landscape pixel budget.
    const aspect = Math.max(1, bounds.width) / Math.max(1, bounds.height);
    const pixelScale = aspect < 1.6 ? Math.sqrt(aspect / (16 / 9)) : 1;
    const phone = phoneSceneRatio(bounds.width, bounds.height);
    const ratio = phone || Math.min(2, Math.max(1, window.devicePixelRatio || 1)) * pixelScale;
    const nextWidth = Math.max(1, Math.round(bounds.width * ratio));
    const nextHeight = Math.max(1, Math.round(bounds.height * ratio));
    if (nextWidth !== width || nextHeight !== height) {
      width = nextWidth;
      height = nextHeight;
      renderer.setSize(width, height);
      canvas.dataset.renderSize = width + 'x' + height;
      camera.aspect = phone ? aspect : width / height;
      camera.fov = aspect < 1.6 ? 2 * Math.atan(Math.tan(39 * Math.PI / 360) * (16 / 9) / camera.aspect) * 180 / Math.PI : 39;
      camera.updateProjectionMatrix();
    } else if (elapsedMs - lastDraw < 30) {
      // Use otherwise idle display ticks to prepare the next strip in small slices.
      terrain.pump();
      return;
    }
    const delta = Number.isFinite(lastDraw) ? Math.max(0, Math.min(.1, (elapsedMs - lastDraw) / 1000)) : 0;
    lastDraw = elapsedMs;
    trackChunks(x, y);
    positionSun(x, y);
    const heightAtHero = data.heightAt(x, y);
    const target = distant ? 1.42 : 1;
    range = reducedMotion.matches ? target : range + (target - range) * .19;
    camera.setPosition(x + 11.2 * range, heightAtHero + 13.7 * range, y + 16.3 * range)
      .lookAt(x - 1.1 * range, heightAtHero + .58, y - 1.35 * range);
    const deck = vessel.update({ x, y, yWorld: heightAtHero, direction, sailing: Boolean(sailing), moving, elapsedMs });
    hero.setPosition(...(deck ?? [x, heightAtHero + .025, y])).setScale(deck ? .98 : 1.61)
      .setRotation(0, worldHeadings[direction] ?? 0, 0);
    const clip = moving && !sailing ? 'walk' : 'idle';
    const action = actions.get(clip) ?? actions.get('idle');
    if (activeAction !== action) {
      activeAction?.stop();
      activeAction = action?.reset().play();
    }
    mixer.update(delta);
    placeLandmarks(x, y, bounds.width, bounds.height);
    const time = reducedMotion.matches ? 0 : elapsedMs / 1000;
    // Dense phones keep the same direct program and framebuffer when
    // zooming. Blend the height haze with the camera's travel instead of
    // allocating a second full-screen post chain on the first tap.
    haze[0] = x;
    haze[1] = y;
    haze[3] = phone ? (range - 1) * .15 : 0;
    terrain.tick(time, haze);
    scenery.tick(time, haze);
    const post = renderer.postProcess;
    post.enabled = distant && !phone;
    post.custom = post.enabled ? overviewMist.post : undefined;
    scene.fog = distant ? overviewFog : nearFog;
    if (post.enabled) overviewMist.update(camera);
    renderer.render(scene, camera);
    terrain.prefetch(x, y);
    canvas.dataset.haze = distant ? 'height' : 'linear';
    canvas.dataset.sceneReady = 'true';
    canvas.dataset.sailing = String(Boolean(sailing));
    canvas.dataset.wake = String(vessel.wake.visible);
    canvas.dataset.cameraRange = distant ? 'far' : 'near';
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
    const point = [x, data.heightAt(x, y) + .065, y];
    vec3TransformMat4(cameraSpace, point, camera.viewMatrix);
    if (-cameraSpace[2] <= camera.near) return;
    camera.worldToScreenPoint(projected, point);
    if (projected[2] < -1 || projected[2] > 1) return;
    return [(projected[0] + 1) / 2, (1 - projected[1]) / 2];
  }

  function dispose() {
    if (disposed) return;
    disposed = true;

    canvas.remove();
    overview?.close();
    for (const entry of chunks.values()) removeChunk(entry);
    chunks.clear();
    for (const { sprite } of landmarks) if (sprite) { sprite.material.map.dispose(); sprite.material.dispose(); }
    terrain.dispose();
    scenery.dispose();
    vessel.dispose();
    for (const asset of assets) asset.dispose();
    renderer?.dispose();
  }

  try {
    renderer = createWorldRenderer({ canvas, shadowAtlasSize: 4096, toneMapping: 'none',
      onContextLost() { lost = true; }, onContextRestored() { lost = false; } });
    viewport.insertBefore(canvas, overlay);
    installOverview();
  } catch (error) {
    dispose();
    throw error;
  }
  return { update, pick, projectTile, propSlots: [], dispose,
    setVisible(value) { visible = value; canvas.hidden = !value; if (value) overview?.show(); else overview?.hide(); } };
}
