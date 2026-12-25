import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDS } from '../src/core/cards.mjs';
import { ENEMIES, BONDS } from '../src/core/battle.mjs';
import { englishCard, elements, bosses, bonds, moves, spells } from '../src/ui/english.mjs';

test('all cards have compact and long English descriptions without editing the deck', () => {
  assert.equal(Object.keys(spells).length, CARDS.length);
  for (const original of CARDS) {
    const localized = englishCard(original);
    assert.notEqual(original.name, localized.name);
    assert.equal(original.cost, localized.cost);
    assert.equal(original.effects, localized.effects);
    assert.ok(elements[localized.element]);
    assert.ok(localized.lines.length > 0 && localized.lines.length <= 2);
    assert.doesNotMatch([localized.name, localized.text, ...localized.lines].join(' '), /\p{Script=Han}/u);
  }
});

test('all enemy intents and triggered bonds have English display names', () => {
  for (const enemy of ENEMIES) {
    assert.ok(bosses[enemy.id]?.cue);
    for (const {name} of enemy.moves) assert.match(moves[name], /^[a-z]+$/i);
  }
  for (const key of Object.keys(BONDS)) assert.ok(bonds[key]);
});
