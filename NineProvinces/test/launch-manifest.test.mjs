import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root=new URL('../',import.meta.url),read=name=>readFileSync(new URL(name,root));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const manifest=JSON.parse(read('bundle/manifest.json'));

test('published content-addressed launch graph matches all generated files and input sources',()=>{
  assert.equal(manifest.schema,1);
  assert.equal(manifest.esbuild,'0.28.2');
  assert.ok(Object.hasOwn(manifest.inputs,'src/view3d/terrain-worker.mjs'),'independent module worker is part of the launch provenance');
  assert.ok(read('vendor/SOURCE.md').toString().includes('commit `'+manifest.engine+'`'));
  assert.deepEqual(readdirSync(new URL('bundle/',root)).sort(),[...Object.keys(manifest.outputs),'manifest.json'].sort());
  for(const [name,expected] of Object.entries(manifest.outputs))assert.equal(hash(read('bundle/'+name)),expected,name);
  for(const [name,expected] of Object.entries(manifest.inputs))assert.equal(hash(Buffer.from(read(name).toString('utf8').replace(/\r\n/g,'\n'))),expected,name);
});

test('launch preloads close over their actual static chunk graph, with no external runtime script URL',()=>{
  const names=new Set(Object.keys(manifest.outputs)),preloaded=new Set(manifest.preload),html=read('index.html').toString();
  assert.ok(preloaded.has(manifest.entry));assert.equal(manifest.graph[manifest.entry].entry,'src/main.mjs');
  assert.ok(html.includes(`./bundle/${manifest.entry}`));
  assert.ok(html.includes(JSON.stringify(manifest.preload)));
  assert.ok(html.includes("await import('./src/main.mjs')"));
  const imports=JSON.parse(read('vendor/importmap.json')).imports;
  assert.ok(Object.values(manifest.graph).some(item=>item.engineImports.length));
  for(const [name,item] of Object.entries(manifest.graph)){
    for(const {specifier} of item.engineImports){
      assert.match(specifier,/^@egret\//);
      assert.match(imports[specifier],/^\.\/vendor\//);
      assert.ok(read('bundle/'+name).toString().includes(specifier));
    }
    assert.ok(names.has(name));
    for(const link of item.dependencies){assert.ok(names.has(link.file));if(preloaded.has(name)&&link.kind==='import-statement')assert.ok(preloaded.has(link.file),`${name} -> ${link.file}`);}
  }
});
