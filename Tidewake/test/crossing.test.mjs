import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newLog, offer, settle, validLog } from '../src/sim/career.mjs';
import { planFinds, claimFind, updateFinds, settleFinds } from '../src/sim/discoveries.mjs';
import { focus } from '../src/sim/talents.mjs';
import { createVoyage, stepVoyage } from '../src/sim/naval.mjs';
import { createWeather } from '../src/sim/weather.mjs';
import { setPassage, fraction } from '../src/sim/passage.mjs';
import { embark, reroute, surveyMark, trimPilot } from '../src/sim/crossing.mjs';
import { anchorage, closest, salvage } from '../src/sim/roaming.mjs';
import { beginTraffic, sailTraffic } from '../src/sim/traffic.mjs';
import { hail } from '../src/sim/encounters.mjs';

function start(dest = 1, fleet = ['sloop']) {
  const c = newLog(),
    o = offer(c, dest, 1);
  const v = createVoyage(
    fleet.map((kind) => ({ kind })),
    o.seed,
    'explore',
  );
  v.weather = createWeather(o.seed);
  setPassage(v, c.port, dest);
  embark(c, v, o);
  beginTraffic(c, o);
  o.talent = focus(c, 0);
  o.finds = planFinds(c, dest, o.route, o.talent.id);
  return { c, v, o, r: v.roam, ship: v.ships[v.active] };
}

function move(ship, target, offset = 0) {
  ship.x = target.x;
  ship.z = target.z + offset;
}

function dock(v) {
  move(v.ships[v.active], v.goal);
  stepVoyage(v, { dock: true });
  assert.equal(v.status, 'won');
  assert.equal(v.roam.docked, true);
}

function claim(f, land = false) {
  const id = land ? f.land : f.sea;
  assert.ok(id >= 0);
  assert.equal(updateFinds(f, land ? 0.44 : f.seaAt, land), id);
  assert.equal(claimFind(f), id);
  return id;
}

test('open sailing clears both channel limits and waits for a docking order inside the harbour', () => {
  for (const side of [-1, 1]) {
    const { c, v, o, r, ship } = start(1, ['turtle']);
    assert.equal(o.roam, r);
    assert.equal(r.target, r.sites[0]);
    assert.ok(v.weather.openSea && v.goal.z < -600);
    ship.yaw = (side * Math.PI) / 2;
    for (let i = 0; i < 60 * 32; i++) stepVoyage(v, { sail: 1 });
    assert.ok(side * ship.x > 50);
    assert.equal(ship.yaw, (side * Math.PI) / 2);
    stepVoyage(v, { dock: true });
    assert.equal(v.status, 'sailing');
    move(ship, v.goal);
    for (let i = 0; i < 60; i++) stepVoyage(v);
    assert.equal(v.status, 'sailing');
    assert.ok(!r.docked && fraction(v) < 1);
    assert.equal(settle(c, o, 0), false);
    assert.deepEqual(c, newLog());
    stepVoyage(v, { dock: true });
    assert.ok(r.docked && v.status === 'won');
    assert.equal(fraction(v), 1);
    assert.equal(v.events.filter((e) => e.type === 'arrive').length, 1);
    assert.equal(reroute(c, v, o, 2), false);
  }
});

test('pilot heaves to near a site, holds against the tide and preserves the sail setting on weighing anchor', () => {
  const { v, r, ship } = start();
  ship.sail = 0.91;
  move(ship, r.target, 9);
  const { x, z } = ship;
  assert.equal(trimPilot(v, r.target, {}, 1 / 60, true), 'stop');
  assert.ok(r.anchored);
  for (let i = 0; i < 240; i++) stepVoyage(v);
  assert.ok(Math.hypot(ship.currentX, ship.currentZ) > 0);
  assert.deepEqual([ship.x, ship.z, ship.speed, ship.sail, ship.rudder, ship.turnRate], [x, z, 0, 0, 0, 0]);
  anchorage(v, false);
  assert.equal(ship.sail, 0.91);
  for (let i = 0; i < 120; i++) stepVoyage(v);
  assert.ok(!r.anchored && Math.hypot(ship.x - x, ship.z - z) > 1);
  const pirate = r.contacts.find((s) => !s.merchant);
  move(ship, pirate, 27);
  assert.equal(trimPilot(v, pirate, {}, 1 / 60, true), 'intercept');
  assert.equal(v.ships.at(-1), pirate);
  assert.ok(!r.anchored);
});

test('each islet pays once in range and repairs only surviving friendly ships', () => {
  const { c, v, r, ship } = start(1, ['sloop', 'brig', 'fluyt']);
  const trader = r.contacts.find((s) => s.merchant);
  move(ship, trader, 20);
  assert.ok(hail(v, trader, 'raid'));
  const [, escort, sunk] = v.ships;
  ship.hp -= 50;
  escort.hp -= 10;
  sunk.hp = 0;
  trader.hp = 17;
  for (const s of v.ships) s.sailHp = 0.4;
  for (const [kind, value] of [18, 12, 45, 15].entries()) {
    const site = r.sites.find((t) => t.kind === kind);
    const before = r.silver;
    r.target = site;
    move(ship, site, 14.1);
    assert.equal(salvage(v, site), false);
    move(ship, site, 14);
    assert.equal(closest(v, r.sites, 14), site);
    assert.equal(salvage(v, { ...site }), false);
    assert.ok(salvage(v, site));
    assert.equal(salvage(v, site), false);
    assert.notEqual(closest(v, r.sites, 14), site);
    assert.ok(site.taken && r.target === null);
    assert.equal(r.silver, before + value);
    if (kind === 0) assert.equal(r.boostUntil, v.t + 24);
    if (kind === 1)
      assert.deepEqual(
        v.ships.map((s) => s.sailHp),
        [1, 1, 0.4, 0.4],
      );
  }
  assert.deepEqual(
    v.ships.map((s) => s.hp),
    [ship.maxHp - 15, escort.maxHp, 0, 17],
  );
  assert.deepEqual(c, newLog());
});

test('changing ports preserves the same sea, pursuers, damage and once-only claims on repeated reversals', () => {
  const { c, v, o, r, ship } = start();
  const marker = surveyMark(v, o.dest);
  const first = structuredClone(v.goal);
  const site = r.target;
  move(ship, site);
  assert.ok(salvage(v, site));
  const trader = r.contacts.find((s) => s.merchant);
  move(ship, trader, 22);
  assert.ok(hail(v, trader, 'greet') && hail(v, trader, 'raid'));
  o.discovery = o.island = true;
  const land = claim(o.finds, true);
  const sea = claim(o.finds);
  ship.hp -= 29;
  ship.sailHp = 0.3;
  for (let i = 0; i < 20; i++) stepVoyage(v);
  move(ship, { x: 0, z: 0.71 * v.goal.z });
  anchorage(v, true);
  sailTraffic(c, o, v);
  assert.ok(o.world.day > c.world.day);
  const persistent = () => ({
    ships: v.ships,
    weather: v.weather,
    time: v.t,
    contacts: r.contacts,
    sites: r.sites,
    world: o.world,
    silver: r.silver,
    boost: r.boostUntil,
    infamy: r.infamy,
    anchored: r.anchored,
  });
  const before = structuredClone(persistent());
  for (const bad of [0, 1, -1, 1.5, '2', NaN, c.reputation.length]) assert.equal(reroute(c, v, o, bad), false);
  assert.deepEqual(v.goal, first);
  let second;
  for (let i = 0; i < 3; i++) {
    assert.ok(reroute(c, v, o, 2));
    assert.equal(r.to, 2);
    assert.equal(r.target, v.goal);
    assert.ok(v.goal.x !== 0 && !o.discovery && !o.island);
    assert.notDeepEqual(surveyMark(v, 2), marker);
    assert.equal(o.event, offer(c, 2, 1).event);
    if (i === 0) second = claim(o.finds);
    assert.deepEqual(o.finds.claimed, [second]);
    assert.ok(reroute(c, v, o, 1));
    assert.deepEqual(v.goal, first);
    assert.deepEqual(surveyMark(v, 1), marker);
    assert.ok(o.island && o.discovery);
    assert.deepEqual(o.finds.claimed, [land, sea]);
    assert.equal(updateFinds(o.finds, o.finds.seaAt, true), -1);
    assert.equal(v.ships.at(-1), trader);
    assert.deepEqual(persistent(), before);
  }
  move(ship, site);
  assert.equal(salvage(v, site), false);
  assert.deepEqual(c, newLog());
  dock(v);
  const receipt = settle(c, o, 0);
  assert.deepEqual(new Set(receipt.finds.ids), new Set([land, sea, second]));
  assert.equal(receipt.finds.ids.length, 3);
  assert.equal(c.reputation[1], 0);
  assert.ok(validLog(c));
});

test('returning to a previous course never drops its quay over the ship', () => {
  const { c, v, o, r, ship } = start();
  const berth = { x: v.goal.x, z: v.goal.z - 57 };
  assert.ok(reroute(c, v, o, 2));
  move(ship, berth);
  assert.ok(reroute(c, v, o, 1));
  assert.deepEqual([ship.x, ship.z], [berth.x, berth.z]);
  const quay = r.blocks.at(-1);
  assert.ok(Math.abs(quay.z - ship.z) > quay.halfDepth + ship.length / 2);
  assert.ok(v.goal.z < ship.z && fraction(v) < 1);
});

test('diverting between overlapping routes credits the shared find once and keeps the other receipt', () => {
  const { c, v, o } = start(8);
  const shared = claim(o.finds);
  assert.ok(reroute(c, v, o, 9));
  assert.equal(o.finds.sea, shared);
  o.island = o.discovery = true;
  const land = claim(o.finds, true);
  assert.equal(claim(o.finds), shared);
  const first = structuredClone(o.legs[8].finds);
  const last = structuredClone(o.finds);
  const control = settleFinds(structuredClone(c), structuredClone(last));
  dock(v);
  const receipt = settle(c, o, 0);
  assert.deepEqual(receipt.finds.ids.slice().sort(), [land, shared].sort());
  assert.equal(receipt.finds.silver, control.silver);
  assert.ok(c.discoveries.found[land] && c.discoveries.found[shared]);
  assert.deepEqual(settleFinds(c, last, [first]), { ids: [], silver: 0, blueprints: [] });
  assert.ok(validLog(c));
});

test('voyage silver, combat prizes and infamy follow the final port and cannot be cashed twice', () => {
  const { c, v, o, r, ship } = start();
  c.reputation[2] = 4;
  const original = structuredClone(c);
  const wreck = r.sites.find((t) => t.kind === 2);
  move(ship, wreck);
  assert.ok(salvage(v, wreck));
  const trader = r.contacts.find((s) => s.merchant);
  move(ship, trader, 21);
  assert.ok(hail(v, trader, 'greet'));
  assert.ok(hail(v, trader, 'raid'));
  trader.hp = 0;
  const pirate = r.contacts.find((s) => !s.merchant);
  move(ship, pirate, 27);
  assert.equal(trimPilot(v, pirate, {}, 1 / 60, false), 'intercept');
  pirate.hp = 0;
  o.kills = 1;
  o.salvaged = 1;
  o.prizes = 1;
  assert.ok(reroute(c, v, o, 2));
  assert.deepEqual([o.kills, o.prizes, r.silver, r.infamy], [1, 1, 57, 1]);
  assert.deepEqual(c, original);
  dock(v);
  const comparison = structuredClone(o);
  comparison.salvaged = comparison.kills = comparison.prizes = comparison.roam.infamy = comparison.roam.silver = 0;
  const safe = structuredClone(c);
  const base = settle(safe, comparison, 1);
  const gold = c.gold;
  const copy = structuredClone(o);
  const receipt = settle(c, o, 1);
  assert.equal(receipt.purse, base.purse + 57 + 76 + 90);
  assert.equal(c.gold, gold + receipt.purse);
  assert.equal(c.prizes, 1);
  assert.equal(c.port, 2);
  assert.equal(c.reputation[1], 0);
  assert.equal(c.reputation[2], safe.reputation[2] - 2);
  assert.ok(validLog(c));
  const saved = structuredClone(c);
  assert.equal(settle(c, o, 1), false);
  assert.equal(settle(c, copy, 1), false);
  assert.deepEqual(c, saved);
});

test('a lost or docked passage cannot collect more island loot', () => {
  for (const status of ['won', 'lost']) {
    const { v, r, ship } = start();
    v.status = status;
    move(ship, r.target);
    assert.equal(salvage(v, r.target), false);
    assert.equal(r.silver, 0);
  }
});

test('invalid crossing receipts fail before changing the captain’s log', () => {
  const { c, v, o } = start();
  assert.ok(reroute(c, v, o, 2));
  dock(v);
  const original = structuredClone(c);
  for (const change of [
    { docked: false },
    { docked: 'false' },
    { day: c.day + 1 },
    { from: 3 },
    { to: 1 },
    { silver: -1 },
    { silver: Number.MAX_SAFE_INTEGER },
    { infamy: 0.5 },
    { infamy: -1 },
    { infamy: o.roam.contacts.length + 1 },
    { contacts: undefined },
    { sites: undefined },
  ]) {
    const copy = structuredClone(o);
    Object.assign(copy.roam, change);
    assert.equal(settle(c, copy, 0), false, JSON.stringify(change));
    assert.deepEqual(c, original);
  }
  for (const change of [{ legs: undefined }, { legs: { 1: null } }, { kills: -5 }, { prizes: 0.5 }, { prizes: 1000000 }]) {
    const copy = Object.assign(structuredClone(o), change);
    assert.equal(settle(c, copy, 0), false, JSON.stringify(change));
    assert.deepEqual(c, original);
  }
});
