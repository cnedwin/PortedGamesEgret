import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { register } from 'node:module';
import { test } from 'node:test';

register('../tools/egret-resolve.mjs', import.meta.url);
const { createBoxGeometry3D, createPerspectiveCamera3D, createStandardMaterial3D, decodeMeshopt3D, loadGltf3D, Mesh3D, Object3D, Scene3D } = await import('@egret/engine/world3d');
const { addModel, batchModels, describeModel, loadModels } = await import('../src/asset-models.mjs');
const { repeatSceneModel } = await import('../src/scene-modules.mjs');
const { createGame } = await import('../src/sim.mjs');
const { createView } = await import('../src/view.mjs');

test('shipped GLBs match every manifest part and contain their buffers and textures', async () => {
  const directory = new URL('../assets/models/', import.meta.url);
  const manifest = JSON.parse(await readFile(new URL('index.json', directory), 'utf8'));
  const files = [...new Set(Object.values(manifest).map(entry => entry.file))].sort();
  assert(files.length > 0);
  assert.deepEqual((await readdir(directory)).filter(file => file.endsWith('.glb')).sort(), files);
  for (const file of files) {
    const bytes = await readFile(new URL(file, directory));
    assert.equal(bytes.toString('ascii', 0, 4), 'glTF', file);
    assert.equal(bytes.readUInt32LE(4), 2, file);
    assert.equal(bytes.readUInt32LE(8), bytes.length, file);
    assert.equal(bytes.readUInt32LE(16), 0x4e4f534a, file);
    const model = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
    assert(model.buffers.every(buffer => !buffer.uri), file + ' has an external buffer');
    assert(model.images.every(image => !image.uri && Number.isInteger(image.bufferView)), file + ' has an external texture');
    const nodes = new Set(model.nodes.map(node => node.name));
    for (const [role, entry] of Object.entries(manifest)) {
      if (entry.file !== file) continue;
      for (const selector of Object.values(entry.parts ?? {})) {
        for (const name of [selector].flat()) assert(nodes.has(name), role + ' is missing part ' + name);
      }
    }
  }
});

test('the compact art decodes to the exact original vertex, index and image bytes', async () => {
  const directory = new URL('../assets/models/', import.meta.url);
  const files = (await readdir(directory)).filter(file => file.endsWith('.glb')).sort();
  const payload = createHash('sha256');
  let total = 0;
  for (const file of files) {
    const bytes = await readFile(new URL(file, directory));
    total += bytes.length;
    const size = bytes.readUInt32LE(12);
    const doc = JSON.parse(bytes.toString('utf8', 20, 20 + size));
    const binary = bytes.subarray(28 + size);
    payload.update(file);
    for (const view of doc.bufferViews) {
      const packed = view.extensions?.EXT_meshopt_compression;
      const { buffer, byteOffset = 0, byteLength } = packed ?? view;
      assert.equal(buffer, 0, file);
      const stream = binary.subarray(byteOffset, byteOffset + byteLength);
      const raw = packed ? decodeMeshopt3D(stream, packed.count, packed.byteStride, packed.mode, packed.filter) : stream;
      assert.equal(raw.byteLength, view.byteLength, file);
      payload.update(raw);
    }
  }
  // SHA-256 of the ordered GLB names and all view data before transport packing at f06c68a4.
  assert.equal(payload.digest('hex'), 'acbcca67c51c0ca0a38d7a6db4cb16490752f903f548fb5bd56e99bb22d0734d');
  assert(total < 60_000_000, 'the 82 MB source art should not ship alongside its compressed streams');
});

test('a bundled entry can pin the manifest and model URLs to the same art revision', async t => {
  const urls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    urls.push(url);
    return { ok: true, json: async () => ({ barrel: { file: 'example.glb' } }) };
  });
  const art = await loadModels(async url => {
    urls.push(url);
    return { scene: source(), dispose() {} };
  }, { revision: 'art-20261213' });
  art.dispose();
  assert.deepEqual(urls.map(url => url.pathname.split('/').pop()), ['index.json', 'example.glb']);
  for (const url of urls) assert.equal(url.searchParams.get('v'), 'art-20261213');
});

function source() {
  const root = new Object3D();
  const pivot = new Object3D().setPosition(0, 0.5, 0);
  pivot.name = 'Helmet assembly';
  const box = new Mesh3D(
    createBoxGeometry3D({ width: 2, height: 1, depth: 1 }),
    createStandardMaterial3D({ color: 0xeaeaea }),
  );
  pivot.addChild(box);
  root.addChild(pivot);
  return root;
}

test('prepared hard surfaces retain face and vertex normal agreement after simplification', async () => {
  for (const name of ['container', 'truck', 'booth']) {
    const bytes = await readFile(new URL('../assets/models/' + name + '.glb', import.meta.url));
    const asset = await loadGltf3D(bytes, { decodeImage: async () => ({ width: 1, height: 1, data: new Uint8Array([255, 255, 255, 255]) }) });
    let corners = 0, surface = 0, reversedSurface = 0;
    asset.scene.traverse(node => {
      if (!(node instanceof Mesh3D)) return;
      const positions = node.geometry.getAttribute('position').data;
      const normals = node.geometry.getAttribute('normal').data, indices = node.geometry.index.data;
      for (let face = 0; face < indices.length; face += 3) {
        const offsets = [indices[face], indices[face + 1], indices[face + 2]].map(index => index * 3);
        const [a, b, c] = offsets;
        const ab = [0, 1, 2].map(axis => positions[b + axis] - positions[a + axis]);
        const ac = [0, 1, 2].map(axis => positions[c + axis] - positions[a + axis]);
        const normal = [ab[1]*ac[2]-ab[2]*ac[1], ab[2]*ac[0]-ab[0]*ac[2], ab[0]*ac[1]-ab[1]*ac[0]];
        const length = Math.hypot(...normal);
        if (length < 1e-12) continue;
        let agreement = 0;
        for (const offset of offsets) {
          corners++;
          agreement += normal[0]*normals[offset] + normal[1]*normals[offset + 1] + normal[2]*normals[offset + 2];
        }
        surface += length;
        if (agreement < -3e-5*length) reversedSurface += length;
      }
    });
    asset.dispose();
    assert(corners > 1000);
    // Weight by covered surface: a few tiny bevel faces must not outweigh a large folded wall.
    // This guards the observed collapse regression; actual PBR views remain part of acceptance.
    assert(reversedSurface / surface < 0.0025, name + ' has too much surface that disagrees with its smooth normals: ' + (100 * reversedSurface / surface).toFixed(2) + '%');
  }
});

test('a named render part fits its joint-local bounds and keeps the source material', () => {
  const model = describeModel(source(), {
    yaw: Math.PI / 2,
    parts: { head: 'Helmet assembly' },
  });
  const root = new Object3D();
  const head = addModel(root, model.parts.head, [-1, 0, -2, 1, 2, 2], { stretch: true });
  assert.equal(head.parent, root);
  assert.equal(head.children[0].material, model.parts.head.meshes[0].material);
  root.updateWorldMatrices();
  const matrix = head.children[0].matrixWorld;
  assert(Math.abs(matrix[13] - 1) < 1e-6);
});

test('variable-size stationary props keep one draw from the same model part', () => {
  const model = describeModel(source());
  const root = new Object3D();
  batchModels(root, model, [
    { at: [5, 0, 2], slot: [-1, 0, -0.5, 1, 1, 0.5] },
    { at: [-3, 2, -5], slot: [-2, 0, -1, 2, 2, 1], yaw: Math.PI / 2 },
  ]);
  assert.equal(root.children.length, 1);
  const batch = root.children[0];
  assert.equal(batch.count, 2);
  assert.deepEqual(Array.from(batch.instanceMatrices.slice(28, 31)), [-3, 3, -5]);
});

test('an authored joint transform uses one shared scale without squeezing the part', () => {
  const model = describeModel(source());
  const root = new Object3D();
  const group = addModel(root, model, [-0.1, 0, -1, 0.1, 4, 1], {
    transform: { scale: 2, position: [3, -0.5, 7] },
  });
  assert.deepEqual(Array.from(group.scale), [2, 2, 2]);
  root.updateWorldMatrices();
  assert.deepEqual(Array.from(group.children[0].matrixWorld.slice(12, 15)), [3, 0.5, 7]);
});

test('props preserve their aspect ratios by default and can fit one chosen axis', () => {
  const model = describeModel(source());
  const root = new Object3D();
  batchModels(root, model, [
    { at: [0, 0, 0], slot: [-0.2, 0, -2, 0.2, 3, 2] },
    { at: [6, 0, 0], slot: [-2, 0, -2, 2, 3, 2], fit: 'height' },
  ]);
  const first = root.children[0].instanceMatrices;
  for (const index of [0, 5, 10]) assert(Math.abs(first[index] - 0.2) < 1e-6);
  for (const index of [16, 21, 26]) assert(Math.abs(first[index] - 3) < 1e-6);
});

test('long station modules retain their original cross-section and share their material', () => {
  const model = describeModel(source()), original = model.bounds.slice();
  const repeated = repeatSceneModel(model, 2, 6, 2);
  const spans = repeated.bounds.slice(0, 3).map((min, axis) => repeated.bounds[axis + 3] - min);
  for (const [axis, expected] of [4, 2, 6].entries()) assert(Math.abs(spans[axis] - expected) < 1e-5);
  assert.equal(repeated.meshes[0].material, model.meshes[0].material);
  assert.deepEqual(model.bounds, original);
});

test('a missing role or invalid filename keeps the other visual replacements usable', async (t) => {
  let loads = 0, disposals = 0;
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => ({
    barrel: { file: 'shared.glb' },
    crate: { file: 'shared.glb' },
    booth: { file: '../outside.glb' },
    ignored: { file: 'never.glb' },
  }) }));
  const bundle = await loadModels(async url => {
    assert(url.pathname.endsWith('/shared.glb'));
    loads++;
    return { scene: source(), dispose() { disposals++; } };
  });
  assert.deepEqual(Object.keys(bundle.models).sort(), ['barrel', 'crate']);
  assert.deepEqual(Object.keys(bundle.failures), ['booth']);
  assert.equal(loads, 1);
  bundle.dispose();
  assert.equal(disposals, 1);
});

test('a production load failure releases completed art and prevents a mixed-generation scene', async (t) => {
  let disposals = 0;
  const manifest = JSON.parse(await readFile(new URL('../assets/models/index.json', import.meta.url), 'utf8'));
  const fixture = Object.fromEntries(Object.keys(manifest).map(role => [role, { file: role === 'crate' ? 'failed.glb' : 'ready.glb' }]));
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => fixture }));
  await assert.rejects(loadModels(async url => {
    if (url.pathname.endsWith('/failed.glb')) throw Error('Download interrupted');
    return { scene: source(), dispose() { disposals++; } };
  }, { strict: true }), error => error.code === 'MODEL_LOAD_FAILED' && error.failures.crate.includes('Download interrupted'));
  assert.equal(disposals, 1);
  delete fixture['soldier-heavy'];
  await assert.rejects(loadModels(async () => { throw Error('Should reject the incomplete index before downloading'); }, { strict: true }),
    error => error.code === 'MODEL_LOAD_FAILED' && error.failures['soldier-heavy'].includes('missing'));
});

test('imported scene props and replacements follow the existing drawing and reload pivots', () => {
  const sourceModel = describeModel(source(), { parts: { upper: 'Helmet assembly', body: 'Helmet assembly', lid: 'Helmet assembly' } });
  const named = name => ({ ...sourceModel, name });
  const scene = new Scene3D();
  const camera = createPerspectiveCamera3D({ near: 0.03, far: 460 });
  scene.addChild(camera);
  const view = createView(scene, camera, { models: {
    container: named('test-container'), truck: named('test-truck'), sandbag: named('test-sandbag'),
    'soldier-rifle': named('test-soldier'), 'weapon-rifle': named('test-rifle'),
    'weapon-marksman': named('test-marksman'), 'supply-crate': named('test-supply'),
  } });
  const game = createGame({ seed: 1 });
  view.attach(game);
  view.update(0.016, game, 'play', 0.016);
  const counts = {};
  for (const node of scene.children.filter(node => /^test-/.test(node.name))) {
    counts[node.name] = (counts[node.name] ?? 0) + node.count;
  }
  assert.deepEqual(counts, { 'test-sandbag': 14, 'test-container': 18, 'test-truck': 3 });

  const rifle = camera.children[0].children.find(node => node.name === 'weapon-rifle');
  const magazine = rifle.children.find(node => node.name === 'magazine');
  const optic = rifle.getObjectByName('reflex-sight-housing');
  const dot = rifle.getObjectByName('reflex-sight-reticle');
  const glass = rifle.getObjectByName('reflex-sight-window');
  assert.equal(optic.material.shader.objectSpace, true);
  assert.ok(!dot.material.shader && !glass.material.shader);
  const aimPoint = Array.from(dot.position);
  const initialHeight = magazine.position[1];
  view.gun.reload(1);
  game.weapons.rifle.reloading = 0.55;
  view.update(0.016, game, 'play', 0.032);
  assert(magazine.position[1] < initialHeight);
  assert.equal(magazine.parent, rifle);
  assert.deepEqual(Array.from(dot.position), aimPoint);
  assert.deepEqual(Array.from(optic.position), aimPoint);
  assert(rifle.children.some(node => node.children.some(child => child.name === 'body')));

  const crate = game.crates[0];
  const crateNode = scene.children.find(node =>
    Math.abs(node.position[0] - crate.x) < 1e-3 && Math.abs(node.position[2] - crate.z) < 1e-3 &&
    node.children.some(child => child.children.some(mesh => mesh.name === 'lid')));
  const lid = crateNode.children.find(node => node.children.some(mesh => mesh.name === 'lid'));
  const closed = Array.from(lid.quaternion);
  const lidMesh = lid.children[0].children[0], bounds = lidMesh.geometry.boundingBox;
  const front = [(bounds[0] + bounds[3]) / 2, bounds[4], bounds[2]];
  const frontHeight = () => {
    scene.updateWorldMatrices();
    const matrix = lidMesh.matrixWorld;
    return matrix[1] * front[0] + matrix[5] * front[1] + matrix[9] * front[2] + matrix[13];
  };
  const closedFront = frontHeight();
  crate.opened = true;
  const enemy = game.enemies.find(enemy => enemy.kind === 'rifle');
  enemy.dead = true;
  enemy.fallYaw = 0;
  game.player.weapon = 'marksman';
  game.player.aim = 1;
  view.update(0.016, game, 'play', 0.048);
  assert.notDeepEqual(Array.from(lid.quaternion), closed);
  assert(frontHeight() > closedFront, 'The opened lid must lift away from its contents');
  assert.equal(camera.children[0].children.find(node => node.name === 'weapon-marksman').visible, false);
});

test('room downloads never delay the first scene, shared files always travel in the first wave',async t=>{
  const fixture={desk:{file:'desk.glb'},console:{file:'desk.glb'},workbench:{file:'bench.glb'},sofa:{file:'sofa.glb'}};
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>fixture}));
  const calls=[],stages=[],mounted=[];
  let pending=0,peak=0,freed=0;
  const art=await loadModels(async url=>{
    calls.push(url.pathname.split('/').at(-1));
    peak=Math.max(peak,++pending);
    await new Promise(r=>setImmediate(r));
    pending--;
    if(url.pathname.endsWith('/sofa.glb'))throw Error('network unavailable');
    return {scene:source(),dispose(){freed++;}};
  },{deferRoles:['desk','workbench','sofa'],onProgress:p=>stages.push(p),concurrency:1});
  assert.deepEqual(calls,['desk.glb']);
  assert.deepEqual(Object.keys(art.models).sort(),['console','desk']);
  assert.equal(stages.at(-1).total,2);
  const first=art.loadDeferred(model=>mounted.push(model.name));
  assert.equal(first,art.loadDeferred());
  await first;
  assert.equal(calls.length,3);
  assert.deepEqual(mounted,['workbench']);
  assert.match(art.failures.sofa,/network unavailable/);
  assert.equal(peak,2);
  assert.equal(stages.at(-1).complete,2);
  art.dispose();art.dispose();assert.equal(freed,2);
});

test('disposing a station cancels deferred loading and releases any late decoder result',async t=>{
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>({sofa:{file:'sofa.glb'}})}));
  let finish,freed=0,signal;
  const art=await loadModels((url,opts)=>new Promise(resolve=>{signal=opts.signal;finish=resolve;}),{deferRoles:['sofa']});
  const later=art.loadDeferred(()=>assert.fail('cannot mount onto a closed scene'));
  art.dispose();
  assert.ok(signal.aborted);
  finish({scene:source(),dispose(){freed++;}});
  await later;
  assert.equal(freed,1);
  assert.deepEqual(art.models,{});
});

test('a stalled initial request times out even on browsers without AbortSignal.any',async t=>{
  const any=Object.getOwnPropertyDescriptor(AbortSignal,'any');
  if(any){
    delete AbortSignal.any;
    t.after(()=>Object.defineProperty(AbortSignal,'any',any));
  }
  let signal;
  t.mock.method(globalThis,'fetch',async(_,opts)=>{
    signal=opts.signal;
    return new Promise(()=>{});
  });
  const guard=setTimeout(()=>{},1000);
  t.after(()=>clearTimeout(guard));
  await assert.rejects(loadModels(null,{strict:true,timeoutMs:10}),e=>e.code==='MODEL_LOAD_FAILED'&&!!e.failures.manifest);
  assert.ok(signal.aborted);
  assert.equal(signal.reason.name,'TimeoutError');
});

test('leaving while first art is decoding aborts the request and releases late results once',async t=>{
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>({sofa:{file:'sofa.glb'}})}));
  const owner=new AbortController();
  let finish,freed=0,request;
  const started=Promise.withResolvers();
  const loading=loadModels((url,opts)=>new Promise(resolve=>{
    request=opts.signal;finish=resolve;started.resolve();
  }),{signal:owner.signal});
  await started.promise;
  owner.abort();
  assert.equal(request.aborted,true);
  finish({scene:source(),dispose(){freed++;}});
  const art=await loading;
  assert.deepEqual(art.models,{});
  art.dispose();
  assert.equal(freed,1);
});

test('the model index retries a transient refusal without losing the revision',async t=>{
  const requests=[];
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    requests.push([url.search,init.cache]);
    if(requests.length===1)return new Response(null,{status:503,headers:{'Retry-After':'0'}});
    return Response.json({barrel:{file:'ok.glb'}});
  });
  const art=await loadModels(async()=>({scene:source(),dispose(){}}),{revision:'demo'});
  assert.deepEqual(Object.keys(art.models),['barrel']);
  assert.deepEqual(requests,[['?v=demo','reload'],['?v=demo','reload']]);
  art.dispose();
});

test('the model index does not retry a missing file or malformed JSON',async t=>{
  for(const refuse of [()=>new Response(null,{status:404}),()=>new Response('{')]){
    let attempts=0;
    const hook=t.mock.method(globalThis,'fetch',async()=>{attempts++;return refuse();});
    await assert.rejects(loadModels(null,{strict:true}),e=>!!e.failures?.manifest);
    assert.equal(attempts,1);
    hook.mock.restore();
  }
});

test('steady model bytes outlive the old phase deadline but remain bounded',async t=>{
  const {createArtTransport}=await import('../src/art-transport.mjs');
  t.mock.method(globalThis,'fetch',async()=>Response.json({sofa:{file:'slow.glb'}}));
  const next=()=>new Promise(resolve=>setImmediate(resolve));
  const bytes=Uint8Array.of(1,2,3,4,5,6,7,8,9,10);
  const files={'slow.glb':{size:10,sha:createHash('sha256').update(bytes).digest('hex')}};
  t.mock.timers.enable({apis:['setTimeout']});
  for(const [cap,expected] of [[600000,true],[110000,false]]){
    const started=Promise.withResolvers();
    let body;
    const load=createArtTransport({files,
      request:async(_,init)=>{
        started.resolve(init.signal);
        return new Response(new ReadableStream({start(controller){body=controller;}}));
      },
      decode:async()=>({scene:source(),dispose(){}}),
    });
    const pending=loadModels(load,{maxDurationMs:cap});
    const signal=await started.promise;
    await next();
    for(const byte of bytes){
      t.mock.timers.tick(12000);
      await next();
      if(signal.aborted)break;
      body.enqueue(Uint8Array.of(byte));
      await next();
    }
    if(!signal.aborted)body.close();
    const art=await pending;
    assert.equal(Boolean(art.models.sofa),expected);
    if(!expected)assert.equal(signal.reason.name,'TimeoutError');
    art.dispose();
  }
});
