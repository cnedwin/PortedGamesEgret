import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudio } from '../src/audio.mjs';
import { scoreStep, sixteenth } from '../src/score.mjs';
import { sampleBank } from '../src/timbres.mjs';

test('menu, island, surge and boss share a clock but have different arrangements', () => {
  const tracks = [];
  for (let level = 0; level < 4; level++) {
    const notes = [];
    for (let step = 0; step < 64 * 16; step++)
      scoreStep(step, level, false, sixteenth(level), (name, key, seconds, gain, delay = 0) => {
        assert.ok(key >= 30 && key <= 100);
        assert.ok(seconds > 0 && seconds < 2 && gain > 0 && gain <= .3 && delay >= 0);
        notes.push([step, name, key]);
      });
    assert.equal(notes.some(([, name]) => name === 'drum'), level > 0);
    assert.ok(notes.some(([, name]) => name === 'dizi'));
    assert.ok(notes.some(([, name]) => name === 'pipa'));
    tracks.push(notes);
  }
  for (let i = 1; i < tracks.length; i++) {
    assert.ok(sixteenth(i - 1) > sixteenth(i));
    assert.notDeepEqual(tracks[i], tracks[i - 1]);
  }
  const lit = [];
  scoreStep(0, 1, true, sixteenth(1), name => lit.push(name));
  assert.ok(lit.includes('glass') && lit.includes('gong'));
});

test('one cached mono sample per instrument and a bounded PCM bank', () => {
  let bytes = 0;
  const get = sampleBank({
    createBuffer(channels, size, rate) {
      assert.equal(channels, 1);
      assert.equal(rate, 24000);
      const pcm = new Float32Array(size);
      bytes += pcm.byteLength;
      return { getChannelData: () => pcm };
    },
  });
  for (const name of ['pipa','dizi','strings','bass','glass','drum','gong','brush','sand','drop','boing','block']) {
    const sample = get(name);
    assert.equal(get(name), sample);
    const pcm = sample.buffer.getChannelData(0);
    assert.ok(pcm.every(Number.isFinite));
    assert.ok(pcm.some(x => Math.abs(x) > .05));
  }
  assert.ok(bytes < 1200 * 1024, bytes + ' bytes');
});

test('no audio device or first gesture is required to run the simulation', () => {
  const player = createAudio();
  player.play('start');
  player.music(1);
  player.setMuted(true);
  player.unlock();
  player.music(3, .74);
  player.setMuted(false);
  player.unlock();
  player.play('missing');
  player.music(-1);
  assert.equal(player.muted, false);
});
