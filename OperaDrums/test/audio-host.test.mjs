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
