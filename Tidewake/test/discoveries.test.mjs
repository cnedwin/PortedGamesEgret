import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newLog, offer, settle, validLog } from '../src/sim/career.mjs';
import {
  claimFind,
  describeFind,
  freshDiscoveries,
  planFinds,
  settleFinds,
  updateFinds,
  validDiscoveries,
} from '../src/sim/discoveries.mjs';
import { route, locate } from '../src/sim/routes.mjs';
import { distanceNM } from '../src/sim/world.mjs';

test('twelve directed lanes reach all 16 bilingual entries, with the same sites sailing in reverse', () => {
  const c = newLog();
  const seen = new Set();
  for (let i = 0; i < 4; i++)
    for (let j = i + 1; j < 4; j++) {
      const positions = [];
      for (const [from, to] of [
        [i, j],
        [j, i],
      ]) {
        const lane = new Map();
        c.port = from;
        for (c.day = 0; c.day < 180; c.day++) {
          const f = planFinds(c, to, 1, 0);
          if (f.land >= 0) {
            assert.equal(f.land, 12 + to);
            seen.add(f.land);
          }
          if (f.sea >= 0) {
            assert.ok(f.sea < 12 && f.seaAt > 0 && f.seaAt < 1);
            seen.add(f.sea);
            lane.set(f.sea, locate(route(from, to), f.seaAt));
          }
        }
        positions.push(lane);
      }
      const [forward, back] = positions;
      assert.deepEqual(new Set(forward.keys()), new Set(back.keys()));
      for (const [id, point] of forward) assert.ok(distanceNM(point, back.get(id)) < 0.001);
      if (i === 0 && j === 2) assert.deepEqual(new Set(forward.keys()), new Set([0, 1, 2, 9]));
      if (i === 1 && j === 3) assert.deepEqual(new Set(forward.keys()), new Set([5, 6, 7, 10, 11]));
    }
  assert.equal(seen.size, 16);
  for (const key of ['name', 'story', 'treasure']) {
    for (const language of ['zh', 'en']) {
      const strings = [...seen].map((id) => describeFind(id, language)[key]);
      assert.ok(strings.every(Boolean));
      assert.equal(new Set(strings).size, 16);
    }
  }
  assert.equal(describeFind(-1), null);
  assert.equal(describeFind(freshDiscoveries().found.length), null);
});

test('sailing out of range removes the prompt, and save or retry cannot change an encounter', () => {
  const c = newLog(),
    f = planFinds(c, 2, 1, 0);
  assert.equal(f.sea, 1);
  assert.equal(updateFinds(f, 0), -1);
  assert.equal(claimFind(f), -1);
  assert.equal(updateFinds(f, f.seaAt), 1);
  assert.equal(updateFinds(f, NaN), -1);
  assert.equal(claimFind(f), -1);
  assert.equal(updateFinds(f, f.seaAt), 1);
  assert.equal(updateFinds(f, 0.98), -1);
  assert.equal(claimFind(f), -1);
  const retry = planFinds(JSON.parse(JSON.stringify(c)), 2, 1, 0);
  assert.deepEqual(retry, f);
  for (let i = 0; i < 100; i++) updateFinds(f, f.seaAt);
  assert.equal(claimFind(f), 1);
  assert.equal(updateFinds(f, f.seaAt), -1);
  assert.equal(claimFind(f), -1);
  assert.deepEqual(c, newLog());
  assert.deepEqual(planFinds(c, 2, 1, 0), retry);
  assert.deepEqual(settleFinds(c, retry), { silver: 0, ids: [], blueprints: [] });
  assert.equal(c.discoveries.found[1], false);
});

test('land requires an actual shore survey and a separate action, both rewards commit only on docking', () => {
  const c = newLog(),
    o = offer(c, 1, 1);
  const f = (o.finds = planFinds(c, o.dest, o.route, 0));
  const gold = c.gold;
  assert.equal(f.land, 13);
  assert.equal(updateFinds(f, 0.44, false), -1);
  assert.equal(claimFind(f), -1);
  o.island = o.discovery = true;
  assert.equal(updateFinds(f, 0.44, o.island), 13);
  assert.equal(claimFind(f), 13);
  assert.equal(updateFinds(f, 0.44, true), -1);
  assert.equal(updateFinds(f, f.seaAt, true), 7);
  assert.equal(claimFind(f), 7);
  assert.equal(updateFinds(f, f.seaAt, true), -1);
  assert.deepEqual(c, newLog());
  const report = settle(c, o, 0);
  assert.deepEqual(report.finds.ids, [13, 7]);
  assert.ok(report.finds.silver >= 26);
  assert.equal(c.gold, gold + report.purse);
  assert.equal(c.discoveries.found.filter(Boolean).length, 2);
  assert.ok(c.discoveries.found[13] && c.discoveries.found[7]);
  assert.equal(settle(c, o, 0), false);
  assert.ok(validLog(JSON.parse(JSON.stringify(c))));
});

test('the same daily rolls improve with an expedition, active lookout and the navigator', () => {
  const c = newLog();
  c.xp[1] = 0;
  c.learned[2] = true;
  const counts = [0, 0, 0, 0];
  for (c.day = 0; c.day < 1000; c.day++) {
    c.fleet[0].deck = 0;
    const trade = planFinds(c, 2, 0, 0);
    const explore = planFinds(c, 2, 1, 0);
    c.fleet[0].deck = 2;
    const watch = planFinds(c, 2, 1, 0);
    const guide = planFinds(c, 2, 1, 1);
    assert.equal(trade.land, -1);
    assert.equal(planFinds(c, 2, 2, 1).land, -1);
    const plans = [trade, explore, watch, guide];
    plans.forEach((f, i) => {
      assert.equal(f.seed, trade.seed);
      if (f.sea !== -1) {
        counts[i]++;
        assert.equal(f.sea, guide.sea);
      }
    });
    if (watch.land !== -1) assert.equal(guide.land, watch.land);
  }
  assert.ok(counts[0] > 0 && counts[0] < counts[1] && counts[1] < counts[2] && counts[2] < counts[3] && counts[3] < 1000);
  c.training.away = 1;
  assert.deepEqual(planFinds(c, 2, 1, 1), planFinds(c, 2, 1, -1));
});

test('ruins and salvage can pay silver and unlearned plans, repeat visits pay less and receipts are single-use', () => {
  const loot = { ruin: { count: 0, plan: 0, money: 0 }, wreck: { count: 0, plan: 0, money: 0 } };
  const c = newLog();
  for (c.day = 0; c.day < 350; c.day++) {
    c.discoveries = freshDiscoveries();
    c.learned.fill(false);
    c.learned[0] = c.learned[4] = true;
    const f = planFinds(c, 1, 1, 0);
    const land = c.day % 2 === 0;
    const id = land ? f.land : f.sea;
    if (id < 8) continue;
    const item = loot[describeFind(id).type];
    const repeat = structuredClone(c);
    repeat.discoveries.found.fill(true);
    assert.equal(updateFinds(f, land ? 0.44 : f.seaAt, land), id);
    assert.equal(claimFind(f), id);
    const copy = structuredClone(f);
    const r = settleFinds(c, f);
    assert.deepEqual(r.ids, [id]);
    assert.deepEqual(settleFinds(c, f), { silver: 0, ids: [], blueprints: [] });
    assert.deepEqual(settleFinds(c, structuredClone(copy)), { silver: 0, ids: [], blueprints: [] });
    item.count++;
    if (r.blueprints.length) {
      item.plan++;
      assert.equal(r.blueprints.length, 1);
      assert.ok([1, 2, 3, 5, 6, 7].includes(r.blueprints[0]));
      assert.ok(c.learned[r.blueprints[0]]);
    }
    if (r.silver) item.money++;
    repeat.learned.fill(true);
    const again = settleFinds(repeat, copy);
    assert.deepEqual(again.ids, [id]);
    assert.equal(again.silver, Math.floor(r.silver * 0.4));
    assert.deepEqual(again.blueprints, []);
  }
  for (const stat of Object.values(loot)) {
    assert.ok(stat.count > 10);
    assert.ok(stat.plan > 0 && stat.plan < stat.count);
    assert.ok(stat.money > 0 && stat.money < stat.count);
  }
});

test('malformed records, stale offers, duplicate claims and land receipts without landing do not pay', () => {
  const c = newLog(),
    f = planFinds(c, 1, 1, 0);
  for (const broken of [
    null,
    {},
    { ...c.discoveries, last: -2 },
    { ...c.discoveries, found: Array(16) },
    { ...c.discoveries, found: [false] },
  ]) {
    assert.equal(validDiscoveries(broken), false);
  }
  assert.throws(() => planFinds(c, 0, 1, 0), RangeError);
  for (const change of [
    { day: 7 },
    { from: 1 },
    { seed: 1337 },
    { sea: 12 },
    { dest: 3 },
    { claimed: [-1] },
    { claimed: [7, 7] },
    { claimed: [13] },
    { claimed: [0] },
  ]) {
    assert.deepEqual(settleFinds(c, { ...f, claimed: [7], ...change }), { silver: 0, ids: [], blueprints: [] });
  }
  assert.deepEqual(c, newLog());
});
