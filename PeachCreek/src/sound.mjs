// Original score and county sounds. Prepare audio only when the player uses it.
import { encodeWav } from '@egret/engine/kit';
import { createBrowserAudio } from '@egret/engine/web/audio';

const RATE = 22050;
const TAU = Math.PI * 2;
const SCORES = [
  new URL('../assets/audio/ferry-at-dawn.mp3', import.meta.url),
  new URL('../assets/audio/peach-creek.mp3', import.meta.url)
];
const METAL = [[1, 1], [2.26, 0.26], [3.76, 0.16], [5.31, 0.07]];
const WOOD = [[1, 1], [2.9, 0.28], [5.4, 0.1]];
const STONE = [[1, 1], [2.37, 0.32], [4.12, 0.11]];
const STRING = [[1, 1], [2, 0.34], [3, 0.17], [4, 0.06]];

const ring = (at, hz, seconds, gain, partials = STONE, bend = 0) => ({ at, hz, seconds, gain, partials, bend });
const brush = (at, seconds, gain, colour, sweep = false) => ({ at, seconds, gain, colour, sweep });
const rustle = (at, seconds, gain) => [
  brush(at, seconds, gain, .31, true),
  brush(at + seconds * .18, seconds * .29, gain * .53, .57, true),
  brush(at + seconds * .56, seconds * .38, gain * .37, .64, true)
];
const wood = (at, hz, gain) => ring(at, hz, 0.14, gain, WOOD, 0.035);
const notes = (pitches, spacing, gain) => pitches.map((hz, index) => ring(index * spacing, hz, 0.55, gain, STRING));

const CUES = {
  tap: [brush(0, .038, .15, .36), wood(.002, 328, .19), wood(.018, 466, .055)],
  paper: [
    ...rustle(0, .145, .196), ...rustle(.083, .129, .123),
    ring(.13, 181, .116, .081, WOOD, .14)
  ],
  letter: [
    ...rustle(0, .196, .126), wood(.042, 479, .093),
    ring(.092, 440, .53, .17, STRING), ring(.208, 659.26, .69, .134, STRING)
  ],
  seal: [
    brush(0, .064, .19, .22, true), brush(.047, .12, .34, .41),
    ring(.045, 111, .27, .28, WOOD, .56), wood(.046, 242, .27),
    ring(.051, 475, .19, .086, STONE), ...rustle(.173, .119, .067)
  ],
  harvest: [
    ...rustle(0, .29, .15), ...rustle(.167, .261, .083),
    ...notes([293.66, 369.99, 440, 493.88], .078, .175),
    ring(.36, 587.33, 1.17, .16, STRING), ring(.385, 1174.66, .83, .044)
  ],
  coins: [
    brush(0, 0.1, 0.11, 0.44),
    ring(.005, 1416, .22, .128, METAL), ring(.051, 1760, .28, .097, METAL),
    wood(.094, 589, .118), ring(.114, 1174, .37, .146, METAL),
    ring(.173, 1754, .25, .058, METAL)
  ],
  mallet: [
    brush(.002, .11, .26, .19), wood(0, 182, .36), wood(.005, 396, .13),
    brush(.125, .06, .14, .28), wood(.125, 242, .25),
    brush(.292, .091, .19, .29), wood(.285, 201, .33), ring(.29, 692, .29, .08, METAL)
  ],
  chime: [
    ring(0, 587.33, 0.7, 0.31), ring(0.12, 739.99, 0.73, 0.23),
    ring(0.25, 880, 0.85, 0.18)
  ],
  stone: [
    brush(0, 0.16, 0.13, 0.19), ring(0.035, 293.66, 0.88, 0.34),
    ring(0.16, 440, 0.78, 0.23), ring(0.32, 587.33, 0.84, 0.20)
  ],
  drum: [
    ring(0, 91, 0.4, 0.47, WOOD, 0.16), brush(0, 0.18, 0.3, 0.10),
    ring(0.29, 77, 0.63, 0.5, WOOD, 0.13), brush(0.29, 0.28, 0.25, 0.07)
  ],
  defense: [
    brush(0, 0.16, 0.31, 0.13), wood(0.015, 164, 0.37),
    brush(0.15, 0.13, 0.21, 0.19), ring(0.16, 397, 0.38, 0.26, METAL)
  ],
  deploy: [
    wood(0, 217, 0.27), brush(0.007, 0.10, 0.19, 0.13),
    wood(0.10, 197, 0.33), brush(0.10, 0.093, 0.17, 0.14),
    ring(0.19, 432, 0.49, 0.28, WOOD)
  ],
  win: [...notes([293.66, 369.99, 440, 587.33], 0.135, 0.31), ring(0.4, 293.66, 1.1, 0.16)],
  lose: [...notes([440, 369.99, 293.66], 0.19, 0.28), ring(0.39, 146.83, 0.93, 0.2, WOOD)]
};

// Advance each damped sinusoid by complex rotation. Long string tails cost no per-sample
// transcendental calls. Only short pitch-bent impacts need the curved phase equation.
function resonate(samples, first, length, layer) {
  for (const [ratio, gain] of layer.partials) {
    const angle = TAU * layer.hz * ratio / RATE;
    const decay = Math.exp(-(3.6 + ratio * .8) / length);
    const cs = Math.cos(angle) * decay;
    const sn = Math.sin(angle) * decay;
    let x = layer.gain * gain;
    let y = 0;
    if (layer.bend) {
      const step = Math.exp(-36 / RATE);
      let remaining = layer.bend * RATE / 36;
      let phase = 0;
      for (let i = 0; i < length; i++) {
        const edge = Math.min(1, i / (RATE * .004), (length - i) * 12 / length);
        samples[first + i] += edge * x * Math.sin(angle * (i + phase));
        phase += remaining * (1 - step);
        remaining *= step;
        x *= decay;
      }
    } else {
      for (let i = 0; i < length; i++) {
        const edge = Math.min(1, i / (RATE * .004), (length - i) * 12 / length);
        samples[first + i] += edge * y;
        const next = x * cs - y * sn;
        y = x * sn + y * cs;
        x = next;
      }
    }
  }
}

/** A damped resonance and a filtered contact noise give each interaction a distinct material. */
export function renderCue(name) {
  const layers = CUES[name];
  const samples = new Float32Array(Math.ceil(Math.max(...layers.map((layer) => layer.at + layer.seconds)) * RATE));
  let random = 0x4531aec7;
  for (const layer of layers) {
    const length = Math.floor(layer.seconds * RATE);
    const first = Math.round(layer.at * RATE);
    if (layer.partials) {
      resonate(samples, first, length, layer);
      continue;
    }
    let filtered = 0;
    let low = 0;
    for (let index = 0; index < length; index++) {
      const time = index / RATE;
      const progress = index / length;
      const edge = Math.min(1, time / .004, (1 - progress) * 12);
      random ^= random << 13;
      random ^= random >>> 17;
      random ^= random << 5;
      filtered += (((random >>> 0) / 0x80000000 - 1) - filtered) * layer.colour;
      let value;
      if (layer.sweep) {
        // Cut the low end, then shape a moving fold with two brief catches in the paper.
        low += (filtered - low) * .056;
        const flutter = .74 + .16 * Math.sin(time * 193) + .1 * Math.sin(time * 467);
        value = (filtered - low) * flutter * Math.sin(Math.PI * progress);
      } else value = filtered * Math.exp(-progress * 5);
      samples[first + index] += edge * layer.gain * value;
    }
  }
  return samples;
}

export function createSound(game, { sound = true, music = true } = {}) {
  const decoded = new Map();
  const recordings = new Map();
  const isOpen = () => game.scope.state === 'open';
  let audio;
  let soundOn = sound;
  let musicOn = music;
  let lastTurn = 0;
  let cueGeneration = 0;
  let next = 0;
  let loading = false;

  function prepare() {
    if (!isOpen()) return null;
    if (!audio) {
      try {
        audio = game.scope.use(createBrowserAudio({
          limiter: true, pauseWhenHidden: true, maxVoices: 12,
          buses: [{ name: 'effects', volume: .76 }, { name: 'score', volume: .68 }]
        }));
      } catch {
        // Audio setup is optional on browsers without Web Audio.
        return null;
      }
      if (audio.context.state === 'suspended' && !globalThis.document?.hidden) {
        void audio.context.resume().catch(() => {});
      }
    }
    return audio.mixer;
  }

  async function playNext(mixer) {
    // Keep compressed bytes for a repeat or an offline return. Only one score occupies PCM memory.
    for (let tried = 0; tried < SCORES.length && musicOn && isOpen(); tried++) {
      const url = SCORES[next];
      let track;
      try {
        if (!recordings.has(url)) {
          const response = await fetch(url);
          if (!response.ok) throw new Error('Score unavailable');
          recordings.set(url, await response.arrayBuffer());
        }
        if (!musicOn || !isOpen()) return;
        track = await mixer.decode(recordings.get(url));
      } catch {
        recordings.delete(url);
        next = (next + 1) % SCORES.length;
        continue;
      }
      try {
        if (!musicOn || !isOpen()) {
          track.release();
          return;
        }
        const voice = mixer.playMusic(track, { bus: 'score', volume: .65, loop: false, fade: .64 });
        next = (next + 1) % SCORES.length;
        void voice.ended.then((reason) => {
          track.release();
          if (reason === 'finished' && musicOn && isOpen()) startScore();
        }).catch(() => {});
      } catch {
        track.release();
      }
      return;
    }
  }

  function startScore() {
    if (!musicOn) return;
    const mixer = prepare();
    if (!mixer) return;
    mixer.bus('score').setMuted(false);
    if (mixer.music) mixer.music.resume();
    else if (!loading) {
      loading = true;
      void playNext(mixer).catch(() => {}).finally(() => { loading = false; });
    }
  }

  return {
    play(name) {
      if (!soundOn || globalThis.document?.hidden || !Object.hasOwn(CUES, name)) return;
      const mixer = prepare();
      if (!mixer) return;
      const at = performance.now();
      const generation = cueGeneration;
      if (!decoded.has(name)) {
        const ready = mixer.decode(encodeWav([renderCue(name)], RATE)).catch(() => {
          decoded.delete(name);
          return null;
        });
        decoded.set(name, ready);
      }
      void decoded.get(name).then((clip) => {
        if (!clip || !soundOn || generation !== cueGeneration || globalThis.document?.hidden ||
            !isOpen() || performance.now() - at > 180) return;
        const rate = 1 + [0, -.025, .018][lastTurn++ % 3];
        mixer.play(clip, { bus: 'effects', maxInstances: 2, rate });
      }).catch(() => {});
    },
    setSound(on) {
      soundOn = on;
      if (!on) cueGeneration++;
      const mixer = audio?.mixer;
      if (!isOpen()) return;
      mixer?.bus('effects').setMuted(!on);
      if (!on) mixer?.stopAll({ bus: 'effects' });
    },
    setMusic(on) {
      musicOn = on;
      if (on) startScore();
      else if (isOpen()) {
        audio?.mixer.bus('score').setMuted(true);
        audio?.mixer.music?.pause();
      }
    },
    start: startScore
  };
}
