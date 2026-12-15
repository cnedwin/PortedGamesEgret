import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avatarKey, characterSpec, sceneSpec, storyLook } from '../src/art/story-looks.mjs';
import { garmentDyes } from '../src/art/portrait-dyes.mjs';
import { HEROINE_IDS, HEROINES } from '../src/data/cast.mjs';
import { createMemoryScenes } from '../src/memory-scenes.mjs';
import * as sim from '../src/sim.mjs';

test('the eight fitting-room, campus and dialogue looks survive a v1 save without aliases', () => {
  const s = sim.newGame();
  for (const id of ['hero', ...HEROINE_IDS]) {
    const owner = id === 'hero' ? s.hero : s.girls[id];
    const garment = owner.wear.outer ?? owner.wear.top;
    const color = id === 'hero' ? '#8a61fe' : HEROINES[id].color;
    assert.ok(sim.dye(s, id, garment.id, 0, color));
    const look = characterSpec(id, 'smile', s);
    const { name } = storyLook(look);
    assert.equal(name, id);
    assert.equal(garmentDyes(name, look)[0], color);
    const before = avatarKey(look);
    const after = characterSpec(id, 'smile', sim.deserialize(sim.serialize(s)));
    assert.equal(avatarKey(after), before);
    (look.wear.outer ?? look.wear.top).c[0] = '#ffff00';
    assert.equal(garment.c[0], color);
    assert.equal(avatarKey(characterSpec(id, 'smile', s)), before);
  }
});

test('date art and detached replays respect a prior fitting without editing the term', () => {
  const s = sim.newGame();
  for (const id of HEROINE_IDS) {
    const actor = s.girls[id];
    const uniform = characterSpec(id, 'normal', s);
    const before = sim.serialize(s);
    const snapshot = structuredClone({ wear: actor.wear, dyes: actor.dyes });
    const date = sceneSpec(uniform, { occasion: 'date' });
    assert.equal(storyLook(date).name, id + '-date');
    assert.equal(sim.serialize(s), before);
    sim.dye(s, id, actor.wear.top.id, 0, '#8b2296');
    const own = characterSpec(id, 'normal', s);
    assert.equal(avatarKey(sceneSpec(own, { occasion: 'date' })), avatarKey(own));
    assert.equal(avatarKey(sceneSpec(own, { occasion: 'date', snapshot, dyes: actor.dyes })), avatarKey(date));
  }
});

test('clothing book is local to each person and does not recolor unrelated painted garments', () => {
  const s = sim.newGame();
  s.hero.dyes.tee = ['#2277aa'];
  s.girls.xinglan.dyes.tee = ['#8a5a32'];
  const player = characterSpec('hero', 'normal', s);
  const senior = characterSpec('xinglan', 'normal', s);
  assert.equal(player.wear.top.c[0], '#2277aa');
  assert.equal(senior.wear.top.c[0], '#8a5a32');
  assert.deepEqual(garmentDyes('xinglan', senior), [null, null]);
  const recorded = { wear: { top: { id: 'tee', c: ['#777733'] } } };
  assert.equal(sceneSpec(player, { snapshot: recorded }).wear.top.c[0], '#777733');
  assert.equal(player.wear.top.c[0], '#2277aa');
});

test('a saved social fitting overrides a later wardrobe on both characters', () => {
  const s = sim.newGame();
  const lead = { wear: { dress: { id: 'swim-onepiece' } }, dyes: { 'swim-onepiece': [null, '#dd316c'] } };
  const hero = { wear: { top: { id: 'swim-rashguard' } }, dyes: { 'swim-rashguard': ['#4d2757'] } };
  const pool = sceneSpec(characterSpec('linxia', 'normal', s), { snapshot: lead });
  assert.equal(storyLook(pool).name, 'linxia-pool');
  assert.equal(storyLook(pool).colors[1], '#dd316c');
  const me = sceneSpec(characterSpec('hero', 'normal', s), { snapshot: hero });
  assert.equal(me.wear.top.c[0], '#4d2757');
  assert.equal(s.hero.wear.top.id, 'tee');
  assert.equal(s.girls.linxia.wear.top.id, 'jersey');
});

test('the Taiwan budget localization preserves only the original read branch and line', () => {
  const pair = JSON.stringify(['「很少有人敢當面這麼說。」', '"Few people dare say that to my face."']);
  const legacy = JSON.stringify(['“很少有人敢当面这么说。”', '"Few people dare say that to my face."']);
  const storage = new Map();
  const open = () => createMemoryScenes(key => storage.get(key), (key, value) => storage.set(key, value));
  open().track('qingge-budget').mark('4.choice0.1', legacy);
  const history = open().track('qingge-budget');
  assert.equal(history.has('4.choice0.1', pair), true);
  assert.equal(history.has('4.choice1.1', pair), false);
  assert.equal(history.has('4.choice0.1', pair.replace('Few people', 'Nobody')), false);
  assert.equal(history.has('4.choice0.1', pair.replace('當面', '現在')), false);
  assert.equal(open().track('linxia-first-evening').has('4.choice0.1', pair), false);
});
