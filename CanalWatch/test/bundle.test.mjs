import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const path = file => new URL('../'+file,import.meta.url);
const text = async file => (await readFile(path(file),'utf8')).replaceAll('\r\n','\n');
const sha = data => createHash('sha256').update(data).digest('hex');
test('Canal Watch production, lazy World3D scene, score worker and artwork match their sources',async()=>{
  const m=JSON.parse(await text('bundle/manifest.json'));
  assert.equal(m.engine,JSON.parse(await text('engine-files.json')).revision);
  assert.match(await text('bundle/' + m.entry), /from\s*['"]@egret\/engine/);
  assert.equal(m.esbuild,'0.28.2');
  const host=await text('index.html');
  assert.ok(host.includes("'./bundle/"+m.entry+"'"));
  assert.ok(host.includes("'./src/main.mjs'"));
  for(const name of ['src/main.mjs','src/river/scene.mjs','src/sound.mjs','src/sim/campaign.mjs',
    'vendor/importmap.json','index.html','style.css','tools/bundle.mjs'])assert.ok(m.inputs[name],name);
  for(const [file,hash] of Object.entries(m.inputs))assert.equal(sha(await text(file)),hash,'Rebuild after editing '+file);
  assert.deepEqual((await readdir(path('bundle'))).sort(),[...Object.keys(m.outputs),'manifest.json'].sort());
  assert.notEqual(m.entry,m.river);
  const scripts=[];
  for(const [name,hash] of Object.entries(m.outputs)){
    const code=await text('bundle/'+name);
    assert.equal(sha(code),hash,name);
    scripts.push(code);
  }
  for(const key of [m.worker,m.river]) {
    assert.ok(m.outputs[key],key);
    assert.ok(scripts.some(script=>script.includes('./'+key)),key);
  }
  const files=(await readdir(path('assets'),{recursive:true})).filter(name=>/\.(webp|png|glb|bin)$/.test(name));
  assert.deepEqual(files.sort(),Object.keys(m.assets));
  for(const [name,hash] of Object.entries(m.assets))assert.equal(sha(await readFile(path('assets/'+name))),hash,name);
});
