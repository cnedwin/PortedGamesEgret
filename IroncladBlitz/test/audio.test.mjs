import assert from 'node:assert/strict';
import test from 'node:test';
import '../vendor/node-register.mjs';
import { score } from '../src/audio/score.mjs';

const { encodeWav } = await import('@egret/engine/kit');
const { RATE, SOUNDS, encodeScore } = await import('../src/audio/sound.mjs');

function measure([left, right]) {
  assert.equal(left.length, right.length);
  let peak = 0, energy = 0, sides = 0;
  for (let i = 0; i < left.length; i++) {
    const l = left[i], r = right[i];
    peak = Math.max(peak, Math.abs(l), Math.abs(r));
    energy += l * l + r * r;
    sides += (l - r) ** 2;
  }
  assert.ok(peak < 0.94, 'finite PCM with peak reserve before mixing');
  const rms = Math.sqrt(energy / (2 * left.length));
  return { rms, width: Math.sqrt(sides / left.length) };
}

test('one-shot bank has reproducible attacks, clean releases and no clipped takes', () => {
  assert.equal(RATE, 32000);
  for (const cue of ['tap', 'cannon', 'heavyCannon', 'railgun', 'flame', 'targetLock', 'tankHit', 'bossVentOpen', 'medal', 'victory', 'defeat']) assert.ok(Object.hasOwn(SOUNDS, cue), cue);
  for (const [cue, synth] of Object.entries(SOUNDS)) {
    const pcm = synth();
    assert.deepEqual(pcm, synth(), cue);
    const { rms } = measure(pcm);
    assert.ok(rms > 0.015 && rms < 0.23, cue);
    for (const side of pcm) {
      assert.equal(side[0], 0, cue);
      assert.equal(side.at(-1), 0, cue);
    }
  }
});

test('both scores span their full form with a continuous stereo turnaround and byte-exact chunked encoding', async () => {
  for (const boss of [false, true]) {
    const bars = score(boss);
    let part;
    do part = bars.next(); while (!part.done);
    const pcm = part.value;
    const bytes = await encodeScore(pcm);
    assert.equal(Buffer.compare(bytes, encodeWav(pcm, RATE)), 0, 'full Egret WAV bytes');
    const seconds = 24 * 4 * 60 / (boss ? 138 : 116);
    assert.equal(pcm[0].length, Math.round(seconds * RATE));
    const { rms, width } = measure(pcm);
    assert.ok(rms > 0.065 && rms < 0.18);
    assert.ok(width > 0.014 && width < rms);
    for (const channel of pcm) {
      assert.ok(Math.abs(channel.at(-1) - channel[0]) < 0.1);
      const eighth = Math.floor(channel.length / 8);
      const energy = [];
      for (let section = 0; section < 8; section++) {
        const slice = channel.subarray(section * eighth, (section + 1) * eighth);
        energy.push(slice.reduce((sum, x) => sum + x * x, 0) / eighth);
      }
      assert.ok(Math.min(...energy) > 0.001);
      assert.ok(Math.max(...energy) > Math.min(...energy) * 1.18, 'the arrangement has contrast');
    }
  }
});
