// The original score and Foley bank are rendered by tools/render-audio.mjs.
import { encodeWav } from '@egret/engine/kit';
import { createBrowserAudio } from '@egret/engine/web/audio';

const FILES = new URL('../assets/audio/', import.meta.url);
const DIALOGUE_TAKE = '20261117';
const SCENES = {
  title: ['title', 'wind'],
  road: ['road', 'wind'],
  yard: ['yard', 'embers'],
  gate: ['road', 'temple'],
  boss1: ['boss1', 'temple'],
  boss2: ['boss2', 'temple'],
  end: ['end', 'temple']
};
const DEEDS = {
  swing: ['weapon-ready', 0.22],
  guardUp: ['weapon-ready', 0.25],
  deflect: ['deflect', 0.43, 2],
  block: ['block', 0.64, 2],
  parry: ['parry', 0.76, 3],
  guardBreak: ['guard-break', 0.70, 3],
  shieldBreak: ['shield-break', 0.62, 2],
  postureBreak: ['posture-break', 0.75, 3],
  interrupt: ['interrupt', 0.42, 2],
  dodge: ['dodge', 0.42],
  slip: ['slip', 0.58, 2],
  glideStart: ['glide', 0.50],
  fall: ['fall', 0.63, 3],
  bodyLand: ['body-land', 0.67, 3],
  riposte: ['riposte', 0.49, 2],
  riposteHit: ['riposte-thrust', 0.43, 2],
  starsStart: ['stars-ready', 0.44],
  stars: ['stars', 0.52, 2],
  starHit: ['star-hit', 0.36],
  cutArrow: ['cut-arrow', 0.51, 2],
  rain: ['rain', 0.55, 2],
  burst: ['burst', 0.63, 2],
  death: ['death', 0.34],
  drinkStart: ['drink-start', 0.35],
  drink: ['drink', 0.42],
  rest: ['rest', 0.56],
  revive: ['revive', 0.57, 2],
  party: ['party', 0.53, 2],
  alert: ['alert', 0.27],
  rise: ['rise', 0.41]
};
const SWINGS = ['swing-short', 'swing-wide', 'swing-heavy'];
const MIN_GAP = { alert: 0.18, dropLand: 0.075, pickup: 0.09, spear: 0.095, footstep: 0.095, starHit: 0.045 };
const UI = { start: 0.58, open: 0.41, close: 0.40, select: 0.36, confirm: 0.58, back: 0.40 };

function forEvent(event, alternate) {
  switch (event.type) {
    case 'slash': return [SWINGS[event.cut] ?? SWINGS[0], event.hit ? 0.29 : 0.47];
    case 'hit':
      if (event.source === 'riposte') return ['hit-riposte', 0.74, 3];
      return event.heavy ? ['hit-heavy', 0.65, 2] : ['hit-light', 0.47, 2];
    case 'hurt': return event.heavy ? ['hurt-heavy', 0.72, 3] : ['hurt-light', 0.60, 2];
    case 'windup':
      if (event.move?.unblockable) return ['warn-danger', 0.64, 3];
      return event.kind === 'bow' ? ['warn-arrow', 0.36] : ['warn-guard', 0.32];
    case 'strike':
      if (event.move?.name === 'fire') return ['strike-fire', 0.60, 2];
      if (event.move?.shape === 'disc') return ['strike-earth', 0.65, 2];
      if (event.kind === 'bow') return ['strike-arrow', 0.44];
      if (event.kind === 'shield') return ['strike-shield', 0.51];
      return ['strike-blade', event.kind === 'lu' ? 0.59 : 0.45];
    case 'dropLand':
    case 'pickup': {
      const kind = event.kind === 'page' ? 'paper' : ['coin', 'silver'].includes(event.kind) ? 'metal' : 'bottle';
      return event.type === 'pickup' ? ['pick-' + kind, 0.42] : ['drop-' + kind, 0.26];
    }
    case 'spear': return ['spear-' + alternate, 0.31];
    case 'footstep': return ['step-' + (event.surface === 'stone' ? 'stone' : 'snow') + '-' + alternate, 0.26];
    case 'cine': return event.id === 'rage' ? ['rage', 0.76, 3] : null;
    case 'stage': return event.stage === 'gate' ? ['gate', 0.64, 2] : null;
    default: return DEEDS[event.type];
  }
}

const WAVE_HEADER = 44;

async function fetchBytes(url) {
  const response = await fetch(url);
  return response.ok ? response.arrayBuffer() : null;
}

/** The Foley renderer packs mono PCM16 WAVs. Copy the requested cue verbatim for the mixer's whole-clip playback. */
function cueWave(bank, rate, first, frames) {
  if (!Number.isSafeInteger(first) || !Number.isSafeInteger(frames) || first < 0 || frames <= 0) return null;
  const wav = new DataView(bank);
  const offset = WAVE_HEADER + first * 2, length = frames * 2;
  if (bank.byteLength < WAVE_HEADER || offset + length > bank.byteLength ||
      wav.getUint32(0) !== 0x52494646 || wav.getUint32(8) !== 0x57415645 || wav.getUint32(36) !== 0x64617461 ||
      wav.getUint32(16, true) !== 16 || wav.getUint16(20, true) !== 1 || wav.getUint16(22, true) !== 1 ||
      wav.getUint32(24, true) !== rate || wav.getUint16(34, true) !== 16 ||
      wav.getUint32(40, true) !== bank.byteLength - WAVE_HEADER) return null;
  const samples = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    const sample = wav.getInt16(offset + i * 2, true);
    // Invert the encoder's signed PCM scaling so the output preserves every sample.
    samples[i] = sample / (sample < 0 ? 32768 : 32767);
  }
  return encodeWav([samples], rate);
}

function openMixer() {
  try {
    return createBrowserAudio({
      volume: 0.87,
      limiter: { threshold: -12, knee: 18, ratio: 4.2, attack: 0.008, release: 0.22 },
      buses: [
        { name: 'music', volume: 0.42 },
        { name: 'ambience', volume: 0.22 },
        { name: 'effects', volume: 0.83 },
        { name: 'menu', volume: 0.64 },
        { name: 'dialogue', volume: 0.96 }
      ]
    });
  } catch (error) {
    if (error.code !== 'AUDIO_HOST_UNAVAILABLE') throw error;
    return null;
  }
}

export function createAudio() {
  // Install the engine's gesture handler before the title's first press. A locked mixer can queue loops,
  // and ordinary cues wait until its native browser adapter reports an unlocked output.
  const output = openMixer(), mixer = output?.mixer;
  const tracks = new Map(), clips = new Map(), banks = new Map(), speechFiles = new Map();
  const voices = new Map(), lastPlayed = new Map();
  const channels = { music: {}, ambience: {} };
  const now = () => performance.now() / 1000;
  let started = false, disposed = false, enabled = true, paused = false, mood = 'road', request = 0;
  let listenerX = 0, listenerZ = 0, offset = 0;
  let spoken, speechToken = 0, layoutRequest, pendingUi, duckedUntil = 0;
  const running = () => !disposed && mixer?.state === 'running';

  function file(name) {
    return new URL(name, FILES);
  }

  async function decode(bytes) {
    if (!bytes || disposed) return null;
    try {
      return await mixer.decode(bytes);
    } catch {
      // File failure does not disable the other cues or the game.
      return null;
    }
  }

  function track(name) {
    if (!tracks.has(name)) {
      const entry = { clip: null, users: 0 };
      entry.ready = fetchBytes(file(name + '.wav')).then(decode, () => null).then((clip) => {
        entry.clip = clip;
        if (!clip && tracks.get(name) === entry) tracks.delete(name);
        return clip ? entry : null;
      });
      tracks.set(name, entry);
    }
    return tracks.get(name).ready;
  }

  function releaseUnusedTracks() {
    if (disposed) return;
    const wanted = SCENES[mood];
    for (const [name, entry] of tracks) {
      if (wanted.includes(name) || entry.users || !entry.clip) continue;
      entry.clip.release();
      tracks.delete(name);
    }
  }

  function prepareDialogue(...ids) {
    if (!mixer || !enabled || disposed) return;
    for (const id of ids) {
      if (speechFiles.has(id)) continue;
      const url = new URL('../assets/dialogue/' + id + '.mp3', import.meta.url);
      url.searchParams.set('take', DIALOGUE_TAKE);
      const entry = { bytes: fetchBytes(url).catch(() => null), clip: null };
      speechFiles.set(id, entry);
      entry.bytes.then((bytes) => {
        if (!bytes && speechFiles.get(id) === entry) speechFiles.delete(id);
      });
    }
  }

  function stopDialogue() {
    speechToken++;
    if (!spoken) return;
    const previous = spoken;
    spoken = null;
    previous.stop();
    mix();
  }

  async function speak(id) {
    if (!started || !enabled || paused || !running()) return false;
    stopDialogue();
    const token = speechToken, scheduled = now();
    prepareDialogue(id);
    const entry = speechFiles.get(id);
    entry.clip ??= entry.bytes.then(decode).then((clip) => {
      if (!clip && speechFiles.get(id) === entry) speechFiles.delete(id);
      return clip;
    });
    const clip = await entry.clip;
    // Loading late must not play over the next line, even when the output clock stood still.
    if (!clip || token !== speechToken || !enabled || paused || !running() || now() - scheduled > 0.55) return false;
    const voice = mixer.play(clip, { bus: 'dialogue' });
    if (voice.state === 'ended') return false;
    spoken = voice;
    mix();
    voice.ended.then(() => {
      if (spoken === voice) {
        spoken = null;
        mix();
      }
    });
    return true;
  }

  function prepareFoley(name) {
    if (banks.has(name)) return banks.get(name);
    layoutRequest ??= fetch(file('cues.json'))
      .then((response) => response.ok ? response.json() : null)
      .catch(() => null);
    const prepared = Promise.all([fetchBytes(file(name + '.wav')).catch(() => null), layoutRequest])
      .then(async ([bank, index]) => {
        if (!bank || !index?.sampleRate || !index?.cues) {
          if (!index) layoutRequest = null;
          return false;
        }
        const entries = Object.entries(index.cues).filter(([, cue]) => Array.isArray(cue) && cue[0] === name);
        const results = await Promise.all(entries
          .map(async ([cue, [, first, frames]]) => {
            if (clips.has(cue)) return true;
            const clip = await decode(cueWave(bank, index.sampleRate, first, frames));
            if (!clip || disposed) return false;
            clips.set(cue, clip);
            return true;
          }));
        return results.length > 0 && results.every(Boolean);
      }).then((allLoaded) => {
        if (!allLoaded) banks.delete(name);
        if (name === 'foley-intro') flushPendingUi();
      });
    banks.set(name, prepared);
    return prepared;
  }

  function mix(at = now()) {
    if (!mixer || disposed) return;
    const volume = (bus, target, fade) => {
      if (bus.volume !== target) bus.setVolume(target, { fade });
    };
    const quiet = at < duckedUntil;
    volume(mixer.master, enabled ? 0.87 : 0, 0.135);
    volume(mixer.bus('ambience'), paused ? 0.065 : spoken ? 0.12 : 0.22, 0.48);
    volume(mixer.bus('effects'), paused ? 0.18 : spoken ? 0.53 : 0.83, 0.255);
    volume(mixer.bus('music'), paused ? 0.15 : spoken ? 0.14 : quiet ? 0.19 : 0.42, quiet || spoken || paused ? 0.255 : 0.54);
  }

  function crossfade(bus, entry, name, fade) {
    const channel = channels[bus];
    if (!entry || channel.name === name) return;
    const loop = name !== 'end';
    const next = bus === 'music'
      ? mixer.playMusic(entry.clip, { bus, loop, fade })
      : mixer.play(entry.clip, { bus, loop, fadeIn: fade, whileSilent: 'start' });
    if (next.state === 'ended') return;
    if (bus === 'ambience') channel.voice?.stop({ fade });
    Object.assign(channel, { voice: next, name });
    entry.users++;
    next.ended.then(() => {
      entry.users--;
      releaseUnusedTracks();
    });
  }

  async function playScene() {
    if (!mixer || !started || !enabled || disposed) return;
    const token = ++request;
    const battle = mood !== 'title' ? prepareFoley('foley') : null;
    const [piece, weather] = SCENES[mood];
    const [score, atmosphere] = await Promise.all([track(piece), track(weather)]);
    if (request === token && enabled && !disposed) {
      crossfade('music', score, piece, 0.62);
      crossfade('ambience', atmosphere, weather, 0.88);
      // The title and quick UI bank take priority over the combat bank.
      if (!battle) prepareFoley('foley');
    }
    releaseUnusedTracks();
    return battle;
  }

  function start() {
    if (!mixer || disposed) return Promise.resolve();
    started = true;
    return enabled ? Promise.all([prepareFoley('foley-intro'), playScene()]) : Promise.resolve();
  }

  function setMood(next) {
    mood = next === 'boss' ? 'boss1' : next;
    if (!Object.hasOwn(SCENES, mood)) mood = 'road';
    return playScene();
  }

  function setOn(value) {
    if (enabled === value) return;
    enabled = value;
    mix();
    if (!enabled) {
      stopDialogue();
      pendingUi = null;
      return;
    }
    if (started) return start();
  }

  function setPaused(value) {
    if (paused === value) return;
    paused = value;
    if (paused) stopDialogue();
    mix();
  }

  function oneShot(name, amount, priority, event, bus) {
    const clip = clips.get(name);
    if (!clip || !enabled || !running()) return;
    for (const [voice] of voices) if (voice.state === 'ended') voices.delete(voice);
    if (voices.size >= 12) {
      let replace, lowest = priority;
      for (const [voice, tier] of voices) {
        if (tier < lowest) {
          replace = voice;
          lowest = tier;
        }
      }
      if (!replace) return;
      replace.stop({ fade: 0.025 });
      voices.delete(replace);
    }
    const positioned = Number.isFinite(event?.x) && Number.isFinite(event?.z);
    const dx = positioned ? event.x - listenerX : 0;
    const dz = positioned ? event.z - listenerZ : 0;
    const distance = Math.hypot(dx, dz);
    const attenuation = Math.max(priority >= 3 ? 0.61 : 0.25, 1 / Math.sqrt(1 + (distance / 7) ** 2));
    const pan = Math.max(-0.64, Math.min(0.64, dx / 18));
    const voice = mixer.play(clip, { bus, volume: amount * attenuation, pan });
    if (voice.state === 'ended') return;
    voices.set(voice, priority);
    voice.ended.then(() => voices.delete(voice));
    if (priority === 3) {
      const at = now();
      duckedUntil = Math.max(duckedUntil, at + (name === 'warn-danger' ? 0.48 : 0.33));
      mix(at);
    }
  }

  function play(event) {
    if (!enabled || paused || !running()) return;
    const at = now();
    const gap = MIN_GAP[event.type] ?? 0;
    if (at - (lastPlayed.get(event.type) ?? -Infinity) < gap) return;
    const cue = forEvent(event, offset++ % 2 ? 'a' : 'b');
    if (!cue) return;
    if (gap) lastPlayed.set(event.type, at);
    oneShot(cue[0], cue[1], cue[2] ?? 1, event, 'effects');
  }

  function flushPendingUi() {
    if (!pendingUi) return;
    const { action, at } = pendingUi;
    if (!enabled || now() - at >= 0.75 || mixer.state === 'suspended') pendingUi = null;
    else if (running() && clips.has('ui-' + action)) {
      pendingUi = null;
      oneShot('ui-' + action, UI[action], 4, null, 'menu');
    }
  }

  function playUi(action) {
    const amount = UI[action];
    if (!amount || !started || !enabled || disposed || mixer.state === 'suspended') return;
    if (running() && clips.has('ui-' + action)) oneShot('ui-' + action, amount, 4, null, 'menu');
    else pendingUi = { action, at: now() };
  }

  const unsubscribe = mixer?.subscribe(flushPendingUi);

  return {
    start, setMood, setOn, setPaused, play, playUi, speak, stopDialogue, prepareDialogue,
    update() {
      const at = now();
      if (duckedUntil && at >= duckedUntil) {
        duckedUntil = 0;
        mix(at);
      }
    },
    gong: () => oneShot('gong', 0.53, 2, null, 'effects'),
    setListener(x, z) {
      listenerX = x;
      listenerZ = z;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      unsubscribe?.();
      request++;
      speechToken++;
      spoken = pendingUi = null;
      for (const channel of Object.values(channels)) channel.voice = null;
      for (const entries of [tracks, clips, banks, speechFiles, voices]) entries.clear();
      output?.dispose();
    }
  };
}
