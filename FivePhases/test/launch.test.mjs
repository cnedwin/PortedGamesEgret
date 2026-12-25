import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const base = new URL('../', import.meta.url);
function load(path) {
  assert.ok(!path.split('/').includes('..') && !/[\\:#?%]/.test(path) && !path.startsWith('/'));
  return readFileSync(new URL(path, base),'utf8').replace(/\r\n/g,'\n');
}

test('the release is built with this game, the pinned engine and the licensed portrait runtime', () => {
  const { schema, engine, inputs, outputs } = JSON.parse(load('bundle/manifest.json'));
  assert.equal(schema,1);
  assert.equal(engine,JSON.parse(load('engine-files.json')).revision);
  for (const input of ['src/main.mjs','src/view/art-url.mjs','src/view/spine43-portrait.mjs',
    'src/view/phase-shader-built.mjs','vendor/spine/dist/index.js','vendor/spine/dist/web.js']) {
    assert.ok(inputs[input],input);
  }
  for (const group of [inputs,outputs]) for (const [file,hash] of Object.entries(group)) {
    assert.equal(createHash('sha256').update(load(file)).digest('hex'),hash,'Rebuild for '+file);
  }
  const actual = readdirSync(new URL('bundle/play/',base)).map(file=>'bundle/play/'+file).sort();
  assert.deepEqual(actual,Object.keys(outputs).sort());
  const page=load('index.html');
  for (const match of page.matchAll(/rel="modulepreload" href="\.\/([^"]+)"/g)) {
    assert.ok(outputs[match[1]],'missing preload '+match[1]);
  }
  assert.ok(outputs['bundle/play/main.mjs']);
  for(const path of ['docs/SPINE-RUNTIMES-LICENSE.txt','vendor/@esotericsoftware__spine-core/LICENSE']) {
    assert.ok(page.includes(path) && load(path).includes('Spine'));
  }
});
