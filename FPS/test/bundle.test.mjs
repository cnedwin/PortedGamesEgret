import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const read = name => readFile(new URL('../'+name, import.meta.url));
const sha = data => createHash('sha256').update(data).digest('hex');
const text = async name => (await read(name)).toString().replaceAll('\r\n', '\n');

test('published chunks, engine, source and artwork have one consistent version',async()=>{
  const manifest=JSON.parse(await read('bundle/manifest.json'));
  assert.equal(manifest.engine,JSON.parse(await read('engine-files.json')).revision);
  assert.equal(manifest.esbuild,'0.28.2');
  const page=await text('index.html');
  assert.ok(page.includes("'./bundle/"+manifest.entry+"'"));
  assert.match(page,/source.*===\s*['"]1['"]/);
  assert.ok(manifest.inputs['src/main.mjs']);
  assert.ok(manifest.inputs['src/asset-models.mjs']);
  assert.ok(manifest.inputs['vendor/importmap.json']);
  assert.ok(Object.keys(manifest.inputs).some(key=>key.startsWith('vendor/engine/')));
  for(const [name,hash] of Object.entries(manifest.inputs)){
    assert.equal(sha(await text(name)),hash,'Rebuild FPS bundle after changing '+name);
  }
  const assets=JSON.parse(await read('assets/models/index.json'));
  const expected=['index.json',...new Set(Object.values(assets).map(a=>a.file))].sort();
  assert.deepEqual(Object.keys(manifest.models),expected);
  for(const name of expected)assert.equal(sha(name.endsWith('.json')?await text('assets/models/'+name):await read('assets/models/'+name)),manifest.models[name],name);
  const {MODEL_FILES}=await import('../src/art-revision.mjs');
  const glbs=expected.filter(name=>name.endsWith('.glb'));
  assert.deepEqual(Object.keys(MODEL_FILES),glbs);
  for(const file of glbs){
    assert.equal(MODEL_FILES[file].sha,manifest.models[file]);
    assert.equal(MODEL_FILES[file].size,(await read('assets/models/'+file)).length);
  }
  const revision=sha(JSON.stringify(manifest.models)).slice(0,16);
  assert.ok((await text('src/art-revision.mjs')).includes("'"+revision+"'"));
  assert.equal(sha(await read('assets/station.lod')),manifest.detail);
  assert.ok((await text('src/art-revision.mjs')).includes("'"+manifest.detail.slice(0,16)+"'"));
  const outputs=Object.keys(manifest.outputs);
  assert.deepEqual((await readdir(new URL('../bundle/',import.meta.url))).sort(),[...outputs,'manifest.json'].sort());
  assert.ok(outputs.includes(manifest.entry));
  const entry=await text('bundle/'+manifest.entry);
  assert.match(manifest.workerFile,/^surfaces-[A-Z0-9]+\.mjs$/);
  assert.match(manifest.shadowWorkerFile,/^shadow-[A-Z0-9]+\.mjs$/);
  assert.match(manifest.panelWorkerFile,/^panels-[A-Z0-9]+\.mjs$/);
  assert.equal(manifest.entry,'game-'+sha(entry).slice(0,16).toUpperCase()+'.mjs');
  assert.ok(!entry.includes('__PANEL_WORKER__'));
  assert.deepEqual([...page.matchAll(/'\.\/bundle\/(game-[A-Z0-9]+\.mjs)'/g)].map(m=>m[1]),[manifest.entry]);
  for(const [source,file] of [['surface',manifest.workerFile],['shadow',manifest.shadowWorkerFile],['panels',manifest.panelWorkerFile]]){
    assert.ok(manifest.inputs['src/'+source+'-worker.mjs']);
    assert.ok(outputs.includes(file));
    assert.ok(entry.includes('./'+file),'missing relative worker URL for '+file);
  }
  assert.ok(manifest.outputs['worker-world3d.mjs']);
  // Each named binding used in a worker must exist both in the standalone
  // static copy and in the public module forwarded by the Pages export.
  await import('../vendor/node-register.mjs');
  const localWorld = await import('../bundle/worker-world3d.mjs');
  const contract = await import('../tools/worker-world3d.mjs');
  const publicWorld = await import('@egret/engine/world3d');
  assert.deepEqual(Object.keys(localWorld), Object.keys(contract));
  for (const key of Object.keys(contract)) {
    assert.equal(typeof localWorld[key], 'function', key);
    assert.equal(contract[key], publicWorld[key], key);
  }
  assert.match(entry,/from\s*["']@egret\/engine/);
  for(const worker of [manifest.workerFile,manifest.shadowWorkerFile,manifest.panelWorkerFile]){
    const code=await text('bundle/'+worker);
    if(worker!==manifest.shadowWorkerFile)assert.ok(code.includes('./worker-world3d.mjs'));
    assert.doesNotMatch(code,/from\s*["'](?:@egret\/|#egret-|\.\/chunk-)/,'workers have no document import map');
  }
  for(const name of outputs){
    const code=await text('bundle/'+name);
    assert.equal(sha(code),manifest.outputs[name],name);
    for(const [,chunk] of code.matchAll(/["']\.\/(chunk-[A-Z0-9]+\.mjs)["']/g))
      assert.ok(outputs.includes(chunk),'unpublished dependency '+chunk);
  }
});
