// Display cadence probes for the original course. Every case uses the
// public input/race APIs; no kart or track state is written by the driver.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
const { RACERS } = await import('../src/data.mjs');
const { createInput } = await import('../src/input.mjs');
const { createRace } = await import('../src/sim.mjs');
const { createTrack } = await import('../src/track.mjs');

const track = createTrack();
const jitter = [0.016, 0.017, 0.033, 0.091, 0.067, 0.031, 0.100, 0.014, 0.063, 0.068];
const cadences = [[1 / 120], [1 / 60], [1 / 30], [1 / 20], [1 / 15], [1 / 10], jitter];
function advance(seconds, cadence, frame) {
  for (let n = 0; seconds > 1e-9; n++) {
    const dt = Math.min(seconds, cadence[n % cadence.length]);
    frame(dt);
    seconds -= dt;
  }
}

test('a full eight-kart lap has identical contacts, drift levels and results across frame schedules', () => {
  const entries = RACERS.map((_, racer) => ({ racer, human: false }));
  function play(cadence) {
    const race = createRace({ track, entries, klass: 1, seed: 11, laps: 1 });
    race.startCountdown();
    advance(60, cadence, dt => race.update(dt));
    assert.equal(race.finishedCount, 8);
    assert.ok(race.events.some(e => e.type === 'boost' && e.source === 'pad'));
    for (const event of ['mud', 'jump', 'land', 'thud', 'driftLevel', 'turbo'])
      assert.ok(race.events.some(e => e.type === event), event);
    return {
      results: race.results().map(({ kart, time, bestLap }) => [kart.racer, time, bestLap]),
      events: race.events,
    };
  }
  const reference = play(cadences[0]);
  for (const cadence of cadences.slice(1)) assert.deepEqual(play(cadence), reference);
});

function phone(t, cadence) {
  const race = createRace({ track, entries: [{ racer: 0, human: true }], seed: 11, laps: 1 });
  const input = createInput({ browser: new EventTarget(), page: new EventTarget(), devices: {} });
  t.after(() => input.dispose());
  input.touch = true;
  input.setTouchEnabled(true);
  const touch = (name, pressed) => input.setTouchControl(name, pressed, { kind: pressed ? 'begin' : 'end' });
  const drive = seconds => advance(seconds, cadence, dt => {
    const controls = input.poll(dt);
    if (input.touch && race.state === 'countdown' && race.countdown > 0.15) controls.throttle = 0;
    race.update(dt, controls);
  });
  race.startCountdown();
  drive(3);
  assert.equal(race.state, 'race');
  assert.equal(race.human.stall, 0);
  assert.equal(race.human.boost, 0);
  return { race, input, touch, drive, k: race.human };
}

test('held touch acceleration and drift charge depend on elapsed time, including 100 ms frames', t => {
  function sweep(cadence) {
    const { race, k, touch, drive } = phone(t, cadence);
    drive(2);
    assert.ok(k.speed > 30);
    touch('drift', true);
    touch('right', true);
    drive(0.1);
    touch('right', false);
    touch('left', true);
    drive(1.1);
    assert.equal(k.driftLevel, 1);
    const charge = k.driftCharge;
    touch('left', false);
    touch('drift', false);
    drive(0.2);
    assert.equal(race.events.filter(e => e.type === 'turbo').length, 1);
    return [charge, k.x, k.z, k.heading, k.boost, k.speed, race.time];
  }
  const reference = sweep(cadences[0]);
  for (const cadence of cadences.slice(1)) assert.deepEqual(sweep(cadence), reference);
});

test('a pause freezes the slide, clears contacts and restores only auto-throttle', t => {
  const { race, input, touch, drive, k } = phone(t, jitter);
  drive(2);
  touch('drift', true);
  touch('right', true);
  drive(0.2);
  assert.ok(k.drifting && k.driftCharge > 0);
  const read = () => [race.time, race.clock, k.driftCharge, k.speed, k.x, k.z];
  const frozen = read();
  touch('item', true);
  input.setTouchEnabled(false);
  advance(3, jitter, dt => {
    const c = input.poll(dt);
    assert.deepEqual([c.throttle, c.brake, c.steer, c.drift, c.item], [0, 0, 0, false, false]);
    race.update(0, c);
  });
  assert.deepEqual(read(), frozen);
  input.setTouchEnabled(true);
  drive(0.1);
  assert.equal(k.throttle, 1);
  assert.equal(k.drifting, false);
  assert.deepEqual(input.heldTouches(), []);
  assert.equal(race.events.some(e => e.type === 'use' || e.type === 'turbo'), false);
});

test('separate taps in adjacent long frames each fire once, and a sub-tick tap survives until physics', t => {
  const { race, k, touch, drive } = phone(t, [0.1]);
  race.give(k, 'chili3');
  const tap = () => { touch('item', true); touch('item', false); };
  tap();
  drive(0.1);
  tap();
  drive(0.1);
  assert.equal(k.itemCount, 1);
  tap();
  drive(0.004);
  assert.equal(k.itemCount, 1);
  drive(0.005);
  assert.equal(k.itemCount, 0);
  drive(0.1);
  assert.equal(race.events.filter(e => e.type === 'use').length, 3);
});

test('holding drift before a turn works after landing and never repeats a hop', t => {
  const { race, k, touch, drive } = phone(t, jitter);
  drive(1.5);
  touch('drift', true);
  drive(.65);
  assert.equal(k.hop, 0);
  assert.equal(k.driftReady, true);
  touch('right', true);
  drive(.1);
  assert.ok(k.drifting && !k.driftReady);
  touch('right', false);
  touch('left', true);
  drive(1.05);
  touch('drift', false);
  drive(.1);
  assert.ok(!k.drifting && k.boost > 0 && k.boost < k.boostDuration);
  for (const type of ['hop', 'drift', 'turbo'])
    assert.equal(race.events.filter(e => e.type === type).length, 1);
});
