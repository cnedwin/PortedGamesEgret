import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { phrases, words } from '../src/language.mjs';
import { SEALS } from '../src/scroll-album.mjs';
import { leafTitle } from '../src/volume.mjs';

test('Chinese remains the default and all authored game labels have English entries', () => {
  assert.equal(words('墨印徽州'), '墨印徽州');
  for (const file of ['main', 'scroll-ui', 'scroll-prints', 'scroll-album', 'expedition', 'volume']) {
    const source = readFileSync(new URL('../src/' + file + '.mjs', import.meta.url), 'utf8');
    for (const [, term] of source.matchAll(/'([^'\n]*)'/gu)) {
      if (!/\p{Script=Han}/u.test(term)) continue;
      assert.ok(phrases[term]?.trim(), file + ' missing: ' + term);
      assert.doesNotMatch(phrases[term], /\p{Script=Han}/u);
    }
  }
});

test('album and checkpoint text translate without changing the keys of a saved trip', () => {
  for (const { seal, title, clue } of SEALS) {
    assert.ok(phrases[seal].length <= 2);
    assert.ok(phrases[title] && phrases[clue]);
  }
  for (const leaf of ['observed', 'steleRubbed', 'inked', 'huizhou', 'foodShared', 'hasVermilion',
    'key', 'printed', 'vermilionPrinted', 'archStudied', 'passage', 'temple', 'manuscriptCollated']) {
    assert.ok(phrases[leafTitle({ leaf })], leaf);
  }
});
