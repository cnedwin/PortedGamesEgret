import {
  InstancedMesh3D, Mesh3D, Object3D, mat4Compose, mat4Multiply, quatFromEuler, vec3TransformMat4,
} from '@egret/engine/world3d';
import { readArt } from './art-transport.mjs';
import { addModelShadow } from './model-shadows.mjs';

const DIRECTORY = new URL('../assets/models/', import.meta.url);
const ROLES = [
  'soldier-rifle', 'soldier-rush', 'soldier-heavy', 'operator-hands',
  'weapon-rifle', 'weapon-pistol', 'weapon-marksman',
  'booth', 'terminal', 'supply-crate', 'truck', 'helicopter',
  'dam', 'plant', 'office', 'water-tower',
  'container', 'crate', 'barrier', 'sandbag', 'canopy', 'generator', 'console', 'pipe-rack',
  'cabinet', 'server', 'desk', 'sofa', 'transformer', 'barrel', 'pallet',
  'tyres', 'reel', 'forklift', 'penstock', 'grenade',
  'tree-oak', 'tree-fir',
  'bunk-bed', 'archive-shelf', 'workbench', 'desktop-set', 'worker-locker',
];
const ZERO = [0, 0, 0], ONE = [1, 1, 1];
const IDENTITY = [0, 0, 0, 1];
const emptyBounds = () => [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
const validBounds = bounds => bounds.every(Number.isFinite) && bounds.slice(0, 3).every((min, axis) => bounds[axis + 3] - min > 1e-6);

/** Keep each authored mesh and its material. Named parts may select whole glTF node branches. */
export function describeModel(scene, { yaw = 0, pitch = 0, parts = {} } = {}) {
  if (![yaw, pitch].every(Number.isFinite) || !parts || typeof parts !== 'object' || Array.isArray(parts)) {
    throw Error('Invalid visual model orientation or parts');
  }
  const sections = Object.fromEntries(Object.keys(parts).map(name => [name, { name, bounds: emptyBounds(), meshes: [] }]));
  const selectors = Object.entries(parts).map(([name, selector]) => {
    const names = Array.isArray(selector) ? selector : [selector];
    if (!names.length || !names.every(value => typeof value === 'string' && value.trim())) throw Error('Invalid mesh selector for ' + name);
    return [sections[name], new Set(names)];
  });
  const bounds = emptyBounds(), meshes = [];
  const rotation = quatFromEuler(new Float32Array(4), pitch, yaw, 0);
  const orientation = mat4Compose(new Float32Array(16), ZERO, rotation, ONE);
  const vertex = new Float32Array(3), point = new Float32Array(3);
  function include(target, range) {
    for (let axis = 0; axis < 3; axis++) {
      target[axis] = Math.min(target[axis], range[axis]);
      target[axis + 3] = Math.max(target[axis + 3], range[axis + 3]);
    }
  }
  scene.updateWorldMatrices();
  scene.traverse(node => {
    if (!node.visible) return false;
    if (!(node instanceof Mesh3D)) return;
    if (node.isInstanced || node.skeleton || node.geometry.morphTargets.length) throw Error('Visual model requires prepared rigid parts');
    const position = node.geometry.getAttribute('position');
    if (!position || position.itemSize !== 3 || !node.geometry.drawCount) return;
    const matrix = mat4Multiply(new Float32Array(16), orientation, node.matrixWorld);
    const range = emptyBounds();
    const vertices = position.data;
    for (let offset = 0; offset < vertices.length; offset += 3) {
      vertex[0] = vertices[offset];
      vertex[1] = vertices[offset + 1];
      vertex[2] = vertices[offset + 2];
      vec3TransformMat4(point, vertex, matrix);
      for (let axis = 0; axis < 3; axis++) {
        range[axis] = Math.min(range[axis], point[axis]);
        range[axis + 3] = Math.max(range[axis + 3], point[axis]);
      }
    }
    const mesh = { geometry: node.geometry, material: node.material, matrix };
    include(bounds, range);
    meshes.push(mesh);
    if (!selectors.length) return;
    const names = new Set();
    for (let ancestor = node; ancestor; ancestor = ancestor.parent) names.add(ancestor.name);
    for (const [section, accepted] of selectors) {
      if (![...accepted].some(name => names.has(name))) continue;
      include(section.bounds, range);
      section.meshes.push(mesh);
    }
  });
  if (!meshes.length || !validBounds(bounds)) throw Error('Visual model has no usable three-dimensional bounds');
  for (const section of Object.values(sections)) {
    if (!section.meshes.length || !validBounds(section.bounds)) throw Error('No usable geometry for model part ' + section.name);
  }
  return { bounds, meshes, parts: sections };
}

/** Required art opens the station. Late scenery has independent fallbacks and
 * a separate timeout. A shared file is fetched once, always at the earlier stage. */
export async function loadModels(loadGltf, {
  strict = false, timeoutMs = 90000, maxDurationMs = 600000, onProgress = () => {}, onPlan = () => {},
  deferRoles = [], concurrency = 6, signal: owner, firstRoles = [], onModel,
  revision = new URL(import.meta.url).searchParams.get('v'),
} = {}) {
  const models = {}, failures = {}, acquired = [];
  const lifetime = new AbortController();
  const bundle = { models, failures, dispose() {
    owner?.removeEventListener('abort',bundle.dispose);
    lifetime.abort();
    for (const asset of acquired.splice(0)) asset.dispose();
  } };
  if (owner?.aborted) throw owner.reason;
  owner?.addEventListener('abort',bundle.dispose,{once:true});
  const fail = () => {
    bundle.dispose();
    const error = new Error('The game art could not be loaded completely. Please reload to retry.');
    error.code = 'MODEL_LOAD_FAILED';
    error.failures = { ...failures };
    throw error;
  };
  function phase(){
    // Reset the inactivity limit on actual progress. A separate cap also
    // bounds pathological trickle traffic and a stuck decoder.
    const wave=new AbortController(),{signal}=wave;
    const cancel=()=>wave.abort(lifetime.signal.reason);
    const expire=()=>wave.abort(new DOMException('Art loading timed out','TimeoutError'));
    const cap=setTimeout(expire,maxDurationMs);
    let idle;
    function activity(){
      clearTimeout(idle);
      if(!signal.aborted)idle=setTimeout(expire,timeoutMs);
    }
    function finish(){
      clearTimeout(idle);
      clearTimeout(cap);
      lifetime.signal.removeEventListener('abort',cancel);
    }
    lifetime.signal.addEventListener('abort',cancel,{once:true});
    signal.addEventListener('abort',finish,{once:true});
    const deadline=new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}));
    deadline.catch(()=>{});
    activity();
    return {signal,deadline,activity,finish};
  }
  const first=phase();
  let manifest;
  try {
    const manifestUrl = new URL('index.json', DIRECTORY);
    if (revision) manifestUrl.searchParams.set('v', revision);
    manifest = await readArt(manifestUrl,{signal:first.signal,read:response=>response.json()});
    first.activity();
    if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) throw Error('Invalid visual model index');
  } catch (cause) {
    first.finish();
    failures.manifest = String(cause?.message ?? cause);
    if (strict) fail();
    return bundle;
  }
  const groups = new Map();
  for (const role of ROLES) {
    if (!Object.hasOwn(manifest,role)) {
      if (strict) failures[role] = 'Required game art is missing from the index';
      continue;
    }
    const file=manifest[role]?.file;
    if (typeof file !== 'string' || !/^[a-z0-9][a-z0-9_-]*(?:\.[a-z0-9_-]+)*\.glb$/i.test(file)) {
      failures[role]='Invalid GLB filename';
      continue;
    }
    if (!groups.has(file)) groups.set(file,[]);
    groups.get(file).push(role);
  }
  if(!groups.size)failures.manifest='The visual model index is empty';
  if(strict&&Object.keys(failures).length)fail();

  const later=new Set(deferRoles),start=[],background=[];
  for (const [file,roles] of groups) {
    (roles.every(r=>later.has(r))?background:start).push({file,roles});
  }
  if (firstRoles.length) {
    const rank = job => {
      const index = firstRoles.findIndex(role => job.roles.includes(role));
      return index < 0 ? firstRoles.length : index;
    };
    start.sort((a, b) => rank(a) - rank(b));
  }
  const total=start.reduce((n,item)=>n+item.roles.length,0);
  onPlan({start,background});
  let complete=0;
  onProgress({complete,total});
  async function run(jobs,limit,{signal,deadline,activity},onReady,schedule) {
    let cursor=0;
    async function worker() {
      while(cursor<jobs.length){
        const {file,roles}=jobs[cursor++];
        if(signal.aborted){
          for(const role of roles)failures[role]=String(signal.reason);
          continue;
        }
        const url=new URL(file,DIRECTORY);
        if(revision)url.searchParams.set('v',revision);
        let asset;
        try{
          const pending=loadGltf(url,{signal,maxBytes:24*1024*1024,schedule,onActivity:activity}).then(value=>{
            if(signal.aborted){value.dispose();throw signal.reason;}
            acquired.push(value);
            return value;
          });
          asset=await Promise.race([pending,deadline]);
          activity();
        }catch(cause){
          for(const role of roles)failures[role]=String(cause?.message??cause);
        }
        for(const role of roles){
          try{
            if(!asset)continue;
            const model=describeModel(asset.scene,manifest[role]);
            for (const [name,section] of Object.entries(model.parts)) section.name=role+'/'+name;
            models[role]={...model,name:role};
            if(!onReady)onModel?.(role,models[role]);
            if(onReady){
              const mount=()=>{
                if(signal.aborted)throw signal.reason;
                return onReady(models[role],signal,schedule);
              };
              if(schedule)await schedule('upload',mount);
              else await mount();
            }
          }catch(cause){
            delete models[role];
            failures[role]=String(cause?.message??cause);
          }finally{
            if(!onReady)onProgress({complete:++complete,total,role});
          }
        }
      }
    }
    await Promise.all(Array.from({length:Math.min(jobs.length,Math.max(1,limit|0))},worker));
  }
  await run(start,concurrency,first).finally(first.finish);
  if (strict && Object.keys(failures).length) fail();
  let pending;
  if(background.length)bundle.loadDeferred=(onReady=()=>{},stream)=>{
    if(lifetime.signal.aborted)return Promise.resolve();
    if(pending)return pending;
    const wave=phase();
    if(!stream)return pending=run(background,2,wave,onReady).finally(wave.finish);
    return pending=stream(background,(job,schedule)=>run([job],1,wave,onReady,schedule),wave.signal)
      .then(()=>{
        if(wave.signal.aborted)for(const {roles} of background)for(const role of roles)
          if(!models[role])failures[role]??=String(wave.signal.reason);
      }).finally(wave.finish);
  };
  return bundle;
}
/** Match a precomputed index stream to this exact assembled layout, including clipped panel variants. */
export function stationLayoutHash(geometry) {
  const xyz = geometry.getAttribute('position').data;
  const positions = new Uint32Array(xyz.buffer, xyz.byteOffset, xyz.length);
  const indices = geometry.index.data;
  let hash = 2166136261;
  for (let i = 0; i < positions.length; i++) hash = Math.imul(hash ^ positions[i], 16777619);
  for (let i = 0; i < indices.length; i++) hash = Math.imul(hash ^ indices[i], 16777619);
  return hash >>> 0;
}

const FIT_AXIS = { width: 0, height: 1, depth: 2 };

function modelFit(bounds, slot, stretch, align, fit) {
  const scale = bounds.slice(0, 3).map((min, axis) => (slot[axis + 3] - slot[axis]) / (bounds[axis + 3] - min));
  if (!stretch) {
    const factor = fit === 'contain' ? Math.min(...scale) : scale[FIT_AXIS[fit]];
    if (!Number.isFinite(factor) || factor <= 0) throw Error('Invalid model fit ' + fit);
    scale.fill(factor);
  }
  const position = scale.map((factor, axis) => {
    const space = slot[axis + 3] - slot[axis];
    const span = (bounds[axis + 3] - bounds[axis]) * factor;
    return slot[axis] - bounds[axis] * factor + (space - span) * align[axis];
  });
  return { position, scale };
}

/** Mount visual art beneath a native animated pivot. Slot bounds are local to that pivot. */
export function addModel(parent, model, slot, {
  stretch = false, fit = 'contain', align = [0.5, 0, 0.5], shadow = true, cull = true, transform,
} = {}) {
  if (!model) return null;
  let placement;
  if (transform) {
    const { scale, position } = transform;
    if (!Number.isFinite(scale) || scale <= 0 || !Array.isArray(position) ||
        position.length !== 3 || !position.every(Number.isFinite)) throw Error('Invalid model joint transform');
    placement = { position, scale: [scale, scale, scale] };
  } else {
    placement = modelFit(model.bounds, slot, stretch, align, fit);
  }
  const { position, scale } = placement;
  const group = new Object3D().setPosition(...position).setScale(...scale);
  group.name = model.name ?? 'Imported visual';
  for (const part of model.meshes) {
    const mesh = new Mesh3D(part.geometry, part.material).setMatrix(part.matrix);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.frustumCulled = cull;
    addModelShadow(mesh, shadow);
    group.addChild(mesh);
  }
  parent.addChild(group);
  return group;
}

/** Share the geometry and material across all matching station props, including the taller/longer variants. */
export function batchModels(parent, model, placements, {
  shadow = true, fit = 'contain', stretch = false, align = [0.5, 0, 0.5],
} = {}) {
  if (!model || !placements.length) return;
  const local = new Float32Array(16), world = new Float32Array(16), matrix = new Float32Array(16), turn = new Float32Array(4);
  const fitted = placements.map(({ slot, at, yaw = 0, fit: instanceFit = fit,
    stretch: instanceStretch = stretch, align: instanceAlign = align }) => {
    const { position, scale } = modelFit(model.bounds, slot, instanceStretch, instanceAlign, instanceFit);
    mat4Compose(local, position, IDENTITY, scale);
    mat4Compose(world, at, quatFromEuler(turn, 0, yaw, 0), ONE);
    return mat4Multiply(new Float32Array(16), world, local);
  });
  for (const part of model.meshes) {
    const mesh = new InstancedMesh3D(part.geometry, part.material, placements.length);
    mesh.name = model.name ?? 'Imported visual';
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    for (let index = 0; index < fitted.length; index++) mesh.setMatrixAt(index, mat4Multiply(matrix, fitted[index], part.matrix));
    addModelShadow(mesh, shadow);
    parent.addChild(mesh);
  }
}
