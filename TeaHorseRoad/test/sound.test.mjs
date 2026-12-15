// 声音：每个合成的声音都是有限的数、不削波；循环的声音首尾接得上。
// Sound: every sound made is finite numbers that do not clip, and the loops join end to start.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDriveAudio } from '../src/audio/drive.mjs';
import { RATE, SOUNDS, tune } from '../src/audio/synth.mjs';

test('every sound is finite and under full scale', () => {
  for (const [name, make] of Object.entries(SOUNDS)) {
    const samples = make();
    assert.ok(samples.length > RATE * 0.1, name);
    let peak = 0;
    for (const value of samples) {
      assert.ok(Number.isFinite(value), name);
      peak = Math.max(peak, Math.abs(value));
    }
    assert.ok(peak <= 1 && peak > 0.05, `${name} peaks at ${peak}`);
  }
});

test('the loops join without a click', () => {
  for (const name of ['engine', 'stream', 'wind']) {
    const samples = SOUNDS[name](),
      jump = Math.abs(samples[samples.length - 1] - samples[0]);
    assert.ok(jump < 0.25, `${name} jumps ${jump}`);
  }
});

test('the caravan tune loops in whole bars', () => {
  const calm = tune({ bars: 4, tempo: 84 });
  assert.equal(calm.length, Math.round(((4 * 4 * 60) / 84) * RATE));
});

test('the background music worker transfers complete calm and danger loops', async () => {
  const original = globalThis.self;
  const collected = [];
  let closed = false;
  globalThis.self = {
    postMessage: (message, transfers) => collected.push({ message, transfers }),
    close: () => { closed = true; }
  };
  try {
    await import('../src/audio/musicWorker.mjs');
    assert.equal(collected.length, 2);
    assert.equal(closed, true);
    for (const [index, [bars, tempo]] of [[16, 84], [8, 112]].entries()) {
      const { message, transfers } = collected[index];
      assert.equal(message.mood, index);
      assert.ok(message.samples instanceof Float32Array);
      assert.equal(message.samples.length, Math.round((bars * 4 * 60 * RATE) / tempo));
      assert.deepEqual(transfers, [message.samples.buffer]);
    }
  } finally {
    if (original === undefined) delete globalThis.self;
    else globalThis.self = original;
  }
});

function driveRig() {
  const voice = () => ({
    count: 0, isPlaying: false, playbackRate: 1,
    play() { this.count++; this.isPlaying = true; },
    stop() { this.isPlaying = false; },
    setPlaybackRate(rate) { this.playbackRate = rate; }
  });
  const rig = { shift: voice(), plank: voice(), spray: voice(), splash: voice() };
  const state = { gear: '1', surface: 'dirt', depth: 0 };
  const update = createDriveAudio(rig);
  function run(frames, speed = 0, fps = 60) {
    let pitch;
    for (let i = 0; i < frames; i++) pitch = update(1 / fps, state, Math.abs(speed));
    return pitch;
  }
  return { ...rig, run, state };
}

test('a settled gear change briefly unloads or blips the diesel, ignoring threshold chatter', () => {
  const { state, shift, run } = driveRig();
  run(30, 3);
  for (let i = 0; i < 20; i++) {
    state.gear = i % 2 ? '1' : '2';
    run(2, 3.8);
  }
  assert.equal(shift.count, 0);
  state.gear = '2';
  assert.ok(run(6, 4) < -0.1);
  assert.equal(shift.count, 1);
  assert.ok(Math.abs(run(60, 5)) < 0.001);
  state.gear = '1';
  assert.ok(run(6, 3) > 0.05);
  state.gear = 'N';
  run(120);
  assert.equal(shift.count, 2);
});

test('deck knocks follow travel at different frame rates and stop on land or at rest', () => {
  for (const fps of [20, 30, 60, 120]) {
    const { state, plank, run } = driveRig();
    run(fps, 14, fps);
    assert.equal(plank.count, 0);
    state.surface = 'bridge';
    run(fps, 14, fps);
    assert.equal(plank.count, 6);
    run(fps, 0, fps);
    assert.equal(plank.count, 6);
    run(fps, -5, fps);
    assert.equal(plank.count, 8);
    state.surface = 'dirt';
    run(fps, 14, fps);
    assert.equal(plank.count, 8);
  }
});

test('one bow wave per crossing, tyre wash follows speed and depth then stops its loop', () => {
  const { state, spray, splash, run } = driveRig();
  state.depth = 0.11;
  run(45, 4);
  const shallow = spray.volume;
  assert.ok(shallow > 0);
  state.depth = 0.06;
  run(10, 4);
  state.depth = 0.48;
  run(45, 4);
  const deep = spray.volume;
  assert.ok(deep > shallow);
  run(30, 14);
  assert.ok(spray.volume > deep && spray.volume <= 0.48);
  assert.equal(splash.count, 1);
  assert.equal(spray.count, 1);
  run(120);
  assert.equal(spray.isPlaying, false);
  run(10, 5);
  assert.equal(splash.count, 1);
  state.depth = 0;
  run(120, 5);
  assert.equal(spray.isPlaying, false);
  state.depth = 0.3;
  run(20, 5);
  assert.equal(splash.count, 2);
});
