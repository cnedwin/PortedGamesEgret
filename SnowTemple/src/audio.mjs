// The original score and Foley bank are rendered by tools/render-audio.mjs.
import { encodeWav } from '@egret/engine/kit';
import { SCENES, UI, MIN_GAP, forEvent } from './audio-palette.mjs';
const WAVE_HEADER = 44;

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

export function createAudio({ output, readBytes, readJson, now = () => performance.now() / 1000 }) {
  const mixer = output?.mixer;
  const tracks = new Map(), clips = new Map(), banks = new Map(), speechFiles = new Map();
  const voices = new Map(), lastPlayed = new Map();
  const channels = { music: {}, ambience: {} };
  let started = false, disposed = false, enabled = true, paused = false, mood = 'road', request = 0;
  let listenerX = 0, listenerZ = 0;
  const variations = { footstep: 0, spear: 0 };
  let spoken, speechToken = 0, layoutRequest, pendingUi, duckedUntil = 0;
  const running = () => !disposed && mixer?.state === 'running';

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
      entry.ready = readBytes('audio/' + name + '.wav').then(decode, () => null).then((clip) => {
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
      const entry = { bytes: readBytes('dialogue/' + id + '.mp3').catch(() => null), clip: null };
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
    layoutRequest ??= readJson('audio/cues.json').catch(() => null);
    const prepared = Promise.all([readBytes('audio/' + name + '.wav').catch(() => null), layoutRequest])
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
    volume(mixer.bus('music'), paused ? 0.15 : spoken ? 0.14 : quiet ? 0.19 : 0.42, spoken || quiet ? 0.085 : paused ? 0.255 : 0.54);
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
    const variation = variations[event.type];
    const cue = forEvent(event, variation ? 'b' : 'a');
    if (!cue) return;
    const key = event.type === 'hit' ? (event.source === 'rain' ? 'rain-contact' : cue[0]) : event.type;
    const gap = MIN_GAP[key] ?? 0;
    if (gap && at - (lastPlayed.get(key) ?? -Infinity) < gap) return;
    if (gap) lastPlayed.set(key, at);
    if (variation !== undefined) variations[event.type] = 1 - variation;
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
