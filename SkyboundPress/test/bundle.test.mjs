import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {check} from '../tools/bundle.mjs';

const read=file=>readFileSync(new URL('../'+file,import.meta.url));
const changed=(target,change)=>file=>file===target?change(read(file)):read(file);
const extraByte=bytes=>Buffer.concat([bytes,Buffer.from('\n')]);

test('the single browser bundle matches the source, engine, legal notices and page',()=>{
  const receipt=check();
  assert.ok(receipt.inputs['src/ui/signs.mjs']);
  assert.ok(receipt.inputs['vendor/engine/dist/web/world3d/index.js']);
  assert.ok(receipt.external.includes('@egret/engine/webgl2/world3d'));
  assert.ok(!receipt.inputs['vendor/engine/dist/web/world3d/WebGL2Renderer3D.js']);
  assert.ok(read('bundle/game.mjs').includes('"@egret/engine/webgl2/world3d"'));
  assert.ok(receipt.inputs['vendor/robust-predicates/LICENSE']);
  assert.ok(read('index.html').includes('./src/main.mjs'));
});

test('even a one-byte source, engine or output change invalidates the bundle',()=>{
  assert.throws(()=>check(changed('src/main.mjs',extraByte)),/Stale bundle inputs/);
  assert.throws(()=>check(changed('vendor/engine/dist/index.js',extraByte)),/Engine fingerprint/);
  assert.throws(()=>check(changed('bundle/game.mjs',extraByte)),/Bundle fingerprint/);
});

test('a missing input hash or stale entry URL is detected without rebuilding',()=>{
  assert.throws(()=>check(changed('bundle/manifest.json',bytes=>{
    const receipt=JSON.parse(bytes);
    delete receipt.inputs['src/ui/signs.mjs'];
    return JSON.stringify(receipt);
  })),/Bundle provenance/);
  assert.throws(()=>check(changed('index.html',bytes=>
    bytes.toString().replace(/game\.mjs\?v=[a-f0-9]{16}/,'game.mjs?v=0000000000000000')
  )),/Entry cache version/);
});
