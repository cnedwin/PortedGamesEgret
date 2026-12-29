import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createVoyage, stepVoyage } from '../src/sim/naval.mjs';
import { newLog, offer, settle } from '../src/sim/career.mjs';
import { sinkShip, floating, nearestWreck, recoverWreck, spoils } from '../src/sim/wrecks.mjs';

function battle() {
  const c = newLog(), o = offer(c, 2, 2);
  const v = createVoyage([{ kind: 'sloop' }], o.seed);
  const [ship, foe] = v.ships;
  Object.assign(foe, { hp: 21, x: 15, z: 0 });
  for (let tick = 0; tick < 90 && foe.hp > 0; tick++) {
    stepVoyage(v, { fire: 1 });
    for (const e of v.events) if (e.type === 'sink' && e.enemy) o.kills++;
  }
  assert.equal(foe.hp, 0);
  assert.equal(o.kills, 1);
  assert.equal(v.wrecks.length, 1);
  return { c, o, v, ship, foe, crate: v.wrecks[0] };
}

test('one actual sinking, four seconds of flooding, then 36,000 sailing ticks of salvage', () => {
  const { o, v, ship, foe, crate } = battle();
  v.waitForSalvage = true;
  assert.equal(crate.readyAt, foe.sunkAt + 4);
  assert.equal(crate.expiresAt, crate.readyAt + 600);
  assert.equal(spoils(o), 0);
  sinkShip(v, foe);
  assert.equal(v.wrecks.length, 1);
  Object.assign(ship, { x: crate.x, z: crate.z, speed: 0, sail: 0 });
  for (let i = 0; i < 239; i++) stepVoyage(v);
  assert.equal(recoverWreck(v, o, crate), false);
  assert.equal(nearestWreck(v), null);
  stepVoyage(v);
  assert.equal(nearestWreck(v), crate);
  for (let i = 0; i < 35999; i++) stepVoyage(v);
  assert.ok(floating(v, crate));
  const last = structuredClone(v);
  assert.ok(recoverWreck(last, structuredClone(o), last.wrecks[0]));
  stepVoyage(v);
  assert.equal(v.wrecks.length, 0);
  assert.equal(recoverWreck(v, o, crate), false);
  assert.equal(spoils(o), 0);
});

test('eleven metre pickup is once only and only claimed silver changes the passage reward', () => {
  const { c, o, v, ship, crate } = battle();
  const gold = c.gold;
  v.t = crate.readyAt;
  const untouched = settle(structuredClone(c), structuredClone(o), 0);
  for (const salvaged of [-1, 0.5, 2, NaN]) assert.equal(settle(c, { ...o, salvaged }, 0), false);
  Object.assign(ship, { x: crate.x + 11.001, z: crate.z });
  assert.equal(recoverWreck(v, o, crate), false);
  ship.x = crate.x + 11;
  assert.equal(recoverWreck(v, o, { ...crate }), false);
  assert.ok(recoverWreck(v, o, crate));
  assert.equal(recoverWreck(v, o, crate), false);
  assert.equal(c.gold, gold);
  assert.equal(spoils(o), 76);
  assert.equal(settle(c, o, 0).purse, untouched.purse + 76);
  assert.equal(settle(c, o, 0), false);
});

test('each enemy has a separate expiry and the helm at pickup determines distance', () => {
  const v = createVoyage([{ kind: 'sloop' }, { kind: 'brig' }]);
  const [ship, escort, first, second] = v.ships;
  const o = { kills: 2, salvaged: 0, prizes: 1 };
  first.hp = second.hp = 0;
  sinkShip(v, first);
  v.t = 9;
  sinkShip(v, second);
  v.t = 604;
  stepVoyage(v);
  assert.deepEqual(v.wrecks.map(w => w.id), [second.index]);
  Object.assign(escort, { x: second.x, z: second.z });
  assert.equal(nearestWreck(v, 11), null);
  v.active = escort.index;
  assert.ok(recoverWreck(v, o, nearestWreck(v)));
  ship.hp = 0;
  sinkShip(v, ship);
  assert.equal(v.wrecks.length, 0);
  assert.equal(spoils(o), 90 + 76);
});

test('a crate at the finish line cannot cause an unwanted instant departure from the battlefield', () => {
  const { v, ship, crate, o } = battle();
  v.waitForSalvage = true;
  Object.assign(v.goal, { x: ship.x, z: ship.z });
  stepVoyage(v);
  assert.equal(v.status, 'sailing');
  stepVoyage(v, { dock: true });
  assert.equal(v.status, 'won');
  v.t = crate.readyAt;
  assert.equal(recoverWreck(v, o, crate), false);
  assert.equal(spoils(o), 0);
});
