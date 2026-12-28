import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newLog, offer, settle, validLog } from '../src/sim/career.mjs';
import { legNumber, legs, race, catchWind, windGauge } from '../src/sim/regatta.mjs';
import { createVoyage, stepVoyage, challenge } from '../src/sim/naval.mjs';
import { createWeather } from '../src/sim/weather.mjs';
import { setPassage } from '../src/sim/passage.mjs';

function cross(c, dest, steer) {
  const o = offer(c, dest, 0);
  const v = createVoyage([{ kind: 'sloop', mods: ['canvas'] }], o.seed, 'trade');
  v.weather = createWeather(o.seed, 'fair');
  setPassage(v, c.port, dest);
  v.race = o.race = race(c, o);
  for (let i = 0; i < 7200 && v.status === 'sailing'; i++) {
    if (steer && windGauge(v).green) {
      assert.ok(catchWind(v));
      assert.ok(!catchWind(v));
    }
    stepVoyage(v, { sail: 1 }, 1 / 60);
  }
  assert.equal(v.status, 'won');
  o.race.elapsed = v.t;
  return o;
}
test('all six reciprocal legs reward timing and only local freight earns a record', () => {
  for (const [p, d] of legs) {
    assert.equal(legNumber(p, d), legNumber(d, p));
    for (const [from, to] of [
      [p, d],
      [d, p],
    ]) {
      const c = newLog();
      c.port = from;
      c.cargo[to] = 1;
      const empty = cross(c, to, true);
      assert.equal(settle(structuredClone(c), empty, 1).premium, 0);
      c.cargo[from] = 1;
      const passive = cross(c, to, false);
      const o = cross(c, to, true);
      assert.ok(o.race.elapsed < passive.race.elapsed - 2);
      assert.equal(o.race.hits, 3);
      const id = legNumber(from, to);
      assert.deepEqual(c.times[id], { stars: 0, best: 0 });
      assert.equal(settle(c, o, 0).premium, 60);
      assert.equal(settle(c, o, 1), false);
      assert.equal(c.times[id].stars, 3);
      const best = c.times[id].best;
      assert.ok(best > 0 && validLog(c));
      const back = cross(c, from, true);
      assert.equal(settle(c, back, 0).premium, 0);
      assert.ok(c.times[id].best <= best);
    }
  }
});
test('a missed gust stays spent across ship changes and turning back', () => {
  const v = createVoyage([{ kind: 'sloop' }, { kind: 'brig' }], 1, 'trade');
  v.race = race(newLog(), { dest: 1 });
  assert.equal(catchWind(v), false);
  v.active = 1;
  v.ships[1].z = -28;
  assert.equal(catchWind(v), false);
  v.ships[1].z = -84;
  assert.ok(catchWind(v));
  v.active = 0;
  v.ships[0].z = -28;
  assert.ok(!catchWind(v));
  assert.equal(v.race.hits, 1);
  const c = newLog();
  c.times[0].best = 1;
  c.times[0].stars = 4;
  assert.ok(!validLog(c));
});
test('an allied volley alone cannot defeat Black Sail, a player round breaks through even after a helm change', () => {
  const v = createVoyage([{ kind: 'sloop' }, { kind: 'brig' }]);
  challenge(v);
  const boss = v.ships.find((s) => s.boss);
  const shot = (manual) => {
    v.shots.push({
      x: boss.x,
      z: boss.z,
      y: 1.3,
      yaw: 0,
      side: 1,
      ammo: 'solid',
      enemy: false,
      shipIndex: 1,
      range: 27,
      traveled: 0,
      manual,
    });
    stepVoyage(v, {}, 1 / 60);
  };
  for (let n = 0; n < 12; n++) shot(false);
  assert.equal(boss.hp, Math.floor(boss.maxHp * 0.45));
  assert.ok(!boss.breached);
  shot(true);
  assert.ok(boss.breached);
  assert.ok(v.events.some((e) => e.type === 'breach'));
  for (let n = 0; n < 4 && boss.hp > 0; n++) shot(false);
  assert.equal(boss.hp, 0);
});
