import { createBrowserAudio } from '@egret/engine/web/audio';
import { renderDistrictScore } from './music-score.mjs';
import { retryTransfer } from './transfer.mjs';

const ROOT = new URL('../assets/audio/', import.meta.url);
const VOLUME = 0.84;
const MUSIC_BUS_VOLUME = 0.48;
const AMBIENCE_BUS_VOLUME = 0.28;
const DISTRICTS = { river: 'river', huizhou: 'workshop', temple: 'courtyard' };
const EFFECTS = {
  open: 0.54, ink: 0.66, gate: 0.48, block: 0.46, press: 0.70, paper: 0.42,
  food: 0.62, stamp: 0.68, denied: 0.36, finish: 0.70, 'step-stone': 0.40, 'step-wood': 0.44,
};
const VARIED_CUES = new Set(['block', 'paper', 'press', 'food']);

function openOutput(onError) {
  try {
    return createBrowserAudio({
      onError, volume: VOLUME, maxVoices: 16, maxDecodedBytes: 44 * 1024 * 1024,
      limiter: { threshold: -10, knee: 14, ratio: 4, attack: 0.007, release: 0.18 },
      buses: [
        { name: 'music', volume: MUSIC_BUS_VOLUME },
        { name: 'ambience', volume: AMBIENCE_BUS_VOLUME },
        { name: 'effects', volume: 0.81 },
      ],
    });
  } catch (error) {
    if (error.code !== 'AUDIO_HOST_UNAVAILABLE') throw error;
    return null;
  }
}

function readClip(name) {
  return retryTransfer(async () => {
    const response = await fetch(new URL(`${name}.wav`, ROOT));
    return response.ok ? response.arrayBuffer() : null;
  });
}

export function createSoundscape({
  output,
  read = readClip,
  compose = renderDistrictScore,
  now = () => performance.now() / 1000,
} = {}) {
  const missing = new Set();
  const audio = output === undefined ? openOutput(() => missing.add('output')) : output;
  const mixer = audio?.mixer;
  const clips = new Map();
  const scores = new Map();
  const pending = new Map();
  const played = {};
  const preview = {};
  let started = false;
  let muted = false;
  let focused = false;
  let disposed = false;
  let district = 'river';
  let ambience;
  let musicTrack;
  let stepTime = 0;
  let stepNumber = 0;
  let variationStep = 0;

  function load(name) {
    if (!mixer || clips.has(name)) return;
    clips.set(name, null);
    Promise.resolve().then(() => read(name)).then((bytes) => {
      if (bytes && !disposed) return mixer.decode(bytes);
    }).catch(() => undefined).then((clip) => {
      if (disposed) return;
      if (clip) clips.set(name, clip);
      else missing.add(name);
      refresh();
    });
  }

  function loadScore(area) {
    if (!mixer || !Object.hasOwn(DISTRICTS, area) || scores.has(area)) return;
    scores.set(area, null);
    // Defer synthesis off the synchronous input frame so scene transitions stay smooth.
    setTimeout(() => {
      if (disposed) return;
      Promise.resolve().then(() => compose(area)).then((bytes) => {
        if (bytes && !disposed) return mixer.decode(bytes);
      }).catch(() => undefined).then((clip) => {
        if (disposed) return;
        if (clip) scores.set(area, clip);
        else missing.add(`music:${area}`);
        refresh();
      });
    }, 0);
  }

  function effects() {
    const time = now();
    for (const [name, request] of pending) {
      const clip = clips.get(name);
      if (request.expires < time || missing.has(name)) {
        pending.delete(name);
      } else if (clip) {
        pending.delete(name);
        const voice = mixer.play(clip, {
          bus: 'effects', volume: EFFECTS[name], maxInstances: 2,
          rate: request.rate, pan: request.pan,
        });
        if (voice.state !== 'ended') {
          played[name] = (played[name] ?? 0) + 1;
          preview[name] = time;
        }
      }
    }
  }

  function refresh() {
    if (!started || disposed || mixer?.state !== 'running') return;
    const wanted = DISTRICTS[district];
    const atmosphere = clips.get(wanted);
    if (atmosphere && (ambience?.name !== wanted || ambience.voice.state === 'ended')) {
      const voice = mixer.play(atmosphere, { bus: 'ambience', loop: true, fadeIn: 0.9 });
      if (voice.state !== 'ended') {
        ambience?.voice.stop({ fade: 0.9 });
        ambience = { name: wanted, district, voice };
      }
    }
    const score = scores.get(district);
    if (score && (musicTrack?.district !== district || musicTrack.voice.state === 'ended')) {
      const voice = mixer.playMusic
        ? mixer.playMusic(score, { bus: 'music', loop: true, fadeIn: 1.35 })
        : mixer.play(score, { bus: 'music', loop: true, fadeIn: 1.35 });
      if (voice.state !== 'ended') {
        if (!mixer.playMusic) musicTrack?.voice.stop({ fade: 1.25 });
        musicTrack = { district, voice };
      }
    }
    if (!muted) effects();
  }

  function setDistrict(next) {
    if (!Object.hasOwn(DISTRICTS, next) || disposed) return;
    district = next;
    load(DISTRICTS[district]);
    if (started) loadScore(district);
    refresh();
  }

  function start(next = district) {
    if (!mixer || disposed) return;
    started = true;
    setDistrict(next);
    loadScore(next);
    for (const name of Object.keys(EFFECTS)) load(name);
  }

  function queue(name, rate, pan, lifetime) {
    if (!started || muted || disposed || !Object.hasOwn(EFFECTS, name)) return;
    pending.set(name, { rate, pan, expires: now() + lifetime });
    load(name);
    refresh();
  }

  function stop() {
    if (disposed || !started) return;
    started = false;
    pending.clear();
    stepTime = 0;
    ambience = undefined;
    musicTrack = undefined;
    mixer.stopAll({ bus: 'music', fade: 0.28 });
    mixer.stopAll({ bus: 'ambience', fade: 0.18 });
    mixer.stopAll({ bus: 'effects', fade: 0.07 });
  }

  const unsubscribe = mixer?.subscribe(refresh);
  // Create the Egret mixer before the first gesture so iOS can unlock within that gesture.
  load('open');
  load('river');

  return {
    start, stop, setDistrict,
    setFocus(inPanel) {
      const next = Boolean(inPanel);
      if (disposed || focused === next) return;
      focused = next;
      mixer?.bus('ambience')?.setVolume(focused ? AMBIENCE_BUS_VOLUME * 0.62 : AMBIENCE_BUS_VOLUME, { fade: 0.35 });
      mixer?.bus('music')?.setVolume(focused ? MUSIC_BUS_VOLUME * 0.88 : MUSIC_BUS_VOLUME, { fade: 0.35 });
    },
    setMuted(value) {
      if (disposed || muted === Boolean(value)) return;
      muted = Boolean(value);
      pending.clear();
      mixer?.master.setVolume(muted ? 0 : VOLUME, { fade: 0.12 });
      if (muted) mixer?.stopAll({ bus: 'effects', fade: 0.06 });
      else refresh();
    },
    play(name) {
      let rate = 1;
      if (VARIED_CUES.has(name)) {
        const offsets = [-0.028, 0.018, -0.012, 0.026];
        rate = 1 + offsets[variationStep++ % offsets.length];
      }
      queue(name, rate, 0, name === 'open' ? 0.85 : 0.35);
    },
    update(dt, moving, landing) {
      if (!moving || !started || muted) {
        stepTime = 0;
        return;
      }
      // Reduced motion freezes the walk cycle. Keep its audible cue.
      if (landing === undefined) {
        stepTime -= Math.max(0, Math.min(dt, 0.1));
        if (stepTime > 0) return;
        stepTime = 0.36;
        landing = stepNumber++ % 2 === 0 ? -1 : 1;
      }
      if (!landing) return;
      const left = landing < 0;
      queue(district === 'huizhou' ? 'step-wood' : 'step-stone', left ? 1 : 0.93, left ? -0.12 : 0.12, 0.15);
    },
    snapshot() {
      return {
        started, muted, focused, district, output: mixer?.state ?? 'unavailable',
        ambience: ambience?.voice.state !== 'ended' ? ambience?.district ?? null : null,
        music: musicTrack?.voice.state !== 'ended' ? musicTrack?.district ?? null : null,
        cues: { ...played }, lastCueTime: { ...preview }, missing: [...missing],
      };
    },
    dispose() {
      if (disposed) return;
      stop();
      disposed = true;
      unsubscribe?.();
      clips.clear();
      scores.clear();
      audio?.dispose();
    },
  };
}
