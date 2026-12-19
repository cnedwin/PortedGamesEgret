// 引擎副本与页面的 import map 必须一致，游戏用到的每个引擎入口都要在副本里，且 src/sim 纯逻辑层不依赖页面或引擎。
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test("the page's import map is the one the engine copy came with", async () => {
  const page = await read('../index.html');
  const pasted = JSON.parse(/<script type="importmap">([\s\S]*?)<\/script>/.exec(page)[1]);
  assert.deepEqual(pasted, JSON.parse(await read('../vendor/importmap.json')));
});

test('every engine entry the game imports is in the copy, and src/sim stays pure Node', async () => {
  const { imports } = JSON.parse(await read('../vendor/importmap.json'));
  const asked = new Set();
  for (const folder of ['../src/', '../src/ui/', '../src/sim/', '../src/audio/', '../src/view/']) {
    for (const name of await readdir(new URL(folder, import.meta.url))) {
      if (!name.endsWith('.mjs')) continue;
      const source = await read(folder + name);
      for (const [, entry] of source.matchAll(/from '(@egret\/[^']+)'/g)) asked.add(entry);
      for (const [, entry] of source.matchAll(/import\('(@egret\/[^']+)'\)/g)) asked.add(entry);
    }
  }
  assert.ok(asked.size >= 10, `expected at least 10 engine entries, got ${asked.size}`);
  for (const entry of asked) {
    assert.ok(imports[entry], `${entry} is not in vendor/importmap.json`);
    await read('../' + imports[entry]);
  }

  for (const name of await readdir(new URL('../src/sim/', import.meta.url))) {
    if (!name.endsWith('.mjs')) continue;
    const rules = await read('../src/sim/' + name);
    assert.ok(!/\b(document|window|localStorage)\b/.test(rules.replace(/\/\/.*$/gm, '')), `DOM leak in ${name}`);
    assert.ok(!/from '@egret/.test(rules), `Engine import leak in ${name}`);
  }
});
