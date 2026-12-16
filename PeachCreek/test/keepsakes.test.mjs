import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RESIDENTS } from '../src/sim/i18n.mjs';
import { chooseLetter, claimLetter, letters } from '../src/sim/governance.mjs';
import { memoryOf } from '../src/sim/keepsakes.mjs';
import { advance, collectTax, createCounty } from '../src/sim/world.mjs';

test('each of the 24 gifts has a unique one-sentence memory in each language', () => {
  for (const language of ['zh', 'en']) {
    const gifts = new Set();
    const lines = new Set();
    for (const resident of RESIDENTS) {
      for (const chapter of resident.chapters) {
        for (const reply of chapter.replies) {
          const [, gift, result, memory] = reply[language];
          const sentence = memoryOf(gift, language);
          assert.equal(sentence, memory);
          assert.notEqual(sentence, result);
          assert.match(sentence, language === 'zh' ? /^[^。！？!?]+。$/u : /^[^.。!?！？]+\.$/u);
          assert.equal(/[\u4e00-\u9fff]/u.test(sentence), language === 'zh');
          gifts.add(gift);
          lines.add(sentence);
        }
      }
    }
    assert.equal(gifts.size, 24);
    assert.equal(lines.size, 24);
  }
});

test('a collected gift resolves by name after a save and a language switch', () => {
  const county = createCounty();
  chooseLetter(county, 2, 1);
  advance(county, 20);
  assert.ok(collectTax(county));
  assert.ok(!claimLetter(county, 2).why);
  const saved = JSON.stringify(county);
  const zh = letters(county)[2].album[0];
  const en = letters(JSON.parse(saved), 'en')[2].album[0];
  assert.match(memoryOf(zh.gift), /日落/);
  assert.match(memoryOf(en.gift, 'en'), /sunset/);
  assert.equal(memoryOf(en.gift), '');
  assert.equal(memoryOf(zh.gift, 'en'), '');
  assert.equal(JSON.stringify(county), saved);
});

test('unknown gifts and unsupported languages return empty text without coercion', () => {
  const name = RESIDENTS[0].chapters[0].replies[0].zh[1];
  for (const key of [null, '', '__proto__', 'constructor', 1, {}, [name], Symbol('invalid')]) {
    assert.equal(memoryOf(key), '');
    assert.equal(memoryOf(name, key), '');
  }
  assert.equal(memoryOf(), '');
});
