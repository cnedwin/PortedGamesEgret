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
  assert.ok(manifest.panelSharedChunks.length,'panel generation must reuse Egret');
  for(const file of [manifest.entry,manifest.panelWorkerFile]){
    const modules=new Set([file]);
    for(const module of modules){
      const code=await text('bundle/'+module);
      for(const [,part] of code.matchAll(/\b(?:from|import)\s*["']\.\/(chunk-[A-Z0-9]+\.mjs)["']/g))modules.add(part);
    }
    for(const part of manifest.panelSharedChunks){
      assert.ok(outputs.includes(part) && modules.has(part),file+' must import '+part);
    }
  }
  for(const name of outputs){
    const code=await text('bundle/'+name);
    assert.equal(sha(code),manifest.outputs[name],name);
    for(const [,chunk] of code.matchAll(/["']\.\/(chunk-[A-Z0-9]+\.mjs)["']/g))
      assert.ok(outputs.includes(chunk),'unpublished dependency '+chunk);
  }
});
