import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newLog, quote, exchange, offer, settle, manifests, hulls, commission } from '../src/sim/career.mjs';
import { createVoyage, stepVoyage, aim, patrol } from '../src/sim/naval.mjs';
import { applySailing } from '../src/sim/sailing.mjs';
import { commandFleet } from '../src/sim/legacy.mjs';
import { createWeather } from '../src/sim/weather.mjs';
import { setPassage } from '../src/sim/passage.mjs';
import { advanceWorld, pirateRisk } from '../src/sim/world.mjs';
import { charter, underwriting, beginTraffic, sailTraffic } from '../src/sim/traffic.mjs';

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { createMemorySaveStorage } = await import('@egret/engine/kit');
const { openSave } = await import('../src/saves.mjs');

function depart(c, dest, route) {
  const o = offer(c, dest, route);
  const v = createVoyage(manifests(c, hulls), o.seed, ['trade', 'explore', 'escort'][route]);
  v.weather = createWeather(o.seed, 'fair');
  setPassage(v, c.port, dest);
  v.requireClear = false;
  beginTraffic(c, o);
  if (o.raid) patrol(v, o.raid, o.world.pirates[o.raid.id][c.lang]);
  commission(c, v.ships);
  applySailing(c, v.ships);
  commandFleet(c, v);
  return { o, v };
}

test('a charter transfers silver once and insures only goods from a connected port', () => {
  const c = newLog();
  const house = c.world.fleets[0],
    cash = house.gold,
    gold = c.gold;
  assert.equal(underwriting(c, 2), 0);
  assert.equal(charter(c, 0), true);
  assert.equal(house.gold, cash + 48);
  assert.equal(c.gold, gold - 48);
  assert.equal(underwriting(c, 2), 4);
  const funded = structuredClone(c);
  assert.equal(charter(c, 0), false);
  assert.equal(charter(c, 99), false);
  assert.deepEqual(c, funded);
  house.port = 1;
  house.to = 3;
  assert.equal(underwriting(c, 2), 0);
  assert.equal(underwriting(c, 3), 4);
  c.gold = 47;
  assert.equal(charter(c, 1), false);
  assert.equal(c.gold, 47);

  for (const g of [0, 0, 1]) assert.ok(exchange(funded, g, false));
  const uninsured = structuredClone(funded);
  uninsured.world.fleets[0].affinity = 0;
  const standard = settle(uninsured, depart(uninsured, 2, 0).o, 0);
  const { o, v } = depart(funded, 2, 0);
  const insured = settle(funded, o, 0);
  assert.equal(insured.freight, 2 * (v.plan.freight + 4));
  assert.equal(insured.purse - standard.purse, 8);
});

test('AI orders move real player quotes and transactions independently of local pressure', () => {
  const c = newLog();
  const before = quote(c, 0, 0),
    sale = quote(c, 0, 0, true);
  advanceWorld(c.world, 1);
  assert.equal(c.world.pressure[0], 6);
  assert.equal(quote(c, 0, 0), before + 6);
  assert.equal(quote(c, 0, 0, true), sale + 6);
  const gold = c.gold;
  assert.ok(exchange(c, 0, false));
  assert.equal(c.gold, gold - before - 6);
  assert.equal(quote(c, 0, 0), before + 8);
  assert.equal(c.world.pressure[0], 6);
});

test('partial progress advances an isolated world, never rewinds it or leaks into a retry', () => {
  const c = newLog(),
    original = structuredClone(c);
  const { o, v } = depart(c, 2, 2);
  for (const [progress, days] of [
    [0.5, 3],
    [0.2, 3],
    [0.9, 6],
  ]) {
    v.ships[v.active].z = (v.goal.z + v.goal.radius) * progress;
    sailTraffic(c, o, v);
    assert.deepEqual(o.world, advanceWorld(structuredClone(original.world), days));
  }
  assert.equal(settle(c, o, -1), false);
  assert.deepEqual(c, original);
  const retry = depart(c, 2, 2).o;
  assert.deepEqual(retry.world, original.world);
  assert.deepEqual(retry.raid, o.raid);
  assert.equal(settle(c, retry, 0).bounty, 0);
  assert.deepEqual(c.world, advanceWorld(original.world, 7));
});

test('escort patrols from three sea areas field distinct actual enemies and leave other missions alone', () => {
  for (const [from, to, id, strength, kind, hp, count] of [
    [0, 2, 0, 8, 'sloop', 66, 1],
    [3, 0, 1, 22, 'brig', 86, 1],
    [1, 3, 2, 50, 'galleon', 126, 2],
  ]) {
    const c = newLog();
    c.port = from;
    const { o, v } = depart(c, to, 2);
    assert.deepEqual([o.raid.id, o.raid.strength, o.raid.defeated], [id, strength, false]);
    const foe = v.ships.find((s) => s.raider);
    assert.deepEqual([foe.kind, foe.hp, foe.name], [kind, hp, c.world.pirates[id][c.lang]]);
    assert.equal(v.ships.filter((s) => s.enemy).length, count);
    for (const route of [0, 1, 2]) {
      const other = offer(c, to, route);
      other.finale = route === 2;
      beginTraffic(c, other);
      assert.equal(other.raid, undefined);
    }
  }
});

test('47 days at sea with four save reloads, a real sinking and an eight-day patrol suspension', (t) => {
  const storage = createMemorySaveStorage();
  const errors = [];
  const load = () => openSave(storage, (e) => errors.push(e.kind));
  let save = load();
  for (const [dest, day] of [
    [2, 7],
    [3, 21],
    [1, 31],
    [0, 47],
  ]) {
    const c = save.data,
      before = structuredClone(c);
    const { o, v } = depart(c, dest, dest === 2 ? 2 : 0);
    const seen = new Set([o.world.day]);
    for (let frame = 0; frame < 5000 && v.status === 'sailing'; frame++) {
      stepVoyage(v, { sail: 1, fire: aim(v, 1).target ? 1 : aim(v, -1).target ? -1 : 0 });
      sailTraffic(c, o, v);
      seen.add(o.world.day);
      for (const e of v.events)
        if (e.type === 'sink' && e.enemy) {
          o.kills++;
          if (v.ships[e.shipIndex].raider) o.raid.defeated = true;
        }
    }
    assert.equal(v.status, 'won');
    assert.deepEqual(c, before);
    assert.equal(o.world.day, day);
    assert.equal(seen.size, v.plan.days + 1);
    assert.deepEqual(o.world, advanceWorld(before.world, v.plan.days));
    // Same kill count against an ordinary escort, isolating the patrol bounty.
    const ordinary = structuredClone(o);
    delete ordinary.raid;
    const base = settle(structuredClone(c), ordinary, 0);
    const result = settle(c, o, 0);
    assert.equal(result.purse - base.purse, result.bounty);
    assert.equal(result.bounty, dest === 2 ? 16 : 0);
    assert.equal(c.gold, before.gold + result.purse);
    assert.equal(c.world.day, day);
    const paid = structuredClone(c);
    assert.equal(settle(c, o, 0), false);
    assert.deepEqual(c, paid);
    save.save();
    save = load();
    assert.deepEqual(errors, []);
    assert.deepEqual(save.data, JSON.parse(JSON.stringify(c)));
    t.diagnostic(JSON.stringify({ port: dest, day, kills: o.kills, bounty: result.bounty, gold: c.gold }));
    if (dest === 2) {
      assert.equal(o.kills, 1);
      const w = structuredClone(save.data.world);
      assert.equal(w.news.at(-1).kind, 'hunt');
      for (let remaining = 8; remaining > 0; remaining--) {
        assert.equal(w.pirates[0].disabled, remaining);
        assert.equal(pirateRisk(w, 2, 0), null);
        advanceWorld(w, 1);
      }
      assert.equal(w.pirates[0].disabled, 0);
      assert.equal(pirateRisk(w, 2, 0).id, 0);
    }
  }
});
