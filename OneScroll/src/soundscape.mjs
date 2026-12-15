import { createBrowserAudio } from '@egret/engine/web/audio';

const ROOT = new URL('../assets/audio/', import.meta.url);
const VOLUME = 0.84;
const DISTRICTS = { river: 'river', huizhou: 'workshop', temple: 'courtyard' };
const EFFECTS = {
  open: 0.52, ink: 0.65, gate: 0.48, block: 0.46, press: 0.72, paper: 0.43,
  food: 0.62, stamp: 0.65, denied: 0.38, finish: 0.66, 'step-stone': 0.42, 'step-wood': 0.46,
};

function openOutput(onError) {
  try {
    return createBrowserAudio({
      onError, volume: VOLUME, maxVoices: 12, maxDecodedBytes: 28 * 1024 * 1024,
      limiter: { threshold: -11, knee: 14, ratio: 4, attack: 0.007, release: 0.18 },
      buses: [{ name: 'ambience', volume: 0.38 }, { name: 'effects', volume: 0.81 }],
    });
  } catch (error) {
    if (error.code !== 'AUDIO_HOST_UNAVAILABLE') throw error;
    return null;
  }
}

async function readClip(name) {
  const response = await fetch(new URL(`${name}.wav`, ROOT));
  return response.ok ? response.arrayBuffer() : null;
}

export function createSoundscape({ output, read = readClip, now = () => performance.now() / 1000 } = {}) {
  const missing = new Set();
  const audio = output === undefined ? openOutput(() => missing.add('output')) : output;
  const mixer = audio?.mixer;
  const clips = new Map();
  const pending = new Map();
  const played = {};
  const preview = {};
  let started = false;
  let muted = false;
  let disposed = false;
  let district = 'river';
  let ambience;
  let stepTime = 0;
  let stepNumber = 0;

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

  function effects() {
    const time = now();
    for (const [name, request] of pending) {
      const clip = clips.get(name);
      if (request.expires < time || missing.has(name)) {
        pending.delete(name);
      } else if (clip) {
        pending.delete(name);
        const voice = mixer.play(clip, { bus: 'effects', volume: EFFECTS[name], maxInstances: 2,
          rate: request.rate, pan: request.pan });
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
      const voice = mixer.play(atmosphere, { bus: 'ambience', loop: true, fadeIn: 0.83 });
      if (voice.state !== 'ended') {
        ambience?.voice.stop({ fade: 0.83 });
        ambience = { name: wanted, district, voice };
      }
    }
    if (!muted) effects();
  }

  function setDistrict(next) {
    if (!Object.hasOwn(DISTRICTS, next) || disposed) return;
    district = next;
    load(DISTRICTS[district]);
    refresh();
  }

  function start(next = district) {
    if (!mixer || disposed) return;
    started = true;
    setDistrict(next);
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
    mixer.stopAll({ bus: 'ambience', fade: 0.18 });
    mixer.stopAll({ bus: 'effects', fade: 0.07 });
  }

  const unsubscribe = mixer?.subscribe(refresh);
  // Create the Egret mixer before the first gesture so iOS can unlock within that gesture.
  load('open');
  load('river');

  return {
    start, stop, setDistrict,
    setMuted(value) {
      if (disposed || muted === Boolean(value)) return;
      muted = Boolean(value);
      pending.clear();
      mixer?.master.setVolume(muted ? 0 : VOLUME, { fade: 0.12 });
      if (muted) mixer?.stopAll({ bus: 'effects', fade: 0.06 });
      else refresh();
    },
    play(name) { queue(name, 1, 0, name === 'open' ? 0.8 : 0.35); },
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
        started, muted, district, output: mixer?.state ?? 'unavailable',
        ambience: ambience?.voice.state !== 'ended' ? ambience?.district ?? null : null,
        cues: { ...played }, lastCueTime: { ...preview }, missing: [...missing],
      };
    },
    dispose() {
      if (disposed) return;
      stop();
      disposed = true;
      unsubscribe?.();
      clips.clear();
      audio?.dispose();
    },
  };
}
