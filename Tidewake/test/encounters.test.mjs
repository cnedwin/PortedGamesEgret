import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createVoyage, stepVoyage } from '../src/sim/naval.mjs';
import { createWeather } from '../src/sim/weather.mjs';
import { startRoam } from '../src/sim/roaming.mjs';
import { cruise, hail, populate } from '../src/sim/encounters.mjs';

function voyage(seed = 7, length = 119) {
  const v = createVoyage([{ kind: 'sloop' }], seed, 'trade');
  v.plan = { length };
  v.weather = createWeather(seed);
  startRoam(v, 1);
  populate(v);
  return v;
}

function approach(v, npc, distance) {
  Object.assign(v.ships[v.active], { x: npc.x, z: npc.z + distance });
}

test('the first trader approaches to starboard, with a pirate beyond the first island', () => {
  const v = voyage();
  const { contacts } = v.roam;
  const [trader, pirate] = contacts;
  assert.ok(trader.merchant && trader.x > 0 && trader.z < 0);
  assert.ok(Math.abs(Math.hypot(trader.x, trader.z) - 45) < 5);
  assert.ok(!pirate.merchant && pirate.x < 0 && pirate.z < v.roam.sites[0].z);
  assert.equal(v.ships.length, 1);
  assert.deepEqual(contacts, voyage().roam.contacts);
  populate(v);
  assert.equal(v.roam.contacts, contacts);
  const start = trader.z;
  cruise(v, 1);
  assert.ok(trader.z > start);
});

test('bounded patrols clear reefs, quays and each other throughout their turns', () => {
  for (const length of [119, 165, 240, 282]) {
    const v = voyage(97, length);
    const { contacts, blocks } = v.roam;
    assert.ok(contacts.length <= 13 && contacts.filter((n) => n.merchant).length >= 6);
    assert.ok(contacts.filter((n) => !n.merchant).length >= 3);
    assert.ok(contacts.some((n) => n.x < -80) && contacts.some((n) => n.x > 80));
    for (let i = 0; i < 240; ++i) {
      cruise(v, 0.5);
      for (const [j, n] of contacts.entries()) {
        assert.equal(n.index, -1 - j);
        assert.equal(n.enemy, !n.merchant);
        assert.ok(!n.taken && Number.isFinite(n.yaw) && n.speed > 0);
        for (const b of blocks) {
          const x = Math.abs(n.x - b.x),
            z = Math.abs(n.z - b.z);
          const gap = b.radius ? Math.hypot(x, z) - b.radius : Math.max(x - b.halfWidth, z - b.halfDepth);
          assert.ok(gap > n.length / 2);
        }
        for (let k = 0; k < j; k++) {
          const m = contacts[k];
          assert.ok(Math.hypot(n.x - m.x, n.z - m.z) > (n.length + m.length) / 2);
        }
      }
    }
    assert.equal(v.ships.length, 1);
  }
});

test('merchants heave to, accept one greeting and one paid repair, then sail on', () => {
  const v = voyage();
  const r = v.roam;
  const [trader] = r.contacts;
  const s = v.ships[0];
  approach(v, trader, 30.01);
  assert.equal(hail(v, trader, 'greet'), false);
  approach(v, trader, 30);
  assert.equal(hail(v, { ...trader }, 'greet'), false);
  assert.equal(hail(v, trader, 'greet'), true);
  assert.equal(hail(v, trader, 'greet'), false);
  assert.equal(r.silver, 12);
  assert.equal(hail(v, trader, 'supply'), false);
  assert.equal(trader.traded, false);
  for (let i = 0; i < 180; ++i) cruise(v, 1 / 60);
  assert.equal(trader.speed, 0);
  s.hp -= 40;
  s.sailHp = 0.5;
  assert.ok(hail(v, trader, 'supply'));
  assert.equal(s.hp, s.maxHp - 10);
  assert.equal(s.sailHp, 0.85);
  assert.equal(r.silver, 2);
  assert.equal(r.infamy, 0);
  r.silver += 12;
  assert.equal(hail(v, trader, 'supply'), false);
  assert.equal(r.silver, 14);
  approach(v, trader, 45);
  cruise(v, 1);
  assert.ok(trader.speed > 0 && trader.sail > 0);
});

test('no credit or overhealing, and interaction requires a live voyage', () => {
  const v = voyage();
  const [trader] = v.roam.contacts;
  const s = v.ships[0];
  approach(v, trader, 19);
  s.hp -= 5;
  s.sailHp = 0.95;
  assert.equal(hail(v, trader, 'supply'), false);
  assert.equal(trader.traded, false);
  v.roam.silver = 10;
  assert.equal(hail(v, trader, 'supply'), true);
  assert.equal(v.roam.silver, 0);
  assert.equal(s.hp, s.maxHp);
  assert.equal(s.sailHp, 1);
  v.status = 'won';
  assert.equal(hail(v, trader, 'raid'), false);
  assert.equal(hail(v, trader, 'greet'), false);
});

test('a pirate engages at 35 metres and a raid makes a merchant hostile exactly once', () => {
  const v = voyage();
  const r = v.roam;
  const [trader, pirate] = r.contacts;
  r.target = pirate;
  approach(v, pirate, 35.01);
  cruise(v, 0);
  assert.equal(v.ships.length, 1);
  approach(v, pirate, 35);
  assert.equal(hail(v, pirate, 'raid'), false);
  cruise(v, 1 / 60);
  assert.equal(v.ships[1], pirate);
  assert.equal(r.target, null);
  assert.equal(r.infamy, 0);
  assert.equal(hail(v, trader, 'raid'), false);
  approach(v, trader, 24);
  assert.equal(hail(v, trader, 'raid'), true);
  assert.equal(hail(v, trader, 'raid'), false);
  assert.equal(hail(v, trader, 'greet'), false);
  assert.equal(r.infamy, 1);
  assert.equal(v.ships[2], trader);
  assert.ok(trader.merchant && !pirate.merchant);
  for (let i = 0; i < 60; i++) {
    cruise(v, 1 / 60);
    stepVoyage(v);
  }
  assert.equal(v.ships.length, 3);
  for (const n of [trader, pirate]) {
    assert.ok(n.taken && n.privateer && n.enemy);
    assert.equal(Math.abs(n.flank), 1);
    assert.equal(v.ships[n.index], n);
    assert.ok(Number.isFinite(n.speed + n.x + n.z));
  }
});
