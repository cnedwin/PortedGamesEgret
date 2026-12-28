import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newLog, validLog, offer, settle, manifests, quote, exchange } from '../src/sim/career.mjs';
import { eligibleAway } from '../src/sim/training.mjs';
import { canCommand, appoint, commandFleet, finalOpen, finalLetter, legacyLine, islandReward } from '../src/sim/legacy.mjs';
import { createVoyage, challenge, stepVoyage } from '../src/sim/naval.mjs';
import { makePassage, setPassage, bearings } from '../src/sim/passage.mjs';
import { createWeather } from '../src/sim/weather.mjs';
import { reopenStory } from '../src/sim/tales.mjs';
import { words } from '../src/i18n.mjs';

function unlock(id = 0) {
  const c = newLog();
  assert(appoint(c, id));
  for (const i of [1, 2, 3, 0]) {
    const o = { ...offer(c, i, 1), island: true, discovery: true };
    assert.equal(islandReward(c, o), 86);
    assert.ok(!finalOpen(c));
    assert(settle(c, o, 0));
    assert(validLog(c));
    assert(!settle(c, o, 1));
    assert.equal(islandReward(c, o), 24);
  }
  assert(finalOpen(c));
  return c;
}
test('the founding contract is single-use, recalled sailors may take command and captains cannot be sent away', () => {
  for (let id = 0; id < 8; id++) {
    const c = newLog();
    assert(appoint(c, id));
    assert.equal(c.legacy.captain, id);
    assert(!eligibleAway(c, id));
    assert(!appoint(c, id === 7 ? 6 : 7));
    assert(appoint(c, 0));
    if (id !== 0) {
      c.training.away = id;
      assert(!canCommand(c, id));
      c.training.away = -1;
      assert(appoint(c, id));
    }
    const v = createVoyage(manifests(c, words('zh').ships));
    const before = structuredClone(v.ships);
    commandFleet(c, v);
    assert.notDeepEqual(v.ships[0], before[0]);
    assert.deepEqual(v.ships[1], before[1]);
    assert(validLog(c));
  }
});
test('the ledger requires four unique island recoveries, the first inquiry, and a defeated flagship', () => {
  for (let id = 0; id < 8; id++) {
    const c = unlock(id);
    const o = { ...offer(c, 1, 2), finale: true };
    const prev = structuredClone(c);
    assert(!settle(c, o, 1));
    assert.deepEqual(c, prev);
    o.flagshipDown = true;
    o.prizes = 1;
    o.captured = true;
    assert.match(finalLetter(c, o).headline, /暗舱/);
    const choice = id % 2;
    assert(settle(c, o, choice));
    assert(!settle(c, o, choice));
    assert.equal(c.legacy.ending, choice + 1);
    assert.equal(c.legacy.victories, 1);
    assert(c.legacy.captured);
    assert(validLog(c));
    assert(settle(c, { ...offer(c, 2, 2), finale: true, flagshipDown: true, kills: 1 }, 1 - choice));
    assert.equal(c.legacy.ending, choice + 1);
    assert(!c.legacy.captured);
    assert(reopenStory(c));
    assert(!finalOpen(c));
    assert.match(legacyLine(c), /双灯/);
    assert(validLog(c));
  }
});
test('inconsistent final, island and recruitment data cannot be loaded', () => {
  const c = unlock();
  assert(settle(c, { ...offer(c, 1, 2), finale: true, flagshipDown: true, captured: true, prizes: 1 }, 0));
  for (const bad of [
    (c) => (c.legacy.captain = 9),
    (c) => (c.legacy.captain = 4),
    (c) => (c.legacy.marks[1] = false),
    (c) => (c.found[1] = false),
    (c) => c.legacy.victories++,
    (c) => (c.prizes = 0),
    (c) => (c.day = 0),
  ]) {
    const corrupt = structuredClone(c);
    bad(corrupt);
    assert(!validLog(corrupt));
  }
});
test('chart distance affects passage length, time, storm track and freight across all twelve legs', () => {
  const lengths = new Set();
  for (let from = 0; from < 4; from++)
    for (let to = 0; to < 4; to++)
      if (from !== to) {
        const c = newLog();
        c.port = from;
        assert(exchange(c, from, false));
        const o = offer(c, to, 0);
        const v = createVoyage(manifests(c, words('en').ships), o.seed, 'trade');
        v.weather = createWeather(o.seed, 'rain');
        const plan = setPassage(v, from, to);
        assert.equal(bearings(v).remain, plan.nm);
        lengths.add(plan.length);
        assert.equal(plan.days, Math.ceil(plan.nm / 120));
        for (let i = 0; i < 5100 && v.status === 'sailing'; i++) stepVoyage(v, { sail: 1 });
        assert.equal(v.status, 'won');
        assert.equal(bearings(v).remain, 0);
        assert.equal(settle(c, o, 0).freight, plan.freight);
        assert(validLog(c));
        assert.equal(plan.nm, makePassage(to, from).nm);
      }
  assert.equal(lengths.size, 6);
});
test('a flagship sortie locks the exit and heavy rounds only start after the half-hull signal', () => {
  const v = createVoyage([{ kind: 'sloop' }]);
  assert(challenge(v));
  assert(!challenge(v));
  const boss = v.ships[1];
  assert(boss.boss);
  v.ships[0].z = v.goal.z;
  stepVoyage(v);
  assert.equal(v.status, 'sailing');
  boss.hp = boss.maxHp * 0.49;
  stepVoyage(v);
  assert(boss.phase2);
  assert(v.events.some((e) => e.type === 'rage'));
  stepVoyage(v);
  assert(!v.events.some((e) => e.type === 'rage'));
  boss.hp = 0;
  stepVoyage(v);
  assert.equal(v.status, 'won');
});
test('merchants with both publication discounts still cannot flip cargo in the same port for a profit', () => {
  const c = unlock(3);
  c.fleet[0].staff[4] = 3;
  assert(settle(c, { ...offer(c, 1, 2), finale: true, flagshipDown: true, kills: 1 }, 0));
  for (let p = 0; p < c.cargo.length; p++)
    for (let i = 0; i < c.cargo.length; i++)
      for (let pressure = -14; pressure <= 14; pressure++) {
        c.pressure[p * c.cargo.length + i] = pressure;
        c.gold = 500;
        c.port = p;
        const start = c.gold;
        assert(exchange(c, i, false));
        assert(quote(c, p, i, true) <= start - c.gold);
        assert(exchange(c, i, true));
        assert(c.gold <= start);
      }
});
