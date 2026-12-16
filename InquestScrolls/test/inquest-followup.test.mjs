import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CASES, caseById } from '../src/sim/cases/index.mjs';
import { blanksOf, evidenceFor } from '../src/sim/audit.mjs';
import { QUESTIONS } from '../src/sim/inquiry.mjs';
import { freshCase, judgeVerdict, nextHint, placeWord, submitVerdict, wordsOfSpot } from '../src/sim/rules.mjs';

test('all six cases lead to a collectible slip first without spoiling the answer or losing its evidence', () => {
  const font = new Set(readFileSync(new URL('../assets/fonts/song-chars.txt', import.meta.url), 'utf8'));
  for (const c of CASES) {
    for (const ch of QUESTIONS[c.id].join('')) assert.ok(font.has(ch), ch);
    for (const b of blanksOf(c)) {
      const st = freshCase();
      const from = nextHint(st, c, b.page, b.id);
      const where = c.id + '/' + b.page + '/' + b.id;
      assert.ok(wordsOfSpot(c, from.spots[0]).includes(b.answer), where);
      assert.ok(evidenceFor(c, b).every((id) => from.spots.includes(id)), where);
      assert.equal(new Set(from.spots).size, from.spots.length);
      assert.deepEqual(st.found, []);
      for (const lang of ['zh', 'en']) {
        const names = from.evidenceNames[lang];
        assert.equal(names.length, from.spots.length, where);
        for (const name of names) {
          assert.ok(!name.toLowerCase().includes(c.words[b.answer][lang].toLowerCase()), where);
          for (const ch of name) assert.ok(font.has(ch), ch);
        }
      }
      st.found.push(b.answer);
      assert.deepEqual(nextHint(st, c).spots, evidenceFor(c, b), where);
    }
  }
});

test('a targeted hint follows the reader out of the dossier and through a reload, then moves to an empty blank', () => {
  const c = caseById('c3');
  const st = freshCase();
  const first = nextHint(st, c, 'p1', 'b3');
  assert.deepEqual(first.spots, ['brazier', 'body']);
  assert.equal(first.level, 1);
  const resumed = JSON.parse(JSON.stringify(st));
  for (const level of [2, 3, 3]) {
    const h = nextHint(resumed, c);
    assert.deepEqual([h.page, h.blank, h.level], ['p1', 'b3', level]);
    assert.ok(!Object.hasOwn(h, 'answer'));
  }
  resumed.found.push('arsenic');
  assert.ok(placeWord(resumed, c, 'p1', 'b3', 'arsenic'));
  const next = nextHint(resumed, c);
  assert.deepEqual([next.page, next.blank, next.level], ['p1', 'b1', 1]);
  assert.equal(nextHint(resumed, c, 'p2', 'b6').level, 1);
  resumed.sealed.push('p2');
  assert.equal(nextHint(resumed, c, 'p2', 'b7').page, 'names');
  resumed.sealed = c.pages.map(p => p.id);
  assert.equal(nextHint(resumed, c), null);
});

test('the verdict counts distinct charges in both languages and preserves the submitted spelling', () => {
  const c = caseById('c6');
  const st = freshCase();
  st.sealed = c.pages.map(p => p.id);
  const answers = { chief: '陸承恩', partner: '馮祿', crimes: '偽造會子，殺人滅口' };
  assert.ok(submitVerdict(st, c, answers).ok);
  assert.deepEqual(st.verdict.answers, answers);
  for (const crimes of ['私印会子，篡改文书', '伪造会子，杀人', '杀人灭口格目不实', 'MURDER and forged banknotes', 'counterfeit notes, false inquests', 'killings and a cover-up']) {
    assert.ok(judgeVerdict(c, { ...answers, crimes }).ok, crimes);
  }
  for (const crimes of ['格目不实，初检', '自杀，初检', '不是杀人，也不是伪造会子', 'murder discovery', 'counterfeit information', 'murder and killing', 'not murder, only forgery']) {
    assert.equal(judgeVerdict(c, { ...answers, crimes }).ok, false, crimes);
  }
  for (const partner of ['不是冯禄', '馮祿、韋衡', 'Feng Lu, Wei Heng']) {
    assert.equal(judgeVerdict(c, { ...answers, partner }).ok, false, partner);
  }
});
