import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createVoyage, stepVoyage } from '../src/sim/naval.mjs';
import { createWeather } from '../src/sim/weather.mjs';
import { salvagePilot } from '../src/sim/salvage-pilot.mjs';
import { nearestWreck } from '../src/sim/wrecks.mjs';

function approach(v, target, seconds) {
  const ship = v.ships[v.active];
  for (let i = 0; i < seconds * 60; i++) {
    if (Math.hypot(ship.x - target.x, ship.z - target.z) <= 10) return;
    const order = salvagePilot(v, target);
    assert.ok(Math.abs(order.steer) <= 1 && Math.abs(order.sail) <= 1);
    stepVoyage(v, order);
  }
  assert.fail('Failed to reach the wreck within ' + seconds + ' s');
}

test('the rain squall off Nagasaki: beat back upwind to the crate without collecting it', () => {
  const v = createVoyage([{ kind: 'sloop', mods: ['canvas', 'hold'] }], 77);
  v.goal.z = -130;
  v.weather = { ...createWeather(77, 'rain'), channelLength: 130 };
  // Replay right broadside from t=2.43, then click approach at t=14.03.
  for (let i = 0; i < 842; i++) stepVoyage(v, { fire: i >= 146 ? 1 : 0 });
  const target = nearestWreck(v);
  assert.ok(target && !nearestWreck(v, 20));
  const before = structuredClone(v);
  salvagePilot(v, target);
  assert.deepEqual(v, before);
  approach(v, target, 20);
  assert.equal(nearestWreck(v, 10), target);
  assert.deepEqual(salvagePilot(v, target), { steer: 0, sail: -1 });
});

test('both channel banks leave room to recover on all eight wind bearings', () => {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const v = createVoyage([{ kind: 'sloop' }], 77, 'trade');
      v.wind = (Math.PI * i) / 4;
      Object.assign(v.ships[0], { x: side * 25, z: -30 });
      approach(v, { x: side * 28, z: -60 }, 55);
    }
  }
});
