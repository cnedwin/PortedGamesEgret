import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkCopy } from './check-engine-copies.mjs';

const revision = 'a'.repeat(40);
const engine = { '@egret/engine': './vendor/main.js' };
async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'game-engine-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await mkdir(join(dir, 'vendor'));
  const put = (name, text) => writeFile(join(dir, name), text);
  await Promise.all([
    put('vendor/SOURCE.md', 'Egret Engine community rebuild, commit `' + revision + '`'),
    put('vendor/importmap.json', JSON.stringify({ imports: engine })),
    put('vendor/main.js', 'export {};'),
    put('index.html', '<script type="importmap">' + JSON.stringify({ imports: engine }) + '</script>'),
  ]);
  return { dir, put };
}

test('checks the actual page map, optional target revision and its local files', async t => {
  const { dir, put } = await fixture(t);
  assert.equal(await checkCopy(dir), revision);
  await assert.rejects(checkCopy(dir, 'b'.repeat(40)), /revision/);
  await put('index.html', '<script type="importmap">{"imports":{}}</script>');
  await assert.rejects(checkCopy(dir), /import map/);
  await put('index.html', '<script src="./vendor/importmap.js"></script>');
  await put('vendor/importmap.js', 'const imports = {"@egret/engine":"./main.js"};');
  assert.equal(await checkCopy(dir, revision), revision);
  await rm(join(dir, 'vendor/main.js'));
  await assert.rejects(checkCopy(dir), /main\.js/);
});

test('rejects a stale launch bundle and a target outside vendor', async t => {
  const { dir, put } = await fixture(t);
  await mkdir(join(dir, 'bundle'));
  await put('bundle/manifest.json', JSON.stringify({ engine: 'b'.repeat(40) }));
  await assert.rejects(checkCopy(dir), /bundle/);
  const imports = { '@egret/engine': './vendor/../index.html' };
  await put('vendor/importmap.json', JSON.stringify({ imports }));
  await put('index.html', '<script type="importmap">' + JSON.stringify({ imports }) + '</script>');
  await assert.rejects(checkCopy(dir), /vendor target/);
});

test('follows re-exports, cycles and literal dynamic imports inside the engine', async t => {
  const { dir, put } = await fixture(t);
  await put('vendor/main.js', "export * from './core.js';");
  await put('vendor/core.js', "import './main.js';\nexport const load = () => import('./late.js');");
  await assert.rejects(checkCopy(dir), /late\.js/);
  await put('vendor/late.js', "import '@egret/runtime';");
  await assert.rejects(checkCopy(dir), /@egret\/runtime/);
  await put('vendor/late.js', 'export {};');
  assert.equal(await checkCopy(dir), revision);
});

test('inspect split chunks even when the game has the right import map and pin', async t => {
  const { dir, put } = await fixture(t);
  await mkdir(join(dir, 'bundle/play'), { recursive: true });
  await put('bundle/manifest.json', JSON.stringify({ engine: revision }));
  await put('bundle/play/main.mjs', "import '@egret/engine';");
  await put('bundle/play/chunk.js', "console.log('ENGINE_START_FAILED');");
  assert.equal(await checkCopy(dir), revision);
  await put('bundle/play/chunk.js', "throw new E('ENGINE_START_FAILED',{cause:e,cleanupErrors:r})");
  await assert.rejects(checkCopy(dir), /Bundled Egret runtime/);
});
