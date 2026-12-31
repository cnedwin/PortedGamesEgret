// 文字规范测试：每一句都有中英两种且占位符一致；界面与视图代码里不写死中文（全部通过 i18n.mjs 读取）。
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { WORDS, setLanguage, t } from '../src/i18n.mjs';

test('every line has both languages and the same placeholders in each', () => {
  for (const [key, entry] of Object.entries(WORDS)) {
    assert.ok(entry.zh && entry.en, key);
    const names = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    assert.deepEqual(names(entry.zh), names(entry.en), key);
  }
  setLanguage('en');
  assert.equal(t('windRight', { val: '2.5' }), 'WIND 2.5 ▶');
  setLanguage('en-US');
  assert.equal(t('docTitle'), 'Skyforge Blitz');
  setLanguage('zh');
  assert.equal(t('windRight', { val: '2.5' }), '顺风 2.5 ▶');
});

test('no Chinese is written into the interface or simulation code outside the word table', async () => {
  const CJK = /[\u3400-\u9fff]/;
  const allowed = new Set(["'中文'"]);
  const files = [];
  for (const folder of ['../src/', '../src/ui/', '../src/sim/', '../src/audio/', '../src/view/']) {
    for (const name of await readdir(new URL(folder, import.meta.url))) {
      if (name.endsWith('.mjs') && name !== 'i18n.mjs') files.push(folder + name);
    }
  }
  for (const file of files) {
    const code = (await readFile(new URL(file, import.meta.url), 'utf8'))
      .replace(/\/\/.*$/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, '');
    for (const literal of code.match(/'[^'\n]*'|"[^"\n]*"|`[^`]*`/g) ?? []) {
      if (CJK.test(literal)) assert.ok(allowed.has(literal), `${file}: ${literal}`);
    }
  }
});

test('the page and both title screens name the same Egret release', async () => {
  const page = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const version = /白鹭引擎 (\d+\.\d+\.\d+)/.exec(page)?.[1];
  assert.equal(version, '7.7.0');
  for (const lang of ['zh', 'en']) assert.ok(WORDS.subtitle[lang].endsWith(version));
});
