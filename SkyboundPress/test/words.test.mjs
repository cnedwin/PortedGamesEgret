import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { BOOKS, POEMS, TYPE } from '../src/i18n.mjs';
import { clock, ordinal, textFor, volumes, words } from '../src/ui/i18n.mjs';

const zh = textFor('zh'), en = textFor('en');
const han = /\p{Script=Han}/u;
const fields = (s) => Array.from(s.matchAll(/\{(\w+)\}/g), ([, field]) => field).sort();
// The language picker always uses the native name of each language. The
// letterspaced Latin wordmark is part of the same artwork in both locales.
const shared = new Set(['mark', 'zh', 'en']);

function pair(key, entry) {
  assert.equal(entry.length, 2, key);
  for (const value of entry) {
    assert.equal(typeof value, 'string', key);
    assert.ok(value.trim().length > 0 && !value.includes('\uFFFD'), key);
  }
  const [cn, english] = entry;
  if (shared.has(key)) {
    assert.equal(cn, english, key);
  } else {
    assert.match(cn, han, key);
    assert.match(english, /[A-Za-z]/, key);
    assert.doesNotMatch(english, han, key);
  }
  assert.deepEqual(fields(cn), fields(english), key);
}

test('every UI label resolves in both directions and has the same placeholders', () => {
  for (const [key, entry] of Object.entries(words)) {
    pair(key, entry);
    assert.deepEqual([zh.t(key), en.t(key)], entry, key);
  }
  assert.equal(zh.t('title'), '云上活字局');
  assert.equal(en.t('title'), 'Skybound Press');
  assert.equal(en.t('zh'), '简体中文');
  assert.equal(zh.t('en'), 'English');
  assert.match(zh.t('trail'), /六颗/);
  assert.match(en.t('trail'), /6 beads/);
  assert.equal(zh.t('hold'), '按住空格跳远');
  assert.equal(en.t('hold'), 'Hold Space to jump farther');
});

test('all three volumes, twelve course names, notes and seal groups are complete', () => {
  assert.equal(volumes.length, 3);
  assert.equal(BOOKS.length, volumes.length * 4);
  assert.equal(POEMS.length, BOOKS.length);
  for (const [i, entry] of volumes.entries()) {
    pair('volume ' + i, entry);
    assert.deepEqual([zh.volume(i), en.volume(i)], entry);
  }
  for (const [i, book] of BOOKS.entries()) {
    assert.equal(book.length, 4);
    pair('name ' + i, book.slice(0, 2));
    pair('note ' + i, book.slice(2));
    assert.deepEqual([zh.name(i), en.name(i), zh.phrase(i), en.phrase(i)], book);
    assert.equal([...POEMS[i]].length, 3);
    for (const seal of POEMS[i]) assert.ok(TYPE.includes(seal), 'seal ' + seal);
  }
  assert.equal(ordinal(0), '01');
  assert.equal(ordinal(11), '12');
  assert.equal(clock(0), '00:00.00');
  assert.equal(clock(59.999), '01:00.00');
});

test('UI call sites and variable menu, setting and event keys have translations', async () => {
  const keys = new Set([
    'start', 'continue', 'book', 'settings', 'resume', 'retry', 'home', 'back',
    'sound', 'music', 'auto', 'ghost', 'reducedMotion', 'comfort', 'language',
    'zh', 'en', 'on', 'off', 'mountain', 'wind', 'seal', 'fall', 'checkpoint',
    'move', 'jump', 'precision', 'beads', 'speed', 'snag', 'draft', 'fork', 'hillPath', 'windPath', 'trail', 'result', 'win', 'restart', 'next',
  ]);
  const directory = new URL('../src/ui/', import.meta.url);
  for (const name of await readdir(directory)) {
    if (!name.endsWith('.mjs') || name === 'i18n.mjs') continue;
    const code = (await readFile(new URL(name, directory), 'utf8'))
      .replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(code, han, name + ' must keep Chinese interface copy in i18n.mjs');
    for (const [, key] of code.matchAll(/\bt\(\s*['"]([\w.-]+)['"]\s*\)/g)) keys.add(key);
  }
  for (const key of keys) assert.ok(Object.hasOwn(words, key), 'missing UI key ' + key);
});
