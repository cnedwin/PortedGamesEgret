import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, serialize, deserialize, toggleWear, closet, dye, wearPreset } from '../src/sim.mjs';
import { saveLook, loadLook, starLook, normalizeLookbook } from '../src/lookbook.mjs';
import { HEROINE_IDS } from '../src/data/cast.mjs';
import { characterSpec } from '../src/art/story-looks.mjs';

test('each of eight people owns three independent outfits, including layered dresses and a favourite', () => {
  const s = newGame();
  for (const who of HEROINE_IDS) {
    s.girls[who].aff = 80;
    for (const [i, preset] of ['uniform', 'casual', 'date'].entries()) {
      assert(wearPreset(s, who, preset));
      assert(saveLook(s, who, i));
    }
    assert(starLook(s, who, 2));
  }
  assert(saveLook(s, 'hero', 0));
  assert(toggleWear(s, 'hero', 'shirt'));
  s.hero.hairs.spiky = true;
  Object.assign(s.hero.hair, { bangs: 'spiky', color: '#85423a' });
  assert(dye(s, 'hero', 'shirt', 1, '#123456'));
  assert(saveLook(s, 'hero', 1));
  assert(dye(s, 'hero', 'shirt', 1, '#ffffff'));
  assert(starLook(s, 'hero', 1));
  const copy = normalizeLookbook(deserialize(serialize(s)));
  assert.equal(Object.keys(copy.lookbook).length, 8);
  for (const who of HEROINE_IDS) {
    const saved = copy.lookbook[who];
    assert.equal(saved.star, 2);
    for (const i of [1, 2, 0]) {
      assert(loadLook(copy, who, i, closet(copy, who)));
      assert.deepEqual(copy.girls[who].wear, saved.slots[i].wear);
      assert.notEqual(copy.girls[who].wear, saved.slots[i].wear);
    }
  }
  assert.equal(copy.lookbook.hero.star, 1);
  assert(loadLook(copy, 'hero', 0, closet(copy, 'hero')));
  assert.equal(copy.hero.hair.bangs, 'swept');
  assert.equal(copy.hero.dyes.shirt[1], '#ffffff');
  assert(loadLook(copy, 'hero', 1, closet(copy, 'hero')));
  assert.equal(copy.hero.wear.top.c[1], '#123456');
  assert.equal(copy.hero.hair.color, '#85423a');
  assert.equal(copy.hero.hair.bangs, 'spiky');
  assert(dye(copy, 'hero', 'shirt', 1, '#654321'));
  assert.equal(copy.lookbook.hero.slots[1].wear.top.c[1], '#123456');
  assert.equal(copy.lookbook.hero.slots[1].dyes.shirt[1], '#123456');
});

test('an undyed look resets only the clothes in it, respecting gifts and the current wardrobe', () => {
  const s = newGame(), who = 'qingge';
  s.girls[who].aff = 65;
  assert(saveLook(s, who, 0));
  const original = characterSpec(who, 'smile', s);
  assert(dye(s, who, 'shirt', 1, '#abcdef'));
  assert(wearPreset(s, who, 'date'));
  assert(saveLook(s, who, 1));
  assert(loadLook(s, who, 0, closet(s, who)));
  assert.deepEqual(characterSpec(who, 'smile', s), original);
  s.girls[who].aff = 20;
  const before = serialize(s);
  assert.equal(loadLook(s, who, 1, closet(s, who)), false);
  assert.equal(serialize(s), before);
});

test('old saves stay unchanged, malformed album slots and stale pins are discarded individually', () => {
  const s = newGame();
  const before = serialize(s);
  assert.equal(serialize(normalizeLookbook(s)), before);
  for (const i of [0, 1, 2]) assert(saveLook(s, 'hero', i));
  assert(starLook(s, 'hero', 1));
  s.lookbook.hero.slots[1].wear.acc = [{ id: 'beret' }, { id: 'bow' }];
  s.lookbook.hero.slots[2].wear.top.id = 'toString';
  s.lookbook.hero.slots.push(null);
  s.lookbook.other = s.lookbook.hero;
  normalizeLookbook(s);
  assert.deepEqual(Object.keys(s.lookbook), ['hero']);
  assert.equal(s.lookbook.hero.slots.length, 3);
  assert.deepEqual(s.lookbook.hero.slots.slice(1), [null, null]);
  assert.equal(s.lookbook.hero.star, null);
  assert(loadLook(s, 'hero', 0, closet(s, 'hero')));
  assert.equal(starLook(s, 'hero', 1), false);
  assert.equal(saveLook(s, 'hero', 3), false);
});
