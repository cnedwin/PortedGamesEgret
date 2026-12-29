import test from 'node:test';
import assert from 'node:assert/strict';
import { createVoyage, challenge, stepVoyage } from '../src/sim/naval.mjs';
import { mendHull, sailPower } from '../src/sim/damage.mjs';
import { salvage } from '../src/sim/roaming.mjs';

const sloop = { kind: 'sloop', name: 'Gull' };

// Start a round one fixed tick from impact. Use the live hit test, armour,
// repair, rigging and helm integration, without relying on the AI's aim.
function volley(v, victim, ammo = 'solid', side = 1, manual = false) {
  const attacker = v.ships.find((s) => s.enemy !== victim.enemy);
  const yaw = victim.yaw - side * Math.PI / 2;
  const r = victim.beam / 2 + 0.35;
  v.shots.push({
    shipIndex: attacker.index, enemy: attacker.enemy, side, manual, ammo, yaw,
    x: victim.x - Math.sin(yaw) * r, z: victim.z + Math.cos(yaw) * r,
    range: 25, traveled: 10,
  });
  stepVoyage(v);
  return v.events.find((e) => e.type === 'hit');
}

test('successive broadsides scar the struck side and cut canvas without changing hull damage', () => {
  const v = createVoyage([sloop]), ship = v.ships[0];
  ship.yaw = 1.4;
  const a = volley(v, ship);
  assert.equal(a.damage, 12);
  assert.equal(a.sailDamage, (0.64 * 12) / 92);
  const before = ship.sailHp;
  ship.yaw = -2.4;
  const b = volley(v, ship, 'heavy', -1);
  assert.equal(b.damage, 22);
  assert.equal(ship.hp, 58);
  assert.ok(ship.sailHp < before && b.sailDamage > a.sailDamage);
  const [first, last] = ship.impacts;
  assert.ok(first.x > 0.99 && last.x < -0.99 && first.time < last.time);
  assert.equal(last.ammo, 'heavy');
  assert.equal(last.rig, b.sailDamage);
  assert.equal(v.ships[1].impactSerial, 0);
  mendHull(ship, 12);
  assert.deepEqual(ship.impacts, [last]);
  const site = { x: ship.x, z: ship.z, kind: 1 };
  v.roam = { sites: [site], silver: 0 };
  assert.ok(salvage(v, site));
  assert.equal(ship.sailHp, 1);
  assert.equal(ship.impacts.length, 1);
  site.kind = 3;
  site.taken = false;
  assert.ok(salvage(v, site));
  assert.equal(ship.hp, ship.maxHp);
  assert.deepEqual(ship.impacts, []);
  assert.equal(ship.impactSerial, 2);
});

test('a protected citadel takes no phantom damage and chain respects reinforced rigging', () => {
  const v = createVoyage([sloop]);
  assert.ok(challenge(v));
  const boss = v.ships[1];
  boss.hp = Math.floor(boss.maxHp * 0.45);
  assert.equal(volley(v, boss).damage, 0);
  assert.deepEqual(boss.impacts, []);
  assert.equal(boss.sailHp, 1);
  boss.rigGuard = 0.5;
  const e = volley(v, boss, 'chain', 1, true);
  assert.ok(boss.breached);
  assert.equal(e.damage, 6);
  assert.equal(e.sailDamage, 0.26);
  assert.equal(boss.sailHp, 0.74);
  assert.equal(boss.impactSerial, 1);
});

test('long engagements cap the scar pool, pump patches the last breach and a new voyage is clean', () => {
  const v = createVoyage([{ ...sloop, mods: ['pump'] }]), ship = v.ships[0];
  v.ships[1].volley = 1;
  for (let i = 0; i < 16; i++) volley(v, ship);
  assert.equal(ship.impacts.length, 12);
  assert.equal(ship.impacts[0].id, 5);
  assert.equal(ship.impactSerial, 16);
  mendHull(ship, ship.maxHp - ship.hp - 0.001);
  stepVoyage(v);
  assert.deepEqual(ship.impacts, []);
  assert.equal(ship.hp, ship.maxHp);
  const fresh = createVoyage([sloop]).ships[0];
  assert.equal(fresh.impactSerial, 0);
  assert.equal(fresh.sailHp, 1);
});

test('two chain hits progressively reduce speed at fixed wind, full sail and heading, with an oar floor', () => {
  function speed(kind, rounds) {
    const v = createVoyage([{ ...sloop, kind }]), ship = v.ships[0];
    for (let i = 0; i < rounds; i++) volley(v, ship, 'chain');
    v.ships.pop();
    ship.sail = 1;
    for (let i = 0; i < 1200; i++) {
      v.wind = Math.acos(0.35) - 0.019 * Math.cos(v.phase + v.t * 0.15) / 60;
      stepVoyage(v);
    }
    assert.equal(ship.sail, 1);
    assert.equal(ship.yaw, 0);
    assert.equal(ship.sailHp, [1, 0.48, 0][rounds]);
    return ship.speed / ship.topSpeed;
  }
  for (const i of [0, 1, 2]) {
    const power = sailPower([1, 0.48, 0][i]);
    assert.ok(Math.abs(speed('sloop', i) - power) < 0.0001);
    assert.ok(Math.abs(speed('turtle', i) - Math.max(0.48, power)) < 0.0001);
  }
});
