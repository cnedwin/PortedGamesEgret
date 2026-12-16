import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
const { createSound, heardPosition } = await import('../src/audio/sound.mjs');

test('an unavailable audio clock leaves menus usable but refuses rhythm playback', async () => {
  const prev = globalThis.AudioContext;
  try {
    globalThis.AudioContext = undefined;
    const sound = createSound({ use() { throw new Error('must not construct a missing audio host'); } });
    assert.equal(sound.unavailable, true);
    await assert.rejects(sound.start(), /Web Audio is unavailable/);
    await assert.rejects(sound.clicks(), /Web Audio is unavailable/);
    sound.setOn(false);
    sound.setMusic(0.3);
    sound.stop();
  } finally { globalThis.AudioContext = prev; }
});

test('a stale output timestamp cannot advance the chart across the iPhone pause', () => {
  const anchor = { time: 4200, position: 1.928 };
  const context = { currentTime: 8, outputLatency: 0.04,
    getOutputTimestamp: () => ({ contextTime: 7.96, performanceTime: 2854 }) };
  // With the old output sample the first resumed frame extrapolated to 3.234s.
  assert.equal(heardPosition(context, 1.928, 4200, anchor), 1.928);
  assert.equal(heardPosition(context, 1.928, 4246, anchor), 1.928);
  // The device has submitted more audio, but has not published the new output sample yet.
  assert.ok(Math.abs(heardPosition(context, 1.976, 4264, anchor, 4264) - 1.936) < 1e-8);
  context.currentTime = 8.048;
  context.getOutputTimestamp = () => ({ contextTime: 8.008, performanceTime: 4264 });
  assert.ok(Math.abs(heardPosition(context, 1.976, 4264, anchor) - 1.936) < 1e-8);
});

test('heard time respects submitted audio, historical strikes and the next song', () => {
  const context = { currentTime: 7, getOutputTimestamp: () => ({ contextTime: 6.96, performanceTime: 5000 }) };
  const anchor = { time: 4000, position: 1.928 };
  assert.equal(heardPosition(context, 3, 5200, anchor), 3);
  assert.ok(Math.abs(heardPosition(context, 3, 4990, anchor) - 2.95) < 1e-8);
  assert.ok(Math.abs(heardPosition(context, .1, 5000, null) - .06) < 1e-8);
});

test('without output timestamps the audio latency fallback still handles delayed input', () => {
  const context = { baseLatency: 0.03 };
  assert.ok(Math.abs(heardPosition(context, 2, 980, null, 1000) - 1.95) < 1e-8);
});

test('an output device restart cannot send the next score back by an entire song', () => {
  const context = { currentTime: 109.4, outputLatency: 0.04 };
  for (const stamp of [
    { contextTime: 0, performanceTime: 127000 },
    { contextTime: 109.36, performanceTime: 236400 },
    { contextTime: NaN, performanceTime: 127000 }
  ]) {
    context.getOutputTimestamp = () => stamp;
    assert.ok(Math.abs(heardPosition(context, 0.10, 126980, null, 127000) - 0.04) < 1e-8);
  }
  context.getOutputTimestamp = () => ({ contextTime: 109.37, performanceTime: 127000 });
  assert.ok(Math.abs(heardPosition(context, 0.10, 126980, null, 127000) - 0.05) < 1e-8);
});

test('a new song follows its voice when both phone latency readings count down together', () => {
  const clock = {};
  const sample = (position, lag, reported = lag) => {
    const currentTime = 30.27 + position, now = 40193 + position * 1000;
    const context = { currentTime, outputLatency: reported, baseLatency: 0.003,
      getOutputTimestamp: () => ({ contextTime: currentTime - lag, performanceTime: now }) };
    return heardPosition(context, position, now, null, now, clock);
  };
  sample(0, 0.024);
  for (const [t, delay] of [[0.01, 18.544], [3, 15.52], [18.1, 0.444], [18.4, 0.144]]) {
    assert.ok(Math.abs(sample(t, delay) - (t - 0.024)) < 1e-8);
  }
  assert.ok(Math.abs(sample(18.55, 0.012) - 18.538) < 1e-8);
  assert.ok(Math.abs(sample(19, 0.13) - 18.87) < 1e-8);
});
