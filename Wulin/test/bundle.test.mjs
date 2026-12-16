import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { sourceHash } from '../tools/bundle.mjs';

const read = file => fs.readFileSync(new URL('../'+file,import.meta.url));
test('the release matches the authoring tree including split 3D modules',()=>{
  const record=JSON.parse(read('build/wulin.json'));
  assert.equal(record.inputs,sourceHash(),'Run node tools/bundle.mjs after changing source or engine files.');
  const html=read('index.html').toString();
  const paths=record.initial.map(input=>new URL(input,'https://example.org/Wulin/').pathname.split('/').at(-1));
  assert.ok(paths.includes('main.js'));
  assert.ok(paths.every(path=>!/(?:seat|stage|realm|arena|webgpu|webgl2renderer3d)/i.test(path)));
  assert.ok(paths.reduce((n,k)=>n+record.files[k].bytes,0)<1200000);
  for(const src of record.initial) assert.ok(html.includes('rel="modulepreload" href="'+src+'"'),src);
  assert.ok(html.includes("import('./build/main.js?v="+record.files['main.js'].sha256.slice(0,12)+"')"));
  for(const [name,entry] of Object.entries(record.files)){
    const buffer=read('build/'+name);
    assert.equal(buffer.length,entry.bytes);
    assert.equal(createHash('sha256').update(buffer).digest('hex'),entry.sha256,name);
    for(const match of buffer.toString().matchAll(/["']\.\/(part-[\w-]+\.js)["']/g))assert.ok(record.files[match[1]],match[1]);
  }
});
