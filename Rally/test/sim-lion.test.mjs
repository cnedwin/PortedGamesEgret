import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
const { createTrack } = await import('../src/track.mjs');
const { DRIVE } = await import('../src/data.mjs');
const { createRace, idleControls } = await import('../src/sim.mjs');

const track = createTrack('qiantang');
const lion = track.lions.find(point => point.s === 617);

// Reconstructed from the recorded eight-kart run at 19.758 s, just
// before impact. Only the approach is staged. Every collision after that
// is resolved by the simulation using the original steering inputs.
function approach() {
  const race = createRace({ track, seed: 726, klass: 1, laps: 1, entries: [{ racer: 0, human: true }] });
  race.startCountdown();
  race.update(3, idleControls());
  const k = race.human;
  Object.assign(k, {
    x: 318.377419, z: 91.809362, y: 5.755065, heading: 2.399692,
    speed: 34.959038, slip: 1.007768, steer: -0.021053, slope: 0.032392,
    s: 613.112079, total: 613.112079, lateral: 0.464493, station: 204, lap: 1, coins: 0,
  });
  const drive = (ticks, steer = 0, throttle = 1, brake = 0) => {
    const c = { ...idleControls(), steer, throttle, brake };
    for (let i = 0; i < ticks; i++) {
      race.update(1 / 120, c);
      const distance = Math.hypot(k.x - lion.x, k.z - lion.z);
      assert.ok(distance >= lion.radius + DRIVE.radius * 0.85 - 1e-6, 'the kart must stay outside the lion');
    }
  };
  drive(8, -1);
  const bounce = k.speed;
  drive(120, 1);
  drive(5);
  drive(6, -1);
  return { race, k, drive, bounce };
}

test('Qiantang 617 m retains both impacts, then continued throttle slides along the lion', () => {
  const { race, k, drive, bounce } = approach();
  assert.deepEqual(race.events.filter(e => e.type === 'thud').map(e => e.hard), [true, false]);
  assert.ok(bounce < -7 && bounce > -9, 'the first collision still throws the kart backwards');
  assert.ok(k.speed > 2 && k.speed < 4, 'the second collision also costs speed');
  const heading = k.heading;
  drive(72);
  assert.ok(k.s > lion.s + 1 && k.speed > 10, 'clear the contact within 0.6 s');
  assert.ok(Math.abs(k.heading - heading) < 0.03, 'no steering beyond the released wheel unwinding');
});

test('no throttle, simultaneous brake, and deliberate reverse retain their normal responses', () => {
  for (const [throttle, brake] of [[0, 0], [1, 1], [0, 1]]) {
    const { k, drive } = approach();
    const start = k.s;
    drive(72, 0, throttle, brake);
    if (brake && !throttle) {
      assert.ok(k.speed < -5 && k.s < start - 1, 'reverse away from the obstacle');
    } else {
      assert.ok(Math.abs(k.speed) < 0.3 && Math.abs(k.s - start) < 0.4, 'do not push a stopped kart');
    }
  }
});
