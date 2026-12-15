// 引擎副本与页面的 import map 必须一致，游戏用到的每个引擎入口都要在副本里。
// The engine copy and the page's import map must agree, and every engine entry the game imports must be in the copy.
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test("the page's import map is the one the engine copy came with", async () => {
  const page = await read('../index.html'),
    pasted = JSON.parse(/<script type="importmap">([\s\S]*?)<\/script>/.exec(page)[1]);
  assert.deepEqual(pasted, JSON.parse(await read('../vendor/importmap.json')));
});

test('every engine entry the game imports is in the copy', async () => {
  const { imports } = JSON.parse(await read('../vendor/importmap.json')),
    asked = new Set();
  const root = new URL('../src/', import.meta.url);
  for (const name of await readdir(root, { recursive: true })) {
    if (!name.endsWith('.mjs')) continue;
    const source = await readFile(new URL(name, root), 'utf8');
    for (const [, entry] of source.matchAll(/from\s+['"](@egret\/[^'"]+)['"]/g)) asked.add(entry);
  }
  for (const name of ['@egret/engine', '@egret/engine/world3d', '@egret/engine/webgl2/world3d',
    '@egret/engine/web/kit', '@egret/engine/web/audio']) assert.ok(asked.has(name), name);
  for (const entry of asked) {
    assert.ok(imports[entry], `${entry} is not in vendor/importmap.json`);
    await read('../' + imports[entry]);
  }
  // The rules stay free of the engine and the page, so they run in Node as they are.
  const rules = await read('../src/sim/game.mjs');
  assert.ok(!/\b(document|window|localStorage)\b/.test(rules.replace(/\/\/.*$/gm, '')));
  assert.ok(!/from '@egret/.test(rules));
});
