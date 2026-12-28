import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  assign,
  berth,
  build,
  buildable,
  capacity,
  commission,
  drydock,
  exchange,
  favour,
  hire,
  hulls,
  invest,
  manifests,
  modules,
  newLog,
  occupied,
  offer,
  power,
  price,
  promote,
  quote,
  refit,
  requirements,
  settle,
  validLog,
} from '../src/sim/career.mjs';
import { createVoyage } from '../src/sim/naval.mjs';
await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { openSave } = await import('../src/saves.mjs');

function unchanged(log, action) {
  const before = structuredClone(log);
  assert.equal(action(), false);
  assert.deepEqual(log, before);
}

function passage(log, dest, route = 0, choice = 0, extras = {}) {
  const charter = Object.assign(offer(log, dest, route), extras);
  const gold = log.gold,
    day = log.day;
  const receipt = settle(log, charter, choice);
  assert.ok(receipt);
  assert.equal(log.day, day + 1);
  assert.equal(log.port, dest);
  assert.equal(log.gold - gold, receipt.purse);
  assert.ok(validLog(log));
  return receipt;
}

test('trades use the displayed prices, enforce limits, and reward transporting local produce', () => {
  const c = newLog();
  unchanged(c, () => exchange(c, 0, true));
  const start = c.gold,
    cost = quote(c, 0, 0);
  assert.ok(exchange(c, 0, false));
  assert.equal(c.gold, start - cost);
  assert.equal(occupied(c), 1);
  const receipt = passage(c, 1);
  const proceeds = quote(c, 1, 0, true);
  assert.ok(exchange(c, 0, true));
  assert.equal(c.gold, start + receipt.purse + proceeds - cost);
  assert.ok(proceeds > cost);
  assert.equal(occupied(c), 0);
  c.gold = quote(c, c.port, 1) - 1;
  unchanged(c, () => exchange(c, 1, false));
  c.gold = 2000;
  for (let i = 0; i < capacity(c); i++) assert.ok(exchange(c, i % 4, false));
  unchanged(c, () => exchange(c, 1, false));
});

test('a broker improves the sell quote and open charts lower the buy quote', () => {
  const c = newLog();
  const buy = quote(c, 0, 2),
    sell = quote(c, 0, 2, true);
  c.xp[3] = 0;
  assert.ok(assign(c, 0, 4, 3));
  assert.equal(quote(c, 0, 2, true), sell + 3);
  assert.equal(quote(c, 0, 2), buy);
  c.pact = 1;
  assert.equal(quote(c, 0, 2), buy - 2);
  assert.equal(quote(c, 0, 2, true), sell + 3);
  assert.ok(quote(c, 0, 2, true) <= quote(c, 0, 2));
});

for (const pact of [0, 1, 2]) {
  for (const broker of [false, true]) {
    test('no same-port trade loop with pact ' + pact + (broker ? ' and a broker' : ' alone'), () => {
      const c = newLog();
      c.pact = pact;
      if (broker) {
        c.xp[3] = 0;
        assert.ok(assign(c, 0, 4, 3));
      }
      // Cover the price floor, pressure cap, every port, and all nine days
      // of the tide cycle. Selling carried goods first is also a round trip.
      for (let p = 0; p < c.cargo.length; p++)
        for (let g = 0; g < c.cargo.length; g++) {
          c.port = p;
          for (let day = 0; day < 9; day++)
            for (let pressure = -14; pressure <= 14; pressure++) {
              c.day = day;
              for (const sellFirst of [false, true]) {
                c.pressure[c.cargo.length * p + g] = pressure;
                c.gold = 500;
                c.cargo[g] = Number(sellFirst);
                const q = quote(c, p, g, sellFirst);
                assert.ok(q >= (sellFirst ? 3 : 7));
                assert.ok(quote(c, p, g) - quote(c, p, g, true) >= 3);
                assert.ok(exchange(c, g, sellFirst));
                assert.equal(c.gold, 500 + (sellFirst ? q : -q));
                const second = quote(c, p, g, !sellFirst);
                assert.ok(exchange(c, g, !sellFirst));
                assert.equal(c.cargo[g], Number(sellFirst));
                assert.ok(c.gold < 500, JSON.stringify({ p, g, day, pressure, sellFirst, q, second, gain: c.gold - 500 }));
                c.cargo[g] = 0;
              }
            }
        }
    });
  }
}

test('an offer has no side effects and an accepted passage cannot pay again after leaving port', () => {
  for (const route of [0, 1, 2])
    for (const choice of [0, 1]) {
      const c = newLog(),
        initial = structuredClone(c);
      const trip = offer(c, 1, route);
      assert.deepEqual(offer(c, 1, route), trip);
      assert.deepEqual(c, initial);
      unchanged(c, () => settle(c, offer(c, 0, route), choice));
      if (route === 2) Object.assign(trip, { kills: 1, prizes: 1 });
      if (route === 1) trip.discovery = true;
      const bill = settle(c, trip, choice);
      assert.ok(bill);
      assert.equal(c.gold, initial.gold + bill.purse);
      assert.equal(c.pact, choice ? 2 : 1);
      assert.equal(c.reputation[1], 1 + choice);
      assert.equal(c.prizes, route === 2 ? 1 : 0);
      assert.equal(c.found[1], route === 1);
      assert.equal(c.story, 1);
      unchanged(c, () => settle(c, trip, choice));
      passage(c, 2, 0, 1 - choice);
      assert.equal(c.pact, choice ? 2 : 1);
      unchanged(c, () => settle(c, trip, 1 - choice));
    }
});

test('only the first survey of a landmark awards the discovery premium', () => {
  const c = newLog();
  passage(c, 1, 0, 1);
  const first = passage(c, 2, 1, 1, { discovery: true });
  passage(c, 1);
  const repeat = passage(c, 2, 1, 1, { discovery: true });
  assert.equal(first.first, true);
  assert.equal(repeat.first, false);
  assert.equal(first.purse - repeat.purse, 48);
  assert.equal(repeat.purse, 55 + 50 + 20);
  assert.deepEqual(c.found, [false, false, true, false, ...Array(24).fill(false)]);
});

test('recruitment, station eligibility, transfer, and withdrawal keep a single posting', () => {
  const c = newLog();
  unchanged(c, () => hire(c, 7)); // available at this port after two passages
  unchanged(c, () => hire(c, 1)); // wrong port
  unchanged(c, () => assign(c, 0, 0, 1)); // unsigned
  unchanged(c, () => assign(c, 1, 0, 0)); // unowned
  unchanged(c, () => assign(c, 0, 5, 0)); // not fitted
  assert.ok(assign(c, 0, 0, 0));
  assert.equal(power(c, 0, 0), 2);
  passage(c, 1);
  assert.ok(hire(c, 1));
  unchanged(c, () => hire(c, 1));
  passage(c, 0);
  assert.ok(hire(c, 7));
  assert.equal(c.xp[0], 2);
  assert.equal(c.xp[1], 0);
  assert.ok(assign(c, 0, 0, 1));
  assert.equal(power(c, 0, 0), 3);
  c.gold += price[1];
  assert.ok(build(c, 1));
  assert.ok(assign(c, 1, 0, 1));
  assert.equal(c.fleet[0].staff[0], -1);
  assert.equal(c.fleet[1].staff[0], 1);
  assert.ok(drydock(c, 1));
  passage(c, 1);
  assert.equal(c.xp[1], 0);
  assert.ok(promote(c, 1));
  for (let n = 1; n <= 9; n++) {
    passage(c, 1 - c.port);
    assert.equal(power(c, 1, 0), 3 + Math.min(2, Math.floor(n / 3)));
  }
  assert.ok(assign(c, 1, 0, -1));
  assert.equal(power(c, 1, 0), 1);
  assert.ok(validLog(c));
});

test('a loaded fleet cannot shed cargo capacity through refits, staffing, mooring, or promotion', () => {
  const c = newLog();
  c.gold = 5000;
  assert.equal(capacity(c), 6);
  unchanged(c, () => drydock(c, 0));
  unchanged(c, () => refit(c, 0, 5));
  c.learned[5] = true;
  assert.ok(refit(c, 0, 4));
  assert.ok(refit(c, 0, 4));
  assert.equal(capacity(c), 10);
  unchanged(c, () => refit(c, 0, 4));
  c.xp[3] = 0;
  assert.ok(assign(c, 0, 4, 3));
  assert.equal(capacity(c), 14);
  assert.ok(build(c, 1));
  assert.ok(build(c, 2));
  c.port = 2;
  c.reputation[2] = 2;
  assert.ok(invest(c));
  assert.ok(build(c, 3));
  while (occupied(c) < capacity(c)) assert.ok(exchange(c, c.port, false));
  unchanged(c, () => assign(c, 0, 4, -1));
  unchanged(c, () => assign(c, 1, 0, 3));
  unchanged(c, () => refit(c, 0, 5));
  unchanged(c, () => drydock(c, 2));
  unchanged(c, () => promote(c, 3));
  while (occupied(c)) assert.ok(exchange(c, c.port, true));
  assert.ok(refit(c, 0, 5));
  assert.equal(c.fleet[0].staff[4], -1);
  assert.equal(c.fleet[0].tier[4], 2);
  assert.ok(refit(c, 0, 4));
  assert.equal(power(c, 0, 4), 3);
  assert.ok(validLog(c));
});

test('each upgraded station changes the commissioned flagship and leaves its escort alone', () => {
  const stats = ['topSpeed', 'volley', 'rangeBonus', 'maxHp', null, 'assist', 'repair', 'maxHp'];
  for (let m = 0; m < modules.length; m++) {
    const c = newLog();
    c.gold = 1000;
    assert.ok(build(c, 1));
    c.learned[m] = true;
    if (m !== 0 && m !== 4) assert.ok(refit(c, 0, m));
    const spec = manifests(c, hulls);
    assert.ok(spec[0].mods.includes(modules[m]));
    const voyage = createVoyage(spec, 7, 'trade');
    const [lead, other] = voyage.ships;
    const old = structuredClone(lead),
      escort = structuredClone(other),
      space = capacity(c);
    assert.ok(refit(c, 0, m));
    commission(c, voyage.ships);
    if (stats[m]) assert.ok(lead[stats[m]] > old[stats[m]], modules[m]);
    else assert.equal(capacity(c), space + 2);
    assert.equal(lead.hp, lead.maxHp);
    assert.deepEqual(other, escort);
  }
});

test('keels require the right yard, trust, port and funds', () => {
  for (let i = 1; i < hulls.length; i++) {
    const c = newLog(),
      port = Math.max(0, berth[i]);
    c.port = port;
    c.yards.fill(requirements[i]);
    c.reputation.fill(favour[i]);
    c.gold = price[i] - 1;
    unchanged(c, () => build(c, i));
    c.gold++;
    if (berth[i] >= 0) {
      c.port = (port + 1) % 4;
      unchanged(c, () => build(c, i));
      c.port = port;
    }
    if (requirements[i] > 1) {
      c.yards[port]--;
      unchanged(c, () => build(c, i));
      c.yards[port]++;
    }
    c.reputation[port]--;
    unchanged(c, () => build(c, i));
    c.reputation[port]++;
    assert.ok(build(c, i));
    assert.equal(c.gold, 0);
    c.gold = price[i];
    unchanged(c, () => build(c, i));
  }
});

test('a fresh log can fund all seven hulls without battle or editing inventory', () => {
  const c = newLog();
  for (let trip = 0; trip < 100 && c.owned.length < hulls.length; trip++) {
    const from = c.port;
    for (let j = 0; j < 3; j++) assert.ok(exchange(c, from, false));
    passage(c, (from + 1) % 4);
    for (let j = 0; j < 3; j++) assert.ok(exchange(c, from, true));
    const needed = Math.max(...requirements.filter((_, i) => berth[i] === c.port));
    if (c.yards[c.port] < needed && c.gold >= 100 * c.yards[c.port] + 120) assert.ok(invest(c));
    for (let i = 1; i < hulls.length; i++) {
      if (c.gold >= price[i] + 120 && buildable(c, i)) assert.ok(build(c, i));
    }
    assert.ok(validLog(c));
  }
  assert.equal(c.owned.length, hulls.length);
  assert.equal(c.line.length, 3);
  for (let i = 0; i < hulls.length; i++) {
    assert.ok(promote(c, i));
    assert.equal(manifests(c, hulls)[0].kind, hulls[i]);
    assert.equal(c.line.length, 3);
  }
});

function memory() {
  const entries = new Map();
  return {
    getItem(key) {
      return entries.get(key) ?? null;
    },
    setItem(key, text) {
      entries.set(key, text);
    },
    removeItem(key) {
      entries.delete(key);
    },
  };
}

test('save, reload, export and import preserve cargo, the moored ship, station, tiers and discoveries', () => {
  const storage = memory(),
    errors = [];
  const store = openSave(storage, (e) => errors.push(e.kind)),
    c = store.data;
  assert.deepEqual(c, newLog());
  passage(c, 1, 1, 1, { discovery: true });
  passage(c, 0, 2, 0, { kills: 1, prizes: 1 });
  assert.ok(build(c, 1));
  assert.ok(refit(c, 1, 0));
  assert.ok(assign(c, 1, 0, 0));
  assert.ok(drydock(c, 1));
  assert.ok(exchange(c, 0, false));
  c.lang = 'en';
  c.sound = false;
  c.history.push('Quanzhou · Celadon');
  assert.ok(store.save());
  const expected = JSON.parse(JSON.stringify(c));
  const restored = openSave(storage, (e) => errors.push(e.kind));
  assert.deepEqual(restored.data, expected);
  const fresh = openSave(memory(), (e) => errors.push(e.kind));
  assert.ok(fresh.import(restored.export()));
  assert.deepEqual(fresh.data, expected);
  assert.ok(promote(fresh.data, 1));
  assert.deepEqual(manifests(fresh.data, hulls)[0].crew, ['scout']);
  assert.deepEqual(restored.data, expected);
  assert.deepEqual(errors, []);
});

test('bad save imports cannot replace a valid logbook', () => {
  const storage = memory(),
    errors = [];
  const store = openSave(storage, (e) => errors.push(e.kind));
  assert.ok(assign(store.data, 0, 0, 0));
  assert.ok(store.save());
  const expected = structuredClone(store.data);
  for (const breakLog of [
    (c) => c.line.push(0),
    (c) => (c.fleet[0].staff[4] = 0),
    (c) => (c.fleet[0].staff[0] = 1),
    (c) => (c.fleet[0].staff[2] = 0),
    (c) => {
      c.fleet[0].staff[0] = -1;
      c.fleet[1].staff[0] = 0;
    },
    (c) => (c.cargo[2] = capacity(c) + 1),
    (c) => (c.fleet[0].tier[4] = 3),
    (c) => (c.pressure[0] = -999),
  ]) {
    const bad = JSON.parse(store.export());
    breakLog(bad.data);
    assert.equal(validLog(bad.data), false, String(breakLog));
    assert.equal(store.import(JSON.stringify(bad)), false);
    assert.deepEqual(store.data, expected);
  }
  assert.equal(store.import('not a log'), false);
  assert.deepEqual(openSave(storage).data, expected);
  assert.ok(errors.includes('invalid'));
  assert.ok(errors.includes('unreadable'));
});
