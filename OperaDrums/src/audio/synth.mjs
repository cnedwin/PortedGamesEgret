// Game-authored opera instruments and arrangements. This module is also used by the score worker.
import { LEAD, timeAt, timelineOf } from '../sim/chart.mjs';
import { seeded } from '../sim/bot.mjs';
import { SONGS } from '../sim/songs.mjs';

export const RATE = 32000;
export const STROKE_SOUND = { 仓: 'cang', 才: 'cai', 台: 'tai', 令: 'ling', 八: 'drum', 大: 'da', 嘟: 'roll' };
const TAU = Math.PI * 2;
const buffer = (seconds) => new Float32Array(Math.ceil(seconds * RATE));
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

export function mix(target, source, at, gain = 1) {
  const start = Math.round(at * RATE);
  const end = Math.min(source.length, target.length - start);
  for (let i = Math.max(0, -start); i < end; i++) target[start + i] += source[i] * gain;
  return target;
}

export function peakOf(samples) {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
  return peak;
}

function level(samples, peak) {
  const most = peakOf(samples);
  if (most > 0) {
    const gain = peak / most;
    for (let i = 0; i < samples.length; i++) samples[i] *= gain;
  }
  return samples;
}

function fadeTail(samples, seconds) {
  const frames = Math.min(samples.length, Math.round(seconds * RATE));
  const start = samples.length - frames;
  for (let i = start; i < samples.length; i++) samples[i] *= (samples.length - 1 - i) / frames;
  samples[samples.length - 1] = 0;
  return samples;
}

/** White noise filtered into the band of a mallet, wooden rim or sheet of brass. */
function bandNoise(length, frequency, q, random) {
  const out = new Float32Array(length);
  const radians = TAU * frequency / RATE;
  const alpha = Math.sin(radians) / (2 * q);
  const feed = alpha / (1 + alpha);
  const previous = 2 * Math.cos(radians) / (1 + alpha);
  const previous2 = (alpha - 1) / (1 + alpha);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < length; i++) {
    const x = random() * 2 - 1;
    const y = feed * (x - x2) + previous * y1 + previous2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    out[i] = y;
  }
  return out;
}

/** Partial ratios use independent damping so the attack can brighten before the body rings out. */
function resonator(seconds, from, to, glide, modes) {
  const out = buffer(seconds);
  for (const [ratio, gain, damping] of modes) {
    let phase = ratio * 0.23;
    let energy = gain;
    let slide = from - to;
    const damp = Math.exp(-damping / RATE);
    const settle = Math.exp(-1 / (RATE * glide));
    // Keep the original clapper transients. Longer modes can stop at a single signed 16-bit step.
    const count = seconds < 0.1 ? out.length : Math.min(out.length, Math.ceil(RATE * Math.log(gain * 32768) / damping));
    for (let i = 0; i < count; i++) {
      phase += TAU * ratio * (to + slide) / RATE;
      out[i] += Math.sin(phase) * energy;
      slide *= settle;
      energy *= damp;
    }
  }
  return out;
}

function texture(target, frequency, q, random, gain, decay) {
  const noise = bandNoise(target.length, frequency, q, random);
  const damping = Math.exp(-decay / RATE);
  for (let i = 0; i < target.length; i++) {
    target[i] += noise[i] * gain;
    gain *= damping;
  }
  return target;
}

function strikeShape(samples, gain, tail = 0.03) {
  for (let i = 0; i < 32; i++) samples[i] *= i / 32;
  return level(fadeTail(samples, tail), gain);
}

/** Danpi gu: the main skin stroke, a stronger centre stroke, and a short roll tap. */
export function drum(gain = 0.697, stroke = 'ba') {
  const deep = stroke === 'da', rim = stroke === 'roll';
  const random = seeded(deep ? 371 : rim ? 382 : 369);
  // Short stick contact, then the shell and skin resonate independently. Only
  // the body falls in pitch. A roll closes before the next rebound.
  const from = deep ? 454 : rim ? 716 : 618, to = deep ? 254 : rim ? 506 : 379;
  const body = resonator(rim ? 0.139 : 0.279, from, to, 0.004, [
    [0.57, deep ? 0.49 : 0.18, 29], [1, 0.89, rim ? 52 : 30], [1.536, 0.64, 46],
    [2.12, 0.41, 58], [2.67, 0.24, 79], [4.05, 0.17, 109]
  ]);
  const shell = resonator(body.length / RATE, 188, 188, 1, [
    [1, deep ? 0.32 : 0.09, 22], [3.42, 0.18, 52], [6.59, 0.29, 104], [12.77, 0.21, 155]
  ]);
  mix(body, shell, 0.0018, rim ? 0.43 : 1);
  texture(body, 1110, 2.6, random, 0.48, 34);
  texture(body, 2160, 1.2, random, 1.19, 64);
  texture(body, rim ? 4900 : 3670, 1.0, random, rim ? 1.15 : 0.89, 106);
  return strikeShape(body, gain);
}

/** A compact, bright small gong; the light touch is damped by the hand. */
export function tai(gain = 0.56, light = false) {
  const body = resonator(light ? 0.37 : 0.82, light ? 1028 : 913, light ? 1060 : 1040, 0.082, [
    [1, 0.93, light ? 14 : 6.5], [1.006, 0.24, 10], [1.24, 0.19, 7], [1.92, 0.32, 9],
    [2.17, 0.22, 13], [2.93, 0.17, 16], [3.53, 0.08, 26], [5.82, 0.035, 40]
  ]);
  texture(body, 2850, 1.5, seeded(light ? 88 : 83), 0.51, 44);
  return strikeShape(body, gain, 0.07);
}
export const ling = () => tai(0.40, true);

/** Cymbals flash and wash away instead of sounding like a steady hiss. */
export function cai(gain = 0.56) {
  const random = seeded(452);
  const body = resonator(0.58, 2140, 1960, 0.027, [
    [1, 0.25, 11], [1.182, 0.2, 12], [1.559, 0.16, 11],
    [2.061, 0.19, 15], [2.707, 0.1, 19], [3.11, 0.07, 30]
  ]);
  texture(body, 2780, 0.83, random, 0.68, 12);
  texture(body, 6360, 0.78, random, 0.88, 19);
  return strikeShape(body, gain, 0.085);
}

/** Large gong and cymbals together. Keep the bronze body louder than the initial splash. */
export function cang(gain = 0.575) {
  // Two neighbouring bronze modes beat against one another as the large plate
  // settles. The cymbals arrive a few milliseconds after the mallet.
  const body = resonator(1.56, 216, 164, 0.115, [
    [1, 0.86, 2.94], [1.018, 0.35, 3.25], [1.29, 0.28, 4.7], [1.534, 0.49, 4.7],
    [2.103, 0.38, 5.6], [2.445, 0.34, 6.4], [3.123, 0.31, 8.6],
    [4.03, 0.22, 10], [5.478, 0.13, 12], [7.21, 0.14, 16], [11.4, 0.11, 30]
  ]);
  const random = seeded(787);
  texture(body, 880, 1.8, random, 0.67, 10);
  texture(body, 2490, 0.88, random, 0.57, 15);
  mix(body, cai(0.9), 0.005);
  return strikeShape(body, gain, 0.15);
}

/** Dry hardwood clapper, with a plain and accented colour on the same beat grid. */
export function ban(strong = true) {
  const frequency = strong ? 1420 : 1660;
  const body = resonator(0.075, frequency, frequency * 0.97, 0.008, [
    [1, 0.63, 126], [1.58, 0.49, 156], [2.19, 0.31, 180], [2.63, 0.19, 210]
  ]);
  texture(body, 3510, 1.3, seeded(strong ? 96 : 91), 0.74, 169);
  return strikeShape(body, strong ? 0.79 : 0.48, 0.02);
}

const makeCycle = (harmonics) => {
  const table = new Float32Array(1024);
  harmonics.forEach((amount, n) => {
    for (let i = 0; i < table.length; i++) table[i] += Math.sin(TAU * (n + 1) * i / table.length + n * 0.16) * amount;
  });
  return level(table, 1);
};
const BODY = makeCycle([1, 0.51, 0.36, 0.17, 0.094, 0.063, 0.048]);
const REED = makeCycle([1, 0.56, 0.57, 0.41, 0.43, 0.35, 0.24, 0.15, 0.097, 0.07, 0.044]);

/** A warm bowed line with selective bow bite and a slower vibrato on held notes. */
export function fiddle(midi, seconds, gain = 0.27, slide = 0.026) {
  const out = buffer(seconds);
  const target = hz(midi);
  const horsehair = bandNoise(out.length, 2590, 1.55, seeded(midi * 17 + Math.round(seconds * 100)));
  let phase = 0, body = 0;
  const contour = Math.min(0.075, seconds * 0.27);
  const speed = 5.33 + (midi % 5) * 0.11;
  const settle = Math.exp(-1 / (RATE * 0.046));
  const soften = Math.exp(-1 / (RATE * 0.053)), quiet = Math.exp(-1 / (RATE * 0.027));
  let portamento = (seconds > 0.43 ? 1.55 : 0.73) * slide, bite = 0.54, noise = 0.169;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    const swell = Math.sin(Math.PI * t / seconds);
    const breath = Math.max(0, Math.min(1, (t - 0.055) * 8));
    const pitch = target * (1 - portamento +
      (0.0089 * Math.sin(TAU * speed * t) + 0.0022 * Math.sin(TAU * 7.2 * t)) * breath);
    phase = (phase + pitch * BODY.length / RATE) % BODY.length;
    const left = phase | 0, right = (left + 1) % BODY.length, fraction = phase - left;
    const warm = BODY[left] + (BODY[right] - BODY[left]) * fraction;
    const bright = REED[left] + (REED[right] - REED[left]) * fraction;
    const edge = 0.18 + bite + 0.24 * swell;
    const bow = warm * (1 - edge) + bright * edge + horsehair[i] * (0.089 + noise);
    portamento *= settle;
    bite *= soften;
    noise *= quiet;
    body += (bow - body) * 0.66;
    const envelope = Math.min(1, t / 0.026, (seconds - t) / contour) * (0.61 + 0.39 * swell);
    const pressure = 1 - breath * 0.085 * Math.sin(TAU * speed * t + 0.8);
    out[i] = body * gain * envelope * pressure;
  }
  return out;
}

/** Open bamboo colour for the answer in Riding Through. */
function flute(midi, seconds) {
  const out = buffer(seconds), frequency = hz(midi);
  const wind = bandNoise(out.length, 1850, 1.9, seeded(17 * midi + 159));
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    const pressure = Math.min(1, t / 0.053, (seconds - t) / 0.064);
    phase += TAU * frequency * (1 - 0.014 * Math.exp(-t / 0.025) + 0.0031 * Math.sin(TAU * 3.8 * t)) / RATE;
    out[i] = pressure * (0.56 * Math.sin(phase) + 0.182 * Math.sin(2 * phase) +
      0.105 * Math.sin(3 * phase) + wind[i] * 0.072);
  }
  return out;
}

function pluck(midi, seconds, mellow) {
  const pitch = hz(midi);
  const body = resonator(seconds, pitch * 1.006, pitch, 0.021, [
    [1, 0.78, 4.7], [2, 0.48, 8.5], [3.007, mellow ? 0.19 : 0.43, 12],
    [4.012, 0.27, 15], [5.018, 0.2, 25], [6.025, 0.12, 28], [7.06, 0.085, 36]
  ]);
  texture(body, mellow ? 1680 : 2370, 1.55, seeded(midi + 25), mellow ? 0.31 : 0.54, 66);
  return strikeShape(body, 0.8, 0.064);
}

/** The D pentatonic covers both registers. Each motif note is [offset, beats, MIDI pitch]. */
export const SCALE = [57, 59, 62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86];
const ARRANGEMENT = {
  qiba: {
    bars: [
      [[0, 1.15, 62], [1.5, 0.43, 66], [2, 1.5, 69]],
      [[0, 0.48, 74], [0.5, 0.43, 71], [1, 0.82, 69], [2, 1.35, 66]],
      [[0, 0.88, 66], [1, 0.44, 69], [1.5, 0.91, 74], [2.5, 1.16, 78]],
      [[0, 0.46, 76], [0.5, 0.48, 74], [1, 0.63, 69], [2, 1.52, 62]]
    ],
    bass: [[0, 50, 0.1], [1.5, 57, 0.055], [2.5, 62, 0.078]],
    line: 0.3, drum: 0.11, taps: [3.5], close: [62, 66, 69, 74]
  },
  tangma: {
    bars: [
      [[0, 0.46, 69], [0.5, 0.43, 74], [1, 0.41, 76], [1.5, 0.72, 74], [2.5, 0.38, 71], [3, 0.72, 69]],
      [[0, 0.44, 71], [0.5, 0.43, 74], [1, 0.65, 76], [2, 0.41, 74], [2.5, 0.45, 71], [3, 0.72, 69]],
      [[0, 0.44, 69], [0.5, 0.44, 74], [1, 0.38, 76], [1.5, 0.81, 78], [2.5, 0.43, 81], [3, 0.8, 78]],
      [[0, 0.41, 76], [0.5, 0.46, 74], [1, 0.75, 71], [2, 0.75, 69], [3, 0.69, 74]]
    ],
    bass: [[0, 50, 0.090], [0.5, 57, 0.045], [1.5, 62, 0.093], [2, 57, 0.067], [2.5, 59, 0.055], [3.5, 57, 0.071]],
    line: 0.3, drum: 0.094, taps: [1.5, 3.5], close: [62, 69, 74, 81], answer: 'flute'
  },
  jijifeng: {
    bars: [
      [[0, 0.38, 74], [0.5, 0.33, 74], [1, 0.43, 78], [1.5, 0.41, 76], [2, 0.7, 74], [3, 0.38, 69], [3.5, 0.37, 74]],
      [[0, 0.39, 78], [0.5, 0.36, 76], [1, 0.40, 74], [1.5, 0.4, 69], [2, 1.25, 74]],
      [[0, 0.36, 74], [0.5, 0.35, 74], [1, 0.43, 78], [1.5, 0.40, 81], [2, 0.66, 78], [3, 0.43, 81], [3.5, 0.37, 83]],
      [[0, 0.40, 81], [0.5, 0.40, 78], [1, 0.43, 76], [1.5, 0.43, 69], [2, 1.24, 74]]
    ],
    bass: [[0, 50, 0.100], [0.5, 62, 0.049], [1, 57, 0.071], [1.5, 62, 0.063],
      [2, 50, 0.086], [2.5, 62, 0.051], [3, 57, 0.069], [3.5, 62, 0.067]],
    line: 0.33, drum: 0.116, taps: [0.75, 1.5, 2.75, 3.5], close: [62, 74, 78, 81]
  },
  encore: {
    bars: [
      [[0, 0.37, 62], [0.5, 0.43, 69], [1, 0.71, 74], [2, 0.46, 76], [2.5, 0.43, 78], [3, 0.75, 81]],
      [[0, 0.46, 81], [0.5, 0.44, 78], [1, 0.50, 76], [2, 1.25, 74]],
      [[0, 0.36, 62], [0.5, 0.42, 69], [1, 0.72, 74], [2, 0.43, 78], [2.5, 0.40, 81], [3, 0.80, 86]],
      [[0, 0.47, 83], [0.5, 0.44, 81], [1, 0.49, 78], [2, 0.69, 74], [3, 0.64, 62]]
    ],
    bass: [[0, 50, 0.113], [0.75, 57, 0.07], [1.5, 62, 0.068], [2, 50, 0.09], [2.75, 57, 0.073], [3.5, 62, 0.075]],
    line: 0.335, drum: 0.122, taps: [1.5, 2.75, 3.5], close: [62, 69, 74, 86]
  }
};

// A soft reedy fifth beneath the tune. A single cached breath per root
// sustains the harmonic motion across plucked notes and the spaces between them.
function sheng(midi, seconds) {
  const out = buffer(seconds);
  const base = TAU * hz(midi) / RATE;
  const attack = RATE * 0.19, release = RATE * 0.25;
  // These reeds hold a fixed pitch. Advance each sinusoid by recurrence
  // instead of evaluating five trigonometric functions per sample.
  for (const [ratio, amplitude] of [[1, 0.56], [2.003, 0.27], [1.499, 0.28], [3.004, 0.16], [4, 0.08]]) {
    const step = base * ratio;
    const twiceCos = 2 * Math.cos(step);
    let previous = -amplitude * Math.sin(step), value = 0;
    for (let i = 0; i < out.length; i++) {
      out[i] += value;
      const next = twiceCos * value - previous;
      previous = value;
      value = next;
    }
  }
  for (let i = 0; i < out.length; i++) out[i] *= Math.min(1, i / attack, (out.length - 1 - i) / release);
  return out;
}

const ENSEMBLE = {
  qiba: { roots: [50, 47, 55, 50], response: 'bow', pedals: 0.094 },
  tangma: { roots: [50, 57, 47, 50], response: 'flute', pedals: 0.072 },
  jijifeng: { roots: [47, 50, 55, 57], response: 'pluck', pedals: 0.087 },
  encore: { roots: [50, 47, 55, 50], response: 'bow', pedals: 0.092 }
};

function ringStage(out, start) {
  // The music sits further back than a player's stroke. Keep the first direct
  // wave intact, then feed a short pair of dark, non-coincident reflections.
  const first = Math.round(RATE * 0.033), second = Math.round(RATE * 0.061);
  let near = 0, far = 0;
  for (let i = start + second; i < out.length; i++) {
    near += 0.48 * (out[i - first] - near);
    far += 0.32 * (out[i - second] - far);
    out[i] += 0.165 * near + 0.127 * far;
  }
}

function leaveSpace(out, song, beats) {
  // Leave the clapper and played strokes a clear first 25 ms even on
  // the densest chart. The count-in and calibration never enter this pass.
  const advance = Math.round(0.052 * RATE), hold = Math.round(0.025 * RATE), release = Math.round(0.082 * RATE);
  for (let beat = LEAD.beats; beat < beats; beat += 0.5) {
    const at = Math.round(timeAt(song, beat) * RATE);
    for (let i = -advance; i < release; i++) {
      out[at + i] *= 1 - 0.46 * Math.min(1, 1 + i / advance, (release - i) / (release - hold));
    }
  }
}

/** The same motif is voiced in both the sung-style bridges and the playable percussion sections. */
export function backingOf(song) {
  const { sections, beats } = timelineOf(song);
  const shape = ARRANGEMENT[song.id] ?? ARRANGEMENT.qiba;
  const ensemble = ENSEMBLE[song.id] ?? ENSEMBLE.qiba;
  const out = buffer(timeAt(song, beats) + 2);
  const strong = ban(), weak = ban(false);
  const deep = drum(0.69, 'da'), tap = drum(0.42, 'roll');
  const cache = new Map();
  const beatSeconds = 60 / song.bpm;
  const tune = [];

  function play(beat, midi, seconds, gain, colour) {
    const length = Math.max(0.07, seconds);
    const key = colour + ':' + midi + ':' + Math.round(length * 1000);
    if (!cache.has(key)) {
      const made = colour === 'bow' ? fiddle(midi, length, 1)
        : colour === 'flute' ? flute(midi, length)
          : colour === 'sheng' ? sheng(midi, length) : pluck(midi, length, colour === 'bass');
      cache.set(key, made);
    }
    mix(out, cache.get(key), timeAt(song, beat), gain);
  }

  const bars = (beats - LEAD.beats) / 4;
  let bridgeBar = 0, previousBridge = false;
  for (const section of sections) {
    const inBridge = section.cell === 'guomen';
    if (inBridge && !previousBridge) bridgeBar = 0;
    for (let bar = 0; bar < section.beats / 4; bar++) {
      const beat = section.beat + bar * 4;
      const phrase = (beat - LEAD.beats) / 4;
      const reprise = Math.max(0, phrase - (bars - 4));
      const phraseBar = inBridge ? bridgeBar % 4 : phrase >= bars - 4 ? reprise : phrase % 4;
      const cycle = phrase % 8;
      const breath = cycle === 3 || cycle === 7;
      const arc = phrase === 0 ? 0.76 : phrase >= bars - 4 ? 1.07 : [0.8, 0.91, 1.0, 0.67, 0.91, 1.03, 1.09, 0.73][cycle];
      const root = ensemble.roots[phraseBar];
      const finalBar = beat + 4 === beats;
      if (!breath || inBridge || finalBar) {
        play(beat, finalBar ? 50 : root, beatSeconds * 4.12, ensemble.pedals * arc, 'sheng');
      }
      for (const [at, bass, gain] of shape.bass) {
        if (breath && at > 2.5) continue;
        const midi = (finalBar ? 50 : root) + bass - 50;
        play(beat + at, midi, Math.min(0.66, beatSeconds * 1.24), gain * arc * (inBridge ? 0.73 : 1), 'bass');
      }

      const bridgeVoice = shape.answer && phraseBar % 2 === 1 ? shape.answer : 'bow';
      let voice = 'pluck';
      if (inBridge) voice = bridgeVoice;
      else if (cycle === 2 || cycle === 6) voice = 'bow';
      else if (cycle === 4 || cycle === 5) voice = ensemble.response;
      const line = shape.line * arc * (inBridge ? 1.08 : voice === 'bow' ? 0.88 : 0.93);
      for (const [at, duration, midi] of shape.bars[phraseBar]) {
        const accent = at === 0 || at === 2 ? 1 : 0.86;
        play(beat + at, midi, duration * beatSeconds, line * accent, voice);
        // Pipa tremolo follows a long lead note. The final stroke is quiet
        // enough to fall away before the next syllable.
        if (duration >= 1.1 && (voice === 'pluck' || inBridge)) {
          for (let j = 1; j <= 3; j++) {
            play(beat + at + j * 0.167, midi, 0.23, line * (0.54 - j * 0.095), 'pluck');
          }
        }
        tune.push({ beat: beat + at, beats: duration, midi, voice, bridge: inBridge });
      }

      // A second voice replies from the lower register, leaving a breath
      // before the next downbeat. Each act has its own instrumental answer.
      const notes = shape.bars[phraseBar];
      if (!finalBar && (cycle % 2 || inBridge)) {
        const pitch = notes.at(-1)[2] - 12;
        if (ensemble.response === 'pluck') {
          play(beat + 2.25, SCALE[SCALE.indexOf(notes.at(-1)[2]) - 2], beatSeconds * 0.8, 0.133 * arc, 'pluck');
          play(beat + 2.75, pitch, beatSeconds * 1.25, 0.149 * arc, 'pluck');
        } else {
          play(beat + 2.25, pitch, beatSeconds * 1.67, 0.157 * arc, ensemble.response);
        }
      }
      if (inBridge) {
        bridgeBar++;
      } else {
        // Played strokes stay in front; these soft off-beat taps only carry the arrangement forward.
        if (phrase > 0) mix(out, deep, timeAt(song, beat), shape.drum * arc);
        if (!breath) {
          for (const at of shape.taps) mix(out, tap, timeAt(song, beat + at), 0.103 * arc);
        }
        if (phraseBar === 2) play(beat + 2, 57, beatSeconds * 1.55, 0.048 * arc, 'bow');
      }
    }
    previousBridge = inBridge;
  }

  const closeAt = timeAt(song, beats);
  mix(out, cang(0.38), closeAt, 0.48);
  shape.close.forEach((midi, index) => {
    mix(out, pluck(midi - 12, 0.54, false), closeAt + index * 0.048, 0.17);
  });
  const finalPitch = shape.close.at(-1);
  mix(out, fiddle(finalPitch, 0.8, 0.19, 0.017), closeAt + 0.07);
  ringStage(out, Math.round(timeAt(song, LEAD.beats) * RATE));
  leaveSpace(out, song, beats);
  for (let beat = 0; beat < beats; beat++) {
    const down = beat % 4 === 0;
    mix(out, down ? strong : weak, timeAt(song, beat), beat < LEAD.beats ? 1 : down ? 0.38 : 0.392);
  }
  const peak = peakOf(out);
  if (peak > 0.91) level(out, 0.91);
  return { samples: out, tune };
}

/** Fixed clapper transients at the exact positions used by the delay measurement. */
export function clicksOf(beats, gap, lead = 0.5) {
  const out = buffer(lead + beats * gap + 0.5);
  const strong = ban(), weak = ban(false);
  for (let i = 0; i < beats; i++) mix(out, i % 4 === 0 ? strong : weak, lead + i * gap);
  return out;
}

const CUE_SECONDS = { clear: 1.15, retry: 0.65, rally: 0.36, 'rally-ready': 0.31, 'rally-end': 0.27, 'rally-break': 0.17 };

export function cueOf(name) {
  const out = buffer(CUE_SECONDS[name] ?? 0.25);
  if (name === 'select') return mix(out, ban(false), 0, 0.36);
  if (name === 'open') {
    mix(out, drum(0.47, 'roll'), 0, 0.49);
    return mix(out, pluck(74, 0.2, false), 0.026, 0.23);
  }
  if (name === 'rally-ready') {
    mix(out, pluck(69, 0.16, true), 0, 0.20);
    return mix(out, pluck(74, 0.18, true), 0.095, 0.22);
  }
  if (name === 'rally-end') {
    mix(out, pluck(74, 0.14, true), 0, 0.20);
    return mix(out, pluck(62, 0.16, true), 0.094, 0.18);
  }
  if (name === 'rally-break') {
    mix(out, drum(0.42, 'roll'), 0, 0.40);
    return mix(out, pluck(57, 0.115, true), 0.047, 0.16);
  }
  if (name === 'rally') {
    // Leave room for both gong attacks, then answer them with two higher notes.
    mix(out, drum(0.37, 'roll'), 0, 0.44);
    mix(out, pluck(81, 0.14, true), 0.082, 0.251);
    return mix(out, pluck(86, 0.17, true), 0.154, 0.237);
  }
  if (name === 'clear') {
    mix(out, pluck(74, 0.42, false), 0, 0.31);
    mix(out, pluck(81, 0.46, false), 0.09, 0.28);
    mix(out, pluck(86, 0.55, false), 0.18, 0.24);
    return mix(out, tai(0.34), 0.18, 0.49);
  }
  mix(out, drum(0.44, 'da'), 0, 0.7);
  return mix(out, pluck(69, 0.42, true), 0.09, 0.19);
}

export function double() {
  // A second hand adds a high, damped bronze shimmer to the large plate.
  const out = tai(0.19, true);
  mix(out, cai(0.29), 0);
  return strikeShape(out, 0.208, 0.12);
}

export function effectsOf() {
  const bronze = cang();
  return {
    drum: drum(),
    da: drum(0.726, 'da'),
    roll: drum(0.49, 'roll'),
    double: double(),
    tai: tai(),
    ling: ling(),
    cai: cai(),
    cang: bronze,
    // Keep the same mallet attack and damp the tail when consecutive gongs are close together.
    cangRapid: fadeTail(bronze.slice(0, Math.round(0.39 * RATE)), 0.28),
    select: cueOf('select'),
    open: cueOf('open'),
    clear: cueOf('clear'),
    retry: cueOf('retry'),
    rally: cueOf('rally'),
    'rally-ready': cueOf('rally-ready'),
    'rally-end': cueOf('rally-end'),
    'rally-break': cueOf('rally-break')
  };
}

/** A short quotation at the act's own tempo. It never starts the score clock. */
function previewOf(song) {
  const beat = 60 / song.bpm, shape = ARRANGEMENT[song.id];
  const answer = ENSEMBLE[song.id].response;
  const out = buffer(Math.min(1.85, beat * 3.6));
  mix(out, pluck(50, 0.65, true), 0, 0.13);
  mix(out, sheng(50, out.length / RATE), 0, 0.085);
  if (answer === 'bow') {
    mix(out, pluck(74, 0.49, false), 0, 0.18);
    mix(out, pluck(69, 0.36, true), beat * 0.75, 0.14);
    mix(out, pluck(66, 0.36, true), beat, 0.13);
  } else if (answer === 'flute') {
    mix(out, pluck(57, 0.45, true), beat * 1.5, 0.15);
    mix(out, pluck(62, 0.45, true), beat * 2, 0.11);
  }
  for (const [at, duration, pitch] of shape.bars[0]) {
    const when = at * beat;
    if (when >= out.length / RATE - 0.12) break;
    const length = Math.min(0.94, (duration + 0.12) * beat);
    if (answer === 'flute') mix(out, flute(pitch, length), when, 0.29);
    else if (answer === 'bow') mix(out, fiddle(pitch, length, 0.246, 0.046), when);
    else mix(out, pluck(pitch, length, false), when, 0.37);
  }
  ringStage(out, 0);
  return fadeTail(out, 0.17);
}

// The drum and gong share a direct attack in the centre. Reflections from the
// two sides of the stage reach the listener at different times. Bake these
// into short effects only so each tap still starts one voice on the engine bus.
function reflection(dry, side) {
  const wet = dry.slice();
  const near = Math.round((side ? 0.014 : 0.018) * RATE);
  const far = Math.round((side ? 0.039 : 0.032) * RATE);
  let wall = 0, ceiling = 0;
  for (let i = near; i < wet.length; i++) {
    wall += 0.49 * (dry[i - near] - wall);
    if (i >= far) ceiling += 0.34 * (dry[i - far] - ceiling);
    const tail = Math.min(1, (wet.length - 1 - i) / (RATE * 0.021));
    wet[i] += (wall * 0.13 + ceiling * 0.076) * tail;
  }
  return wet;
}

export function renderTracks(song) {
  if (song) return { score: [backingOf(song).samples] };
  const tracks = {};
  const drumSide = ['drum', 'da', 'roll'], gongSide = ['tai', 'ling', 'cai', 'double', 'cang', 'cangRapid'];
  for (const [name, dry] of Object.entries(effectsOf())) {
    const left = drumSide.includes(name);
    tracks[name] = left || gongSide.includes(name) ? [reflection(dry, left), reflection(dry, !left)] : [dry];
  }
  for (const act of SONGS) tracks['select-' + act.id] = [previewOf(act)];
  return tracks;
}
