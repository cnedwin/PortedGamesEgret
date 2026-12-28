import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const path = f => new URL('../' + f, import.meta.url);
const text = async file => (await readFile(path(file), 'utf8')).replaceAll('\r\n','\n');
const sha = data => createHash('sha256').update(data).digest('hex');

test('host, terrain, clouds, music and bundled game share a single engine & model revision', async () => {
  const m = JSON.parse(await text('bundle/manifest.json'));
  assert.equal(m.engine, JSON.parse(await text('engine-files.json')).revision);
  assert.match(await text('bundle/' + m.entry), /from\s*['"]@egret\/engine/);
  assert.equal(m.esbuild, '0.28.2');
  assert.ok((await text('index.html')).includes("'./bundle/" + m.entry + "'"));
  assert.deepEqual(Object.keys(m.workers).sort(), ['clouds','music','terrain']);
  assert.deepEqual((await readdir(path('bundle'))).sort(), [...Object.keys(m.outputs),'manifest.json'].sort());
  const files = [];
  for (const [name, hash] of Object.entries(m.outputs)) {
    const code = await text('bundle/' + name);
    files.push(code);
    assert.equal(sha(code), hash, name);
  }
  assert.ok(m.outputs['worker-world3d.mjs']);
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
  const workerURLs = await import('../bundle/workers.mjs');
  assert.ok(files.some(code => code.includes('./workers.mjs')));
  for (const [name, worker] of Object.entries(m.workers)) {
    assert.ok(m.outputs[worker]);
    assert.equal(workerURLs[name + 'WorkerURL'].href, path('bundle/' + worker).href);
    if(name!=='music')assert.ok((await text('bundle/' + worker)).includes('./worker-world3d.mjs'));
    assert.doesNotMatch(await text('bundle/' + worker), /from\s*['"]@egret\//);
  }
  for (const name of ['src/main.mjs', 'src/world/skyWorker.mjs', 'src/world/tileWorker.mjs', 'src/audio/musicWorker.mjs', 'vendor/importmap.json'])
    assert.ok(m.inputs[name], name);
  for (const [name, hash] of Object.entries(m.inputs))
    assert.equal(sha(await text(name)), hash, 'Rebuild TeaHorseRoad after editing ' + name);
  assert.deepEqual((await readdir(path('assets/models'))).filter(x => x.endsWith('.glb')).sort(), Object.keys(m.models));
  for (const [name, hash] of Object.entries(m.terrain))
    assert.equal(sha(await readFile(path('assets/terrain/' + name))), hash, name);
  for (const [name, hash] of Object.entries(m.models))
    assert.equal(sha(await readFile(path('assets/models/' + name))), hash, name);
});
