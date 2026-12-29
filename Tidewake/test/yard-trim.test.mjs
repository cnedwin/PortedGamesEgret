import assert from 'node:assert/strict';
import test from 'node:test';
import { createVoyage, stepVoyage } from '../src/sim/naval.mjs';
import { preferredAngle, trimFactor } from '../src/sim/trim.mjs';
import { createWeather } from '../src/sim/weather.mjs';

const hulls = ['sloop', 'brig', 'fluyt', 'galleon', 'spanish', 'turtle', 'treasure'];
const rad = Math.PI / 180, dt = 1 / 60;
const near = (a, b, eps = 1e-10) => assert.ok(Math.abs(a - b) < eps, a + ' vs ' + b);
function solo(kind) {
  const v = createVoyage([{ kind }], 7, 'trade');
  v.goal.z = -1000;
  v.ships[0].sail = 1;
  return v;
}

// Cancel the seeded drift to put each hull through the same wind tunnel.
function hold(v, degrees, ticks, input = {}) {
  for (let i = 0; i < ticks; i++) {
    v.wind = degrees * rad - 0.019 * Math.cos(v.phase + v.t * 0.15) * dt;
    stepVoyage(v, input, dt);
  }
  return v.ships[0];
}

test('yard bisects the wind-to and bow directions, respecting both stops and the headwind wrap', () => {
  const v = solo('brig'), s = v.ships[0];
  for (const heading of [-721, -179, 0, 87, 444]) {
    s.yaw = heading * rad;
    for (const sign of [-1, 1]) {
      for (const degrees of [0, 30, 90, 120, 135, 180]) {
        v.wind = s.yaw + sign * degrees * rad;
        near(preferredAngle(v, s), degrees === 180 ? 0 : sign * Math.min(degrees / 2, 60) * rad);
      }
    }
  }
});

test('auto leaves every speed tick bit-identical to the original polar including damage, oars and race surges', () => {
  for (const kind of hulls) {
    const v = solo(kind), s = v.ships[0];
    v.race = { burstUntil: 2 };
    for (const deg of [0, 75, 90, -100, 140, 180]) {
      for (const health of [1, 0.37, 0]) {
        s.sailHp = health;
        const old = s.speed;
        hold(v, deg, 1, { brace: 0, sail: -0.5 });
        const wind = Math.cos(v.wind - s.yaw);
        const polar = Math.min(1, Math.max(0, (wind + 0.82) * 1.23)) * (1 - 0.13 * (wind - 0.35) ** 2);
        const pull = (0.2 + 0.8 * s.sailHp) * polar;
        const target = s.topSpeed * 1.36 * (kind === 'turtle' ? Math.max(0.48, pull) : pull) * s.sail;
        assert.equal(s.speed, old + (target - old) * (1 - Math.exp(-dt * (target > old ? 0.47 : 0.66))));
        assert.equal(s.trimManual, false);
        assert.equal(trimFactor(v, s), 1);
      }
    }
  }
});

test('all seven hulls gain on a beam reach, spill wind on the wrong tack, and recover without setting more sail', () => {
  for (const kind of hulls) {
    const v = solo(kind), s = v.ships[0];
    hold(v, 0, 180);
    hold(v, 90, 45, { brace: 1 });
    near(s.sailAngle, 45 * rad, 0.0001);
    const locked = s.sailAngle;
    hold(v, 90, 900);
    assert.equal(s.sailAngle, locked);
    const base = s.topSpeed * s.windFactor;
    assert.ok(s.speed > base * 1.075 && s.speed <= base * 1.08);
    hold(v, -90, 540);
    assert.ok(s.speed < base * 0.72);
    const before = s.sailAngle;
    hold(v, -90, 1, { autoTrim: true });
    assert.equal(s.trimManual, false);
    assert.equal(trimFactor(v, s), 1);
    assert.ok(s.sailAngle < before && s.sailAngle > before - 4 * rad);
    hold(v, -90, 900);
    near(s.sailAngle, -45 * rad);
    near(s.speed, base, 0.004);
    assert.equal(s.sail, 1);
    assert.equal(s.sailHp, 1);
    hold(v, 180, 900, { brace: -1 });
    near(s.speed, kind === 'turtle' ? s.topSpeed * 0.48 : 0, 0.002);
    assert.equal(trimFactor(v, s), 1);
    near(s.sailAngle, -60 * rad);
    hold(v, 180, 160, { brace: 1 });
    near(s.sailAngle, 60 * rad);
  }
});

test('a held brace cannot cross a command transfer or leak into enemy or escort orders', () => {
  const v = createVoyage([{ kind: 'sloop' }, { kind: 'brig' }]);
  const [first, second] = v.ships;
  stepVoyage(v, { brace: -1 });
  assert.equal(first.trimManual, true);
  stepVoyage(v, { brace: -1, switchTo: 1 });
  stepVoyage(v, { brace: -1 });
  assert.ok(v.ships.every(s => !s.trimManual));
  stepVoyage(v, {});
  stepVoyage(v, { brace: 1 });
  assert.equal(second.trimManual, true);
  assert.ok(v.ships.every(s => s === second || !s.trimManual));
  second.hp = 0;
  stepVoyage(v, { brace: 1 });
  stepVoyage(v, { brace: 1 });
  assert.equal(v.active, first.index);
  assert.equal(first.trimManual, false);
});

test('weather and steering change the preferred yard, not a locked yard or the area of sail', () => {
  const v = solo('galleon'), s = v.ships[0];
  v.weather = createWeather(7, 'rain');
  stepVoyage(v, { brace: 0.5 });
  const locked = s.sailAngle, first = preferredAngle(v, s);
  for (let j = 0; j < 90; j++) stepVoyage(v, { steer: 1 });
  assert.equal(s.sailAngle, locked);
  assert.ok(Math.abs(first - preferredAngle(v, s)) > 0.1);
  s.sail = 0;
  s.speed = 0;
  stepVoyage(v, { brace: 1 });
  assert.equal(s.speed, 0);
  assert.equal(s.sail, 0);
  assert.equal(trimFactor(v, s), 1);
});

test('locking freezes the actual yard mid-swing, and auto wins over both manual controls', () => {
  const v = solo('brig'), s = v.ships[0];
  hold(v, 90, 3);
  const actual = s.sailAngle;
  assert.ok(Math.abs(actual - preferredAngle(v, s)) > 0.1);
  hold(v, 90, 1, { lockTrim: true });
  assert.equal(s.sailAngle, actual);
  assert.equal(s.trimManual, true);
  hold(v, -90, 1, { lockTrim: true });
  assert.equal(s.sailAngle, actual);
  hold(v, -90, 30, { brace: -0.5 });
  near(s.sailAngle, actual - 15 * rad);
  hold(v, -90, 1, { autoTrim: true, lockTrim: true, brace: 1 });
  assert.equal(s.trimManual, false);
  assert.equal(trimFactor(v, s), 1);
});

test('neither tack beats the indicated optimum and damaged or stalled canvas cannot generate a free boost', () => {
  const v = solo('treasure'), s = v.ships[0];
  s.trimManual = true;
  for (let wind = -180; wind <= 180; wind++) {
    v.wind = wind * rad;
    s.sailAngle = preferredAngle(v, s);
    const peak = trimFactor(v, s);
    assert.ok(peak >= 1 && peak <= 1.08);
    if (!wind || Math.abs(wind) >= 146) assert.equal(peak, 1);
    for (let angle = -60; angle <= 60; angle += 3) {
      s.sailAngle = angle * rad;
      const factor = trimFactor(v, s);
      assert.ok(factor >= 0.52 && factor <= peak);
    }
  }
  v.wind = Math.PI / 2;
  s.sailAngle = preferredAngle(v, s);
  s.sailHp = 0.5;
  near(trimFactor(v, s), 1.04);
  s.sailHp = 0;
  near(trimFactor(v, s), 1);
});
