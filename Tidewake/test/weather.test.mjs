import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aim, assistSail, createVoyage, stepVoyage } from '../src/sim/naval.mjs';
import { createWeather } from '../src/sim/weather.mjs';

const clamp = (x) => Math.max(-1, Math.min(1, x));
const tick = 1 / 60;
const sloop = { kind: 'sloop', mods: ['canvas'] };

function crossing(pattern, seed = 7, mission = 'trade', fleet = [sloop]) {
  const v = createVoyage(fleet, seed, mission);
  v.weather = createWeather(seed, pattern);
  return v;
}

function helm(ship, target) {
  const error = Math.atan2(target.x - ship.x, ship.z - target.z) - ship.yaw;
  return clamp(2.3 * Math.atan2(Math.sin(error), Math.cos(error)) - 0.75 * ship.turnRate);
}

// Record a passage using public controls, including a lateral diversion chosen
// only once the lookout warns us. No direct movement of the ship or storm.
function passage(v, tactic) {
  const w = v.weather;
  const log = {
    alarm: null,
    exposed: null,
    rain: 0,
    swirl: 0,
    flash: 0,
    tide: 0,
    low: v.wind,
    high: v.wind,
    steepest: 0,
    damage: 0,
  };
  let avoiding = false;
  for (let i = 0; i < 7200 && v.status === 'sailing'; i++) {
    const ship = v.ships[v.active];
    if (tactic === 'detour' && w.warning) avoiding = true;
    if (ship.z < w.center.z - w.radius) avoiding = false;
    const target = avoiding
      ? {
          x: -w.turn * 23,
          z: ship.z > w.center.z + 20 ? w.center.z + 12 : w.center.z - w.radius - 4,
        }
      : v.goal;
    const wind = v.wind;
    stepVoyage(
      v,
      {
        steer: helm(ship, target),
        sail: tactic === 'reef' ? assistSail(ship, 'sailing', w.distance, w.reef) : 1,
        fire: aim(v, 1).target ? 1 : aim(v, -1).target ? -1 : 0,
      },
      tick,
    );
    if (w.warning) log.alarm ??= v.t;
    if (w.danger > 0) log.exposed ??= v.t;
    for (const key of ['rain', 'swirl', 'flash']) log[key] = Math.max(log[key], w[key]);
    log.tide = Math.max(log.tide, Math.hypot(w.currentX, w.currentZ));
    log.high = Math.max(log.high, v.wind);
    log.low = Math.min(log.low, v.wind);
    log.steepest = Math.max(log.steepest, Math.abs(v.wind - wind));
  }
  log.damage = v.ships[0].maxHp - v.ships[0].hp;
  assert.equal(v.status, 'won', [w.pattern, v.seed, tactic, v.mission].join('/'));
  return log;
}

test('fair conditions shift the wind and drift even a bare mast without causing damage', () => {
  const v = crossing('fair'),
    s = v.ships[0];
  s.speed = 0;
  s.sail = 0;
  const oldX = s.x,
    oldZ = s.z;
  stepVoyage(v, {}, tick);
  assert.equal(s.x - oldX, v.weather.currentX * tick);
  assert.equal(s.z - oldZ, v.weather.currentZ * tick);
  const log = passage(v, 'full');
  assert.ok(log.tide > 0.1 && log.high - log.low > 0.9);
  assert.ok(log.steepest < 0.01);
  assert.equal(log.alarm, null);
  assert.equal(log.rain + log.flash + log.swirl + log.damage, 0);
});

for (const pattern of ['rain', 'typhoon', 'spout']) {
  test(pattern + ': forecast precedes damage, reefing protects sails, clear water returns', () => {
    for (const seed of [1, 7, 29]) {
      const v = crossing(pattern, seed),
        safe = crossing(pattern, seed);
      const log = passage(v, 'full'),
        careful = passage(safe, 'reef');
      assert.ok(log.alarm > 0 && log.exposed - log.alarm > 4.5);
      assert.ok(log.rain > 0.6 && log.flash > 0.2);
      assert.ok(pattern === 'rain' ? log.swirl === 0 : log.swirl > 0.99);
      assert.ok(log.damage > 1 && v.ships[0].sailHp < 1);
      assert.ok(careful.damage < 1e-6 && safe.ships[0].sailHp > 0.999999);
      assert.ok(safe.t > v.t);
      assert.equal(v.weather.warning, false);
      assert.equal(v.weather.danger, 0);
      assert.equal(v.weather.rain, 0);
      assert.ok(log.steepest < 0.017 && log.high - log.low > 0.5);
    }
  });
}

test('a helm change after the warning can avoid either vortex without reefing', () => {
  for (const pattern of ['typhoon', 'spout']) {
    for (const seed of [2, 7, 13, 19]) {
      const log = passage(crossing(pattern, seed), 'detour');
      assert.ok(log.alarm > 0 && log.swirl > 0.5);
      assert.equal(log.exposed, null);
      assert.equal(log.damage, 0);
    }
  }
});

test('opposite sides of a spout drift in opposite directions; the readout follows the helm', () => {
  const v = crossing('spout', 12, 'trade', [sloop, { kind: 'brig' }]);
  const [a, b] = v.ships,
    w = v.weather;
  for (const ship of v.ships) {
    ship.x = w.center.x + (ship.index === 0 ? -4 : 4);
    ship.z = w.center.z;
    ship.speed = ship.sail = 0;
  }
  stepVoyage(v);
  assert.ok(a.currentZ * b.currentZ < 0);
  assert.equal(w.currentZ, a.currentZ);
  stepVoyage(v, { switchTo: 1 });
  assert.equal(w.currentZ, b.currentZ);
  assert.equal(w.currentX, b.currentX);
  assert.equal(w.danger, b.exposure);
});

test('a damaged ship at the vortex centre remains steerable and can reach port', () => {
  const v = crossing('spout'),
    s = v.ships[0];
  s.x = v.weather.center.x;
  s.z = v.weather.center.z;
  s.speed = 0;
  s.sail = 1;
  s.hp = 2;
  const log = passage(v, 'full');
  assert.ok(log.tide > 0.9);
  assert.ok(s.hp >= 1 && s.sailHp >= 0.74);
  assert.ok(Math.hypot(v.goal.x - s.x, v.goal.z - s.z) <= v.goal.radius);
});

test('weather and gunnery replay identically through a fleet engagement', () => {
  const convoy = (seed) => crossing('typhoon', seed, 'escort', [sloop, { kind: 'brig' }]);
  const a = convoy(41),
    b = convoy(41);
  assert.notDeepEqual(a.weather.center, convoy(42).weather.center);
  assert.deepEqual(passage(a, 'reef'), passage(b, 'reef'));
  assert.deepEqual(a, b);
  assert.ok(a.ships.filter((s) => s.enemy).every((s) => s.hp === 0));
});

test('the survey pilot can slow for a waypoint, record it, then sail through changing wind', () => {
  for (const pattern of ['fair', 'rain', 'typhoon', 'spout']) {
    for (const side of [-1, 1]) {
      const v = crossing(pattern, 37 + side, 'explore');
      const s = v.ships[0],
        survey = { x: side * 14, z: -79 };
      const gap = () => Math.hypot(survey.x - s.x, survey.z - s.z);
      for (let i = 0; i < 3000 && !(gap() <= 16 && s.sail <= 0.51); i++) {
        stepVoyage(v, { steer: helm(s, survey), sail: assistSail(s, 'survey', gap(), v.weather.reef) });
      }
      assert.ok(gap() <= 16 && s.sail <= 0.51);
      passage(v, 'reef');
    }
  }
});

test('boarding after a chain hit needs steerage inside 16 m to close the final gap against drift', () => {
  for (const pattern of ['fair', 'rain', 'typhoon', 'spout']) {
    for (const seed of [17, 38, 59]) {
      const v = crossing(pattern, seed, 'escort');
      const [ship, raider] = v.ships;
      const gap = () => Math.hypot(ship.x - raider.x, ship.z - raider.z);
      for (let i = 0; i < 1200 && v.status === 'sailing'; i++) {
        const hunt = raider.sailHp < 0.65;
        if (hunt && gap() <= 11) break;
        const sail = assistSail(ship, hunt ? 'pursuit' : 'sailing', gap(), v.weather.reef);
        stepVoyage(v, {
          steer: helm(ship, hunt ? raider : v.goal),
          sail,
          fire: !hunt && aim(v, 1, 'chain').target ? 1 : 0,
          ammo: 'chain',
        });
      }
      assert.ok(raider.sailHp < 0.65 && gap() <= 11 && ship.hp > 0 && raider.hp > 0);
    }
  }
});
