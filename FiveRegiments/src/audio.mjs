// Sound, all made in code and played through the engine's mixer: blades through the air, steel on steel (a bright
// ring for a deflection), blows into armour and flesh, the kick, the bow, arrows, the blast, war drums under the
// fights and a plucked tune under the pages. Nothing sounds before the first key or click, as browsers ask.
import { encodeWav } from '@egret/engine/kit';
import { createBrowserAudio } from '@egret/engine/web/audio';
import { masterOneShot } from './audio-mastering.mjs';

import { ARRANGEMENTS, RATE, SOUNDS, TRACKS } from './audio-synthesis.mjs';
export { RATE, SOUNDS, court } from './audio-synthesis.mjs';

// The embedded worker only synthesizes PCM. The source entry uses the same
// arrangement in slices, and both paths use the page's Egret encoder.
const scoreSource = typeof __IMPERIAL_SCORE__ === 'string' ? __IMPERIAL_SCORE__ : null;
// Nested timers can add several milliseconds of silence per slice. Prefer a
// real task boundary that lets the host run input and rendering in between.
function nextAudioTask() {
  if (typeof globalThis.scheduler?.yield === 'function') return globalThis.scheduler.yield();
  return new Promise(resolve => {
    if (typeof MessageChannel !== 'function') {
      setTimeout(resolve, 0);
      return;
    }
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      port2.close();
      resolve();
    };
    port2.postMessage(null);
  });
}

// Egret emits 16-bit mono PCM here. Keep the first WAV header and adjust its
// two sizes so long loops can yield between blocks without changing samples.
async function encodeScore(samples, open) {
  const frames = 32768, header = 44;
  const wav = new Uint8Array(header + samples.length * 2);
  for (let start = 0; start < samples.length; start += frames) {
    if (start) await nextAudioTask();
    if (!open()) return null;
    const block = encodeWav([samples.subarray(start, start + frames)], RATE);
    if (start === 0) wav.set(block);
    else wav.set(block.subarray(header), header + start * 2);
  }
  const view = new DataView(wav.buffer);
  view.setUint32(4, wav.length - 8, true);
  view.setUint32(40, wav.length - header, true);
  return wav;
}

export function createScoreRenderer(source) {
  const pending = new Set();
  let disabled = !source || typeof Worker !== 'function', closed = false;
  return {
    render(name) {
      if (closed || disabled) return null;
      return new Promise(resolve => {
        let worker, url, timer;
        const finish = samples => {
          if (!pending.delete(finish)) return;
          clearTimeout(timer);
          worker?.terminate();
          if (url) URL.revokeObjectURL(url);
          if (!samples) disabled = true;
          resolve(samples);
        };
        pending.add(finish);
        try {
          url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
          worker = new Worker(url, { type: 'module', name: 'imperial-score' });
          worker.onmessage = ({ data }) => finish(data instanceof Float32Array && data.length ? data : null);
          worker.onerror = event => { event.preventDefault(); finish(null); };
          worker.onmessageerror = () => finish(null);
          timer = setTimeout(() => finish(null), 8000);
          worker.postMessage(name);
        } catch {
          finish(null);
        }
      }).then(samples => samples && encodeScore(samples, () => !closed));
    },
    dispose() {
      closed = true;
      for (const finish of pending) finish(null);
    }
  };
}

const MUSIC_LEVEL = 0.38;
const TRACK_FADE = 0.42;
const EFFECT_DEADLINE_MS = 120;

export function createSound(scope, { on = true } = {}) {
  const audio = scope.use(
    createBrowserAudio({
      buses: [
        { name: 'effects', volume: 0.9, muted: !on },
        { name: 'music', volume: MUSIC_LEVEL, muted: !on }
      ],
      limiter: true
    })
  );
  const mixer = audio.mixer;
  const score = scope.use(createScoreRenderer(scoreSource));
  const effectsBus = mixer.bus('effects');
  const musicBus = mixer.bus('music');
  const sounds = new Map(), tunes = new Map(), waiting = new Map();
  let paused = false, enabled = on, generation = 0;
  let synthesis = Promise.resolve(), fallback = Promise.resolve(), choice;
  const open = () => mixer.state !== 'closed';

  async function localScore(name) {
    const notes = ARRANGEMENTS[name]();
    while (open()) {
      const until = performance.now() + 4;
      do {
        const step = notes.next();
        if (step.done) return encodeScore(step.value, open);
      } while (performance.now() < until);
      await nextAudioTask();
    }
    return null;
  }

  function prepare(cache, name, make) {
    const previous = cache.get(name);
    if (previous) return previous;
    const entry = { buffer: null, ready: null };
    cache.set(name, entry);
    // Loop rendering and sliced WAV encoding stay off the effects queue.
    // A worker failure falls back to the same synthesis, once per track.
    function local() {
      if (cache === tunes) {
        const task = fallback.then(nextAudioTask).then(() => localScore(name));
        fallback = task.then(() => {}, () => {});
        return task;
      }
      const task = synthesis.then(nextAudioTask).then(() =>
        open() ? encodeWav([masterOneShot(make(), RATE)], RATE) : null);
      synthesis = task.then(() => {}, () => {});
      return task;
    }
    const background = cache === tunes && score.render(name);
    const wav = background ? background.then(bytes => bytes ?? (open() ? local() : null)) : local();
    entry.ready = wav.then(bytes => bytes && open() ? mixer.decode(bytes) : null).then(buffer => {
      entry.buffer = buffer;
      return buffer;
    }).catch(error => {
      cache.delete(name);
      if (open()) console.warn('Unable to prepare game audio', name, error);
      return null;
    });
    return entry;
  }

  // Prepare the opening cue first. The longer closing phrases can render
  // as the round ends, off the active combat path.
  async function warmEffects() {
    const order = ['drum', ...Object.keys(SOUNDS).filter(name => !['drum','victory','defeat'].includes(name))];
    for (const name of order) {
      if (!open()) break;
      await prepare(sounds, name, SOUNDS[name]).ready;
    }
  }
  void warmEffects();

  // Only close, confirmed accents make room in the score. Fade the bus
  // without touching either loop's playhead or the music crossfade.
  let restore;
  function cancelRestore() {
    clearTimeout(restore);
    restore = undefined;
  }
  scope.use({dispose:cancelRestore});
  function trigger(name, buffer, options) {
    mixer.play(buffer,options);
    const cadence = name === 'victory' || name === 'defeat';
    if (!cadence && (options.volume < .67 || !['break','deflect','crit','heavyHit'].includes(name))) return;
    cancelRestore();
    musicBus.setVolume(MUSIC_LEVEL * (cadence ? .28 : .68), {fade:cadence ? .085 : .022});
    restore = setTimeout(() => {
      restore = undefined;
      if (open() && !paused && enabled) musicBus.setVolume(MUSIC_LEVEL, {fade:cadence ? .44 : .21});
    },cadence ? 1580 : 112);
  }

  function clearEffects() {
    if (restore !== undefined) {
      cancelRestore();
      if (open() && !paused) musicBus.setVolume(MUSIC_LEVEL, {fade:.14});
    }
    generation++;
    waiting.clear();
    if (open()) mixer.stopAll({ bus: 'effects', fade: 0.045 });
  }

  return {
    play(name, { volume = 1, rate = 1, pan = 0 } = {}) {
      if (!enabled || paused || !open() || !Object.hasOwn(SOUNDS, name)) return;
      const entry = prepare(sounds, name, SOUNDS[name]);
      const options = { bus: 'effects', volume, rate, pan, maxInstances: 5 };
      if (entry.buffer) {
        trigger(name, entry.buffer, options);
        return;
      }
      if (waiting.has(name)) return;
      const request = generation;
      const requestedAt = performance.now();
      waiting.set(name, request);
      void entry.ready.then(buffer => {
        if (waiting.get(name) !== request) return;
        waiting.delete(name);
        if (buffer && open() && performance.now() - requestedAt <= EFFECT_DEADLINE_MS) trigger(name, buffer, options);
      });
    },
    music(name) {
      if (!open() || name && !Object.hasOwn(TRACKS, name)) return;
      if (choice && choice.name === name) return choice.ready;
      const request = choice = { name, ready: null };
      if (!name) {
        mixer.stopMusic({ fade: TRACK_FADE });
        return;
      }
      request.ready = prepare(tunes, name, TRACKS[name]).ready.then(buffer => {
        if (choice !== request || !open()) return;
        if (buffer) mixer.playMusic(buffer, { loop: true, volume: name === 'drums' ? 0.8 : 1, fade: TRACK_FADE });
        else choice = undefined;
      });
      return request.ready;
    },
    setPaused(value) {
      if (paused === value) return;
      paused = value;
      if (value) clearEffects();
      musicBus.setVolume(MUSIC_LEVEL * (value ? 0.45 : 1), { fade: 0.22 });
    },
    setOn(value) {
      if (enabled === value) return;
      enabled = value;
      if (!value) clearEffects();
      effectsBus.setMuted(!value);
      musicBus.setMuted(!value);
    },
    clearEffects
  };
}
