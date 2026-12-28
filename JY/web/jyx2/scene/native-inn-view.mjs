import { loadDreamActor } from '../actors/dream-loader.mjs';
import {
  InstancedMesh3D, Mesh3D, Object3D, Raycaster3D, RenderList3D, Scene3D,
  createHemisphereLight3D, createCustomShader3D, createDirectionalLight3D, createGeometry3D, createPerspectiveCamera3D,
  mat4Compose, mat4Invert, mat4Multiply, vec3TransformDirection, vec3TransformMat4,
} from '@egret/engine/world3d';
import { createCustomPost3D, loadGltfFromUrl3D } from '@egret/engine/webgl2/world3d';
import { createFootprints, lightResidence } from './scene-lighting.mjs';
import { makeHorizon } from './dream-horizon.mjs';
import { createWorldRenderer, phoneSceneRatio } from './world3d-renderer.mjs';
import { cloneNativeSceneActor } from './native-scene-actor.mjs';
import { readNativeSceneSpec } from './home.mjs';
import { arrangeInnTables } from './dream-inn-seats.mjs';
import { createResidence } from './dream-residence.mjs';
import { createInterior } from './dream-interior.mjs';
import { floorLight, interiorScale } from './dream-window-light.mjs';
import { createRoomDetails } from './native-room-details.mjs';

const headings = [Math.PI, Math.PI / 2, -Math.PI / 2, 0];
const aliases = { waiter: 'staff', innkeeper: 'staff', patron: 'guest' };
const patronTints = [0xcda284, 0xa3bbbc, 0xcab6bd, 0xa6ad8b];
const unitScale = [1, 1, 1];
const upGround = [0, -1, 0];
const groundName = /unity.?terrain|unity.?(?:inn|home).?(?:foundation|floor|ground)/i;
const linear = values => values.map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
const matrix = () => new Float32Array(16);
const vector = () => new Float32Array(3);

const innWindVertex = `vec3 customVertex(vec3 world, vec3 local, vec3 normal, vec2 uv, vec4 color) {
  vec4 plant = uCustom[0]; // time, bend, flutter, height in world units
  vec4 blade = uCustom[1]; // authored up axis and root height
  float height = clamp((dot(local, blade.xyz) - blade.w) * uCustom[2].x, 0.0, 1.0);
  float bend = smoothstep(0.08, 1.0, height);
  float phase = dot(world.xz, vec2(0.24, 0.16));
  float sway = 0.40 * sin(plant.x * 0.73 + phase * 2.3)
             + 0.46 * sin(plant.x * 1.13 - phase)
             + 0.14 * sin(plant.x * 1.92 + phase * 0.57);
  float side = 0.38 * sin(plant.x * 1.35 + phase * 1.37);
  float flutter = sin(plant.x * 3.8 + dot(world, vec3(2.1, 3.4, -2.8)));
  vec2 along = vec2(0.82, 0.572);
  vec2 across = vec2(-along.y, along.x);
  vec2 offset = (along * sway + across * side) * bend * plant.y
              + across * flutter * bend * bend * plant.z;
  return world + vec3(offset.x, 0.0, offset.y) * plant.w * uCustom[2].y;
}`;

function prepareWind(root) {
  const probe = createCustomShader3D({ key: 'inn-wind-support', glslVertex: innWindVertex,
    glsl: 'vec4 customFragment(vec4 color, vec3 p, vec3 n, vec2 uv) { return color; }' });
  if (!probe.glslVertex) return;
  const variants = new Map();
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let meshes = 0, instances = 0;
  root.updateWorldMatrices();
  root.traverse(mesh => {
    if (!(mesh instanceof Mesh3D) || Array.isArray(mesh.material)) return;
    const names = [mesh.material.name, mesh.name, mesh.parent?.name, mesh.parent?.parent?.name];
    const tree = names.map(name => /^Tree_(\d\d)(?:[ _]|$)/i.exec(name ?? '')).find(Boolean);
    const grass = names.map(name => /^Grass_(0[123])(?:[ _]|$)/i.exec(name ?? '')).find(Boolean);
    const flowers = names.some(name => /^Flowers?(?:_[\dt]|\b)/i.test(name ?? ''));
    if (!tree && !grass && !flowers) return;
    const [bend, flutter, maxHeight] = tree
      ? tree[1] === '10' ? [.038, .009, 8] : tree[1] === '09' ? [.050, .014, 7] : [.044, .011, 7.5]
      : flowers ? [.113, .026, 1.45] : grass[1] === '03' ? [.141, .036, 1.65] : [.134, .031, 1.7];
    const transform = mesh instanceof InstancedMesh3D && mesh.count
      ? mat4Multiply(matrix(), mesh.matrixWorld, mesh.instanceMatrices.subarray(0, 16)) : mesh.matrixWorld;
    const axes = [0, 4, 8];
    const lengths = axes.map(i => Math.hypot(transform[i], transform[i + 1], transform[i + 2]));
    const vertical = axes.map((i, axis) => transform[i + 1] / lengths[axis]);
    const axis = tree ? 2 : vertical.reduce((best, value, i) =>
      Math.abs(value) > Math.abs(vertical[best]) ? i : best, 0);
    const sign = tree ? 1 : Math.sign(vertical[axis]);
    const bounds = mesh.geometry.boundingBox;
    const height = bounds[axis + 3] - bounds[axis];
    if (!(height > 0) || !sign || !lengths[axis]) return;
    const up = [0, 0, 0];
    up[axis] = sign;
    const base = sign > 0 ? bounds[axis] : -bounds[axis + 3];
    const worldHeight = Math.min(Math.round(height * lengths[axis] * 32) / 32, maxHeight);
    const key = [bend, flutter, worldHeight, ...up, base, height].join(',');
    const original = mesh.material;
    if (!variants.has(original)) variants.set(original, new Map());
    const group = variants.get(original);
    if (!group.has(key)) {
      const material = original.clone();
      material.shader = createCustomShader3D({ key: 'kys-inn-wind', glslVertex: innWindVertex,
        uniforms: [0, bend, flutter, worldHeight, ...up, base, 1 / height, 1] });
      material.touch();
      group.set(key, material);
    }
    mesh.material = group.get(key);
    meshes++;
    instances += mesh instanceof InstancedMesh3D ? mesh.count : 1;
  });
  const materials = [...variants.values()].flatMap(group => [...group.values()]);
  return {
    meshes, instances, get enabled() { return meshes > 0 && !preference.matches; },
    update(elapsedMs) {
      const enabled = Number(this.enabled);
      for (const { shader } of materials) {
        shader.uniforms[0] = elapsedMs / 1000;
        shader.uniforms[9] = enabled;
      }
    },
    dispose() { for (const material of materials) material.dispose(); },
  };
}

function configurePost(renderer, settings = {}) {
  const post = renderer.postProcess;
  if (!post || !('ssao' in post)) return;
  const intensity = settings.intensity ?? (settings.globalVolumeActive === false ? 0 : 1.2);
  Object.assign(post, { enabled: true, ssao: true, ssaoRadius: .55, ssaoBias: .025,
    ssaoIntensity: settings.occlusionStrength ?? .47, fxaa: true,
    bloom: intensity > 0, bloomThreshold: settings.threshold ?? .72, bloomKnee: settings.softKnee ?? .584,
    bloomIntensity: 2 ** (intensity / 10) - 1, bloomLevels: 4 });
}

// Fold contact shading into World3D's bloom composite at high phone densities.
// Opposite taps cancel the slope of a flat floor. Ignore depth discontinuities
// beyond a chair leg so foreground silhouettes don't leave dark haloes.
function roomLight() {
  return createCustomPost3D({ key: 'jianghu-room-light', glsl: `
float recess(float center, vec2 uv, vec2 stepUV) {
  vec2 difference = center - vec2(sceneDepth(uv + stepUV), sceneDepth(uv - stepUV));
  vec2 reach = 1.0 - smoothstep(vec2(.28), vec2(.9), abs(difference));
  return clamp(dot(difference, reach) * 3.5 - .06, 0.0, 1.0);
}
vec3 customPost(vec3 color, vec2 uv) {
  float z = sceneDepth(uv);
  vec2 offset = uPostCustom[0].xy;
  if (offset.x > 0.) {
    float corners = recess(z, uv, vec2(offset.x, 0.0)) + recess(z, uv, vec2(0.0, offset.y));
    color *= 1.0 - .105 * corners;
  }
  // Shade the cutaway like an open veranda. Fade distant foliage into
  // skylight, while preserving the contrast of the playable foreground.
  float mist = smoothstep(17.,31.,z);
  vec3 skylight = mix(vec3(.165,.277,.285),vec3(.67,.60,.411),uv.x*.42);
  float shade = 1.-smoothstep(.016,.24,dot(color,vec3(.24,.68,.08)));
  color += vec3(.004,.007,.010)*shade;
  return mix(color,skylight,.18*mist);
}` });
}

function sceneMatrix(layout) {
  return Float32Array.from({ length: 16 }, (_, i) => layout[(i % 4) * 4 + Math.floor(i / 4)]);
}

function orientCamera(camera, spec, transform) {
  const reference = spec.camera.steamReference;
  const rotation = reference?.rotation ?? spec.camera.sourceRotation;
  const unity = mat4Compose(matrix(), [0, 0, 0], rotation, unitScale);
  const direction = vec3TransformDirection(vector(), unity.subarray(8, 11), transform);
  const up = vec3TransformDirection(vector(), unity.subarray(4, 7), transform);
  camera.lookAt(...direction, up);

  // Convert the measured Unity camera's rays through the anisotropic scene-to-grid basis.
  const basis = transform.slice();
  basis[12] = basis[13] = basis[14] = 0;
  mat4Multiply(basis, basis, unity);
  for (let i = 8; i <= 11; i++) basis[i] *= -1;
  const inverse = matrix();
  if (!mat4Invert(inverse, basis)) throw Error('Invalid inn camera transform.');
  return mat4Multiply(matrix(), inverse, mat4Compose(matrix(), [0, 0, 0], camera.quaternion, unitScale));
}

function extendTerrain(terrain) {
  const position = terrain.geometry.getAttribute('position');
  const uv = terrain.geometry.getAttribute('uv');
  if (!position || !uv || !terrain.parent) return;
  const [minX, , minZ, maxX, , maxZ] = terrain.geometry.boundingBox;
  const points = Array.from({ length: position.count }, (_, i) => [
    ...position.data.subarray(i * 3, i * 3 + 3), ...uv.data.subarray(i * 2, i * 2 + 2),
  ]);
  const positions = [], uvs = [];
  const distance = 28;
  const near = (a, b) => Math.abs(a - b) < .0001;
  const shifted = ([x, y, z, u, v], dx, dz) => [x + dx, y, z + dz, u, v];
  function quad(a, b, c, d) {
    const facesUp = (b[2] - a[2]) * (c[0] - a[0]) > (b[0] - a[0]) * (c[2] - a[2]);
    for (const [x, y, z, u, v] of facesUp ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) {
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }
  for (const [axis, boundary, dx, dz] of [
    [0, minX, -distance, 0], [0, maxX, distance, 0], [2, minZ, 0, -distance], [2, maxZ, 0, distance],
  ]) {
    const other = 2 - axis;
    const edge = points.filter(point => near(point[axis], boundary)).sort((a, b) => a[other] - b[other]);
    for (let i = 1; i < edge.length; i++) {
      const a = edge[i - 1], b = edge[i];
      quad(a, b, shifted(b, dx, dz), shifted(a, dx, dz));
    }
  }
  for (const [x, dx] of [[minX, -distance], [maxX, distance]]) {
    for (const [z, dz] of [[minZ, -distance], [maxZ, distance]]) {
      const a = points.find(point => near(point[0], x) && near(point[2], z));
      if (a) quad(a, shifted(a, dx, 0), shifted(a, dx, dz), shifted(a, 0, dz));
    }
  }
  if (!positions.length) return;
  const extension = new Mesh3D(createGeometry3D({ positions, uvs }), terrain.material);
  extension.name = 'Inn terrain edge';
  extension.castShadow = false;
  extension.position.set(terrain.position);
  extension.quaternion.set(terrain.quaternion);
  extension.scale.set(terrain.scale);
  return terrain.parent.addChild(extension);
}

export function createNativeInnView(viewport, overlay, options) {
  return createNativeSceneView(viewport, overlay, options, {
    sceneId: 61, classKey: 'inn3d', assetDirectory: '/jyx2/inn3d/', manifest: 'scene.json',
    modelIds: ['0', '53', 'staff', 'guest'], terrainEdge: true, requireInstancing: true,
  });
}

export async function loadNativeSceneAssets(config, sceneSpec) {
  const { sceneId, assetDirectory, modelIds, createExitEffect } = config;
  const spec = sceneSpec ?? readNativeSceneSpec(config);
  const exit = createExitEffect && spec.then(async data => {
    try { return await createExitEffect({ spec: data, transform: sceneMatrix(data.layout) }); }
    catch (error) { console.warn(`Scene ${sceneId} exit effect could not load`, error); }
  }, () => undefined);
  const requests = Promise.allSettled([
    spec.then(({ asset }) => loadGltfFromUrl3D(assetDirectory + asset)),
    ...modelIds.map(id => loadDreamActor((sceneId === 70 ? 'home3d-actors/' : 'inn3d-actors/') + id)),
  ]);
  const [loaded, exitEffect] = await Promise.all([requests, exit]);
  const assets = loaded.filter(row => row.status === 'fulfilled').map(row => row.value);
  const failure = loaded.find(row => row.status === 'rejected');
  if (failure) {
    exitEffect?.dispose();
    for (const asset of assets) asset.dispose();
    throw failure.reason;
  }
  const [environment, ...models] = assets;
  const dispose = () => {
    if (!assets.length) return;
    exitEffect?.dispose();
    for (const asset of assets.splice(0)) asset.dispose();
  };
  return { spec: await spec, environment, models, exitEffect, dispose };
}

export async function createNativeSceneView(viewport, overlay, { width = 640, height = 360 } = {}, config, prepared) {
  const { sceneId, classKey, modelIds, terrainEdge, requireInstancing, actorTints,
    prepareProps, resolveActor, prepareFirstFrame: warmFirstFrame } = config;
  const assets = prepared ?? await loadNativeSceneAssets(config);
  const { spec, environment, models, exitEffect } = assets;
  const templates = new Map(modelIds.map((id, i) => [id, models[i]]));
  const canvas = document.createElement('canvas');
  canvas.className = `scene3d-canvas ${classKey}-canvas native-world3d-canvas`;
  canvas.dataset.engine = 'egret-world3d';
  canvas.dataset.asset = spec.asset;
  canvas.setAttribute('aria-hidden', 'true');
  const scene = new Scene3D();
  let horizon;
  scene.background = linear([.55, .61, .62]);
  scene.addChild(environment.scene);
  const room = sceneId === 70 || sceneId === 61 || sceneId === 1;
  let details, residence, furnishings, daylight, contacts, lamps;
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const findSeat = arrangeInnTables(environment.scene,sceneId);
  const { ambientScale = .7, keyScale = 1.05, fillScale = .48 } = spec.lightBalance ?? {};
  // World3D's direct and ambient diffuse lighting is already normalized.
  const ambient = spec.ambient ?? {};
  scene.addChild(createHemisphereLight3D({
    color: linear(sceneId === 70 ? [.36,.46,.54] : sceneId === 1 ? [.35,.49,.565] : [.35,.39,.47]),
    groundColor: sceneId === 61 ? 0x956143 : 0x805741,
    intensity: (ambient.intensity ?? 1) * ambientScale }));
  // Bounce from the open wall reaches eyes and the fronts of robes
  // without adding a second sun shadow or washing out the floor.
  scene.addChild(createDirectionalLight3D({color:0xffe7ca, intensity:.39})).setPosition(9,3,16).lookAt(0,0,0);
  const windowFill = sceneId === 70 || sceneId === 1;
  for (const settings of spec.lights ?? []) {
    const castShadow = settings.castShadow ?? (typeof settings.shadows === 'boolean' ? settings.shadows : Boolean(settings.shadows?.type));
    const light = scene.addChild(createDirectionalLight3D({ color: linear(room ? (castShadow ? (sceneId === 61 ? [1,.86,.68] : [1,.939,.806]) : windowFill ? [.876, .954, 1] : [.79, .904, 1]) : settings.color),
      intensity: settings.intensity * (castShadow ? keyScale : fillScale) * (room ? (castShadow ? .94 : windowFill ? 1.97 : 1.52) : 1), castShadow }));
    const focus = spec.lightFocus ?? [29, spec.groundY ?? 0, 32];
    const direction = windowFill ? (castShadow ? [-.746, .62, -.242] : [.38, .63, .67])
      : settings.direction ?? settings.towards;
    light.setPosition(...focus.map((value, i) => value + direction[i] * 44)).lookAt(...focus);
    if (light.castShadow) Object.assign(light.shadow, { extent: 36, near: .5, far: 105, bias: .0008, normalBias: .019, radius: 2.75 });
  }

  const reference = spec.camera.steamReference;
  const transform = sceneMatrix(spec.layout);
  const camera = createPerspectiveCamera3D({ fov: reference?.fov ?? spec.camera.verticalFov, aspect: width / height,
    near: spec.camera.near ?? .1, far: Math.min(spec.camera.far ?? 120, 140) });
  const wideFov = camera.fov;
  canvas.dataset.fov = String(camera.fov);
  const correction = orientCamera(camera, spec, transform);
  const customProjection = 'customProjection' in camera ? matrix() : undefined;
  const surfaces = [];
  const painted = new Set();
  let instancedMeshes = 0, instances = 0, environmentMeshes = 0, terrain;
  environment.scene.traverse(node => {
    if (!(node instanceof Mesh3D)) return;
    environmentMeshes++;
    // Grade shared glTF materials exactly once, before wind variants clone them.
    const surface = node.material;
    if (room && !Array.isArray(surface) && !painted.has(surface)) {
      painted.add(surface);
      const tint = /Grass|Tree|Terrain/i.test(surface.name) ? [.55, 1.01, 1.31]
        : /Ground|foundation/i.test(surface.name) ? [.98, 1.08, 1.05]
        : /Wall_23/i.test(surface.name) ? [.83, .78, .70]
        : /Desk|Chair|Sark|Box|Guitai/i.test(surface.name) ? [1.22, .93, .67] : undefined;
      if (tint) for (let i = 0; i < 3; i++) surface.color[i] *= tint[i];
      // Preserve the original sRGB map and distinguish the worn handrail,
      // glazed pot and dry plaster through their specular response.
      if (/Chair|Desk|Guitai|Sark/.test(surface.name)) surface.roughness = .55;
      else if (/Door|Window|Wood|Box|Langan/.test(surface.name)) surface.roughness = .65;
      else if (/Pot_3/.test(surface.name)) surface.roughness = .34;
    }
    if (node instanceof InstancedMesh3D) { instancedMeshes++; instances += node.count; }
    if (groundName.test(node.name) || groundName.test(node.parent?.name ?? '')) surfaces.push(node);
    if (!terrain && /terrain/i.test(node.name + node.parent?.name)) terrain = node;
  });
  // The outdoor heightfield receives building and actor shadows without shadowing itself.
  if (terrain) terrain.castShadow = false;
  const terrainExtension = terrainEdge && terrain ? extendTerrain(terrain) : undefined;
  for (const texture of environment.textures) texture.anisotropy = 8;
  canvas.dataset.environmentMeshes = String(environmentMeshes);
  canvas.dataset.instancedMeshes = String(instancedMeshes);
  canvas.dataset.instances = String(instances);
  canvas.dataset.assetRevision = spec.revision;
  canvas.dataset.terrainExtension = String(Boolean(terrainExtension));

  const ray = new Raycaster3D();
  const heights = new Map();
  const actors = new Map();
  const tints = new Map();
  const exitAnchor = spec.anchors?.exit?.position;
  let renderer, wind, interactiveProps, previousSize, previousAspect;
  let drawn = false, visible = true, disposed = false, lost = false;
  let lastDraw;

  function nearestGround() {
    let nearest;
    for (const surface of surfaces) {
      const hit = ray.intersect(surface, { firstHitOnly: true })[0];
      if (hit && (!nearest || hit.distance < nearest.distance)) nearest = hit;
    }
    return nearest;
  }

  function tileHeight(x, y) {
    const key = x + ':' + y;
    if (!heights.has(key)) {
      ray.set([x, 30, y], upGround);
      heights.set(key, nearestGround()?.point[1] ?? spec.groundY ?? 0);
    }
    return heights.get(key);
  }

  function groundHeight(x, y) {
    const i = Math.floor(x), j = Math.floor(y), dx = x - i, dy = y - j;
    const a = tileHeight(i, j);
    if (!dx && !dy) return a;
    return ((1 - dx) * a + dx * tileHeight(i + 1, j)) * (1 - dy)
      + ((1 - dx) * tileHeight(i, j + 1) + dx * tileHeight(i + 1, j + 1)) * dy;
  }

  function updateActor(person, delta) {
    const appearance = resolveActor?.(person, spec, groundHeight) ?? findSeat?.(person) ?? {};
    const role = appearance.role ?? person.role;
    let record = actors.get(person.key);
    if (record && record.role !== role) {
      scene.removeChild(record.root);
      actors.delete(person.key);
      record = undefined;
    }
    if (!record) {
      const model = templates.get(aliases[role] ?? String(role));
      if (!model) return;
      const root = scene.addChild(new Object3D());
      const tint = actorTints && (role === 'innkeeper' ? 0xb1a484
        : role === 'patron' ? patronTints[(person.variant ?? 0) % patronTints.length] : undefined);
      const { cloned, mixer, actions, bones, skins } = cloneNativeSceneActor(model, tint || undefined, tints);
      root.addChild(cloned);
      record = { root, mixer, actions, bones, skins, role };
      actors.set(person.key, record);
    }
    const { root, mixer, actions } = record;
    root.visible = true;
    record.person = person;
    const [dx, dz] = person.visualOffset ?? [0, 0];
    const anchor = person.anchor && spec.anchors?.[person.anchor]?.position;
    root.setPosition(...(appearance.position ?? anchor ?? [person.x + dx, groundHeight(person.x, person.y), person.y + dz]));
    if (person.interactive) details?.offer(person, root.position, person.anchor === 'doll' ? 1.25 : person.pose === 'sit' ? 1.94 : 2.18);
    root.setRotation(0, appearance.yaw ?? person.yaw ?? headings[person.direction] ?? 0, 0);
    const scale = appearance.scale ?? 1;
    if (typeof scale === 'number') root.setScale(scale, scale, scale);
    else root.setScale(...scale);
    const desired = appearance.action ?? (person.moving ? 'walk' : person.pose === 'sit' ? 'sit' : 'idle');
    const clip = actions.has(desired) ? desired : actions.has('idle') ? 'idle' : 'static';
    if (record.clip !== clip) {
      record.action?.stop();
      record.action = actions.get(clip)?.reset().play();
      // Identical patrons share the same clips. Start them at different
      // points so breathing, glances and gestures do not run in lockstep.
      if (record.action && role === 'patron' && (clip === 'sit' || clip === 'idle')) {
        const offset = [...String(person.key)].reduce((n,c) => (31*n+c.charCodeAt(0)) % 97,0);
        record.action.time = record.action.clip.duration * ((offset*37) % 97) / 97;
      }
      record.clip = clip;
    }
    if (record.action && Number.isFinite(appearance.progress)) {
      record.action.paused = true;
      record.action.time = Math.max(0, Math.min(1, appearance.progress)) * record.action.clip.duration;
      mixer.update(0);
    } else {
      if (record.action?.paused) record.action.paused = false;
      mixer.update(delta);
    }
  }

  function resize() {
    const cssWidth = overlay.clientWidth, cssHeight = overlay.clientHeight;
    const viewportAspect = cssHeight && cssWidth ? cssWidth / cssHeight : width / height;
    const ratio = phoneSceneRatio(cssWidth, cssHeight, globalThis.devicePixelRatio, 2_160_000);
    const wideWidth = viewport.clientWidth >= 760 ? 1920 : 1280;
    // Preserve the landscape pixel budget when the portrait view gets taller.
    const tall = viewportAspect < 1.6;
    const pixelScale = tall ? Math.sqrt(Math.min(1, viewportAspect / (width / height))) : 1;
    const widthLimit = pixelScale < 1 ? cssWidth * (globalThis.devicePixelRatio || 1) : wideWidth;
    const w = Math.max(1, Math.round(ratio ? cssWidth * ratio : Math.min(wideWidth * pixelScale, widthLimit)));
    const h = Math.max(1, Math.round(ratio ? cssHeight * ratio : w / viewportAspect));
    const size = w + 'x' + h;
    if (previousSize === size) return;
    previousSize = size;
    renderer.setSize(w, h);
    canvas.dataset.renderSize = size;
    const post = renderer.postProcess;
    if (post) {
      post.ssao = post.fxaa = !ratio;
      post.custom ??= roomLight();
      post.custom.uniforms.set(ratio ? [4 / w, 4 / h] : [0, 0]);
      canvas.dataset.fxaa = String(post.fxaa);
      canvas.dataset.occlusion = ratio ? 'contacts' : 'ssao';
    }
    const aspect = ratio ? viewportAspect : w / h;
    if (aspect !== previousAspect) {
      previousAspect = camera.aspect = aspect;
      if (tall) camera.fov = 2 * Math.atan(Math.tan(wideFov * Math.PI / 360) * (width / height) / aspect) * 180 / Math.PI;
      else camera.fov = wideFov;
      if (customProjection) camera.customProjection = undefined;
      camera.updateProjectionMatrix();
      if (customProjection) {
        mat4Multiply(customProjection, camera.projectionMatrix, correction);
        camera.customProjection = customProjection;
        camera.updateProjectionMatrix();
      } else {
        mat4Multiply(camera.projectionMatrix, camera.projectionMatrix, correction);
      }
    }
    canvas.dataset.customProjection = String(Boolean(customProjection));
    canvas.dataset.projectionMatrix = Array.from(camera.projectionMatrix).join(',');
  }

  let offset = spec.camera.offset;
  const lookHeight = spec.camera.lookHeight ?? 0;
  if (reference) {
    const [x, y] = reference.referenceTile;
    const position = vec3TransformMat4(vector(), reference.position, transform);
    offset = [position[0] - x, position[1] - groundHeight(x, y) - lookHeight, position[2] - y];
  }
  const follow = reference?.follow;
  const dialoguePosition = follow && vec3TransformMat4(vector(), follow.position, transform);
  const dialogueForward = follow && vec3TransformDirection(vector(),
    mat4Compose(matrix(), [0, 0, 0], follow.rotation, unitScale).subarray(8, 11), transform);
  const dialogueYaw = dialogueForward && Math.atan2(dialogueForward[0], dialogueForward[2]);

  function applyFrame({ x, y, direction, moving, hidden, people = [], props, elapsedMs, opacity = 1, cameraFocus, stageEvent, heroAnimation, animateEvents }, delta) {
    resize();
    canvas.style.opacity = opacity;
    details?.begin(x, y, animateEvents === true && !hidden && stageEvent == null);
    const openedSlots = interactiveProps?.update(props ?? [], details);
    canvas.dataset.openedProps = Array.isArray(openedSlots) ? openedSlots.join(',') : '';
    for (const record of actors.values()) record.root.visible = false;
    if (!hidden) {
      const hero = { key: 'hero', role: 0, x, y, direction, moving, animation: heroAnimation };
      const referenceTile = reference?.referenceTile;
      if (dialoguePosition && stageEvent === (reference.eventId ?? 476) && x === referenceTile[0] && y === referenceTile[1]) {
        Object.assign(hero, { x: dialoguePosition[0], y: dialoguePosition[2], yaw: dialogueYaw, moving: false });
      }
      updateActor(hero, delta);
    }
    for (const person of people) updateActor(person, delta);
    if (daylight) daylight.uniforms[14] = quiet.matches ? 0 : elapsedMs*.001;
    lamps?.update(elapsedMs, quiet.matches);
    const fx = cameraFocus?.x ?? x, fy = cameraFocus?.y ?? y;
    const distance = room ? interiorScale(sceneId, fx, fy, camera.aspect) : 1;
    camera.setPosition(fx + offset[0]*distance, groundHeight(fx, fy) + lookHeight + offset[1]*distance,
      fy + offset[2]*distance);
    if (room && camera.aspect<1.17) horizon ??= makeHorizon(scene,true);
    horizon?.place(camera,fx,fy);
    details?.align(camera);
    contacts.begin(camera, canvas.height);
    for (const {root,clip} of actors.values()) contacts.mark(root,clip,room);
    exitEffect?.update(elapsedMs, camera);
    wind?.update(elapsedMs);
    residence?.update(elapsedMs, quiet.matches);
    furnishings?.update(elapsedMs, quiet.matches);
  }

  async function prepareFirstFrame(frame) {
    if (!renderer.context.getExtension('KHR_parallel_shader_compile')) return;
    // Match the first draw's actual actor poses, camera, and auto-instanced batches.
    applyFrame(frame, 0);
    const list = new RenderList3D();
    list.autoInstanceThreshold = renderer.autoInstancing ? list.autoInstanceThreshold : 0;
    list.tiledLights = renderer.tiledLights;
    list.build(scene, camera);
    const receiveShadows = renderer.shadowsEnabled && list.shadowCasters.length > 0
      && list.directionalLights.some(light => light.castShadow);
    const color = { fog: Boolean(scene.fog), environment: Boolean(scene.environment), receiveShadows };
    const programs = [...list.opaque, ...list.transparent].map(({ mesh, material }) => ({ mesh, material, ...color }));
    if (receiveShadows) for (const mesh of list.shadowCasters) {
      if (mesh.geometry.topology !== 'triangles') continue;
      const groups = mesh.geometry.groups;
      const materials = Array.isArray(mesh.material) && groups.length
        ? groups.map(group => mesh.materialAt(group.materialIndex)) : [mesh.materialAt(0)];
      for (const material of materials) if (material.visible && !material.isDisposed && !material.billboard) {
        programs.push({ mesh, material, pass: 'shadow' });
      }
    }
    // The engine submits unique links together and waits using its completion query.
    try { await renderer.preparePrograms(programs); }
    catch (error) {
      if (disposed) return;
      if (renderer.isContextLost) throw error;
      console.warn(`Scene ${sceneId} program preparation did not complete`, error);
    }
  }

  function update(frame) {
    if (!visible || lost || disposed) return;
    const { elapsedMs } = frame;
    const delta = lastDraw === undefined ? 0 : Math.min(.1, Math.max(0, (elapsedMs - lastDraw) / 1000));
    lastDraw = elapsedMs;
    applyFrame(frame, delta);
    renderer.render(scene, camera);
    drawn = true;
    const active = [...actors.entries()].filter(([, record]) => record.root.visible);
    canvas.dataset.actors = active.map(([key]) => key).join(',');
    canvas.dataset.actorClips = active.map(([key, record]) => key + ':' + record.clip).join(',');
    canvas.dataset.openingPose = active.filter(([, record]) => record.person.animation)
      .map(([, record]) => `${record.person.animation.target}:${record.person.animation.picture}`).join(',');
    canvas.dataset.openingClips = active.filter(([, record]) => record.person.animation && record.action)
      .map(([, record]) => `${record.clip}:${record.action.time.toFixed(3)}`).join(',');
    canvas.dataset.skinnedModels = String(active.reduce((sum, [, actor]) => sum + actor.skins, 0));
    canvas.dataset.bones = String(active.reduce((sum, [, actor]) => sum + actor.bones, 0));
    canvas.dataset.contacts = String(contacts.count);
    canvas.dataset.nativeFrame = String(renderer.info.frame);
    canvas.dataset.drawCalls = String(renderer.info.drawCalls);
    canvas.dataset.triangles = String(renderer.info.triangles);
    canvas.dataset.shadowMaps = String(renderer.info.shadowMaps);
    canvas.dataset.wind = String(Boolean(wind?.enabled));
    canvas.dataset.ssao = String(Boolean(renderer.postProcess?.enabled && renderer.postProcess.ssao));
    canvas.dataset.cameraPose = [...camera.position, ...camera.quaternion].join(',');
    canvas.dataset.viewProjection = Array.from(camera.viewProjectionMatrix).join(',');
    canvas.dataset.sceneReady = 'true';
  }

  function pick(u, v) {
    if (!drawn || !visible) return;
    const nx = u * 2 - 1, ny = 1 - v * 2;
    const indicated = details?.pick(camera, nx, ny);
    if (indicated) return indicated;
    const foot = vector(), center = vector();
    for (const { person, root, clip } of actors.values()) {
      if (!root.visible || !person.interactive) continue;
      camera.worldToScreenPoint(foot, root.position);
      camera.worldToScreenPoint(center, [root.position[0], root.position[1] + (clip === 'sit' ? .67 : .82), root.position[2]]);
      const radius = Math.max(.025, Math.abs(foot[1] - center[1]));
      if (Math.abs(nx - center[0]) < radius * .58 && Math.abs(ny - center[1]) < radius * .88) {
        return { x: person.x, y: person.y };
      }
    }
    ray.setFromCamera(nx, ny, camera);
    const prop = interactiveProps?.pick({ ray });
    if (prop) return prop;
    const surface = nearestGround();
    const t = ((spec.groundY ?? 0) - ray.origin[1]) / ray.direction[1];
    const hit = surface?.point ?? (Number.isFinite(t) && t >= 0
      ? [ray.origin[0] + t * ray.direction[0], spec.groundY ?? 0, ray.origin[2] + t * ray.direction[2]] : undefined);
    if (!hit) return;
    if (exitEffect?.containsGroundPoint(hit[0], hit[2])
      || (exitAnchor && Math.hypot(hit[0] - exitAnchor[0], hit[2] - exitAnchor[2]) < .85)) return { exit: true };
    return { x: Math.round(hit[0]), y: Math.round(hit[2]) };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    contacts?.dispose();
    lamps?.dispose();
    horizon?.dispose();
    renderer?.dispose();
    wind?.dispose();
    details?.dispose();
    furnishings?.dispose();
    residence?.dispose();
    interactiveProps?.dispose?.();
    for (const variants of tints.values()) for (const material of variants.values()) material.dispose();
    terrainExtension?.geometry.dispose();
    assets.dispose();
    canvas.remove();
    viewport.classList.remove('scene3d-active', `${classKey}-active`);
  }

  try {
    if (requireInstancing && !instances) throw Error(`Scene ${sceneId} glTF must include native GPU instances.`);
    renderer = createWorldRenderer({ canvas, shadowAtlasSize: 4096, toneMapping: 'aces', exposure: .75,
      onContextLost() { lost = true; }, onContextRestored() { lost = false; } });
    contacts = createFootprints(scene, 32);
    if (room) {
      lamps = lightResidence(scene,sceneId);
      daylight = floorLight(sceneId);
      for (const surface of painted) if (/^(Ground_02|Inn foundation)$/.test(surface.name) && !surface.shader) {
        surface.shader = daylight;
        surface.touch();
      }
    }
    details = createRoomDetails(scene, sceneId, daylight);
    residence = createResidence(scene, sceneId, daylight);
    furnishings = createInterior(scene, sceneId, environment.scene);
    interactiveProps = prepareProps?.(environment, spec);
    canvas.dataset.interactiveProps = String(interactiveProps?.slots.length ?? 0);
    if (exitEffect) scene.addChild(exitEffect.node);
    const exitGroundCenter = exitEffect?.groundCenter ?? (exitAnchor && [exitAnchor[0], exitAnchor[2]]);
    if (exitGroundCenter) canvas.dataset.exitGroundCenter = exitGroundCenter.join(',');
    canvas.dataset.exitEffect = String(Boolean(exitEffect));
    wind = prepareWind(environment.scene);
    configurePost(renderer, spec.postEffects);
    if (room && renderer.postProcess) Object.assign(renderer.postProcess,
      { contrast: 1.017, saturation: .956, vignette: .29, ssaoIntensity: .69,
        bloom:true, bloomThreshold:.98, bloomKnee:.32, bloomIntensity:.066, bloomLevels:3 });
    canvas.dataset.vegetationMeshes = String(wind?.meshes ?? 0);
    canvas.dataset.vegetationInstances = String(wind?.instances ?? 0);
    canvas.dataset.bloom = String(Boolean(renderer.postProcess?.enabled && renderer.postProcess.bloom));
    canvas.dataset.fxaa = String(Boolean(renderer.postProcess?.enabled && renderer.postProcess.fxaa));
    viewport.insertBefore(canvas, overlay);
    viewport.classList.add('scene3d-active', `${classKey}-active`);
    resize();
  } catch (error) {
    dispose();
    throw error;
  }
  return {
    update, pick, propSlots: interactiveProps?.slots ?? [], dispose,
    prepareFirstFrame: warmFirstFrame ? prepareFirstFrame : undefined,
    setVisible(value) { visible = value; canvas.hidden = !value; },
  };
}
