import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createVoyage, stepVoyage, manualAim, flightHeight, challenge } from '../src/sim/naval.mjs';

const sloop = { kind: 'sloop' };
const shot = (x, z = 0, ammo = 'solid') => ({ x, z, ammo, shipIndex: 0 });
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' vs ' + b);

function duel(distance, speed = 0) {
  const v = createVoyage([sloop]);
  Object.assign(v.ships[0], { speed: 0, sail: 0 });
  Object.assign(v.ships[1], { x: distance, z: 0, speed, sail: speed ? 1 : 0 });
  return v;
}

function resolve(v, input) {
  stepVoyage(v, input);
  const events = [...v.events];
  for (let i = 0; i < 150 && v.shots.length; i++) {
    stepVoyage(v);
    events.push(...v.events);
  }
  assert.equal(v.shots.length, 0);
  return events;
}

test('manual arc matches the preview from the gunwale to the exact sea point while the helm turns', () => {
  for (const ammo of ['solid', 'chain', 'heavy', 'grape']) {
    const v = createVoyage([{ ...sloop, mods: ['heavy'] }], 7, 'trade');
    const s = v.ships[0];
    s.yaw = Math.PI * 4 + 0.24;
    const p = shot(-21, -8, ammo);
    const line = manualAim(v, ammo, p);
    assert.ok(line.valid && line.ready && line.inRange);
    assert.equal(line.side, -1);
    assert.equal(line.ammo, ammo);
    close(flightHeight(ammo, 0), 1.3);
    close(flightHeight(ammo, 1), 0);
    const { x, z } = s;
    stepVoyage(v, { manualShot: p, fire: 1 });
    assert.ok(s.left > 0 && s.right === 0);
    assert.equal(v.events.filter((e) => e.type === 'fire').length, 1);
    const projectile = v.shots[Math.floor(v.shots.length / 2)];
    let splash;
    for (let i = 0; i < 120 && !splash; i++) {
      const progress = v.t / line.flightTime;
      const d = line.muzzle + progress * (line.distance - line.muzzle);
      close(projectile.x, x + Math.sin(line.yaw) * d);
      close(projectile.z, z - Math.cos(line.yaw) * d);
      close(projectile.y, flightHeight(ammo, progress));
      stepVoyage(v, { steer: 1 });
      splash = v.events.find((e) => e.type === 'splash' && e.yaw === line.yaw);
    }
    assert.ok(splash);
    close(splash.x, p.x);
    close(splash.z, p.z);
    assert.ok(Math.abs(v.t - line.flightTime) <= 1 / 60);
  }
});

test('bow, stern, hull interior, invalid input and a previous helmsman cannot trigger assisted fire', () => {
  const v = createVoyage([sloop, sloop], 7, 'trade');
  for (const p of [shot(0, 20), shot(0, -20), shot(1), shot(NaN), shot(Infinity)]) {
    assert.equal(manualAim(v, p.ammo, p).valid, false);
    stepVoyage(v, { manualShot: p, fire: 1 });
    assert.equal(v.shots.length, 0);
  }
  stepVoyage(v, { manualShot: shot(20), switchTo: 1, fire: 1 });
  assert.equal(v.active, 1);
  assert.equal(v.shots.length, 0);
});

test('clip range to the loaded gun, keep independent reloads and never queue a rejected shot', () => {
  const v = createVoyage([sloop], 7, 'trade');
  const p = shot(90, 0, 'heavy');
  const line = manualAim(v, 'heavy', p);
  assert.ok(line.valid && !line.inRange);
  assert.equal(line.ammo, 'solid');
  assert.equal(line.distance, line.range);
  stepVoyage(v, { manualShot: p });
  assert.equal(v.shots[0].range, line.range);
  assert.ok(!manualAim(v, 'grape', p).ready);
  stepVoyage(v, { manualShot: shot(16, 0, 'grape') });
  assert.equal(v.shots.length, 1);
  assert.ok(manualAim(v, 'grape', shot(-16)).ready);
  for (let i = 0; i < 220; i++) {
    stepVoyage(v);
    assert.ok(!v.events.some((e) => e.type === 'fire'));
  }
  assert.equal(v.shots.length, 0);
  assert.equal(v.ships[0].right, 0);
});

test('a crossing ship needs lead and a short target can be overshot', () => {
  const aimedAtHull = duel(32, 4.25);
  assert.ok(resolve(aimedAtHull, { manualShot: shot(32) }).some((e) => e.type === 'splash'));
  assert.equal(aimedAtHull.ships[1].hp, 66);
  const led = duel(32, 4.25);
  const hits = resolve(led, { manualShot: shot(32, -5) }).filter((e) => e.type === 'hit');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].damage, 23);
  assert.equal(led.ships[1].hp, 43);
  const overshoot = duel(14);
  resolve(overshoot, { manualShot: shot(35) });
  assert.equal(overshoot.ships[1].hp, 66);
});

test('five grapeshot rays strip canvas without punching hull holes, with fewer hits at distance', () => {
  for (const [d, count] of [[14, 5], [24, 3]]) {
    const v = duel(d);
    const p = shot(d, 0, 'grape');
    const line = manualAim(v, p.ammo, p);
    const events = resolve(v, { manualShot: p });
    assert.equal(events.filter((e) => e.type === 'fire').length, 1);
    const contacts = events.filter((e) => ['hit', 'splash'].includes(e.type));
    const angles = contacts.map((e) => e.yaw);
    assert.equal(new Set(angles).size, 5);
    close(Math.min(...angles), line.yaw - line.spread);
    close(Math.max(...angles), line.yaw + line.spread);
    assert.equal(contacts.filter((e) => e.type === 'hit').length, count);
    const target = v.ships[1];
    close(target.sailHp, 1 - count * 0.16);
    assert.equal(target.hp, target.maxHp);
    assert.equal(target.impacts.length, 0);
  }
});

test('assisted grapeshot respects sail protection and cannot open or sink the flagship', () => {
  const v = duel(14);
  assert.ok(challenge(v));
  const boss = v.ships[1];
  Object.assign(boss, { x: 14, z: 0, speed: 0, sail: 0, rigGuard: 0.25 });
  const events = resolve(v, { fire: 1, ammo: 'grape' });
  close(boss.sailHp, 0.4);
  assert.equal(boss.hp, boss.maxHp);
  assert.ok(!boss.breached);
  assert.ok(!events.some((e) => e.type === 'breach' || e.type === 'sink'));
});
