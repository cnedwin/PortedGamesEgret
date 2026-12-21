// Original score and Foley for SnowTemple. Run with Node; no samples, packages or encoder required.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const RATE = 22050;
const TAU = Math.PI * 2;
const output = new URL('../assets/audio/', import.meta.url);
let seed = 0x871a;
const random = () => {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return (seed / 0x100000000) * 2 - 1;
};
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const envelope = (t, length, attack, release) => Math.max(0, Math.min(1, t / attack, (length - t) / release));

function paint(track, start, duration, sample) {
  let index = Math.round(start * RATE);
  const frames = Math.ceil(duration * RATE);
  for (let i = 0; i < frames; i++, index++) {
    if (index >= track.length) index = 0;
    track[index] += sample(i / RATE, i);
  }
}

// Absorbing delay-line string with a brief upright-bridge knock and body resonances.
function pluck(track, at, midi, gain, duration = 1.8, muted = false) {
  const f = hz(midi);
  const delay = new Float32Array(Math.round(RATE / f));
  let last = 0;
  for (let i = 0; i < delay.length; i++) {
    last = last * 0.44 + random() * 0.56;
    delay[i] = last;
  }
  paint(track, at, duration, (t, i) => {
    const point = i % delay.length;
    const pick = delay[point];
    delay[point] = (pick * 0.51 + delay[(point + 1) % delay.length] * 0.49) * (muted ? 0.975 : 0.996);
    const body = Math.sin(TAU * f * t) * Math.exp(-t * 3.6) * 0.26 + Math.sin(TAU * 183 * t) * Math.exp(-t * 45) * 0.18;
    return (pick * 0.78 + body) * envelope(t, duration, 0.006, 0.12) * gain;
  });
}

// The breath line bends into pitch before its characteristic light vibrato.
function flute(track, at, midi, duration, gain) {
  const f = hz(midi);
  let phase = 0, breath = 0;
  paint(track, at, duration, (t) => {
    phase += (TAU * f / RATE) * (1 - 0.037 * Math.exp(-t * 24) + Math.sin(TAU * 5.1 * t) * 0.0045 * Math.min(1, t * 4));
    breath = breath * 0.81 + random() * 0.19;
    const reeds = Math.sin(phase) * 0.72 + Math.sin(phase * 2 + 0.08) * 0.23 + Math.sin(phase * 3) * 0.09;
    return (reeds + breath * (0.32 + Math.exp(-t * 16) * 0.36)) * envelope(t, duration, 0.12, 0.19) * gain;
  });
}

function bow(track, at, midi, duration, gain) {
  const f = hz(midi);
  paint(track, at, duration, (t) => {
    const phase = TAU * f * t + Math.sin(TAU * 4.6 * t) * 0.07;
    const body = Math.sin(phase) + Math.sin(phase * 2) * 0.44 + Math.sin(phase * 3) * 0.18 + Math.sin(phase * 6) * 0.045;
    return body * envelope(t, duration, 0.21, 0.24) * gain * (0.84 + Math.sin(TAU * 2.6 * t) * 0.12);
  });
}

function ring(track, at, f, duration, gain, partials = [1, 1.51, 2.76, 4.1, 6.8]) {
  paint(track, at, duration, (t) => {
    let body = 0;
    for (let i = 0; i < partials.length; i++) {
      body += Math.sin(TAU * f * partials[i] * t + i * 0.13) * Math.exp(-t * (2 + i * 4.3) / duration) / (1 + i * 0.72);
    }
    return body * envelope(t, duration, 0.004, duration * 0.16) * gain;
  });
}

function drum(track, at, f, gain, duration = 0.45) {
  let phase = 0, skin = 0;
  paint(track, at, duration, (t) => {
    phase += (TAU * f / RATE) * (1 + 1.75 * Math.exp(-t * 48));
    skin = skin * 0.59 + random() * 0.41;
    const body = (Math.sin(phase) + Math.sin(phase * 1.61) * 0.30) * Math.exp(-t * 11 / (duration + 0.45));
    return (body + skin * Math.exp(-t * 58) * 1.7) * envelope(t, duration, 0.003, 0.06) * gain;
  });
}

function noise(track, at, duration, gain, colour, contour = (u) => Math.sin(Math.PI * u) ** 1.5) {
  let slow = 0, fast = 0;
  paint(track, at, duration, (t) => {
    const grain = random();
    slow += (grain - slow) * colour;
    fast += (grain - fast) * Math.min(1, colour * 5.7);
    return (fast - slow) * contour(t / duration) * gain;
  });
}

function room(track, loop, amount) {
  const dry = new Float32Array(track);
  for (const [offset, level] of [[0.027, 0.40], [0.042, 0.31], [0.071, 0.26], [0.107, 0.19], [0.163, 0.14], [0.221, 0.09], [0.302, 0.064]]) {
    const distance = Math.round(RATE * offset);
    let reflection = 0;
    for (let i = 0; i < track.length; i++) {
      const index = i - distance;
      const source = index >= 0 ? dry[index] : loop ? dry[track.length + index] : 0;
      reflection += (source - reflection) * 0.33;
      track[i] += reflection * level * amount;
    }
  }
}

function wav(samples, peak) {
  let highest = 0;
  for (const value of samples) highest = Math.max(highest, Math.abs(value));
  const scale = 32767 * peak / Math.max(highest, 0.001);
  const file = Buffer.alloc(44 + samples.length * 2);
  file.write('RIFF');
  file.writeUInt32LE(file.length - 8, 4);
  file.write('WAVEfmt ', 8);
  file.writeUInt32LE(16, 16);
  file.writeUInt16LE(1, 20);
  file.writeUInt16LE(1, 22);
  file.writeUInt32LE(RATE, 24);
  file.writeUInt32LE(RATE * 2, 28);
  file.writeUInt16LE(2, 32);
  file.writeUInt16LE(16, 34);
  file.write('data', 36);
  file.writeUInt32LE(file.length - 44, 40);
  for (let i = 0; i < samples.length; i++) file.writeInt16LE(Math.round(samples[i] * scale), 44 + i * 2);
  return file;
}

// The D-yu theme begins D, F, A, G. Each scene arranges it differently over D, C, B-flat and F.
const score = {
  title: {
    bpm: 67, bars: 6, space: 0.69,
    lead: [[0, 62, 0.85], [1, 65, 0.9], [2, 69, 1.35], [3.5, 67, 1.4], [6, 60, 0.8], [7, 62, 2.4], [11, 69, 0.8], [12, 72, 1.9], [14, 69, 0.75], [15, 67, 1.5], [19, 65, 1.3], [21, 62, 2.4]],
    roots: [50, 48, 46, 53, 48, 50],
    pattern: [0, 1.75, 3.25]
  },
  road: {
    bpm: 70, bars: 8, space: 0.64,
    lead: [[1, 62, 1.0], [2, 65, 1.4], [4, 69, 1.5], [6, 67, 2.2], [10, 65, 0.8], [11, 67, 0.8], [12, 69, 2], [15, 65, 1], [18, 60, 1.4], [20, 62, 2.1], [25, 67, 1.1], [26.5, 65, 1], [28, 62, 3]],
    roots: [50, 48, 53, 48, 46, 50, 48, 50],
    pattern: []
  },
  yard: {
    bpm: 94, bars: 8, space: 0.42,
    lead: [[0, 62, 0.5], [0.75, 65, 0.45], [1.5, 69, 0.9], [3, 67, 0.8], [8, 67, 0.65], [9, 65, 0.6], [10, 62, 1.5], [16, 69, 0.65], [17, 72, 0.65], [18, 69, 0.75], [20, 67, 1.2], [24, 65, 0.65], [25, 67, 0.6], [26, 65, 0.7], [28, 62, 2]],
    roots: [50, 50, 48, 50, 53, 48, 53, 50],
    pattern: [0, 0.75, 1.5, 2.5, 3.25],
    drums: [[0, 0.32], [1.5, 0.13], [2.75, 0.22]]
  },
  boss1: {
    bpm: 106, bars: 12, space: 0.44,
    lead: [[1, 50, 1], [2.5, 53, 0.9], [4, 57, 1.1], [6, 55, 1.2], [8, 60, 1], [10, 57, 1.4], [14, 55, 1.2], [16, 57, 0.9], [17.5, 60, 1.4], [20.5, 62, 2], [25, 60, 1], [26.5, 57, 0.8], [28, 55, 1.5], [33, 53, 1.4], [36, 48, 1.3], [40, 50, 2], [44, 55, 1.1], [46, 50, 1.2]],
    roots: [38, 38, 36, 38, 41, 38, 36, 41, 38, 36, 36, 38],
    pattern: [0, 1.5, 2, 3.25],
    drums: [[0, 0.37], [1.75, 0.22], [3, 0.28]],
    boss: true
  },
  boss2: {
    bpm: 124, bars: 12, space: 0.4,
    lead: [[0, 62, 0.65], [0.75, 65, 0.5], [1.5, 69, 0.75], [2.5, 67, 1.1], [5, 72, 0.4], [6, 69, 0.9], [9, 65, 0.65], [10, 67, 0.68], [11, 69, 0.6], [12, 72, 1.2], [16, 74, 0.75], [17, 72, 0.6], [18, 69, 1.3], [21, 65, 0.75], [22, 67, 1.2], [25, 69, 1.1], [27, 65, 0.6], [30, 62, 1.8], [34, 53, 0.75], [36, 57, 1.2], [39, 55, 1.4], [41, 60, 1.2], [44, 62, 1.6]],
    roots: [38, 41, 38, 36, 41, 36, 38, 38, 41, 38, 36, 38],
    pattern: [0, 0.5, 1.25, 2, 2.75, 3.5],
    drums: [[0, 0.43], [0.75, 0.19], [1.5, 0.26], [2.25, 0.20], [3, 0.33]],
    boss: true,
    fierce: true
  },
  end: {
    bpm: 64, bars: 4, space: 0.79,
    lead: [[0.2, 69, 1.1], [1.5, 67, 1.1], [3, 65, 1.75], [6, 62, 2.4], [10, 60, 1.2], [12, 62, 2.4]],
    roots: [50, 48, 53, 50],
    pattern: [0, 2.5]
  }
};

// These instruments and room tails are printed to the existing stems offline.
function silk(track, at, note, length, gain, bend = 0) {
  const pitch = TAU * hz(note) / RATE;
  let phase = 0, body = 0;
  paint(track, at, length, (t) => {
    const u = Math.min(1, Math.max(0, (t - 0.12) / 0.29));
    phase += pitch * (1 + 0.012 * Math.exp(-t * 24) + bend * u * u * (3 - 2 * u));
    body += 0.3 * (random() - body);
    const core = Math.sin(phase) + 0.49 * Math.sin(phase * 2.001) + 0.26 * Math.sin(phase * 3.006);
    const bridge = Math.sin(phase * 4.013) * 0.28 + Math.sin(phase * 5.026) * 0.21 + Math.sin(phase * 7.063) * 0.14;
    return (core * Math.exp(-t * 2.8) + bridge * Math.exp(-t * 7) + body * 1.9 * Math.exp(-t * 65))
      * gain * envelope(t, length, 0.002, Math.min(length * 0.45, 0.16));
  });
}

// Bow pressure and vibrato rise after a shift, then ease off before the answer.
function cantilena(track, at, midi, length, gain, scoop) {
  const f = TAU * hz(midi) / RATE;
  let phase = 0, grain = 0;
  paint(track, at, length, (t) => {
    const u = t / length, lift = Math.sin(Math.PI * u);
    const trem = Math.sin(TAU * (4.85 + u * 0.43) * t);
    phase += f * (1 - scoop * Math.exp(-t * 20) + 0.009 * trem * lift - 0.011 * u ** 9);
    grain += (random() - grain) * 0.44;
    const string = Math.sin(phase) * 0.70 + 0.49 * Math.sin(phase * 2 + 0.24) + 0.42 * Math.sin(phase * 3)
      + (0.26 * Math.sin(phase * 4) + 0.18 * Math.sin(phase * 5) + 0.18 * Math.sin(phase * 7)
        + 0.078 * Math.sin(phase * 9 + grain)) * lift;
    const choir = Math.sin(phase * 0.993) + Math.sin(phase * 1.006 + 0.7) + Math.sin(phase * 0.501);
    return (string + 0.27 * choir + grain * 0.14) * (0.55 + lift * 0.45 + trem * 0.055)
      * gain * envelope(t, length, Math.min(0.105, length * 0.26), Math.min(0.19, length * 0.36));
  });
}

function warDrum(track, at, note, strength) {
  drum(track, at, note, strength * 0.44, 0.58);
  ring(track, at + 0.012, note * 0.91, 0.48, strength * 0.75, [1, 1.51, 2.14, 2.37]);
  noise(track, at, 0.125, strength * 0.31, 0.21, (u) => Math.sin(Math.PI * u ** 0.5) ** 2);
}

function hall(track, loop, level) {
  const dry = track.slice();
  for (const delay of [0.053, 0.071, 0.109, 0.149, 0.191]) {
    const n = Math.round(delay * RATE), tail = new Float32Array(n);
    let low = 0, i = 0;
    for (let j = loop ? -Math.round(1.75 * RATE) : 0; j < track.length; j++) {
      const index = j < 0 ? track.length + j : j;
      low += 0.45 * (tail[i] - low);
      tail[i] = dry[index] + low * Math.exp(-delay * 5.4);
      if (j >= 0) track[j] += low * level;
      if (++i === n) i = 0;
    }
  }
}

function makeScore(name, part) {
  const beat = 60 / part.bpm;
  const loop = name !== 'end';
  const track = new Float32Array(Math.round(part.bars * 4 * beat * RATE));
  for (let bar = 0; bar < part.bars; bar++) {
    const root = part.roots[bar];
    const at = bar * 4 * beat;
    const breath = bar % 4 === 3;
    bow(track, at, root, 3.92 * beat, part.boss ? 0.112 : 0.066);
    bow(track, at + 0.08, root + 7, 3.56 * beat, part.boss ? 0.054 : 0.029);
    if (name === 'road') {
      silk(track, at, root, 2.6, 0.23);
      if (bar % 2) silk(track, at + beat * 2.25, root + 12, 1.6, 0.12, -0.051);
      continue;
    }
    if (part.drums) {
      // The bowed fifth keeps tension through the rests in the drum pattern.
      const pedal = part.boss ? 38 : 50;
      cantilena(track, at, pedal + 7, beat * 4.1, part.boss ? 0.064 : 0.038, 0);
      if (!breath) {
        for (let k = 0; k < 8; k++) {
          const atBeat = at + k * beat * 0.5;
          const tone = k % 4 === 3 ? 7 : 0;
          cantilena(track, atBeat, root + tone, beat * 0.46, k % 3 ? 0.047 : 0.078, 0.013);
        }
      }
    }
    for (const [i, pulse] of part.pattern.entries()) {
      if (breath && pulse > 1.5) break;
      const note = root + [0, 7, 12, 7, 0, 12][i] + (part.boss ? 12 : 0);
      const time = at + pulse * beat + (i % 2 ? 0.009 : 0);
      silk(track, time, note, 1.28 * beat, i % 2 ? 0.098 : 0.154);
      if (part.drums && (i === 2 || part.fierce && i === 0)) {
        for (let k = 1; k <= 3; k++) silk(track, time + k * beat / 8, note + 12, 0.19, 0.043 + k * 0.012);
      }
    }
    for (const [pulse, level] of part.drums ?? []) {
      if (!breath || !pulse) warDrum(track, at + pulse * beat, (part.boss ? 78 : 103) + pulse * 9, level);
    }
    if (part.drums && breath && bar < part.bars - 1) {
      for (let i = 0; i < 5; i++) warDrum(track, at + beat * (3 + i * 0.1875), 154 - i * 10, 0.054 + i * 0.033);
    }
    if (part.fierce && bar % 2 === 0) ring(track, at + beat * 2.25, 302, 0.64, 0.062, [1, 1.82, 3.2, 5.7]);
  }
  for (const [i, [at, midi, length]] of part.lead.entries()) {
    const gain = i % 3 === 1 ? 0.134 : 0.169;
    if (name === 'road') {
      if (i % 2 === 0 || length > 1.6) silk(track, at * beat, midi, (length + 1) * beat, gain, i % 3 ? 0 : 0.061);
      if (length >= 2) flute(track, (at + 0.19) * beat, midi + 12, length * beat, 0.068);
    } else if (part.drums) {
      const next = part.lead[i + 1]?.[0] ?? part.bars * 4;
      const span = Math.min(length + (part.boss ? 1.6 : 0.54), next - at + 0.09);
      cantilena(track, at * beat, midi + (name === 'boss1' ? 12 : 0), span * beat,
        gain * (part.fierce ? 0.86 : 0.71), midi > part.lead[i - 1]?.[1] ? 0.115 : -0.028);
    } else {
      flute(track, at * beat, midi, length * beat, gain * 0.62);
      silk(track, at * beat, midi, beat * 1.8, gain, i % 3 ? 0 : 0.032);
    }
  }
  if (name === 'end') {
    ring(track, beat * 0.04, 98, 3.3, 0.16);
    ring(track, beat * 12, 196, 2.2, 0.08);
  }
  return finishScore(track, loop, part.space, part.drums ? 0.082 : 0.147);
}

function finishScore(track, loop, roomLevel, hallLevel) {
  room(track, loop, roomLevel);
  hall(track, loop, hallLevel);
  if (loop) {
    // Ease the few residual samples of the room tail into the downbeat.
    const seam = track[0] - track[track.length - 1];
    for (let i = 0; i < 64; i++) track[track.length - 64 + i] += seam * (i / 63) ** 2;
  } else {
    const fade = Math.round(RATE * 0.7);
    for (let i = 0; i < fade; i++) track[track.length - 1 - i] *= i / fade;
  }
  return wav(track, 0.77);
}

// Lantern relay. A pair of hollow wood knocks answers the low drum on the road.
// The plucked D-F-A-G call passes to the bow, then both players meet on the high D.
function relay() {
  seed = 0x521feb;
  const q = 60 / 100;
  const roots = [38, 38, 36, 34, 41, 36, 38, 38, 43, 34, 36, 33];
  const track = new Float32Array(Math.round(roots.length * 4 * q * RATE));
  for (const [bar, root] of roots.entries()) {
    const at = bar * 4 * q;
    const turn = bar % 4 === 3;
    bow(track, at, root, 4.2 * q, 0.095);
    bow(track, at + 0.025, root + 19, 3.9 * q, 0.039);
    const steps = turn ? [0, 1.5] : [0, 0.75, 1.5, 2, 2.75, 3.5];
    for (const [i, pulse] of steps.entries()) {
      const time = at + pulse * q + (i % 2 ? 0.011 : 0);
      const note = root + [12, 19, 24, 12, 24, 19][i];
      pluck(track, time, note, i % 3 ? 0.10 : 0.20, 0.63, true);
      if (bar >= 4) cantilena(track, time, note - 12, 0.42 * q, 0.057, 0.03);
    }
    warDrum(track, at, 91, bar < 4 ? 0.20 : 0.30);
    if (turn) continue;
    drum(track, at + q * 1.5, 128, 0.14);
    drum(track, at + q * 2.75, 93, 0.19);
    for (const pulse of [0.5, 2.25, 2.5]) {
      const time = at + pulse * q + 0.013;
      ring(track, time, pulse === 2.25 ? 361 : 292, 0.095, 0.085, [1, 2.61, 4.2]);
      noise(track, time, 0.023, 0.12, 0.22);
    }
  }
  for (const [at, note, repeats = 1] of [
    [0, 62], [0.75, 65], [1.5, 69, 4], [3.25, 67], [4, 65], [5.5, 62, 3],
    [8, 60], [9.5, 62], [10.25, 65], [11, 67], [12, 65, 6], [14.5, 62],
    [23, 60], [24, 62, 3], [27, 57], [28, 62], [28.75, 65], [29.5, 69, 5],
    [32, 74], [35.5, 72], [37, 69, 3], [38, 65], [41.5, 67], [44, 57], [47.5, 60]
  ]) {
    silk(track, at * q, note, 1.7, 0.18, note === 67 ? -0.029 : 0);
    for (let i = 1; i < repeats; i++) {
      silk(track, (at + i / 6) * q, note, 0.32, 0.068 + i * 0.009);
    }
  }
  for (const [at, note, duration] of [
    [15.5, 65, 0.62], [16, 69, 1.56], [17.5, 72, 1.75], [19.25, 69, 0.82], [20, 67, 2.65],
    [24, 62, 1.06], [25, 65, 0.6], [25.5, 69, 1.45], [27, 67, 1.62], [28.5, 65, 1.75],
    [31.5, 72, 0.6], [32, 74, 2.7], [34.75, 72, 0.8], [35.5, 70, 1.5], [37, 69, 1.1],
    [38, 65, 1.35], [39.5, 62, 0.62], [40, 67, 1.53], [41.5, 64, 1.75], [44, 62, 2.35]
  ]) cantilena(track, at * q, note, duration * q, 0.105, 0.062);
  return finishScore(track, true, 0.48, 0.09);
}

// Reed shoals. Count eighth notes in 6/8. Only the flute returns from the far bank.
function reeds() {
  seed = 0x38ef27;
  const e = 60 / (64 * 3);
  const roots = [38, 38, 36, 36, 34, 34, 38, 38, 43, 43, 34, 34, 36, 36, 38, 33];
  const track = new Float32Array(Math.round(roots.length * 6 * e * RATE));
  for (const [at, note, duration] of [
    [2, 62, 3.2], [5, 65, 1.95], [7, 69, 4.65], [12, 67, 5.8], [20, 60, 1.94], [22, 62, 3.1],
    [27, 65, 3.95], [31, 62, 2.7], [35, 57, 2.9], [38, 55, 2.1], [40, 50, 4.85],
    [48, 67, 2.15], [50, 69, 1.95], [52, 72, 1.95], [54, 74, 5.9],
    [60, 77, 4.05], [64, 74, 1.95], [66, 72, 3.1], [69, 69, 2.6],
    [72, 67, 5.2], [80, 65, 1.94], [82, 60, 2.1], [84, 62, 4.6]
  ]) flute(track, at * e, note, duration * e, note > 70 ? 0.095 : 0.132);
  const voice = track.slice();
  for (const [pulse, gain] of [[3, 0.21], [6, 0.074]]) {
    const offset = Math.round(pulse * e * RATE);
    for (let i = 0; i < voice.length; i++) track[(i + offset) % voice.length] += gain * voice[i];
  }
  for (const [bar, root] of roots.entries()) {
    const at = bar * 6 * e;
    const swell = bar >= 8 && bar < 13;
    bow(track, at, root, 6.7 * e, 0.061);
    bow(track, at + e, root + 19, 5.4 * e, 0.025);
    if (bar % 2 === 0) {
      ring(track, at, hz(root + 12), 3.4, 0.10, [1, 1.5, 2.006, 3.011, 4.94]);
      noise(track, at, 4.8 * e, 0.072, 0.012);
    }
    // Soft strokes on two dotted quarters. The second half doubles the current.
    if (bar < 14) drum(track, at, 73, swell ? 0.16 : 0.092, 0.72);
    if (swell) {
      drum(track, at + 3 * e, 115, 0.105);
      cantilena(track, at + 2 * e, root + 12, 4.8 * e, 0.049, 0.033);
    }
    for (const k of swell ? [0, 2, 3, 4, 5] : bar % 2 ? [2, 3] : [0]) {
      const note = root + [12, 0, 19, 24, 31, 24][k];
      silk(track, at + k * e, note, 1.58, k === 0 ? 0.13 : 0.059, k === 3 ? 0.032 : 0);
    }
  }
  return finishScore(track, true, 0.59, 0.184);
}

// Two slightly detuned horns. Extra harmonics open up with the breath pressure.
function signal(track, at, note, length, level) {
  const pitch = TAU * hz(note) / RATE;
  let phase = 0, air = 0;
  paint(track, at, length, (t) => {
    const swell = Math.sin(Math.PI * t / length);
    const pressure = envelope(t, length, 0.13, 0.23) * (0.77 + 0.23 * swell);
    phase += pitch * (1 - 0.057 * Math.exp(-t * 26) + 0.002 * Math.sin(t * TAU * 4.7) * swell);
    air += 0.24 * (random() - air);
    const pair = Math.sin(phase) + 0.54 * Math.sin(phase * 0.995 + 0.32);
    const bell = 0.65 * Math.sin(phase * 2) + 0.35 * Math.sin(phase * 3)
      + 0.22 * Math.sin(phase * 4) + 0.08 * Math.sin(phase * 5);
    return level * pressure * (pair + pressure * bell + air * 0.09);
  });
}

// The pass. A 3+3+2 march opens onto F major at dawn. The horn call reappears
// above the strings, then leaves the suspended fifth open for another charge.
function pass() {
  seed = 0x7dd291;
  const q = 60 / 128;
  const roots = [38, 38, 34, 36, 38, 41, 43, 33, 41, 36, 38, 34, 41, 36, 43, 33];
  const track = new Float32Array(Math.round(roots.length * 4 * q * RATE));
  for (const [bar, root] of roots.entries()) {
    const at = bar * 4 * q;
    const turn = bar % 4 === 3;
    const sunrise = bar >= 8 && bar < 14;
    bow(track, at, root, 4.2 * q, 0.107);
    bow(track, at + 0.045, root + 19, 3.9 * q, 0.051);
    if (sunrise) bow(track, at + 0.018, [69, 67, 65, 62, 69, 64][bar - 8], 4.05 * q, 0.055);
    if (bar === 0 || bar === 8) ring(track, at, hz(root), 3.8, 0.145, [1, 1.5, 2.01, 2.99, 4.21]);
    if (bar === 7 || bar === 15) {
      noise(track, at + 0.45 * q, 3.9 * q, 0.21, 0.042, (u) => Math.sin(Math.PI * u ** 3) ** 2);
    }
    const accents = sunrise ? [0, 2] : [0, 1.5, 3];
    for (const pulse of accents) {
      if (turn && pulse > 0) break;
      warDrum(track, at + q * pulse, pulse === 0 ? 74 : 108, pulse === 0 ? 0.37 : 0.24);
      silk(track, at + q * pulse + 0.027, root + 12, 0.79, 0.142);
    }
    if (turn) {
      for (let i = 0; i < 6; i++) {
        drum(track, at + (2.5 + i * 0.25) * q, 158 - i * 9, 0.064 + i * 0.036, 0.28);
      }
    } else {
      for (let k = 0; k < 8; k++) {
        const accented = accents.includes(k / 2);
        const offset = sunrise ? [12, 19, 24, 19, 12, 19, 24, 19][k] : [12, 0, 7, 12, 0, 7, 12, 7][k];
        cantilena(track, at + k * 0.5 * q, root + offset, q * 0.52, accented ? 0.088 : 0.051, 0.009);
      }
    }
  }
  for (const [at, note, duration] of [
    [0, 50, 1.2], [1.5, 53, 1.2], [3, 57, 2.1], [5.5, 55, 2.35], [8, 53, 3.1], [12, 48, 2.2],
    [16, 50, 1.24], [17.5, 53, 1.24], [19, 57, 1.02], [20, 60, 3.37], [24, 55, 2.5], [28, 57, 2.55],
    [32, 53, 3.8], [36, 55, 3.8], [40, 57, 2.42], [42.5, 60, 1.43], [44, 62, 3.43],
    [48, 65, 1.35], [49.5, 60, 2.12], [52, 55, 3.23], [56, 50, 1.4], [57.5, 55, 1.43], [59, 57, 3.8]
  ]) signal(track, at * q, note, duration * q, 0.092);
  for (const [at, note, duration] of [
    [8, 65, 1.53], [9.5, 62, 1.6], [11, 60, 3.5], [23, 65, 1.05], [24, 67, 2.75], [27, 62, 2.8],
    [31, 65, 1.11], [32, 69, 2.09], [34, 72, 1.68], [36, 67, 2.19], [38, 64, 1.06], [39, 67, 0.93],
    [40, 74, 1.55], [41.5, 72, 1.52], [43, 69, 1.07], [44, 70, 2.17], [46, 74, 2.1], [48, 77, 2.8],
    [51, 72, 1.11], [52, 76, 1.6], [53.5, 72, 2.1], [56, 67, 1.6], [57.5, 65, 1.25], [59, 62, 3.04]
  ]) cantilena(track, at * q, note, duration * q, note >= 70 ? 0.096 : 0.112, 0.051);
  return finishScore(track, true, 0.4, 0.077);
}

// Gusts and crackle are cut from synthetic textures with overlap at the loop seam.
function ambience(scene) {
  // Keep the soundscape stable across changes to the score.
  seed = { wind: 2547405464, embers: 2231113084, temple: 1182212880 }[scene];
  const seconds = scene === 'wind' ? 12 : scene === 'embers' ? 9 : 11;
  const file = new Float32Array((seconds + 1) * RATE);
  noise(file, 0, seconds + 1, 0.75, 0.027, (u) => 0.50 + Math.sin(TAU * u * 2.2) * 0.16 + Math.sin(TAU * u * 5.3) * 0.13);
  noise(file, 0, seconds + 1, scene === 'wind' ? 0.24 : 0.11, 0.06, (u) => 0.32 + Math.cos(u * TAU * 3.2) * 0.19);
  if (scene === 'embers') {
    for (let i = 0; i < 82; i++) {
      const at = 0.13 + (random() + 1) * 4.46;
      noise(file, at, 0.018 + (random() + 1) * 0.065, 0.22 + (random() + 1) * 0.18, 0.15);
      if (i % 7 === 0) drum(file, at, 135, 0.075, 0.12);
    }
  } else if (scene === 'temple') {
    for (const at of [1.7, 3.9, 7.4, 10.1]) {
      bow(file, at, at < 5 ? 43 : 46, 0.4, 0.042);
      noise(file, at + 0.12, 0.53, 0.48, 0.016);
    }
  }
  const samples = file.subarray(RATE, (seconds + 1) * RATE);
  for (let i = 0; i < RATE; i++) {
    const mix = i / RATE;
    samples[samples.length - RATE + i] = samples[samples.length - RATE + i] * (1 - mix) + file[i] * mix;
  }
  const seam = samples[0] - samples[samples.length - 1];
  for (let i = 0; i < 64; i++) {
    const mix = i / 63;
    samples[samples.length - 64 + i] += seam * mix * mix;
  }
  return wav(samples, 0.65);
}

const chip = (t, pitch, gain = 0.68) => {
  drum(t, 0, pitch, gain, 0.23);
  noise(t, 0, 0.07, gain, 0.18);
};
const swipe = (t, span, strength, roughness) => {
  noise(t, 0, span, strength, roughness, (u) => Math.sin(Math.PI * u ** 0.67) ** 2);
};
function snowStep(track, sole, pressure) {
  drum(track, 0, sole, 0.39, 0.14);
  noise(track, 0, 0.12, 0.44, 0.049);
  // Grains compact under the heel and break free as the toe rolls off.
  for (let i = 0; i < 15; i++) {
    const at = 0.015 + (i / 15) ** 2 * 0.14;
    noise(track, at, 0.011 + 0.004 * random(), pressure * (1 - i / 20), 0.10 + 0.06 * random());
  }
  noise(track, 0.08, 0.13, 0.23, 0.12);
}

function steel(track, hz, weight) {
  noise(track, 0, 0.047, weight * 0.91, 0.17, (u) => Math.sin(Math.PI * u ** 0.46));
  ring(track, 0.003, hz, 0.19, weight * 0.46, [1, 1.92, 2.67, 4.19, 5.47]);
  ring(track, 0.019, hz * 1.027, 0.24, weight * 0.21, [1, 2.36, 3.1]);
}

// A short pressure wave under a falling whistle distinguishes the reach of each cut.
function shaft(track, span, top, grain) {
  let phase = 0, gust = 0;
  paint(track, 0, span, (t) => {
    const u = t / span, pressure = Math.sin(Math.PI * u ** 0.73) ** 2;
    gust += (random() - gust) * 0.12;
    phase += (TAU * top / RATE) * (1 - 0.74 * u + gust * 0.26);
    return pressure * (0.21 * Math.sin(phase) + 0.05 * Math.sin(2 * phase) + 0.54 * gust);
  });
  swipe(track, span, 0.87, grain);
}

const SHOTS = {
  'ui-start': [0.45, (t) => { chip(t, 290, 0.32); pluck(t, 0.055, 69, 0.46, 0.36); }],
  'ui-open': [0.26, (t) => { chip(t, 320, 0.47); ring(t, 0.035, 420, 0.2, 0.11); }],
  'ui-close': [0.24, (t) => { chip(t, 250, 0.44); }],
  'ui-select': [0.18, (t) => { noise(t, 0, 0.07, 0.46, 0.12); drum(t, 0, 338, 0.48, 0.12); }],
  'ui-confirm': [0.48, (t) => { chip(t, 320, 0.34); ring(t, 0.08, 475, 0.36, 0.25); }],
  'ui-back': [0.26, (t) => { swipe(t, 0.18, 0.51, 0.09); chip(t, 204, 0.44); }],
  gong: [2.8, (t) => { ring(t, 0, 76, 2.65, 0.65, [1, 1.38, 1.98, 2.83, 4.21, 6.42]); drum(t, 0, 82, 0.40, 0.79); }],
  'step-snow-a': [0.24, (t) => { snowStep(t, 115, 0.38); }],
  'step-snow-b': [0.24, (t) => { snowStep(t, 129, 0.34); }],
  'step-stone-a': [0.24, (t) => { chip(t, 280, 0.52); swipe(t, 0.18, 0.41, 0.12); }],
  'step-stone-b': [0.25, (t) => { chip(t, 390, 0.52); swipe(t, 0.14, 0.39, 0.16); }],
  'swing-short': [0.24, (t) => { shaft(t, 0.18, 493, 0.079); }],
  'swing-wide': [0.33, (t) => { shaft(t, 0.29, 367, 0.058); noise(t, 0.13, 0.15, 0.36, 0.095); }],
  'swing-heavy': [0.41, (t) => { shaft(t, 0.33, 253, 0.038); drum(t, 0.101, 98, 0.28, 0.25); }],
  'weapon-ready': [0.19, (t) => { noise(t, 0, 0.11, 0.73, 0.059); ring(t, 0, 305, 0.125, 0.17); }],
  'hit-light': [0.36, (t) => { steel(t, 564, 0.58); drum(t, 0.009, 121, 0.74, 0.25); noise(t, 0.005, 0.13, 0.69, 0.069); }],
  'hit-heavy': [0.5, (t) => { steel(t, 406, 0.78); drum(t, 0.008, 79, 0.92, 0.4); ring(t, 0.019, 165, 0.38, 0.31); noise(t, 0, 0.22, 0.97, 0.06); }],
  'hit-riposte': [0.72, (t) => { steel(t, 802, 0.86); warDrum(t, 0.012, 74, 0.97); ring(t, 0.028, 372, 0.62, 0.33); swipe(t, 0.27, 0.85, 0.13); }],
  deflect: [0.33, (t) => { chip(t, 230, 0.46); ring(t, 0.012, 625, 0.28, 0.31); }],
  block: [0.46, (t) => { ring(t, 0, 290, 0.39, 0.38); drum(t, 0.006, 155, 0.75, 0.29); swipe(t, 0.12, 0.55, 0.11); }],
  parry: [0.83, (t) => { ring(t, 0, 746, 0.72, 0.49); ring(t, 0.057, 1118, 0.69, 0.41); noise(t, 0, 0.09, 0.62, 0.31); }],
  'guard-break': [0.58, (t) => { drum(t, 0, 85, 0.84, 0.49); ring(t, 0.042, 211, 0.49, 0.29); }],
  'shield-break': [0.57, (t) => { chip(t, 149, 0.66); noise(t, 0, 0.26, 1.07, 0.12); chip(t, 244, 0.48); }],
  'posture-break': [0.95, (t) => { drum(t, 0, 65, 1.01, 0.68); ring(t, 0.059, 220, 0.76, 0.56); }],
  interrupt: [0.38, (t) => { chip(t, 164, 0.57); ring(t, 0.05, 630, 0.28, 0.23); }],
  dodge: [0.37, (t) => { swipe(t, 0.28, 0.8, 0.11); noise(t, 0.03, 0.22, 0.52, 0.21); }],
  slip: [0.52, (t) => { swipe(t, 0.42, 0.9, 0.07); ring(t, 0.09, 591, 0.37, 0.30); }],
  glide: [0.46, (t) => { swipe(t, 0.39, 0.9, 0.12); noise(t, 0.06, 0.29, 0.53, 0.26); }],
  'hurt-light': [0.39, (t) => { drum(t, 0, 83, 0.89, 0.36); noise(t, 0, 0.25, 0.64, 0.042); }],
  'hurt-heavy': [0.62, (t) => { drum(t, 0, 61, 1.15, 0.58); noise(t, 0.012, 0.41, 0.81, 0.027); }],
  fall: [1.00, (t) => { swipe(t, 0.51, 0.75, 0.074); bow(t, 0.09, 38, 0.87, 0.29); }],
  'body-land': [0.69, (t) => { drum(t, 0, 78, 0.82, 0.53); noise(t, 0.02, 0.45, 0.76, 0.05); noise(t, 0.055, 0.28, 0.60, 0.13); }],
  riposte: [0.38, (t) => { shaft(t, 0.29, 533, 0.079); noise(t, 0.07, 0.21, 0.33, 0.12); }],
  'riposte-thrust': [0.44, (t) => { swipe(t, 0.32, 0.87, 0.14); ring(t, 0.04, 520, 0.28, 0.15); }],
  'stars-ready': [0.47, (t) => { ring(t, 0, 420, 0.41, 0.34); ring(t, 0.08, 677, 0.35, 0.26); }],
  stars: [0.52, (t) => { for (const [i, at] of [0, 0.045, 0.10].entries()) { noise(t, at, 0.24, 0.72, 0.13 + i * 0.06); ring(t, at, 580 + i * 91, 0.28, 0.18); } }],
  'star-hit': [0.34, (t) => { ring(t, 0, 1160, 0.31, 0.46); }],
  'cut-arrow': [0.40, (t) => { ring(t, 0, 1050, 0.34, 0.43); noise(t, 0, 0.135, 0.95, 0.26); }],
  rain: [1.42, (t) => {
    ring(t, 0, 135, 1.31, 0.43);
    for (const [i, note] of [50, 57, 62, 65, 69].entries()) silk(t, 0.02 + i * 0.108, note, 0.75, 0.36, 0.06);
    noise(t, 0, 0.54, 0.98, 0.049, (u) => Math.sin(Math.PI * u ** 2));
    ring(t, 0.532, 587, 0.74, 0.25, [1, 1.5, 2.03]);
  }],
  'spear-a': [0.31, (t) => { steel(t, 873, 0.55); noise(t, 0, 0.15, 0.69, 0.12); drum(t, 0.015, 129, 0.56, 0.24); }],
  'spear-b': [0.35, (t) => { steel(t, 659, 0.54); noise(t, 0, 0.16, 0.70, 0.09); drum(t, 0.021, 165, 0.49, 0.24); }],
  burst: [1.26, (t) => {
    steel(t, 369, 1.13);
    warDrum(t, 0.004, 71, 1.10);
    drum(t, 0.043, 53, 0.74, 0.74);
    ring(t, 0.026, 146.83, 1.2, 0.47);
    noise(t, 0, 0.84, 1.23, 0.036);
    for (let i = 0; i < 12; i++) noise(t, 0.11 + i * 0.037, 0.043, 0.31 - i * 0.02, 0.18);
  }],
  'warn-guard': [0.34, (t) => { chip(t, 283, 0.37); ring(t, 0.032, 482, 0.235, 0.24, [1, 2.2, 4.7]); }],
  'warn-danger': [0.72, (t) => { drum(t, 0, 113, 0.71, 0.45); ring(t, 0.08, 558, 0.53, 0.36); ring(t, 0.17, 775, 0.49, 0.33); }],
  'warn-arrow': [0.35, (t) => { pluck(t, 0, 62, 0.68, 0.32, true); swipe(t, 0.24, 0.83, 0.14); }],
  'strike-blade': [0.38, (t) => { shaft(t, 0.29, 293, 0.058); steel(t, 328, 0.36); }],
  'strike-shield': [0.47, (t) => { drum(t, 0, 126, 0.70, 0.4); swipe(t, 0.22, 0.71, 0.056); }],
  'strike-arrow': [0.37, (t) => { pluck(t, 0, 48, 0.67, 0.34, true); noise(t, 0.008, 0.21, 1.1, 0.19); }],
  'strike-earth': [0.77, (t) => { drum(t, 0, 62, 0.92, 0.55); noise(t, 0.024, 0.60, 0.83, 0.035); }],
  'strike-fire': [0.98, (t) => { drum(t, 0, 70, 0.59, 0.7); noise(t, 0.012, 0.79, 1.0, 0.052); noise(t, 0.1, 0.60, 0.83, 0.19); }],
  death: [0.59, (t) => { drum(t, 0.058, 82, 0.59, 0.43); swipe(t, 0.31, 0.53, 0.044); }],
  'drop-metal': [0.43, (t) => { ring(t, 0.03, 593, 0.34, 0.34); ring(t, 0.085, 743, 0.30, 0.24); }],
  'drop-paper': [0.34, (t) => { swipe(t, 0.22, 0.69, 0.26); noise(t, 0.10, 0.18, 0.52, 0.18); }],
  'drop-bottle': [0.36, (t) => { drum(t, 0.042, 214, 0.69, 0.23); ring(t, 0.052, 386, 0.27, 0.20, [1, 1.61, 2.35]); }],
  'pick-metal': [0.36, (t) => { ring(t, 0, 633, 0.29, 0.47); ring(t, 0.07, 797, 0.24, 0.33); }],
  'pick-paper': [0.47, (t) => { swipe(t, 0.20, 0.91, 0.22); pluck(t, 0.08, 69, 0.55, 0.35); }],
  'pick-bottle': [0.38, (t) => { ring(t, 0, 500, 0.33, 0.43, [1, 1.32, 2.25]); noise(t, 0.03, 0.14, 0.49, 0.18); }],
  'drink-start': [0.24, (t) => { chip(t, 314, 0.43); swipe(t, 0.18, 0.73, 0.13); }],
  drink: [0.49, (t) => { for (const [i, at] of [0, 0.13, 0.29].entries()) drum(t, at, 244 - i * 25, 0.37, 0.16); noise(t, 0.018, 0.39, 0.57, 0.065); }],
  rest: [1.05, (t) => { swipe(t, 0.64, 0.73, 0.14); pluck(t, 0.20, 57, 0.50, 0.65); pluck(t, 0.43, 62, 0.35, 0.6); }],
  revive: [1.21, (t) => { ring(t, 0.03, 138, 1.10, 0.45); flute(t, 0.12, 50, 0.92, 0.31); }],
  party: [0.67, (t) => { drum(t, 0.02, 121, 0.77, 0.41); drum(t, 0.19, 107, 0.57, 0.38); }],
  alert: [0.47, (t) => { chip(t, 151, 0.5); noise(t, 0.03, 0.26, 0.79, 0.08); }],
  rise: [0.53, (t) => { swipe(t, 0.42, 0.86, 0.11); ring(t, 0.10, 244, 0.35, 0.29); }],
  gate: [0.88, (t) => { noise(t, 0, 0.71, 0.86, 0.071); chip(t, 143, 0.56); drum(t, 0.48, 111, 0.63, 0.32); }],
  rage: [1.71, (t) => { drum(t, 0, 66, 0.88, 0.55); ring(t, 0.14, 110, 1.35, 0.53); noise(t, 0.08, 1.25, 1.05, 0.023); }]
};

const initialCue = (name) => name.startsWith('ui-') || name.startsWith('step-') || name === 'gong' || name === 'weapon-ready';

function makeFoley(bank, cues) {
  seed = bank === 'foley-intro' ? 825082924 : 1655044554;
  const clips = [];
  let frames = 0;
  for (const [name, [seconds, draw]] of Object.entries(SHOTS)) {
    if (initialCue(name) !== (bank === 'foley-intro')) continue;
    const length = Math.round((seconds + 0.14) * RATE);
    const clip = new Float32Array(length);
    draw(clip);
    room(clip, false, 0.28);
    // Match the bank's cue levels before runtime priorities and distance attenuation.
    let peak = 0.001;
    for (const value of clip) peak = Math.max(peak, Math.abs(value));
    const fade = Math.round(RATE * 0.02);
    for (let i = 0; i < length; i++) {
      const edge = Math.min(1, i / 45, (length - 1 - i) / fade);
      clip[i] *= edge / peak;
    }
    cues[name] = [bank, frames, length];
    clips.push(clip);
    frames += length;
  }
  const samples = new Float32Array(frames);
  let offset = 0;
  for (const clip of clips) {
    samples.set(clip, offset);
    offset += clip.length;
  }
  return samples;
}

// The journey has independent seeds. --journey leaves every existing chapter-one asset untouched.
const flags = process.argv.slice(2);
if (flags.some((flag) => flag !== '--journey' && flag !== '--check')) {
  throw new Error('Usage: node tools/render-audio.mjs [--journey] [--check]');
}
const check = flags.includes('--check');
if (!check) await mkdir(output, { recursive: true });
const assets = [];
async function emit(file, bytes) {
  const url = new URL(file, output);
  if (!check) await writeFile(url, bytes);
  else if (!(await readFile(url)).equals(bytes)) throw new Error('Audio differs from render: ' + file);
  assets.push([file, bytes.length]);
}
if (!flags.includes('--journey')) {
  for (const [name, part] of Object.entries(score)) await emit(name + '.wav', makeScore(name, part));
  for (const name of ['wind', 'embers', 'temple']) await emit(name + '.wav', ambience(name));
  const cues = {};
  for (const bank of ['foley-intro', 'foley']) await emit(bank + '.wav', wav(makeFoley(bank, cues), 0.84));
  await emit('cues.json', Buffer.from(JSON.stringify({ sampleRate: RATE, cues }, null, 2) + '\n'));
  console.log('Packed', Object.keys(cues).length, 'effects');
}
await emit('relay.wav', relay());
await emit('reeds.wav', reeds());
await emit('pass.wav', pass());
console.log(check ? 'Verified' : 'Rebuilt', assets.length, 'original audio files at', fileURLToPath(output));
for (const [name, bytes] of assets) console.log(name.padEnd(13), String(bytes).padStart(8), 'bytes');
