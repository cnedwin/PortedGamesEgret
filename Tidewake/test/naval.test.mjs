import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createVoyage, stepVoyage, aim } from '../src/sim/naval.mjs';

const sloop = { kind: 'sloop', name: 'Gull' };
const brig = { kind: 'brig', name: 'Mist' };
const tick = 1 / 60;
const solo = (mission = 'escort') => createVoyage([sloop], 7, mission);

function run(v, seconds, input = {}) {
  const events = [];
  for (let i = 0; i < seconds * 60 && v.status === 'sailing'; i++) {
    stepVoyage(v, typeof input === 'function' ? input(v) : input, tick);
    events.push(...v.events);
  }
  return events;
}

function skipper(v) {
  const s = v.ships[v.active];
  const error = Math.atan2(v.goal.x - s.x, s.z - v.goal.z) - s.yaw;
  const steer = Math.min(1, Math.max(-1, 2.3 * Math.atan2(Math.sin(error), Math.cos(error)) - 0.75 * s.turnRate));
  return { steer, fire: aim(v, 1).target ? 1 : aim(v, -1).target ? -1 : 0 };
}

for (const mission of ['trade', 'explore', 'escort']) {
  test(mission + ': all seven hulls can reach three destinations under sail', () => {
    for (const kind of ['sloop', 'brig', 'fluyt', 'galleon', 'spanish', 'turtle', 'treasure']) {
      for (const n of [1, 2, 3]) {
        const v = createVoyage([{ kind }, brig, sloop].slice(0, n), n, mission);
        v.goal.x = (n - 2) * 18;
        const events = run(v, 90, skipper);
        assert.equal(v.status, 'won', kind + '/' + n);
        assert.ok(v.t >= 40 && v.t <= 90);
        assert.equal(events.filter((e) => e.type === 'arrive').length, 1);
        assert.equal(events.filter((e) => e.type === 'sink' && e.enemy).length, mission === 'escort' ? Math.min(n, 2) : 0);
        if (mission !== 'escort') assert.equal(events.length, 1);
        if (mission === 'escort' && n > 1) assert.ok(events.some((e) => e.type === 'fire' && e.shipIndex === 1));
      }
    }
  });
}

test('seeded replay, no input aliasing or state leaking into the next voyage', () => {
  const fleet = [{ ...sloop, mods: ['heavy'], crew: ['pilot'] }, brig];
  const a = createVoyage(fleet),
    b = createVoyage(fleet);
  assert.notEqual(a.wind, createVoyage(fleet, 6).wind);
  const trace = (v) => run(v, 22, (state) => ({ ...skipper(state), switchTo: state.t > 5 ? 1 : null }));
  assert.deepEqual(trace(a), trace(b));
  assert.deepEqual(a, b);
  assert.notEqual(a.ships[0].crew, fleet[0].crew);
  assert.notEqual(a.ships[0].mods, fleet[0].mods);
});

test('the rudder moves first, headwinds stall sails, a tack restores speed, reefing coasts', () => {
  const v = solo('trade'),
    s = v.ships[0];
  v.wind = Math.PI;
  run(v, 8, { sail: 1 });
  assert.ok(s.speed < 0.02 && s.windFactor === 0);
  stepVoyage(v, { steer: 1 });
  assert.ok(s.rudder > s.turnRate && s.turnRate > s.yaw && s.yaw > 0);
  run(v, 6, () => ({ steer: 2 * (1.43 - s.yaw) - 0.75 * s.turnRate }));
  assert.ok(s.speed > 1.3 && s.x > 2);
  run(v, 2.4, { sail: -1 });
  assert.equal(s.sail, 0);
  assert.ok(s.speed > 0.5);
  run(v, 9);
  assert.ok(s.speed < 0.02);
  const oars = createVoyage([{ kind: 'turtle' }], 7, 'trade');
  oars.wind = Math.PI;
  run(oars, 8);
  assert.ok(oars.ships[0].speed > 0.95);
});

test('a salvo follows its predicted lead, independent port timer and clear one-tick events', () => {
  const v = solo();
  run(v, 3);
  const line = aim(v, 1);
  assert.equal(line.target, v.ships[1]);
  assert.equal(aim(v, -1).target, null);
  stepVoyage(v, { fire: 1 });
  assert.equal(v.events[0].type, 'fire');
  assert.equal(v.shots[0].yaw, line.yaw);
  assert.equal(v.shots[0].range, line.range);
  const original = v.shots[0];
  stepVoyage(v, { fire: 1 });
  assert.equal(v.events.length, 0);
  stepVoyage(v, { fire: -1, steer: -1 });
  assert.ok(v.ships[0].left > v.ships[0].right && v.ships[0].right > 0);
  assert.equal(original.yaw, line.yaw);
  const events = run(v, 1.2);
  assert.ok(events.some((e) => e.type === 'hit' && e.enemy && e.damage === 23));
  assert.ok(events.some((e) => e.type === 'splash' && e.side === -1));
});

test('chain cuts sail, heavy requires its fitting and trades range and reload for damage', () => {
  function shot(ammo, mods = []) {
    const v = createVoyage([{ ...sloop, mods }]);
    run(v, 4);
    const line = aim(v, 1, ammo);
    stepVoyage(v, { fire: 1, ammo });
    const timer = v.ships[0].right;
    run(v, 1);
    return { range: line.range, hp: v.ships[1].hp, sail: v.ships[1].sailHp, timer };
  }
  const solid = shot('solid'),
    chain = shot('chain'),
    heavy = shot('heavy', ['heavy']);
  assert.deepEqual(shot('heavy'), solid);
  assert.ok(chain.sail < 0.5 && chain.hp > solid.hp);
  assert.ok(heavy.hp < solid.hp && heavy.range < solid.range && heavy.timer > solid.timer);
});

test('switching retains current shots, both timers, sail damage and old helm momentum', () => {
  const v = createVoyage([sloop, brig]);
  run(v, 3);
  stepVoyage(v, { fire: 1, steer: 1 });
  const a = v.ships[0],
    timer = a.right,
    speed = a.speed,
    shot = v.shots[0];
  a.sailHp = 0.45;
  stepVoyage(v, { switchTo: 1 });
  assert.equal(v.active, 1);
  assert.equal(v.events[0].type, 'switch');
  assert.ok(v.shots.includes(shot) && a.right < timer && a.right > timer - 0.02);
  assert.ok(Math.abs(a.speed - speed) < 0.1 && a.turnRate > 0);
  assert.equal(a.sailHp, 0.45);
  stepVoyage(v, { switchTo: 2 });
  assert.equal(v.active, 1);
  assert.ok(run(v, 1).some((e) => e.type === 'hit' && e.sourceIndex === 0));
  assert.ok(run(v, 12).some((e) => e.type === 'fire' && e.shipIndex === 0));
});

test('a sunk flagship transfers command; a lost fleet cannot resume', () => {
  const v = createVoyage([sloop, brig]);
  v.ships[0].hp = 1;
  const events = run(v, 6);
  assert.ok(events.some((e) => e.type === 'sink' && !e.enemy));
  assert.equal(v.active, 1);
  stepVoyage(v, { switchTo: 0 });
  assert.equal(v.active, 1);
  const idle = solo();
  run(idle, 80, { sail: -1 });
  assert.equal(idle.status, 'lost');
  const t = idle.t;
  stepVoyage(idle, { sail: 1 });
  assert.equal(idle.t, t);
  assert.deepEqual(idle.events, []);
});

test('escort needs a clear channel, an optional blockade run can leave an enemy afloat', () => {
  const v = solo();
  v.goal.z = -1;
  stepVoyage(v);
  assert.equal(v.status, 'sailing');
  v.requireClear = false;
  stepVoyage(v);
  assert.equal(v.status, 'won');
});

test('hull-specific crew and fittings affect only their own ship', () => {
  const v = createVoyage(
    [
      sloop,
      { ...sloop, mods: ['canvas', 'pump'], crew: ['pilot', 'carpenter', 'gunner'] },
      { ...sloop, mods: ['armor', 'chart', 'clinic', 'lookout'], crew: ['doctor', 'scout'] },
    ],
    7,
    'trade',
  );
  const [a, b, c] = v.ships;
  assert.ok(b.topSpeed > a.topSpeed && b.helm > a.helm && b.reload < a.reload);
  assert.ok(c.maxHp > a.maxHp && c.assist > a.assist && c.rangeBonus > a.rangeBonus);
  a.hp = b.hp = 60;
  run(v, 5);
  assert.ok(b.hp > 64 && a.hp === 60);
});

test('the edge steers the ship back into open water without teleporting', () => {
  for (const side of [-1, 1]) {
    const v = solo('trade'),
      s = v.ships[0];
    s.x = side * 27;
    s.yaw = (side * Math.PI) / 2;
    for (let i = 0; i < 700; i++) {
      const before = s.x;
      stepVoyage(v, { sail: 1 });
      assert.ok(Math.abs(s.x) <= 33 && Math.abs(s.x - before) < 0.08);
    }
    assert.ok(side * s.x < 26);
  }
});

test('a wide treasure ship fires from the gunwale and clears another hull', () => {
  const wide = { kind: 'treasure' };
  const v = createVoyage([wide, wide], 7, 'trade');
  const [a, b] = v.ships;
  b.x = -4;
  b.z = 0;
  stepVoyage(v, { fire: 1 });
  assert.ok(Math.abs(v.events[0].x - a.beam / 2) < 1e-6);
  assert.ok(Math.abs(a.x - b.x) >= a.beam - 0.01);
  assert.ok(a.beam > solo().ships[0].beam);
});

test('reefing to stay alongside a dismasted raider gives time to finish with solid shot', () => {
  const v = createVoyage([{ ...sloop, mods: ['canvas'] }]);
  const events = run(v, 85, (state) => {
    const ammo = state.t < 6 ? 'chain' : 'solid';
    const sail = state.t < 7 ? 0 : state.t < 14 ? -1 : 1;
    return { ammo, sail, fire: aim(state, 1, ammo).target ? 1 : 0 };
  });
  assert.equal(v.status, 'won');
  assert.equal(v.ships[1].sailHp, 0);
  assert.ok(events.some((e) => e.type === 'hit' && e.enemy && e.ammo === 'solid'));
});
