import { ELEMENTS } from '../core/board.mjs';
import { CUES } from './audio-cues.mjs';

const ASSETS = new URL('../../assets/audio/', import.meta.url);
const BATTLE_BPM = { shanjiao: 105, chijiao: 126, hundun: 144 };
const TRACKS = new Set(['title', ...Object.keys(BATTLE_BPM)]);
const MUTE_KEY = 'fivephases.audio.muted';
const MUSIC_LEVEL = 0.38;
const EFFECT_LEVEL = 0.67;
const MAX_VOICES = 8;
const FADE = 0.44;

// The master compressor smooths sustained bursts. A final soft knee catches
// simultaneous peaks during its attack, leaving small signals unchanged.
function output(context) {
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -9;
  limiter.knee.value = 7;
  limiter.ratio.value = 9;
  limiter.attack.value = 0.004;
  limiter.release.value = 0.095;
  if (!context.createWaveShaper) {
    limiter.connect(context.destination);
    return limiter;
  }
  const ceiling = context.createWaveShaper();
  ceiling.curve = Float32Array.from({ length: 2049 }, (_, index) => {
    const x = index / 1024 - 1;
    if (Math.abs(x) <= 0.7) return x;
    return Math.sign(x) * (0.7 + 0.25 * Math.tanh((Math.abs(x) - 0.7) / 0.25));
  });
  limiter.connect(ceiling).connect(context.destination);
  return limiter;
}

function persistedMute() {
  try {
    return globalThis.localStorage?.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function createAudio() {
  let context = null;
  let master;
  let music;
  let effects;
  let muted = persistedMute();
  let scene = null;
  let playing = null;
  let pendingTrack = null;
  let bank = null;
  let bankLoad = null;
  const voices = new Map();
  let duckUntil = 0;
  let duckLevel = 1;
  const lastCue = new Map();

  const audible = () => context?.state === 'running' && !muted;

  async function decode(filename, signal) {
    const response = await fetch(new URL(filename, ASSETS), { signal });
    if (!response.ok) throw new Error('Could not load game audio: ' + filename);
    const bytes = await response.arrayBuffer();
    if (signal?.aborted) throw signal.reason;
    return context.decodeAudioData(bytes);
  }

  function prepareBank() {
    if (bank || bankLoad) return;
    bankLoad = decode('effects.mp3')
      .then((decoded) => {
        bank = decoded;
      })
      .catch(() => {}) // A failed download leaves the game playable. Retry on a later gesture.
      .finally(() => {
        bankLoad = null;
      });
  }

  function fadeTrack(track) {
    if (!track) return;
    const at = context.currentTime;
    track.level.gain.cancelScheduledValues(at);
    track.level.gain.setTargetAtTime(0, at, FADE / 5);
    track.source.stop(at + FADE);
  }

  function stopLoadingTrack() {
    pendingTrack?.abort.abort();
    pendingTrack = null;
  }

  function syncMusic() {
    if (!audible() || !scene) {
      stopLoadingTrack();
      if (muted && playing) playing.source.stop(context.currentTime + 0.018);
      else fadeTrack(playing);
      playing = null;
      return;
    }
    if (pendingTrack?.name === scene) return;
    stopLoadingTrack();
    if (playing?.name === scene) return;

    const request = { name: scene, abort: new AbortController() };
    pendingTrack = request;
    decode(request.name + '.mp3', request.abort.signal).then((decoded) => {
      // Decode may finish after another scene or mute has won the race.
      if (pendingTrack !== request || !audible() || scene !== request.name) return;
      const source = context.createBufferSource();
      const level = context.createGain();
      source.buffer = decoded;
      source.loop = true;
      // Every battle score has 32 bars, plus 250 ms of wrapped audio
      // at each end to keep MP3 priming and padding away from the splice.
      const bpm = BATTLE_BPM[request.name];
      if (bpm) {
        source.loopStart = 0.25;
        source.loopEnd = source.loopStart + 128 * 60 / bpm;
      }
      source.connect(level).connect(music);
      source.onended = () => {
        source.disconnect();
        level.disconnect();
      };
      const at = context.currentTime;
      level.gain.setValueAtTime(0, at);
      level.gain.linearRampToValueAtTime(1, at + FADE);
      source.start(at, bpm ? source.loopStart : 0);
      fadeTrack(playing);
      playing = { name: request.name, source, level };
    }).catch(() => {}).finally(() => {
      if (pendingTrack === request) pendingTrack = null;
    });
  }

  function activate() {
    if (!audible()) return;
    prepareBank();
    syncMusic();
  }

  /** Call from a user gesture so playback works with mobile autoplay policies. */
  function unlock() {
    if (context?.state === 'running') {
      activate();
      return;
    }
    // On a touch screen, pointerdown precedes activation. pointerup/click can retry.
    if (globalThis.navigator?.userActivation?.isActive === false) return;
    try {
      if (!context) {
        const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!Audio) return;
        const candidate = new Audio();
        try {
          const limiter = output(candidate);
          master = candidate.createGain();
          master.gain.value = muted ? 0 : 0.94;
          master.connect(limiter);
          music = candidate.createGain();
          music.gain.value = MUSIC_LEVEL;
          music.connect(master);
          effects = candidate.createGain();
          effects.gain.value = EFFECT_LEVEL;
          effects.connect(master);
          context = candidate;
        } catch {
          candidate.close?.().catch(() => {});
          return;
        }
      }
      // An earlier resume can still be pending after an interruption. Keep later gestures eligible.
      Promise.resolve(context.resume()).then(activate).catch(() => {});
    } catch {
      // Audio can be disabled by the browser. Game controls remain available.
    }
  }

  function setScene(name) {
    const next = TRACKS.has(name) ? name : null;
    if (next === scene) return;
    scene = next;
    syncMusic();
  }

  function toggleMute() {
    muted = !muted;
    try {
      globalThis.localStorage?.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch {}
    if (context) {
      const at = context.currentTime;
      master.gain.cancelScheduledValues(at);
      master.gain.setValueAtTime(master.gain.value, at);
      master.gain.linearRampToValueAtTime(muted ? 0 : 0.94, at + 0.018);
      if (muted) {
        for (const source of voices.keys()) source.stop(at + 0.018);
        voices.clear();
        lastCue.clear();
        duckUntil = 0;
        music.gain.cancelScheduledValues(at);
        music.gain.setTargetAtTime(MUSIC_LEVEL, at, 0.01);
        syncMusic();
      } else {
        activate();
      }
    }
    return muted;
  }

  function duck(at, level, hold) {
    if (at < duckUntil && level >= duckLevel) return;
    duckLevel = level;
    duckUntil = at + hold;
    music.gain.cancelScheduledValues(at);
    music.gain.setTargetAtTime(MUSIC_LEVEL * level, at, 0.015);
    music.gain.setTargetAtTime(MUSIC_LEVEL, duckUntil, 0.115);
  }

  // Optional detail is first to give way, then ordinary cues, clear attacks
  // and finally major hits. At equal priority, retire the oldest tail.
  function voice(name, at, priority) {
    if (voices.size >= MAX_VOICES) {
      if (!priority) return false;
      let victim;
      let lowest = Infinity;
      for (const [source, rank] of voices) {
        if (rank < lowest) {
          victim = source;
          lowest = rank;
        }
      }
      if (lowest > priority) return false;
      victim.stop();
      voices.delete(victim);
    }
    const [offset, duration] = CUES[name];
    const source = context.createBufferSource();
    source.buffer = bank;
    source.connect(effects);
    source.onended = () => {
      voices.delete(source);
      source.disconnect();
    };
    voices.set(source, priority);
    source.start(at, offset, duration);
    return true;
  }

  function effect(name, { family = name, gap = 0.055, priority = 1, accent } = {}) {
    if (!audible() || !bank) return;
    const at = context.currentTime;
    if (at - (lastCue.get(family) ?? -Infinity) < gap) return;
    if (!voice(name, at, priority)) return;
    lastCue.set(family, at);
    if (accent) voice(accent, at, 0);
    if (priority >= 3) duck(at, 0.48, Math.min(0.46, CUES[name][1] * 0.52));
    else if (priority === 2) duck(at, 0.71, 0.12);
  }

  return {
    unlock,
    setScene,
    toggleMute,
    get ready() {
      return context?.state === 'running';
    },
    get muted() {
      return muted;
    },
    swap: () => effect('swap'),
    refuse: () => effect('refuse'),
    clear(chain = 1, event = {}) {
      if (event.combo) {
        effect('detonate', { priority: 3 });
        return;
      }
      // Accelerated cascades report every third beat. Cycle the final
      // three notes in groups of three so even these calls keep moving.
      const step = Number.isFinite(chain) ? Math.max(1, Math.floor(chain)) : 1;
      const level = step <= 9 ? step : 7 + Math.floor((step - 10) / 3) % 3;
      const cells = event.cleared ?? [];
      const kind = cells.find((cell) => ELEMENTS[cell.kind])?.kind;
      const burst = event.triggered?.length || cells.length >= 6;
      const accent = burst ? 'burst' : event.spawned?.length ? 'spawn' : ELEMENTS[kind];
      effect('clear-' + level, { family: 'clear', gap: 0.081, priority: 2, accent });
    },
    boom: () => effect('boom', { priority: 3 }),
    combo: () => effect('combo', { priority: 3 }),
    cast: (ult = false) => effect(ult ? 'ultimate' : 'cast', { priority: ult ? 3 : 1 }),
    hit: () => effect('hit'),
    heal: () => effect('heal'),
    guard: () => effect('guard'),
    enemyHit: () => effect('enemy-hit', { priority: 3 }),
    draw: () => effect('draw', { priority: 0 }),
    ui: () => effect('ui', { priority: 0 }),
    reward: () => effect('reward'),
    win: () => effect('win', { priority: 3 }),
    lose: () => effect('lose', { priority: 3 }),
  };
}
