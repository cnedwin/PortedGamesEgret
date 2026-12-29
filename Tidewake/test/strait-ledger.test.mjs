import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assign, newLog, offer, settle, validLog } from '../src/sim/career.mjs';
import { planFinds } from '../src/sim/discoveries.mjs';
import { appoint } from '../src/sim/legacy.mjs';
import { beginTraffic, landTraffic } from '../src/sim/traffic.mjs';

test('strait battles advance trade without claiming the ordinary patrol bounty', () => {
  const c = newLog(), ordinary = offer(c, 3, 2), strait = { ...ordinary, strait: true };
  beginTraffic(c, ordinary);
  assert.ok(ordinary.raid);
  beginTraffic(c, strait);
  assert.equal(strait.raid, undefined);
  assert.equal(strait.escortDefeats, 0);
  const control = structuredClone(c);
  landTraffic(control, {}, 8);
  strait.raid = { ...ordinary.raid, defeated: true };
  assert.equal(landTraffic(c, strait, 8), 0);
  assert.deepEqual(c.world, control.world);
});

test('breakout and rescue can leave ships afloat and three prizes can never also yield wrecks', () => {
  for (const [kills, prizes] of [[0, 0], [1, 0], [1, 1], [2, 1], [3, 0], [0, 3]]) {
    const c = newLog();
    const o = { ...offer(c, 3, 2), strait: true, kills, prizes, salvaged: kills, escortDefeats: kills + prizes };
    const gold = c.gold;
    const result = settle(c, o, 0);
    assert.equal(result.purse, 87 + 76 * kills + 90 * prizes);
    assert.equal(c.gold, gold + result.purse);
    assert.equal(c.prizes, prizes);
    assert.deepEqual(c.owned, [0]);
    assert.equal(settle(c, o, 0), false);
    assert.ok(validLog(c));
  }
});

test('reject contradictory battle totals before touching either ledger', () => {
  const c = newLog(), before = structuredClone(c);
  const changes = [
    { route: 0, prizes: 1 }, { route: 1, kills: 1 }, { route: 0, strait: true },
    { kills: 2, prizes: 1 }, { strait: true, kills: 3, prizes: 1 },
    { strait: true, kills: 1, prizes: 2, salvaged: 2 }, { kills: 1, escortDefeats: 2 },
  ];
  for (const key of ['kills', 'prizes', 'salvaged', 'escortDefeats']) {
    for (const value of [-1, 0.5, NaN, Infinity]) changes.push({ [key]: value });
  }
  for (const change of changes) {
    const o = { ...offer(c, 3, 2), ...change };
    const original = structuredClone(o);
    assert.equal(settle(c, o, 0), false, JSON.stringify(change));
    assert.deepEqual(c, before);
    assert.deepEqual(o, original);
  }
});

function gunner() {
  const c = newLog();
  assert.ok(appoint(c, 2));
  assert.ok(assign(c, 0, 0, 2));
  for (const dest of [1, 2, 3, 0]) {
    assert.ok(settle(c, { ...offer(c, dest, 1), discovery: true, island: true }, 0));
  }
  return c;
}

test('Black Sail and an escort can yield a boarding prize and a separate wreck', () => {
  const c = gunner();
  const o = {
    ...offer(c, 1, 2), finale: true, captured: true, flagshipDown: true, prizes: 1, kills: 1, salvaged: 1,
  };
  assert.ok(settle(c, o, 0));
  assert.ok(c.legacy.captured && validLog(c));
});

test('a merchant prize pays towage but cannot complete the gunner escort job', () => {
  const c = gunner(), o = offer(c, 3, 2);
  beginTraffic(c, o);
  o.prizes = 1;
  o.legs = {};
  o.finds = planFinds(c, 3, 2, 0);
  o.roam = {
    day: c.day, from: c.port, to: 3, docked: true, infamy: 1, silver: 0,
    contacts: [{ merchant: true, taken: true, hp: 0 }], sites: [],
  };
  const receipt = settle(c, o, 0);
  assert.equal(receipt.purse, 87 + 90);
  assert.equal(c.prizes, 1);
  assert.equal(c.tales.jobs[2], 0);
  assert.ok(validLog(c));
});

test('escort victories still count, including before separate merchant tallies existed', () => {
  for (const fields of [{ kills: 1, escortDefeats: 1 }, { prizes: 1 }]) {
    const c = gunner();
    assert.ok(settle(c, { ...offer(c, 3, 2), ...fields }, 0));
    assert.equal(c.tales.jobs[2], 1);
    assert.ok(validLog(c));
  }
});
