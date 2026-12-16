import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setImmediate as settle } from 'node:timers/promises';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { createSound, renderCue } = await import('../src/sound.mjs');

test('the fourteen county cues have distinct, bounded waveforms with smooth endpoints', () => {
  const cues = ['tap', 'paper', 'letter', 'seal', 'coins', 'mallet', 'chime', 'stone', 'drum',
    'defense', 'deploy', 'harvest', 'win', 'lose'];
  const seen = new Set();
  for (const name of cues) {
    const wave = renderCue(name);
    assert.deepEqual(wave, renderCue(name));
    assert.ok(wave.length > 2205 && wave.length < 44100, name);
    assert.equal(wave[0], 0);
    assert.ok(Math.abs(wave.at(-1)) < .001, name);
    const peak = wave.reduce((max, x) => Math.max(max, Math.abs(x)), 0);
    assert.ok(peak > .09 && peak < .75, name);
    seen.add(peak);
  }
  assert.equal(seen.size, cues.length);
});

test('both original score files are packaged inside the game', async () => {
  for (const name of ['ferry-at-dawn.mp3', 'peach-creek.mp3']) {
    const bytes = await readFile(new URL('../assets/audio/' + name, import.meta.url));
    assert.equal(bytes.subarray(0, 3).toString(), 'ID3');
    assert.ok(bytes.length > 300000 && bytes.length < 1000000);
  }
});

test('a browser without Web Audio still admits all sound actions', () => {
  const game = { scope: { state: 'open' } };
  const sound = createSound(game);
  sound.start();
  sound.play('tap');
  sound.setMusic(false);
  sound.setSound(false);
  sound.setSound(true);
  sound.setMusic(true);
});

// Use the bundled Egret mixer. These are controlled Web Audio and transport ports,
// with no browser timing, actual MP3 decoding or loudspeaker claim.
function county(t, fetchScore) {
  const page = new EventTarget();
  const sources = [];
  const requests = [];
  const node = { connect() {}, disconnect() {} };
  class Context extends EventTarget {
    state = 'running';
    currentTime = 0;
    createDynamicsCompressor() {
      return { ...node, threshold: {}, knee: {}, ratio: {}, attack: {}, release: {} };
    }
    createGain() {
      return { ...node, gain: { cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {} } };
    }
    createBufferSource() {
      return { ...node, playbackRate: {}, start() { sources.push(this); }, stop() {} };
    }
    async decodeAudioData(bytes) {
      return { duration: bytes.byteLength === 1 ? 60 : .2, numberOfChannels: 1, sampleRate: 24000 };
    }
    async suspend() { this.state = 'suspended'; }
    async resume() { this.state = 'running'; }
    async close() { this.state = 'closed'; }
  }
  for (const [key, value] of Object.entries({
    AudioContext: Context, document: page,
    fetch(url) {
      requests.push(url.pathname.split('/').at(-1));
      return fetchScore();
    }
  })) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (before) Object.defineProperty(globalThis, key, before);
      else delete globalThis[key];
    });
  }
  const scope = {
    state: 'open',
    use(audio) { this.audio = audio; return audio; },
    close() { this.state = 'closed'; this.audio?.dispose(); }
  };
  t.after(() => { if (scope.state === 'open') scope.close(); });
  function hide(hidden) {
    page.hidden = hidden;
    page.visibilityState = hidden ? 'hidden' : 'visible';
    page.dispatchEvent(new Event('visibilitychange'));
  }
  return { scope, sources, requests, hide, sound: createSound({ scope }) };
}

const recording = () => new Response(new Uint8Array([1]));

test('title and county share a voice, alternate recordings and reuse the compressed data', async (t) => {
  const { sound, requests, scope, sources, hide } = county(t, recording);
  assert.equal(scope.audio, undefined);
  sound.start();
  sound.start();
  await settle();
  assert.deepEqual(requests, ['ferry-at-dawn.mp3']);
  assert.equal(sources.length, 1);
  assert.equal(sources[0].loop, false);
  const { mixer, context } = scope.audio;
  sound.start();
  assert.equal(sources.length, 1);
  hide(true);
  assert.deepEqual(mixer.snapshot().suspendedBy, ['hidden']);
  assert.equal(context.state, 'suspended');
  sound.play('seal');
  hide(false);
  await settle();
  assert.equal(context.state, 'running');
  assert.equal(sources.length, 1);
  sources.at(-1).onended();
  await settle();
  assert.deepEqual(requests, ['ferry-at-dawn.mp3', 'peach-creek.mp3']);
  assert.equal(sources.length, 2);
  assert.equal(mixer.snapshot().sounds, 1);
  sources.at(-1).onended();
  await settle();
  assert.equal(requests.length, 2);
  assert.equal(sources.length, 3);
  assert.equal(mixer.snapshot().sounds, 1);
  scope.close();
  await settle();
  assert.equal(mixer.snapshot().voices, 0);
  assert.equal(sources.length, 3);
});

test('silent effects drop pending paper sounds and music can pause independently', async (t) => {
  const { sound, scope, sources } = county(t, recording);
  sound.setMusic(false);
  sound.setSound(false);
  sound.play('tap');
  sound.start();
  assert.equal(scope.audio, undefined);
  sound.setSound(true);
  sound.play('paper');
  sound.setSound(false);
  sound.setSound(true);
  await settle();
  assert.equal(sources.length, 0);
  sound.setMusic(true);
  await settle();
  const { mixer } = scope.audio;
  sound.play('letter');
  await settle();
  assert.equal(mixer.snapshot().voices, 2);
  sound.setSound(false);
  assert.equal(mixer.snapshot().voices, 1);
  assert.equal(mixer.music.state, 'playing');
  sound.setMusic(false);
  assert.equal(mixer.music.state, 'paused');
  sound.setMusic(true);
  assert.equal(mixer.music.state, 'playing');
});

test('offline failures stop after one playlist pass and leave interaction audio usable', async (t) => {
  const { sound, requests, sources } = county(t, () => { throw new Error('offline'); });
  sound.start();
  await settle();
  assert.deepEqual(requests, ['ferry-at-dawn.mp3', 'peach-creek.mp3']);
  sound.play('harvest');
  await settle();
  assert.equal(sources.length, 1);
});

test('a late recording cannot start after a mute or disposal', async (t) => {
  let finish;
  const { sound, scope, sources } = county(t, () => new Promise(resolve => { finish = resolve; }));
  sound.start();
  sound.setMusic(false);
  finish(recording());
  await settle();
  assert.equal(sources.length, 0);
  sound.setMusic(true);
  scope.close();
  await settle();
  assert.equal(sources.length, 0);
});

test('if the second track is unreachable, the first recording can still play offline', async (t) => {
  let online = true;
  const { sound, scope, requests, sources } = county(t, () => {
    if (!online) throw new Error('offline');
    return recording();
  });
  sound.start();
  await settle();
  online = false;
  sources.at(-1).onended();
  await settle();
  assert.deepEqual(requests, ['ferry-at-dawn.mp3', 'peach-creek.mp3']);
  assert.equal(sources.length, 2);
  assert.equal(scope.audio.mixer.snapshot().sounds, 1);
  assert.equal(scope.audio.mixer.music.state, 'playing');
});
