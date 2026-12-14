import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBattleMusic } from '../web/battle-music.mjs';
import { createDreamSound } from '../web/dream-sound.mjs';

const flush = () => new Promise(resolve => setImmediate(resolve));

function parameter() {
  const changes = [];
  return { changes,
    cancelScheduledValues() {},
    setValueAtTime(value, time) { changes.push([value, time]); },
    setTargetAtTime(value, time, decay) { changes.push([value, time, decay]); },
    linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {},
  };
}

function session() {
  const events = new Map();
  const page = {
    hidden: false,
    addEventListener(type, action, { signal }) {
      events.set(type, action);
      signal.addEventListener('abort', () => events.delete(type));
    },
    emit(type, event = {}) { events.get(type)?.(event); },
  };
  page.defaultView = page;
  const calls = { created: 0, tones: 0, closed: 0 };
  const node = { connect(target) { return target; }, disconnect() {} };
  const context = {
    state: 'suspended', currentTime: 0, destination: node,
    async resume() { this.state = 'running'; },
    async suspend() { this.state = 'suspended'; },
    async close() { calls.closed++; this.state = 'closed'; },
    createGain: () => ({ ...node, gain: parameter() }),
    createOscillator: () => ({ ...node, frequency: parameter(), start() { calls.tones++; }, stop() {} }),
  };
  const settings = { sound: true };
  const audio = createDreamSound({ page, enabled: () => settings.sound, title: true,
    createContext() { calls.created++; return context; } });
  return { page, settings, audio, calls, context, events };
}

test('the title waits for an enabled trusted gesture and plays one phrase across repeated gestures', async () => {
  const { page, settings, audio, calls, context, events } = session();
  page.emit('pointerup', { isTrusted: false });
  page.emit('keydown', { isTrusted: true, repeat: true });
  settings.sound = false;
  page.emit('pointerup', { isTrusted: true });
  await audio.music.play(19);
  assert.equal(calls.created, 0);
  settings.sound = true;
  page.emit('pointerup', { isTrusted: true });
  await flush();
  const voices = calls.tones;
  assert(voices > 0);
  page.emit('keydown', { isTrusted: true });
  audio.finishTitle();
  assert.equal(await audio.music.unlock(), context);
  assert.equal(calls.created, 1);
  assert.equal(calls.tones, voices);
  page.hidden = true;
  page.emit('visibilitychange');
  assert.equal(context.state, 'suspended');
  page.emit('pagehide', { persisted: true });
  assert.equal(calls.closed, 0);
  page.hidden = false;
  page.emit('pageshow', { persisted: true });
  assert.equal(context.state, 'running');
  assert.equal(calls.tones, voices);
  page.emit('pagehide', { persisted: false });
  audio.dispose();
  assert.equal(calls.closed, 1);
  assert.equal(events.size, 0);
});

test('the background defers new music until return and disposal cancels the deferred unlock', async () => {
  const { page, audio, calls, context } = session();
  audio.finishTitle();
  page.hidden = true;
  const first = audio.music.unlock();
  await flush();
  assert.equal(calls.created, 0);
  page.hidden = false;
  page.emit('visibilitychange');
  assert.equal(await first, context);
  assert.equal(calls.tones, 0);
  page.hidden = true;
  page.emit('visibilitychange');
  const second = audio.music.unlock();
  audio.dispose();
  assert.equal(await second, undefined);
  assert.equal(context.state, 'closed');
});

function score() {
  const context = { state: 'running', currentTime: 0 };
  const loads = new Map(), songs = [];
  const calls = { prepared: 0, stopped: 0, destroyed: 0 };
  const player = {
    context, gain: parameter(), duck: parameter(), samples: new Float32Array(2),
    analyser: { getFloatTimeDomainData(samples) { samples.set([0.1, -0.25]); } },
    synth: { stopAll() { calls.stopped++; } },
    sequencer: {
      loadNewSongList([song]) { this.midiData = song; songs.push(song.fileName); },
      play() { this.paused = false; }, pause() { this.paused = true; },
    },
  };
  const music = createBattleMusic({
    unlock: async () => context,
    async prepare(output, signal) {
      assert.equal(output, context);
      calls.prepared++;
      signal.addEventListener('abort', () => calls.destroyed++);
      return player;
    },
    read(path) {
      const pending = Promise.withResolvers();
      loads.set(path, pending);
      return pending.promise;
    },
  });
  const deliver = id => loads.get(`/audio/midi/${id}.mid`).resolve(new ArrayBuffer(1));
  return { music, player, songs, calls, deliver };
}

test('score handoff allows a fading tail, reuses the sound bank and only starts the latest song', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { music, player, songs, calls, deliver } = score();
  const first = music.play(1);
  await flush(); deliver(1); await first;
  assert.equal(player.sequencer.loopCount, Infinity);
  assert.equal(music.level(), 0.25);
  music.accent('hit');
  music.accent('hit');
  assert.deepEqual(player.duck.changes.slice(-4).map(change => change[0]), [0.69, 1, 0.69, 1]);
  const superseded = music.play(2);
  await flush();
  const battle = music.play(19);
  await flush(); deliver(19);
  assert.equal(music.level(), 0);
  assert.equal(player.gain.changes.at(-1)[0], 0);
  t.mock.timers.tick(70);
  await flush();
  assert.deepEqual(songs, ['1.mid']);
  t.mock.timers.tick(70);
  await battle;
  deliver(2); await superseded;
  assert.deepEqual(songs, ['1.mid', '19.mid']);
  assert.equal(calls.prepared, 1);
  assert.equal(calls.stopped, 1);
  assert.equal(player.duck.changes.at(-1)[0], 1);
  music.close();
  music.close();
  t.mock.timers.tick(1000);
  assert.equal(calls.destroyed, 1);
  assert.equal(calls.stopped, 2);
});

test('a score arriving after close does not restart playback', async () => {
  const { music, songs, calls, deliver } = score();
  const request = music.play(19);
  await flush();
  music.close();
  deliver(19);
  await request;
  await music.play(1);
  assert.equal(calls.destroyed, 1);
  assert.deepEqual(songs, []);
});
