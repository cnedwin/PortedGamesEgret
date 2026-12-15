import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
const { RACERS } = await import('../src/data.mjs');
const { createInput } = await import('../src/input.mjs');
const { loadSettings, saveSettings } = await import('../src/settings.mjs');
const { createRace, idleControls } = await import('../src/sim.mjs');
const { createTrack, wrapAngle } = await import('../src/track.mjs');

const track = createTrack();
function grid() {
  const race = createRace({ track, entries: [{ racer: 0, human: true }], klass: 1, laps: 1, seed: 11 });
  const c = idleControls(), k = race.human;
  race.startCountdown();
  while (race.state !== 'race') race.update(1 / 60, c);
  c.throttle = 1;
  const run = (time, hz = 60) => {
    for (let frame = 0; frame < Math.round(time * hz); frame++) race.update(1 / hz, c);
  };
  return { race, c, k, run };
}

test('brief touches reach one frame, canceled taps never latch, and switching devices drops auto-throttle', t => {
  const devices = {};
  const input = createInput({ browser: new EventTarget(), page: new EventTarget(), devices });
  t.after(() => input.dispose());
  input.setTouchEnabled(true);
  const tap = (key, kind) => {
    input.setTouchControl(key, true, { kind: 'begin' });
    input.setTouchControl(key, false, { kind });
  };
  tap('drift', 'end');
  tap('left', 'end');
  tap('item', 'cancel');
  const controls = input.poll(1 / 30);
  assert.deepEqual([controls.drift, controls.steer, controls.item, controls.throttle], [true, -1, false, 1]);
  input.poll(1 / 30);
  assert.deepEqual([controls.drift, controls.steer], [false, 0]);
  tap('item', 'end');
  input.setTouchEnabled(false);
  input.setTouchEnabled(true);
  assert.equal(input.poll(1 / 30).item, false);
  devices.getGamepads = () => [{ connected: true, axes: [-0.55], buttons: [] }];
  input.poll(1 / 30);
  assert.deepEqual([controls.steer, controls.throttle, input.touch], [-0.55, 0, false]);
});

test('assist preference respects existing saves and accepts only explicit 0/1 overrides', () => {
  let saved;
  const storage = { getItem: () => saved, setItem: (_, value) => { saved = value; } };
  assert.equal(loadSettings(storage).assist, undefined);
  saveSettings(storage, { assist: false });
  assert.equal(loadSettings(storage).assist, false);
  assert.equal(loadSettings(storage, new URLSearchParams('assist=true')).assist, false);
  assert.equal(loadSettings(storage, new URLSearchParams('assist=1')).assist, true);
  saveSettings(storage, { assist: true });
  assert.equal(loadSettings(storage, new URLSearchParams('assist=0')).assist, false);
});

test('a steering pulse progressively turns, unwinds and transfers load across display rates', () => {
  const pulse = (hz, launch) => {
    const { k, c, run } = grid();
    run(launch, hz);
    const start = k.heading;
    c.steer = 1;
    run(0.1, hz);
    const first = k.yawRate;
    assert.ok(first > 0 && first < k.tuning.turnRate && k.roll > 0);
    run(0.1, hz);
    assert.ok(k.yawRate > first);
    c.steer = 0;
    run(0.1, hz);
    assert.ok(k.steer < 0.08 && Math.abs(k.yawRate) < 0.15);
    return { first, angle: wrapAngle(start - k.heading) };
  };
  const runs = [30, 60, 120].map(hz => pulse(hz, 2.2));
  assert.ok(pulse(60, 0.7).first > runs[1].first, 'finer initial turn-in at speed');
  for (const { angle } of runs) assert.ok(Math.abs(angle - runs[1].angle) < 0.005);
});

test('assistance needs an active driver, disengages on input and expires on release', () => {
  const { c, k, run } = grid();
  c.assist = true;
  run(2);
  assert.equal(k.steer, 0);
  c.steer = 1;
  run(0.15);
  assert.equal(k.assisting, false);
  c.steer = 0;
  run(0.1);
  assert.ok(k.assisting && k.yawRate < 0);
  c.steer = 1;
  run(0.1);
  assert.ok(!k.assisting && k.yawRate > 0);
  c.steer = 0;
  run(1.25);
  assert.ok(!k.assisting && Math.abs(k.steer) < 0.01);
  c.steer = 1;
  run(0.1);
  c.steer = 0;
  c.assist = false;
  run(0.1);
  assert.equal(k.assisting, false);
});

test('full braking overrides a boost and pitches the kart forward', () => {
  const { race, k, c, run } = grid();
  run(1);
  assert.ok(k.pitch > 0);
  race.give(k, 'chili');
  c.item = true;
  run(0.15);
  const speed = k.speed;
  c.brake = 1;
  run(0.2);
  assert.ok(k.boost > 0 && k.speed < speed - 8 && k.pitch < 0);
});

// Read-only steering policy for the existing first sweeper, drum and ramp.
function aim(k, lane, distance) {
  const p = track.sample(k.s + distance, lane, {});
  const off = wrapAngle(k.heading - Math.atan2(p.x - k.x, p.z - k.z));
  return Math.max(-1, Math.min(1, 3 * off));
}

test('a held, counter-steered sweep on the original course can earn all three tiers and exit cleanly', () => {
  const { race, c, k } = grid();
  let peakSlip = 0;
  for (let i = 0; i < 60 * 18 && k.driftLevel < 3; i++) {
    if (k.total <= 277) c.steer = aim(k, k.total > 210 ? 4 : 0, 15 + 0.2 * k.speed);
    else {
      c.drift = true;
      c.steer = !k.drifting ? 1 : k.s < 324 ? -0.49 : -0.85;
    }
    race.update(1 / 60, c);
    if (k.drifting) peakSlip = Math.max(peakSlip, Math.abs(k.slip));
  }
  assert.deepEqual(race.events.filter(e => e.type === 'driftLevel').map(e => e.level), [1, 2, 3]);
  assert.ok(k.counterSteer > 0.8 && k.driftDir === 1 && peakSlip > 4);
  const speed = k.speed;
  c.steer = 0;
  c.drift = false;
  race.update(1 / 60, c);
  assert.ok(k.speed > speed + 4 && k.boost > 1);
  assert.equal(race.events.filter(e => e.type === 'turbo' && e.level === 3).length, 1);
  race.update(0.25, c);
  assert.ok(Math.abs(k.slip) < 1 && !k.grass && k.counterSteer === 0);
});

test('only an inside line and a clean unwind earn one apex boost at the first sharp bend', () => {
  for (const lane of [-4, 0, 4]) {
    const { race, c, k } = grid();
    for (let i = 0; i < 60 * 30 && k.total < 645; i++) {
      const goal = k.total > 520 ? lane : k.total > 220 && k.total < 430 ? 4 : 0;
      c.steer = aim(k, goal, 9 + k.speed * 0.35);
      race.update(1 / 60, c);
    }
    assert.ok(k.total >= 645);
    assert.equal(k.apexes, Number(lane === 4));
    assert.equal(race.events.filter(e => e.type === 'apex').length, k.apexes);
    assert.equal(race.events.filter(e => e.type === 'boost' && e.source === 'apex').length, k.apexes);
  }
});

test('three complete eight-kart fields recover from hazards and use drifting across all classes', () => {
  const times = [];
  for (const klass of [0, 1, 2]) {
    const entries = RACERS.map((_, racer) => ({ racer, human: false }));
    const race = createRace({ track, entries, klass, seed: 11, laps: 2 });
    race.startCountdown();
    for (let i = 0; i < 60 * 200 && race.state !== 'done'; i++) race.update(1 / 60);
    assert.equal(race.finishedCount, entries.length);
    assert.ok(race.events.some(e => e.type === 'turbo'));
    assert.ok(race.events.filter(e => e.type === 'rescue').length < 4);
    assert.ok(race.karts.every(k => Number.isFinite(k.roll + k.pitch + k.yawRate + k.speed)));
    times.push(race.results()[0].time);
  }
  assert.ok(times[0] > times[1] && times[1] > times[2]);
});
