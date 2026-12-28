import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newLog, capacity, price } from '../src/sim/career.mjs';
import { route, locate, ports } from '../src/sim/routes.mjs';
import {
  freshWorld,
  validWorld,
  advanceWorld,
  position,
  strength,
  stance,
  distanceNM,
  pirateRisk,
  fleetCapacity,
  shipyardCosts,
} from '../src/sim/world.mjs';

test('five separate trading houses open with the same port, money, hold and yard access as the player', () => {
  const c = newLog(),
    w = freshWorld();
  assert.ok(validWorld(w));
  assert.equal(w.fleets.length, 5);
  assert.equal(new Set(w.fleets.map((f) => f.zh)).size, 5);
  assert.deepEqual(shipyardCosts, price);
  for (const f of w.fleets) {
    for (const key of ['port', 'gold', 'cargo', 'line', 'owned', 'reputation', 'yards']) assert.deepEqual(f[key], c[key]);
    assert.equal(fleetCapacity(f), capacity(c));
    assert.equal(strength(f), 10);
    assert.equal(f.level, 0);
    assert.equal(stance(f.affinity), 'neutral');
  }
  const first = w.fleets[0];
  first.cargo[0]++;
  first.line.push(1);
  assert.equal(w.fleets[1].cargo[0], 0);
  assert.deepEqual(w.fleets[1].line, [0]);
});

test('nearby patrols scale by distance from Quanzhou, stay on sea routes and respect cooldown', () => {
  const w = freshWorld();
  const d = w.pirates.map((p) => distanceNM(ports[0], position(p)));
  assert.ok(d[0] < d[1] && d[1] < d[2]);
  assert.deepEqual(w.pirates.slice(0, 3).map(strength), [8, 22, 50]);
  assert.equal(pirateRisk(w, 0, 0), null);
  for (let a = 0; a < 4; a++)
    for (let b = 0; b < 4; b++) {
      if (a === b) continue;
      const risk = pirateRisk(w, a, b);
      assert.ok(risk && risk.fraction > 0 && risk.fraction < 1);
      const ship = w.pirates[risk.id];
      assert.equal(risk.strength, strength(ship));
      assert.equal(stance(ship.affinity), 'enemy');
      assert.ok(distanceNM(locate(route(a, b), risk.fraction), position(ship)) <= 36);
    }
  for (const p of w.pirates) p.disabled = 4;
  assert.equal(pirateRisk(w, 0, 2), null);
  advanceWorld(w, 1);
  assert.ok(w.pirates.every((p) => p.disabled === 3));
});

test('intersecting fleets transfer coins and goods, form an alliance and declare war', () => {
  const w = advanceWorld(freshWorld(), 1);
  // AI 0 bought five porcelain at 16+17+18+19+20. One crate sold
  // to its escort for 29. No bonus goods are created in the exchange.
  assert.equal(w.fleets[0].cargo[0], 4);
  assert.equal(w.fleets[3].cargo[0], 6);
  assert.equal(w.fleets[0].gold, 104);
  assert.equal(w.fleets[3].gold, 26);
  assert.equal(w.fleets[0].deals, 1);
  assert.equal(w.pressure[0], 6);
  assert.equal(stance(w.relations[0][3]), 'ally');
  assert.equal(stance(w.relations[2][4]), 'enemy');
  assert.equal(w.fleets[2].wins, 1);
  assert.equal(w.fleets[4].losses, 1);
  assert.ok(w.fleets[4].damage > 0);
  assert.equal(w.relations[1][4], 0);
  const before = w.pressure[0];
  advanceWorld(w, 1);
  assert.ok(w.pressure[0] < before);
});

test('passage boundaries and JSON reloads leave the same economy, meetings and news', () => {
  const first = freshWorld();
  const original = structuredClone(first);
  advanceWorld(first, 0);
  assert.deepEqual(first, original);
  for (const days of [-1, 1.3, 1e10, NaN]) assert.throws(() => advanceWorld(first, days), RangeError);
  assert.deepEqual(first, original);
  const checkpoint = JSON.parse(JSON.stringify(advanceWorld(first, 48)));
  assert.deepEqual(advanceWorld(checkpoint, 552), advanceWorld(freshWorld(), 600));
  assert.ok(validWorld(checkpoint));
  assert.ok(checkpoint.fleets.every((f) => f.owned.length >= 3 && f.level >= 3 && f.yards.some((x) => x > 1)));
});

test('ten thousand days bound prices, damage, working capital, cargo and diplomatic history', () => {
  const w = freshWorld();
  const seen = new Set();
  for (let i = 0; i < 10000; i++) {
    advanceWorld(w, 1);
    if (i < 500 || i % 73 === 0) assert.ok(validWorld(w));
    for (const event of w.news) seen.add(event.kind);
    assert.ok(w.news.length <= 16);
    for (const f of w.fleets) assert.ok(f.gold >= 0 && f.gold < 15000);
    assert.ok(w.pressure.every((k) => Math.abs(k) <= 6));
  }
  assert.ok(validWorld(w));
  assert.ok(w.fleets.every((f) => f.visits > 500 && f.deals > 25 && f.owned.length === 7 && f.level === 6));
  for (const kind of ['trade', 'battle', 'victory', 'ship', 'yard', 'upgrade', 'ally', 'enemy', 'peace'])
    assert.ok(seen.has(kind));
  assert.ok(w.news.every((n) => n.zh.length && n.en.length));
});

test('reject malformed rosters, relationship matrices and navigation data', () => {
  const good = advanceWorld(freshWorld(), 1);
  for (const damage of [
    (w) => (w.fleets[0].gold = -1),
    (w) => (w.fleets[1].progress = Infinity),
    (w) => (w.fleets[1].to = 28),
    (w) => (w.fleets[0].cargo[0] = 8),
    (w) => (w.fleets[2].owned = [0, 0]),
    (w) => (w.fleets[4].line = [6]),
    (w) => (w.fleets[0].yards[2] = 4),
    (w) => (w.pirates[2].level = 0),
    (w) => (w.pirates[2].progress = 0),
    (w) => (w.pressure[0] = -7),
    (w) => (w.relations[1][2] = 58),
    (w) => (w.meetings[4] = null),
    (w) => (w.news[0].day = 10),
    (w) => (w.news[0].en = ''),
    (w) => delete w.fleets[1],
    (w) => (w.fleets[1].affinity = 101),
  ]) {
    const copy = structuredClone(good);
    damage(copy);
    assert.equal(validWorld(copy), false, String(damage));
  }
});
