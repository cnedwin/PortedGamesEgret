import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  assign,
  build,
  drydock,
  exchange,
  hire,
  newLog,
  offer,
  promote,
  refit,
  settle,
  validLog,
} from '../src/sim/career.mjs';
import { eligibleAway, sendAway, nextGoal, promoteTalent } from '../src/sim/training.mjs';
import { focus, trigger } from '../src/sim/talents.mjs';
import { reopenStory } from '../src/sim/tales.mjs';
await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { createMemorySaveStorage } = await import('@egret/engine/kit');
const { openSave } = await import('../src/saves.mjs');
const key = 'tidewake-logbook';

function refused(c, action) {
  const before = structuredClone(c);
  assert.equal(action(), false);
  assert.deepEqual(c, before);
}
function arrive(c, to, extra = {}, route = 0, choice = 0) {
  const trip = Object.assign(offer(c, to, route), extra),
    gold = c.gold;
  const bill = settle(c, trip, choice);
  assert.ok(bill);
  assert.equal(c.gold - gold, bill.purse);
  assert.ok(validLog(c));
  refused(c, () => settle(c, trip, 1 - choice));
  return bill;
}

test('only idle recruits can leave, even across transfers, moorings, cancellation and a reload', () => {
  const storage = createMemorySaveStorage(),
    store = openSave(storage),
    c = store.data;
  for (const id of [-2, -1, 0, 1, 8, NaN, 0.5, '2', null]) {
    assert.equal(eligibleAway(c, id), false);
    refused(c, () => sendAway(c, id));
  }
  arrive(c, 1, {}, 0, 1);
  arrive(c, 2, {}, 0, 1);
  assert.ok(build(c, 1));
  assert.ok(assign(c, 1, 0, 1));
  assert.ok(drydock(c, 1));
  refused(c, () => sendAway(c, 1));
  assert.ok(assign(c, 1, 0, -1));
  assert.ok(sendAway(c, 1));
  refused(c, () => sendAway(c, 4));
  refused(c, () => assign(c, 0, 4, 1));
  refused(c, () => assign(c, 1, 0, 1));
  assert.ok(sendAway(c, -1));
  assert.equal(c.xp[1], 0);
  assert.ok(sendAway(c, 4));
  assert.ok(store.save());
  const run = openSave(storage).data;
  assert.equal(run.training.away, 4);
  const bad = { id: 4, rank: 0, used: true, silver: 22, trust: 1 };
  const trip = { ...offer(run, run.port, 0), talent: bad };
  refused(run, () => settle(run, trip, 0));
  refused(run, () => settle(run, offer(run, 28, 1), 0));
  assert.equal(arrive(run, 1, { talent: bad }).purse, 80);
  assert.equal(run.training.away, -1);
  assert.equal(run.xp[4], 1);
  assert.equal(run.training.practice[4], 0);
  assert.ok(assign(run, 0, 4, 4));
  assert.ok(promote(run, 1));
  assert.ok(assign(run, 1, 0, 4));
  assert.ok(drydock(run, 1));
  arrive(run, 2);
  assert.equal(run.xp[4], 1);
});

test('a companion can serve on the escort, and only a successful use adds practice', () => {
  const c = newLog();
  arrive(c, 1, {}, 0, 1);
  arrive(c, 2, {}, 0, 1);
  assert.ok(build(c, 1));
  assert.ok(assign(c, 0, 4, 1));
  assert.ok(assign(c, 1, 0, 0));
  assert.ok(sendAway(c, 4));
  const t = focus(c, 0);
  assert.ok(trigger(t, 'survey'));
  assert.equal(trigger(t, 'survey'), false);
  assert.deepEqual(c.xp.slice(0, 5), [0, 0, -1, -1, 0]);
  const o = { ...offer(c, 3, 1), talent: t, discovery: true };
  const bill = settle(c, o, 1);
  assert.equal(bill.purse, 55 + 20 + 50 + 48 + 18);
  assert.equal(c.reputation[3], 2);
  assert.deepEqual(c.xp.slice(0, 5), [1, 1, -1, 0, 1]);
  assert.deepEqual(c.training.practice, [1, 0, 0, 0, 0, 0, 0, 0]);
  assert.ok(assign(c, 1, 0, -1));
  arrive(c, 0, { talent: focus(c, 0) });
  assert.equal(c.xp[0], 2);
  assert.equal(c.training.practice[0], 1);
  refused(c, () => settle(c, o, 0));
  assert.equal(c.xp[1], 2);
  assert.equal(c.xp[4], 1);
});

test('malformed talent data and a recruit signed on arrival cannot add bonus payouts', () => {
  for (const patch of [
    { id: 1 },
    { id: 9 },
    { id: '0' },
    { rank: 1 },
    { used: 1 },
    { used: false },
    ...[-1, 0.5, NaN, Infinity, '2', 1e8].map((value) => ({ silver: value, trust: value })),
  ]) {
    const c = newLog();
    const talent = { ...focus(c, 0), used: true, silver: 18, trust: 0, ...patch };
    const receipt = arrive(c, 1, { talent }, 0, 1);
    assert.equal(receipt.purse, 48);
    assert.equal(c.reputation[1], 2);
    assert.equal(c.xp[1], 0);
    assert.equal(c.training.practice[1], 0);
  }
});

test('advancement checks lifetime totals, the personal job and the reply separately', () => {
  const c = newLog(),
    goal = () => nextGoal(c, 0),
    advance = () => promoteTalent(c, 0);
  for (const id of [-1, 1.5, '0', 8, NaN]) {
    assert.equal(nextGoal(c, id), null);
    refused(c, () => promoteTalent(c, id));
  }
  refused(c, () => promoteTalent(c, 1));
  assert.deepEqual(goal(), { xp: 2, practice: 1, job: false, relic: false, ready: false });
  for (const to of [1, 2, 3, 0, 1, 0]) {
    const talent = focus(c, 0);
    if (c.day % 2 === 0) assert.ok(trigger(talent, 'survey'));
    arrive(c, to, { talent, discovery: talent.used }, 1);
    if (c.day === 1) refused(c, advance);
    if (c.day === 2) assert.ok(advance());
  }
  assert.deepEqual(goal(), { xp: 4, practice: 2, job: true, relic: false, ready: false });
  refused(c, advance);
  assert.ok(exchange(c, 0, false));
  assert.ok(assign(c, 0, 0, 0));
  arrive(c, 1);
  assert.ok(advance());
  assert.deepEqual(goal(), { xp: 6, practice: 3, job: false, relic: true, ready: false });
  refused(c, advance);
  arrive(c, 0);
  assert.equal(c.training.relic[0], true);
  assert.ok(advance());
  assert.equal(goal(), null);
  assert.equal(c.training.relic[0], false);
  assert.equal(c.training.practice[0], 3);
  refused(c, advance);
  assert.ok(reopenStory(c));
  for (const to of [1, 2, 3, 0, 1, 0]) arrive(c, to);
  assert.equal(c.training.relic[0], false);
  assert.equal(c.training.rank[0], 3);
  assert.equal(c.tales.replies[0], true);
});

// Use the ordinary hiring, fitting and trading APIs. A passage supplies
// the same survey or combat events that the real-time scene hands to settle.
function finishJobs() {
  const c = newLog();
  arrive(c, 1, {}, 0, 1);
  arrive(c, 2, { discovery: true }, 1, 1);
  assert.ok(hire(c, 2));
  arrive(c, 3, { prizes: 1 }, 2, 1);
  assert.ok(hire(c, 5));
  arrive(c, 0);
  assert.ok(hire(c, 7));
  for (const [who, to, route, cargo, room] of [
    [0, 1, 0, 0],
    [3, 2, 0, 1],
    [2, 3, 2],
    [7, 0, 0, 3],
    [4, 1, 2, null, 6],
    [5, 2, 1],
    [6, 3, 1, null, 7],
    [1, 0, 1],
  ]) {
    if (room) assert.ok(refit(c, 0, room));
    if (cargo != null) assert.ok(exchange(c, cargo, false));
    assert.ok(assign(c, 0, 0, who));
    arrive(c, to, { discovery: route === 1, kills: route === 2 ? 1 : 0 }, route);
    assert.ok(c.tales.jobs[who]);
    if (cargo != null) assert.ok(exchange(c, cargo, true));
    if (who === 0) assert.ok(hire(c, 6));
  }
  assert.ok(assign(c, 0, 0, -1));
  assert.ok(c.training.relic.every((r) => r === false));
  return c;
}

test('all eight recruits reach mastery from a new log through their own jobs, replies and practice', () => {
  const c = finishJobs();
  for (const to of [1, 2, 3, 0, 1, 2, 3, 0, 3]) arrive(c, to);
  assert.ok(c.training.relic.every((r) => r === true));
  assert.ok(exchange(c, 1, false));
  for (let id = 0; id < 8; id++) {
    const event = ['survey', 'survey', 'duel', 'depart', 'damage', 'survey', 'hurt', 'damage'][id];
    for (let trip = 0; trip < 6; trip++) {
      const talent = focus(c, id),
        to = c.port === 0 ? 1 : 0;
      assert.equal(talent.id, id);
      assert.ok(trigger(talent, event, { hp: 32, maxHp: 100, sailHp: 0.4, spice: c.cargo[1] > 0 }));
      const trust = c.reputation[to],
        route = event === 'survey' ? 1 : event === 'depart' ? 0 : 2;
      arrive(c, to, { talent, discovery: route === 1 }, route);
      assert.equal(c.reputation[to] - trust, 1 + talent.trust);
      if (nextGoal(c, id)?.ready) assert.ok(promoteTalent(c, id));
    }
    assert.equal(c.training.rank[id], 3);
    assert.equal(c.training.practice[id], 6);
    assert.ok(validLog(c));
  }
  assert.ok(c.training.relic.every((r) => r === false));
  const paint = focus(c, 5),
    to = c.port === 0 ? 1 : 0,
    trust = c.reputation[to];
  assert.ok(trigger(paint, 'survey'));
  assert.equal(arrive(c, to, { talent: paint, discovery: true }, 1).purse, 55 + 50 + 32 + 18);
  assert.equal(c.reputation[to], trust + 3);
  const cook = focus(c, 3);
  assert.ok(trigger(cook, 'depart', { spice: true }));
  assert.equal(arrive(c, 2, { talent: cook }).purse, 48 + 32 + 34);
});

test('versions 1–4 retain experience and stations, and only existing replies grant keepsakes once', () => {
  const old = finishJobs();
  arrive(old, 1);
  assert.ok(old.tales.replies[1]);
  assert.ok(assign(old, 0, 0, 1));
  for (let i = 0; i < 6; i++) arrive(old, i % 2 ? 1 : 0);
  const keep = old.tales.replies.slice();
  assert.ok(keep.some(Boolean) && keep.some((v) => !v));
  for (const version of [1, 2, 3, 4]) {
    const data = JSON.parse(JSON.stringify(old));
    delete data.times;
    delete data.discoveries;
    delete data.world;
    delete data.rig;
    if (version < 4) delete data.legacy;
    if (version < 3) delete data.training;
    if (version === 1) delete data.tales;
    const encoded = JSON.stringify({ version, data });
    const storage = createMemorySaveStorage({ [key]: encoded });
    const errors = [],
      open = () => openSave(storage, (e) => errors.push(e.kind));
    const first = open(),
      c = first.data;
    assert.equal(first.loadedVersion, version);
    assert.equal(JSON.parse(storage.getItem(key)).version, 6);
    assert.deepEqual(c.xp, old.xp);
    assert.deepEqual(c.fleet, old.fleet);
    assert.deepEqual(c.training, { ...newLog().training, relic: version >= 2 ? keep : Array(8).fill(false) });
    assert.deepEqual(c.tales, version >= 2 ? old.tales : newLog().tales);
    const other = openSave(createMemorySaveStorage());
    assert.ok(other.import(encoded));
    assert.deepEqual(other.data, c);
    if (version === 2) {
      for (let i = 0; i < 3; i++) {
        const talent = focus(c, 1);
        assert.ok(trigger(talent, 'survey'));
        arrive(c, 1 - c.port, { talent, discovery: true }, 1);
        assert.ok(promoteTalent(c, 1));
      }
      assert.ok(first.save());
      const next = open();
      assert.equal(next.loadedVersion, 6);
      assert.equal(next.data.training.rank[1], 3);
      assert.equal(next.data.training.relic[1], false);
      assert.ok(other.import(next.export()));
      assert.deepEqual(other.data.training, c.training);
    }
    assert.deepEqual(errors, []);
  }
});

test('invalid version 6 training data cannot replace the last valid save', () => {
  const storage = createMemorySaveStorage(),
    store = openSave(storage),
    c = store.data;
  arrive(c, 1, {}, 0, 1);
  assert.ok(assign(c, 0, 0, 1));
  assert.ok(store.save());
  const original = storage.getItem(key);
  for (const corrupt of [
    (c) => delete c.training,
    (c) => delete c.training.away,
    (c) => (c.training.away = 0),
    (c) => (c.training.away = 1),
    (c) => (c.training.away = 7),
    (c) => (c.training.away = '1'),
    (c) => c.training.rank.pop(),
    (c) => (c.training.rank[0] = 4),
    (c) => (c.training.rank[0] = 0.5),
    (c) => (c.training.rank[0] = 1),
    (c) => (c.training.practice[0] = 1),
    (c) => (c.training.practice[0] = -1),
    (c) => (c.training.relic[0] = true),
    (c) => (c.training.relic[0] = 0),
    (c) => delete c.training.practice[0],
    (c) => {
      c.xp[0] = 6;
      c.training.rank[0] = 2;
      c.training.practice[0] = 2;
    },
    (c) => {
      c.xp[0] = 6;
      c.tales.jobs[0] = 1;
      c.training.rank[0] = 3;
      c.training.practice[0] = 3;
    },
    (c) => {
      c.tales.jobs[0] = 1;
      c.tales.replies[0] = true;
    },
    (c) => {
      c.xp[0] = 6;
      c.tales.jobs[0] = 1;
      c.tales.replies[0] = c.training.relic[0] = true;
      c.training.rank[0] = c.training.practice[0] = 3;
    },
  ]) {
    const damaged = JSON.parse(original);
    corrupt(damaged.data);
    assert.equal(validLog(damaged.data), false, String(corrupt));
    assert.equal(store.import(JSON.stringify(damaged)), false);
    assert.equal(storage.getItem(key), original);
    assert.equal(store.data, c);
  }
});
