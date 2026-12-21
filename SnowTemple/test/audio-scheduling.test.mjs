import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import '../vendor/node-register.mjs';

const { createSnowWebAudio } = await import('../src/web-audio.mjs');
const wavAssets = new URL('../assets/audio/', import.meta.url);

function setupAudio(t, initialState = 'running') {
  const scheduled = [];
  const requests = [];
  let missing, delay;
  const param = () => ({
    value: 0,
    cancelScheduledValues() {},
    setTargetAtTime() {},
    setValueAtTime() {},
    linearRampToValueAtTime() {}
  });
  const node = () => ({ gain: param(), pan: param(), connect(target) { return target; }, disconnect() {} });
  let clock;
  const document = Object.assign(new EventTarget(), { visibilityState: 'visible' });
  class FakeAudioContext extends EventTarget {
    constructor() {
      super();
      clock = this;
      this.state = initialState;
      this.currentTime = 0;
      this.sampleRate = 22050;
      this.destination = node();
    }
    createBufferSource() {
      return {
        ...node(),
        playbackRate: param(),
        start(time, offset) { if (this.buffer.bytes) scheduled.push({ time, offset, buffer: this.buffer, loop: this.loop }); },
        stop() { this.onended?.(); }
      };
    }
    createBuffer() { return {}; }
    createGain() { return node(); }
    createStereoPanner() { return node(); }
    createChannelSplitter() { return node(); }
    createChannelMerger() { return node(); }
    createDynamicsCompressor() {
      return { ...node(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() };
    }
    decodeAudioData(file) {
      const bytes = Buffer.from(file);
      const sampleRate = bytes.toString('ascii', 0, 4) === 'RIFF' ? bytes.readUInt32LE(24) : 22050;
      const duration = bytes.toString('ascii', 0, 4) === 'RIFF' ? bytes.readUInt32LE(40) / (sampleRate * 2) : 0.6;
      return Promise.resolve({ bytes, duration, numberOfChannels: 1, sampleRate });
    }
    async resume() { this.changeState('running'); }
    async suspend() { this.changeState('suspended'); }
    async close() { this.changeState('closed'); }
    changeState(state) {
      this.state = state;
      this.dispatchEvent(new Event('statechange'));
    }
  }
  t.mock.method(globalThis, 'fetch', async (url) => {
    const name = url.pathname.split('/').at(-1);
    requests.push(name);
    if (name === missing) return { ok: false };
    if (delay?.name === name) await delay.wait;
    const bytes = await readFile(url);
    return {
      ok: true,
      json: () => JSON.parse(bytes.toString()),
      arrayBuffer: () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
    };
  });
  const original = Object.getOwnPropertyDescriptors(globalThis);
  globalThis.window = { AudioContext: FakeAudioContext };
  globalThis.AudioContext = FakeAudioContext;
  globalThis.document = document;
  t.after(() => {
    for (const key of ['window', 'AudioContext', 'document']) {
      if (original[key] === undefined) delete globalThis[key];
      else Object.defineProperty(globalThis, key, original[key]);
    }
  });
  return {
    scheduled, requests, document,
    get clock() { return clock; },
    setMissing(name) { missing = name; },
    setDelay(value) { delay = value; }
  };
}

test('clustered impacts do not drown out a counter or replay the rain finisher', async (t) => {
  const { scheduled } = setupAudio(t);
  const audio = createSnowWebAudio();
  t.after(() => audio.dispose());
  await audio.start();
  scheduled.length = 0;
  let now = 100;
  t.mock.method(performance, 'now', () => now);
  const crowd = (source, heavy = false) => {
    for (let id = 0; id < 5; id++) audio.play({ type: 'hit', source, heavy, id });
  };
  crowd('cut');
  crowd('rain');
  crowd('riposte', true);
  assert.equal(scheduled.length, 3, 'one strike per gesture, even if five foes take damage');
  now += 100;
  crowd('rain');
  assert.equal(scheduled.length, 3);
  now += 80;
  crowd('rain');
  assert.equal(scheduled.length, 4);
  crowd('rain', true);
  audio.play({ type: 'burst' });
  assert.equal(scheduled.length, 5, 'the finisher supplies the impact once');
  now += 150;
  audio.play({ type: 'footstep', surface: 'snow' });
  audio.play({ type: 'spear' });
  now += 130;
  audio.play({ type: 'footstep', surface: 'snow' });
  audio.play({ type: 'spear' });
  assert.equal(scheduled.length, 9);
  assert.notDeepEqual(scheduled[5].buffer.bytes, scheduled[7].buffer.bytes, 'alternate feet independently of spears');
  assert.notDeepEqual(scheduled[6].buffer.bytes, scheduled[8].buffer.bytes);
});

test('project audio plays one loop per bus and skips cues missed during mute or pause', async (t) => {
  const env = setupAudio(t);
  const { scheduled, requests } = env;

  const audio = createSnowWebAudio();
  await audio.setMood('title');
  await audio.start();
  const { clock } = env;
  assert.ok(requests.indexOf('foley-intro.wav') < requests.indexOf('foley.wav'), 'the responsive cue bank precedes combat effects');
  assert.ok(!requests.includes('boss2.wav') && !requests.includes('end.wav'), 'later stages do not load on entry');
  await audio.setMood('boss1');
  assert.equal(scheduled.filter((item) => item.loop).length, 4, 'both music and ambience switch once');

  scheduled.length = 0;
  audio.setOn(false);
  clock.currentTime += 120;
  audio.play({ type: 'parry' });
  audio.update();
  assert.equal(scheduled.length, 0);
  await audio.setOn(true);
  audio.update();
  assert.equal(scheduled.length, 0, 'live loops require no catch-up scheduling');
  audio.play({ type: 'parry' });
  assert.equal(scheduled.length, 1);
  const index = JSON.parse(await readFile(new URL('cues.json', wavAssets), 'utf8'));
  const [bank, first, frames] = index.cues.parry;
  const source = await readFile(new URL(bank + '.wav', wavAssets));
  const cue = scheduled[0].buffer;
  assert.equal(cue.duration, frames / index.sampleRate, 'mixer plays a clip that ends at the exact packed cue boundary');
  assert.equal(scheduled[0].offset, 0, 'the mixer starts at the beginning of the independent cue');
  assert.equal(cue.bytes.subarray(44).compare(source.subarray(44 + first * 2, 44 + (first + frames) * 2)), 0, 'the cue keeps the exact original PCM samples');

  scheduled.length = 0;
  audio.setPaused(true);
  audio.play({ type: 'strike', kind: 'lu', move: { name: 'fire' } });
  assert.equal(scheduled.length, 0);
  audio.setPaused(false);
  audio.playUi('open');
  assert.equal(scheduled.length, 1);
  await audio.setMood('boss2');
  assert.equal(scheduled.filter((item) => item.loop).length, 1, 'the boss music changes without restarting its ambience');

  scheduled.length = 0;
  for (let i = 0; i < 26; i++) audio.play({ type: 'spear', x: 0, z: 0 });
  assert.equal(scheduled.length, 1, 'a simultaneous rain of spears leaves space for the warning cue');
  audio.play({ type: 'windup', kind: 'lu', move: { unblockable: true } });
  assert.equal(scheduled.length, 2);

  scheduled.length = 0;
  env.setMissing('yard.wav');
  await audio.setMood('yard');
  assert.equal(scheduled.filter((item) => item.loop).length, 1, 'ambience can switch while the old music fills in');
  env.setMissing(undefined);
  await audio.setMood('yard');
  assert.equal(scheduled.filter((item) => item.loop).length, 2, 'a failed network request can recover on return');

  const next = Promise.withResolvers();
  env.setDelay({ name: 'road.wav', wait: next.promise });
  const fading = audio.setMood('road');
  await audio.setMood('boss2');
  const starts = scheduled.length;
  next.resolve();
  await fading;
  assert.equal(scheduled.length, starts, 'a late decode cannot replace the current scene');

  scheduled.length = 0;
  const interrupted = Promise.withResolvers();
  env.setDelay({ name: 'lin-opening.mp3', wait: interrupted.promise });
  const firstLine = audio.speak('lin-opening');
  clock.changeState('suspended');
  interrupted.resolve();
  assert.equal(await firstLine, false, 'speech must not queue on a paused browser audio context');
  assert.equal(scheduled.length, 0);
  clock.changeState('running');

  let wall = 0;
  const wallTimer = t.mock.method(performance, 'now', () => wall);
  const late = Promise.withResolvers();
  env.setDelay({ name: 'lu-end.mp3', wait: late.promise });
  const lastLine = audio.speak('lu-end');
  wall = 600;
  late.resolve();
  assert.equal(await lastLine, false, 'a late line is dropped even if the audio clock never advanced');
  assert.equal(scheduled.length, 0);
  wallTimer.mock.restore();

  env.setDelay(null);
  const failDecode = t.mock.method(clock, 'decodeAudioData', async () => { throw Error('broken clip'); });
  assert.equal(await audio.speak('lu-rage'), false, 'a corrupt dialogue file is skipped');
  failDecode.mock.restore();
  assert.equal(await audio.speak('lu-rage'), true, 'a decode failure does not cache a permanently broken clip');
  assert.equal(requests.filter((name) => name === 'lu-rage.mp3').length, 2);
  audio.dispose();
  assert.equal(clock.state, 'closed');
});

test('the engine owns gesture unlock and silences the same output when the page is hidden', async (t) => {
  const env = setupAudio(t, 'suspended');
  const audio = createSnowWebAudio();
  await audio.setMood('title');
  await audio.start();
  const { clock } = env;
  assert.equal(clock.state, 'suspended', 'the game start does not work around a host gesture lock');
  const count = env.scheduled.length;
  audio.playUi('start');
  assert.equal(env.scheduled.length, count);

  env.document.dispatchEvent(new Event('pointerup'));
  await Promise.resolve();
  assert.equal(clock.state, 'running');
  assert.equal(env.scheduled.length, count + 1, 'the pending start cue plays once after the gesture');

  env.document.visibilityState = 'hidden';
  env.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(clock.state, 'suspended');
  audio.play({ type: 'parry' });
  assert.equal(env.scheduled.length, count + 1);
  env.document.visibilityState = 'visible';
  env.document.dispatchEvent(new Event('visibilitychange'));
  await Promise.resolve();
  assert.equal(clock.state, 'running');
  assert.equal(env.scheduled.length, count + 1, 'the game does not catch up suppressed effects');
  audio.dispose();
  audio.dispose();
  assert.equal(clock.state, 'closed');
});
