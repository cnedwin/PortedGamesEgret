import test from 'node:test';
import assert from 'node:assert/strict';
import { newLog, settle, offer, validLog, manifests, exchange } from '../src/sim/career.mjs';
import { beginTraffic } from '../src/sim/traffic.mjs';
import { patrol, createVoyage } from '../src/sim/naval.mjs';
import { makePassage } from '../src/sim/passage.mjs';
import { applySailing, speedReport } from '../src/sim/sailing.mjs';
import { culture } from '../src/sim/cultures.mjs';
import {
  completed,
  unlocked,
  localRefit,
  guide,
  guideSkill,
  commissionLocal,
  extraFreight,
  yardTypes,
  plans,
} from '../src/sim/overseas.mjs';
import { words } from '../src/i18n.mjs';
import { letter } from '../src/sim/tales.mjs';
import { forecast } from '../src/sim/weather.mjs';
import { legNumber } from '../src/sim/regatta.mjs';
await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { openSave } = await import('../src/saves.mjs');
const { createMemorySaveStorage } = await import('@egret/engine/kit');
const { projection } = await import('../src/atlas.mjs');

test('four-port inventories, row-major quotes, weather logs and times migrate once', () => {
  const c = newLog(),
    key = 'tidewake-logbook';
  for (const p of [1, 2, 3, 0]) assert(settle(c, offer(c, p, 0), 1));
  for (const f of [c, ...c.world.fleets]) for (const k of ['cargo', 'yards', 'reputation']) f[k].length = 4;
  c.world.pirates.length = 3;
  c.times.length = 6;
  c.discoveries.found.length = 16;
  c.found.length = 4;
  delete c.seas;
  c.world.fleets.forEach((f) => {
    f.to = f.port = 0;
    f.progress = 0;
    f.cargo.fill(0);
  });
  c.cargo = [0, 1, 2, 0];
  c.times[4] = { best: 500, stars: 2 };
  c.discoveries.found[13] = true;
  c.pressure = Array.from({ length: 16 }, (_, i) => i - 7);
  c.world.pressure = Array.from({ length: 16 }, (_, i) => (i % 6) - 3);
  const errors = [],
    storage = createMemorySaveStorage({ [key]: JSON.stringify({ version: 5, data: c }) });
  const f = openSave(storage, (e) => errors.push(e));
  assert.equal(f.loadedVersion, 5);
  const now = f.data;
  assert.deepEqual(now.cargo.slice(0, 4), c.cargo);
  assert.deepEqual(now.times.slice(0, 6), c.times);
  assert.equal(now.discoveries.found[13], true);
  assert.equal(now.discoveries.found.length, 82);
  for (const [a, b] of [
    [c, now],
    [c.world, now.world],
  ])
    for (let p = 0; p < 4; p++) assert.deepEqual(b.pressure.slice(p * 28, p * 28 + 4), a.pressure.slice(p * 4, p * 4 + 4));
  assert.deepEqual(now.tales, c.tales);
  assert.equal(now.world.pirates.length, 15);
  assert.deepEqual(openSave(storage).data, now);
  assert.deepEqual(errors, []);
});
test('both responses at all 24 ports, paired plans, guide replacement and the final award survive reload', () => {
  const c = newLog(),
    s = c.seas;
  assert.equal(localRefit(c, 3), false);
  assert.equal(guide(c, 4), false);
  for (let trip = 0; trip < 2; trip++)
    for (let p = 4; p < 28; p++) {
      const k = (p - 4) >> 1;
      const o = offer(c, p, 1);
      o.discovery = true;
      o.island = true;
      const msg = letter(c, o);
      assert.equal(msg.id, p + 4);
      assert.equal(msg.name, words(c.lang).names[msg.id]);
      assert.equal(msg.port, words(c.lang).ports[p]);
      const r = settle(c, o, trip);
      assert.ok(r);
      assert.equal(r.result, trip ? msg.afterRight : msg.afterLeft);
      assert.equal(r.local.letter, trip === 0 && p % 2 === 1);
      assert.equal(s.charts[p - 4], true);
      assert.equal(s.stories[p - 4], trip ? 3 : 1);
      assert.equal(s.award, !!trip || p === 27);
      if (!trip) assert.equal(r.local.reward, 86 + (p % 2 ? 72 : 0) + (p === 27 ? 600 : 0));
      assert.ok(validLog(c));
      assert.equal(settle(c, o, 1 - trip), false);
      if (trip) {
        if (s.hire !== p) assert.ok(guide(c, p));
        assert.equal(s.hire, p);
        assert.ok(guideSkill(p, 'en'));
      }
      assert.ok(extraFreight(c) >= 5);
      assert.equal(unlocked(c, k), !!trip || p % 2 === 1);
    }
  assert.equal(completed(c), 12);
  assert.equal(c.tales.clues.filter(Boolean).length, 0);
  assert.equal(c.legacy.marks.filter(Boolean).length, 0);
  assert.equal(c.xp.length, 8);
  assert.equal(c.pact, 0);
  const storage = createMemorySaveStorage();
  openSave(storage).save(c);
  assert.deepEqual(openSave(storage).data, c);
  for (const damage of [
    (s) => (s.refits[1] = 11),
    (s) => (s.hire = 32),
    (s) => (s.stories[2] = 12),
    (s) => s.charts.length--,
    (s) => s.trophies.push(false),
  ]) {
    const bad = structuredClone(c);
    damage(bad.seas);
    assert.equal(validLog(bad), false);
  }
});
test('a round trip overseas cannot sign the Twin Lights charter or destroy the export margin', () => {
  for (const side of [0, 1]) {
    const c = newLog();
    assert.ok(settle(c, offer(c, 4, 0), 0));
    assert.ok(exchange(c, 4, false));
    const payout = settle(c, offer(c, 0, 0), side);
    assert.equal(payout.freight, makePassage(4, 0).freight + 5);
    assert.equal(c.pact, 0);
    assert.ok(settle(c, offer(c, 1, 0), 1 - side));
    assert.equal(c.pact, 2 - side);
  }
});
test('12 raiders fly local rigs and all 12 plans change actual commissioned stats, without stacking', () => {
  for (let k = 0; k < 12; k++) {
    const c = newLog(),
      p = 4 + 2 * k,
      lang = k % 2 ? 'zh' : 'en',
      n = yardTypes[k],
      name = culture(p, lang).ship;
    c.lang = lang;
    const o = offer(c, p, 2);
    beginTraffic(c, o);
    assert.equal(o.raid.id, 3 + k);
    const fight = createVoyage(manifests(c, words(lang).ships), o.seed, 'escort');
    patrol(fight, o.raid, c.world.pirates[o.raid.id][lang]);
    const foe = fight.ships.find((s) => s.raider);
    assert.equal(foe.livery, k);
    assert.equal(foe.name, culture(p, lang).pirate);
    o.raid.defeated = true;
    assert.ok(settle(c, o, 0));
    assert.equal(c.seas.trophies[k], true);
    assert.ok(settle(c, offer(c, p + 1, 0), 0));
    if (n) c.owned.push(n);
    c.line = [n];
    const commission = () => {
      const v = createVoyage(manifests(c, words(lang).ships), 8, 'trade');
      applySailing(c, v.ships);
      commissionLocal(c, v.ships);
      return v.ships[0];
    };
    const base = commission();
    assert.ok(localRefit(c, k));
    const q = commission();
    assert.equal(q.name, name);
    assert.equal(q.livery, k);
    assert.equal(q.topSpeed, speedReport(c, n).topSpeed);
    assert.ok(Math.abs(q.topSpeed / base.topSpeed - 1 - plans[k][0] / 100) < 1e-6);
    assert.equal(q.maxHp - base.maxHp, plans[k][2]);
    assert.equal(q.volley - base.volley, plans[k][3]);
    assert.ok(validLog(c));
    assert.ok(localRefit(c, k));
    assert.deepEqual(commission(), base);
  }
});
test('every pair fits both atlas scales and has its own two-way race and forecast', () => {
  const c = newLog(),
    seen = new Set();
  for (let from = 0; from < 28; from++)
    for (let to = from + 1; to < 28; to++) {
      const t = legNumber(from, to);
      assert.equal(t, legNumber(to, from));
      seen.add(t);
      c.port = from;
      assert.ok(['fair', 'rain', 'typhoon', 'spout'].includes(forecast(c, to)));
      const { path, length } = makePassage(from, to);
      assert.ok(length < 290);
      for (const overview of [true, false]) {
        const m = projection(path, 230, overview);
        let before;
        for (const pt of path.points) {
          const [x, y] = m.project(pt);
          assert.ok(x >= 0 && x <= 230 && y >= 0 && y <= m.h);
          if (before !== undefined) assert.ok(Math.abs(x - before) < 138);
          before = x;
        }
      }
    }
  assert.equal(seen.size, 378);
});
