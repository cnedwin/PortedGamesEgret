import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { HEROINE_IDS } from '../src/data/cast.mjs';
import { DATE_SPOTS } from '../src/data/places.mjs';
import { createMemoryScenes } from '../src/memory-scenes.mjs';
import * as sim from '../src/sim.mjs';
import {
  KEEPSAKES, dateProgress, dateScript, completeDate, replayDate, keepsakeEpilogue,
} from '../src/story/keepsake-dates.mjs';

const spots = DATE_SPOTS.map(spot => spot.id);

function answerDate(s, girl, spot, answer) {
  const { day, light } = sim.clock(s);
  const previous = structuredClone(s);
  const result = sim.date(s, girl, spot);
  assert.ok(result);
  assert.deepEqual(sim.date(previous, girl, spot), result);
  const scene = dateScript(s, girl, spot);
  const pick = scene.find(step => step[0] === 'pick');
  assert.equal(pick[1].length, 2);
  sim.applyEffect(s, girl, pick[1][answer].fx);
  const progress = completeDate(s, girl, spot, light, day);
  const withoutJournal = structuredClone(s);
  delete withoutJournal.girls[girl].keepsake;
  delete previous.girls[girl].keepsake;
  delete withoutJournal.flags[pick[1][answer].fx.flag];
  assert.deepEqual(withoutJournal, previous, 'dates retain their original costs, gains and consequences');
  return { scene, progress };
}

function meet(s, girl) {
  const schedule = [0, 1, 2, 3].find(slot => sim.whereIs({ ...s, slot }, girl));
  s.slot = schedule;
  sim.enter(s, sim.whereIs(s, girl));
}

for (const girl of HEROINE_IDS) {
  test(girl + ' · each promise has its own second date, outfit record and ending callback', () => {
    const routes = KEEPSAKES.filter(entry => entry.girl === girl);
    assert.equal(routes.length, 2);
    assert.notEqual(routes[0].spot, routes[1].spot);
    for (const route of routes) for (const answer of [0, 1]) {
      let s = sim.newGame({ seed: 5371 });
      meet(s, girl);
      assert.equal(sim.canDate(s, girl), false);
      s.girls[girl].aff = sim.DATE_AFFECTION;
      s.girls[girl].met = true;
      const oldWear = structuredClone(s.hero.wear);
      const firstHair = structuredClone(s.hero.hair);
      s.girls[girl].dyes = { cardigan: ['#CDF21F'] };
      assert.deepEqual(dateProgress(s, girl), { step: 'first' });
      assert.deepEqual(keepsakeEpilogue(s, girl), []);
      assert.equal(completeDate(s, girl, 'gate', 'day', 1), null);
      const first = answerDate(s, girl, 'gate', route.side);
      assert.equal(first.progress.scene.id, route.id);
      assert.equal(first.progress.step, 'second');
      const other = spots.find(spot => spot !== route.spot);
      assert.deepEqual(dateScript(s, girl, other), []);
      assert.equal(completeDate(s, girl, other, 'dusk', 1), null);
      meet(s, girl);
      assert.equal(sim.canDate(s, girl), false, 'normal date cooldown');
      s = sim.deserialize(sim.serialize(s));
      s.day += sim.DATE_EVERY;
      s.hero.wear.top = null;
      s.hero.hair.style = 'bob';
      s.girls[girl].dyes.cardigan[0] = '#E4A065';
      s.girls[girl].wear.top = null;
      meet(s, girl);
      const second = answerDate(s, girl, route.spot, answer);
      assert.equal(second.progress.step, 'complete');
      assert.deepEqual(dateScript(s, girl, route.spot), []);
      assert.equal(completeDate(s, girl, route.spot, 'night', 3), null);
      assert.equal(keepsakeEpilogue(s, girl).length, 1);
      const original = sim.serialize(s);
      const one = replayDate(s, girl, 'first'), two = replayDate(s, girl, 'second');
      assert.deepEqual(one.script, first.scene);
      assert.deepEqual(two.script, second.scene);
      assert.deepEqual(Object.values(one.checkpoint.choices), [route.side]);
      assert.deepEqual(Object.values(two.checkpoint.choices), [answer]);
      assert.deepEqual(one.outfit.hero.wear, oldWear);
      assert.deepEqual(one.outfit.hero.hair, firstHair);
      assert.equal(one.outfit.lead.dyes.cardigan[0], '#CDF21F');
      assert.equal(two.outfit.lead.dyes.cardigan[0], '#E4A065');
      assert.equal(keepsakeEpilogue(s, girl, 'friend')[0][0], 'n');
      assert.equal(two.outfit.hero.wear.top, null);
      assert.equal(two.outfit.lead.wear.top, null);
      assert.equal(sim.serialize(s), original);
    }
  });
}

test('a late chapter cannot change what she said on an earlier date', () => {
  const s = sim.newGame();
  const before = dateScript(s, 'qingge', 'cafe');
  sim.applyEffect(s, 'qingge', before.find(step => step[0] === 'pick')[1][0].fx);
  completeDate(s, 'qingge', 'cafe', 'day', 2);
  s.flags.qingge_honest = true;
  assert.deepEqual(replayDate(s, 'qingge', 'first').script, before);
  const later = sim.newGame();
  later.flags.qingge_honest = true;
  assert.equal(dateScript(later, 'qingge', 'cafe').length, before.length + 1);
});

test('terms keep separate snapshots for all fourteen keepsakes without backfilling old dates', () => {
  const store = new Map();
  const album = () => createMemoryScenes(key => store.get(key), (key, value) => store.set(key, value));
  const old = sim.newGame();
  old.girls.linxia.dates = 7;
  const current = sim.serialize(old);
  album().importCompleted(sim.deserialize(current));
  assert.equal(store.size, 0);
  assert.equal(new Set(KEEPSAKES.map(item => item.id)).size, 14);
  for (const route of KEEPSAKES) {
    const s = sim.newGame();
    const { girl, spot, side } = route;
    meet(s, girl);
    s.girls[girl].aff = sim.DATE_AFFECTION;
    answerDate(s, girl, 'gate', side);
    album().importCompleted(s);
    assert.equal(album().read(route.id), null);
    s.day += sim.DATE_EVERY;
    meet(s, girl);
    answerDate(s, girl, spot, 1);
    album().importCompleted(s);
  }
  for (const route of KEEPSAKES) {
    const replay = album().read(route.id);
    assert.equal(dateProgress(replay, route.girl).scene.id, route.id);
    replay.girls[route.girl].keepsake.first.answer = 1 - route.side;
    assert.equal(album().read(route.id).girls[route.girl].keepsake.first.answer, route.side);
  }
  assert.equal(sim.serialize(old), current);
});

test('every date voice matches its actor, dialogue and distributed MP3', () => {
  const folder = new URL('../assets/audio/voice/', import.meta.url);
  const manifest = JSON.parse(readFileSync(new URL('manifest.json', folder), 'utf8'));
  const expected = manifest.cues.filter(cue => cue.id.startsWith('date-'));
  const referenced = new Map();
  function collect(steps) {
    steps.forEach(([op, arg], i) => {
      if (op === 'pick') for (const choice of arg) collect(choice.then);
      if (op !== 'voice') return;
      const [speaker, , text] = steps[i + 1];
      const row = { speaker, text };
      if (referenced.has(arg)) assert.deepEqual(referenced.get(arg), row);
      referenced.set(arg, row);
    });
  }
  for (const { girl, side, spot } of KEEPSAKES) {
    const s = sim.newGame();
    const script = dateScript(s, girl, 'gate');
    collect(script);
    sim.applyEffect(s, girl, script.find(step => step[0] === 'pick')[1][side].fx);
    completeDate(s, girl, 'gate', 'day', 1);
    collect(dateScript(s, girl, spot));
  }
  assert.equal(referenced.size, 35);
  assert.equal(expected.length, 35);
  for (const { id, speaker, text, file, sha256 } of expected) {
    assert.equal(file, id + '.mp3');
    assert.deepEqual(referenced.get(id), { speaker, text }, id);
    const bytes = readFileSync(new URL(file, folder));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256, file);
    referenced.delete(id);
  }
  assert.equal(referenced.size, 0);
});
