// Controlled Web Audio scheduling, independent of the GPU and device output.
import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { test } from 'node:test';
import { createAudio } from '../src/view/audio.mjs';
import { CUES } from '../src/view/audio-cues.mjs';

function parameter() {
  return {
    value: 1,
    events: [],
    cancelScheduledValues(at) { this.events.push(['cancel', at]); },
    setValueAtTime(value, at) { this.events.push(['set', value, at]); },
    linearRampToValueAtTime(value, at) { this.events.push(['ramp', value, at]); },
    setTargetAtTime(value, at, decay) { this.events.push(['target', value, at, decay]); },
  };
}

function setup(t) {
  const sources = [], requests = [], gains = [];
  const port = () => ({ connect: (dest) => dest, disconnect() { this.disconnected = true; } });
  const ceiling = port();
  const context = {
    currentTime: 0, state: 'running', destination: port(), resume() {},
    createGain() {
      const node = { ...port(), gain: parameter() };
      gains.push(node.gain);
      return node;
    },
    createWaveShaper: () => ceiling,
    createDynamicsCompressor: () => ({
      ...port(), threshold: {}, knee: {}, ratio: {}, attack: {}, release: {},
    }),
    createBufferSource() {
      return {
        ...port(),
        start(...args) { this.startArgs = args; sources.push(this); },
        stop(at = context.currentTime) { this.stopAt = at; },
      };
    },
    decodeAudioData: async (bytes) => bytes,
  };
  const globals = {
    AudioContext: class { constructor() { return context; } },
    localStorage: { getItem: () => null, setItem() {} },
    fetch: async (url, { signal }) => {
      requests.push({ url, signal });
      return { ok: true, arrayBuffer: async () => url.pathname };
    },
  };
  for (const [key, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => original ? Object.defineProperty(globalThis, key, original) : delete globalThis[key]);
  }
  const audio = createAudio();
  const cues = () => sources.filter((s) => !s.loop).map(({ startArgs: [, start, duration] }) =>
    Object.keys(CUES).find((name) => CUES[name][0] === start && CUES[name][1] === duration));
  return { audio, context, requests, gains, sources, ceiling, cues };
}

test('the nine-step ascent stays audible when fast cascades report every third beat', async (t) => {
  const { audio, context, cues } = setup(t);
  audio.clear(1);
  audio.unlock();
  await setImmediate();
  for (const step of [1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 15, 18, 21]) {
    context.currentTime += 0.18;
    audio.clear(step);
    audio.clear(step + 1); // an accidental duplicate in the same frame
  }
  assert.deepEqual(cues(), [1, 2, 3, 4, 5, 6, 7, 8, 9, 7, 8, 9, 7].map((n) => 'clear-' + n));
});

test('one accent follows the clear, with special effects taking precedence over element colour', async (t) => {
  const { audio, context, sources, cues } = setup(t);
  audio.unlock();
  await setImmediate();
  const check = (event, name) => {
    context.currentTime += 0.5;
    audio.clear(1, event);
    assert.deepEqual(cues().slice(-2), ['clear-1', name]);
    assert.equal(sources.at(-1).startArgs[0], sources.at(-2).startArgs[0]);
    for (const source of sources.slice(-2)) source.onended();
  };
  for (const [kind, name] of ['fire', 'earth', 'metal', 'water', 'wood'].entries()) {
    check({ cleared: [{ kind: 5 }, { kind }] }, name);
  }
  check({ cleared: [{ kind: 2 }], spawned: [{}] }, 'spawn');
  check({ triggered: [{}], spawned: [{}] }, 'burst');
  check({ cleared: Array(6).fill({ kind: 1 }) }, 'burst');
});

test('two-special windup and detonation are separate and a quiet cue cannot undo their duck', async (t) => {
  const { audio, context, gains, cues } = setup(t);
  audio.unlock();
  await setImmediate();
  audio.combo();
  context.currentTime = 0.091;
  audio.clear(1, { combo: true, cleared: [{ kind: 2 }] });
  const music = gains[1];
  const duck = [...music.events];
  context.currentTime += 0.2;
  audio.clear(2);
  assert.deepEqual(cues(), ['combo', 'detonate', 'clear-2']);
  assert.deepEqual(music.events, duck);
  assert.ok(duck.at(-2)[1] < music.value);
  assert.equal(duck.at(-1)[1], music.value);
});

test('voice pressure drops optional layers first, mute retires all voices and the track', async (t) => {
  const { audio, context, sources, gains, ceiling } = setup(t);
  audio.setScene('shanjiao');
  audio.unlock();
  await setImmediate();
  assert.ok(Math.max(...ceiling.curve.map(Math.abs)) < 0.95);
  assert.equal(ceiling.curve[1024], 0);
  for (let n = 1; n <= 4; n++) {
    context.currentTime += 0.09;
    audio.clear(n, { cleared: [{ kind: 1 }] });
  }
  audio.draw();
  assert.equal(sources.length, 9); // one track and eight effects
  audio.win();
  assert.equal(sources[2].stopAt, context.currentTime);
  assert.equal(sources[1].stopAt, undefined);
  assert.equal(audio.toggleMute(), true);
  audio.clear(1);
  assert.equal(sources.length, 10);
  const silence = context.currentTime + 0.018;
  assert.ok(sources.every((s) => s.stopAt <= silence));
  assert.deepEqual(gains[0].events.at(-1), ['ramp', 0, silence]);
  for (const s of sources) s.onended();
  assert.ok(sources.every((s) => s.disconnected));
  audio.toggleMute();
  audio.clear(1);
  assert.deepEqual(sources.at(-1).startArgs, [context.currentTime, ...CUES['clear-1']]);
});

test('scene requests cancel stale decodes and loop exactly 32 bars within the MP3 handles', async (t) => {
  const { audio, context, requests, sources } = setup(t);
  const stale = Promise.withResolvers();
  context.decodeAudioData = (path) => path.endsWith('title.mp3') ? stale.promise : Promise.resolve(path);
  audio.setScene('title');
  audio.unlock();
  await setImmediate();
  for (const [scene, bpm] of [['shanjiao', 105], ['chijiao', 126], ['hundun', 144]]) {
    audio.setScene(scene);
    await setImmediate();
    const track = sources.at(-1);
    assert.equal(track.loop, true);
    assert.ok(track.buffer.endsWith('/' + scene + '.mp3'));
    assert.equal(track.startArgs[1], 0.25);
    assert.equal(track.loopStart, 0.25);
    assert.equal(track.loopEnd, 0.25 + 128 * 60 / bpm);
  }
  assert.equal(requests.find(({ url }) => url.pathname.endsWith('title.mp3')).signal.aborted, true);
  stale.resolve('title.mp3');
  await setImmediate();
  assert.equal(sources.length, 3);
});
