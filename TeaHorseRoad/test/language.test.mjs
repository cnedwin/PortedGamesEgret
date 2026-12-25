import test from 'node:test';
import assert from 'node:assert/strict';
import { cargoNames, englishCard, englishContract, speechLines, tyreNames } from '../src/ui/language.mjs';
import { OPENING } from '../src/play/story.mjs';

test('English controls keep native actions and persisted option IDs', () => {
  const onActivate = () => 'closed';
  const source = { name: '驿站整备', rows: [
    { kind: 'title', zh: '驿站整备', en: 'Workshop' },
    { kind: 'choice', options: [['low', '流畅 Low'], ['medium', '均衡 Medium'], ['high', '精细 High']] },
    { kind: 'buttons', items: [{ text: '继续上路', onActivate }] }
  ] };
  const result = englishCard(source);
  assert.doesNotMatch(JSON.stringify(result), /\p{Script=Han}/u);
  assert.deepEqual(result.rows[1].options, [['low', 'Low'], ['medium', 'Medium'], ['high', 'High']]);
  assert.deepEqual(Object.keys(tyreNames), ['trail', 'mud', 'snow']);
  assert.equal(result.rows[2].items[0].onActivate(), 'closed');
  assert.equal(source.rows[0].zh, '驿站整备');
  for (const id of Object.keys(cargoNames)) assert.match(englishContract(id, 90, 5), /5 vouchers/);
});

test('English opening lines split at word boundaries without removing words', () => {
  for (const { en } of OPENING) {
    const lines = speechLines(en);
    assert.equal(lines.filter(Boolean).join(' '), en);
    assert.ok(lines.every(line => line.length <= 55));
  }
});
