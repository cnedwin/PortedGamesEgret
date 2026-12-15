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
  for (const folder of ['../src/', '../src/sim/', '../src/river/'])
    for (const name of await readdir(new URL(folder, import.meta.url)))
      if (name.endsWith('.mjs')) for (const [, entry] of (await read(folder + name)).matchAll(/from '(@egret\/[^']+)'/g)) asked.add(entry);
  for (const entry of ['@egret/engine/play', '@egret/engine/world3d', '@egret/engine/webgl2/world3d'])
    assert.ok(asked.has(entry), 'Expected local game source to use ' + entry);
  const { MAP } = await import('../vendor/node-resolve.mjs');
  assert.deepEqual(MAP, Object.fromEntries(Object.entries(imports).map(([name, value]) =>
    [name, value.replace('./vendor/', './')])));
  for (const entry of asked) {
    assert.ok(imports[entry], `${entry} is not in vendor/importmap.json`);
    await read('../' + imports[entry]);
  }
  // The rules stay free of the engine and the page, so they run in Node as they are.
  for (const name of ['world.mjs', 'data.mjs', 'bot.mjs', 'campaign.mjs', 'maps.mjs']) {
    const rules = await read('../src/sim/' + name);
    assert.ok(!/\b(document|window|localStorage)\b/.test(rules.replace(/\/\/.*$/gm, '')), name);
    assert.ok(!/from '@egret/.test(rules), name);
  }
});
