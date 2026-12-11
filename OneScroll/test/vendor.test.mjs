import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('the production entry uses the exact vendored 7.2.1 import map', async () => {
  const page = await read('../index.html');
  const pasted = JSON.parse(/<script type="importmap">([\s\S]*?)<\/script>/.exec(page)[1]);
  assert.deepEqual(pasted, JSON.parse(await read('../vendor/importmap.json')));
  assert.match(await read('../vendor/SOURCE.md'), /34e9fa8378aec88e5e8ca83a875cad48564562c9/);
  for (const name of await readdir(new URL('../src/', import.meta.url))) {
    if (!name.endsWith('.mjs')) continue;
    for (const [, entry] of (await read('../src/' + name)).matchAll(/from '(@egret\/[^']+)'/g)) {
      assert.ok(pasted.imports[entry], entry);
      await read('../' + pasted.imports[entry]);
    }
  }
});

test('the public title, the opening seal and the travel journal use the Huizhou name', async () => {
  const [entry,ui,main,readme] = await Promise.all(['../index.html','../src/scroll-ui.mjs','../src/main.mjs','../README.md'].map(read));
  assert.ok(entry.includes('<title>墨印徽州</title>'));
  assert.ok(entry.includes('aria-label="墨印徽州"'));
  assert.ok(ui.includes('墨印徽州') && main.includes('墨印徽州'));
  assert.match(readme,/^# 墨印徽州/);
});

test('the portrait and the end of the story use the same name as the player guide', async () => {
  const { TRAVELER_NAME } = await import('../src/expedition.mjs');
  assert.equal(TRAVELER_NAME, '胡伯洋');
  const [ui, main, guide, design] = await Promise.all(
    ['../src/scroll-ui.mjs','../src/main.mjs','../README.md','../DESIGN.md'].map(read));
  assert.ok(ui.includes('${TRAVELER_NAME}小像') && main.includes('${TRAVELER_NAME}把末页'));
  assert.ok(guide.includes(TRAVELER_NAME+'小像') && design.includes('修复师'+TRAVELER_NAME));
});
