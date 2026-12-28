// 引擎副本与页面的 import map 必须一致，游戏用到的每个引擎入口都要在副本里。
// The engine copy and the page's import map must agree, and every engine entry the game imports must be in the copy.
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

const vendor = './vendor';
const map = JSON.parse(await read('../' + vendor + '/importmap.json'));
for (const [key, path] of Object.entries(map.imports)) map.imports[key] = path.replace('./vendor/', vendor + '/');

test("the page's import map is the one the engine copy came with", async () => {
  const page = await read('../index.html'),
    pasted = JSON.parse(/<script type="importmap">([\s\S]*?)<\/script>/.exec(page)[1]);
  assert.deepEqual(pasted, map);
});

test('every engine entry the game imports is in the copy', async () => {
  const { imports } = map,
    asked = new Set();
  for (const folder of ['../src/', '../src/sim/', '../src/view/'])
    for (const name of await readdir(new URL(folder, import.meta.url)))
      if (name.endsWith('.mjs'))
        for (const [, entry] of (await read(folder + name)).matchAll(/from '(@egret\/[^']+)'/g)) asked.add(entry);
  assert.ok(asked.size >= 6, `only ${asked.size} entries`);
  for (const entry of asked) {
    assert.ok(imports[entry], `${entry} is not in vendor/importmap.json`);
    await read('../' + imports[entry]);
  }
  // The rules stay free of the engine and the page, so they run in Node as they are.
  const rules = (
    await Promise.all(
      (await readdir(new URL('../src/sim/', import.meta.url)))
        .filter((k) => k.endsWith('.mjs'))
        .map((k) => read('../src/sim/' + k)),
    )
  ).join(' ');
  assert.ok(!/\b(document|window|localStorage)\b/.test(rules.replace(/\/\/.*$/gm, '')));
  assert.ok(!/from '@egret/.test(rules));
});
