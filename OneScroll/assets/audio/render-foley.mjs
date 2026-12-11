import { writeFileSync } from 'node:fs';

const rate = 32000;
const tau = 2 * Math.PI;
const dir = new URL('./', import.meta.url);

function rng(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
}

function waveform(seconds, channels = 1) {
  return Array.from({ length: channels }, () => new Float64Array(Math.round(seconds * rate)));
}

function place(output, at, seconds, signal, pan = 0, wrap = false) {
  const length = output[0].length;
  const first = Math.round(at * rate);
  const samples = Math.round(seconds * rate);
  const left = Math.cos((pan + 1) * Math.PI / 4);
  const right = Math.sin((pan + 1) * Math.PI / 4);
  for (let i = 0; i < samples; i++) {
    const position = first + i;
    if (!wrap && (position < 0 || position >= length)) continue;
    const offset = (position + length) % length;
    const value = signal(i / rate);
    output[0][offset] += output.length === 1 ? value : value * left;
    if (output.length === 2) output[1][offset] += value * right;
  }
}

function wash(output, taps, wrap) {
  const originals = output.map((lane) => lane.slice());
  for (const [seconds, gain] of taps) {
    const shift = Math.round(seconds * rate);
    for (let channel = 0; channel < output.length; channel++) {
      const lane = output[channel];
      const opposite = originals[(channel + 1) % output.length];
      for (let i = wrap ? 0 : shift; i < lane.length; i++) {
        lane[i] += gain * opposite[(i - shift + lane.length) % lane.length];
      }
    }
  }
}

function write(name, channels, peak) {
  const size = channels[0].length;
  const count = channels.length;
  let max = 1e-6;
  for (const channel of channels) for (const value of channel) max = Math.max(max, Math.abs(value));
  const buffer = Buffer.alloc(44 + 2 * count * size);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(buffer.length - 8, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(count, 22);
  buffer.writeUInt32LE(rate, 24);
  buffer.writeUInt32LE(2 * count * rate, 28);
  buffer.writeUInt16LE(2 * count, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(buffer.length - 44, 40);
  for (let i = 0; i < size; i++) for (let channel = 0; channel < count; channel++) {
    buffer.writeInt16LE(Math.round(channels[channel][i] * (peak / max) * 32767), 44 + 2 * (i * count + channel));
  }
  writeFileSync(new URL(`${name}.wav`, dir), buffer);
}

function envelope(t, length, attack, release) {
  if (t >= length) return 0;
  const enter = Math.min(1, t / attack);
  const depart = Math.min(1, (length - t) / release);
  return enter * enter * (3 - 2 * enter) * depart * depart * (3 - 2 * depart);
}

function texture(seed, hi, lo) {
  const random = rng(seed);
  let fast = 0;
  let slow = 0;
  return () => {
    const value = random();
    fast += (value - fast) * hi;
    slow += (fast - slow) * lo;
    return fast - slow;
  };
}

function strike(length, resonances, seed) {
  const grain = texture(seed, 0.42, 0.055);
  return (t) => envelope(t, length, 0.003, 0.042) * (grain() * 0.22 * Math.exp(-t * 26) +
    resonances.reduce((total, [frequency, gain, damping]) => total + gain * Math.sin(tau * frequency * t) * Math.exp(-damping * t), 0));
}

// Soft silk-string or jade harmonic chime layered into key artistic actions.
function harmonicChime(freq, length, decay = 3.6) {
  const modes = [[1, 0.68, decay], [2, 0.28, decay * 1.4], [3.004, 0.12, decay * 1.9], [4.01, 0.05, decay * 2.5]];
  return (t) => envelope(t, length, 0.006, 0.08) *
    modes.reduce((acc, [r, g, d]) => acc + g * Math.sin(tau * freq * r * t) * Math.exp(-d * t), 0);
}

function bed(name, seconds, peak, seed, layers) {
  const output = waveform(seconds);
  const grain = texture(seed, layers.hi, layers.lo);
  const far = texture(seed + 7, .034, .009);
  place(output, 0, seconds, (t) => {
    const angle = tau * t / seconds;
    const hush = 0.52 + .22 * Math.sin(angle + layers.phase) + .16 * Math.sin(angle * 3 - 0.4) + .078 * Math.sin(angle * 5);
    return (layers.breeze * (0.65 + 0.35 * Math.cos(angle * 2)) * far() + hush * grain()) * envelope(t, seconds, .06, .06);
  });
  layers.events(output);
  write(name, output, peak);
}

bed('river', 11.7, .52, 4782, { hi: .24, lo: .014, phase: .8, breeze: .37, events(output) {
  [.22, 2.13, 2.44, 5.80, 7.46, 9.64].forEach((at, i) => {
    const rippling = texture(311 + i * 137, .16, .042);
    place(output, at, .42, (t) => (rippling() * .29 + Math.sin(tau * (510 - 250 * t) * t) * .048) * envelope(t, .42, .07, .30), 0, true);
  });
  [1.09, 4.13, 6.8, 9.72].forEach((at, i) => {
    const reeds = texture(157 + i * 119, .50, .11);
    place(output, at, .82, (t) => reeds() * .19 * envelope(t, .82, .22, .44), 0, true);
  });
} });

bed('workshop', 10.2, .46, 8972, { hi: .042, lo: .009, phase: 1.17, breeze: .39, events(output) {
  [1.27, 1.71, 5.74, 8.55].forEach((at, i) => {
    const sanding = texture(158 + i * 211, .58, .10);
    place(output, at, .61, (t) => sanding() * .18 * (0.7 + .25 * Math.sin(63 * t)) * envelope(t, .61, .1, .22), 0, true);
  });
  [.6, 3.06, 5.37, 5.49, 8.03].forEach((at, i) => {
    const wood = strike(.28, [[182 + i * 3, .3, 19], [421, .45, 34], [604, .16, 48]], 83 + i * 121);
    place(output, at, .28, (t) => wood(t) * .17, 0, true);
  });
} });

bed('courtyard', 13.1, .40, 10938, { hi: .09, lo: .011, phase: 2.37, breeze: .80, events(output) {
  [.78, 4.69, 7.79, 11.77].forEach((at, i) => {
    const leaves = texture(761 + i * 61, .28, .044);
    place(output, at, .80, (t) => leaves() * .28 * envelope(t, .80, .2, .44), 0, true);
  });
  [2.27, 2.45, 5.61, 9.24, 10.05].forEach((at, i) => {
    const length = .15 + (i % 2) * .05;
    place(output, at, length, (t) => .044 * envelope(t, length, .025, .055) * Math.sin(tau * (1890 * t + 760 * t * t + .08 * Math.sin(19 * t))), 0, true);
  });
} });

const wood = [[190, .46, 22], [412, .55, 37], [592, .31, 34], [1016, .13, 54]];
const stone = [[104, .32, 21], [202, .29, 28], [406, .19, 36], [1240, .12, 70]];

function cue(name, duration, peak, hits, grains = [], tones = []) {
  const output = waveform(duration);
  for (const [i, [at, gain, modes]] of hits.entries()) {
    const voice = strike(.32, modes, 28 + i * 131);
    place(output, at, .32, (t) => gain * voice(t));
  }
  for (const [i, [at, size, gain, brightness]] of grains.entries()) {
    const voice = texture(81 + i * 109, brightness, .052);
    place(output, at, size, (t) => gain * voice() * envelope(t, size, .015 + (i % 2) * .016, .065) * (0.82 + .18 * Math.sin(t * 76 + i)));
  }
  for (const [at, freq, len, gain, decay] of tones) {
    const chime = harmonicChime(freq, len, decay);
    place(output, at, len, (t) => gain * chime(t));
  }
  wash(output, [[.036, .11], [.069, .08], [.113, .04]], false);
  const lane = output[0];
  const tail = Math.round(.032 * rate);
  for (let i = 0; i < tail; i++) lane[lane.length - tail + i] *= 1 - i / (tail - 1);
  write(name, output, peak);
}

// Paper fibres, brush strokes, pearwood printing blocks and pentatonic guqin/jade overtones.
cue('open', .88, .68, [[.28, .13, wood]], [[.0, .28, .24, .44], [.10, .36, .16, .20]], [[.08, 164.81, .76, .26, 3.1], [.22, 246.94, .64, .20, 3.4]]);
cue('ink', .95, .71, [[.24, .11, wood]], [[.0, .38, .40, .38], [.20, .50, .29, .20]], [[.06, 293.66, .75, .18, 3.5], [.22, 329.63, .70, .22, 3.2], [.38, 392.00, .54, .17, 3.8]]);
cue('gate', .62, .66, [[.05, .35, wood], [.21, .28, stone]], [[.02, .33, .20, .30]], [[.10, 220.0, .48, .14, 4.2]]);
cue('press', .58, .78, [[.012, .66, wood], [.055, .38, stone]], [[.11, .31, .25, .54]], [[.04, 293.66, .45, .12, 4.8]]);
cue('stamp', .82, .76, [[.013, .70, wood], [.085, .22, stone]], [[.03, .18, .14, .52]], [[.03, 440.0, .72, .25, 3.4], [.14, 659.25, .66, .21, 3.8]]);
cue('finish', 1.35, .70, [[.46, .42, wood]], [[.03, .35, .22, .45], [.15, .46, .30, .20], [.54, .28, .14, .15]], [
  [.05, 261.63, 1.15, .22, 2.6], [.21, 392.00, 1.02, .20, 2.8], [.37, 440.00, .90, .19, 3.0], [.55, 523.25, .78, .24, 2.7],
]);
cue('block', .34, .74, [[.032, .52, wood], [.096, .18, wood]], [[.0, .17, .15, .50]]);
cue('paper', .33, .58, [], [[0, .23, .52, .68], [.086, .22, .44, .46]]);
cue('food', .75, .69, [[.15, .15, [[842, .45, 13], [1240, .26, 19], [1810, .25, 31]]]], [[0, .66, .45, .62], [.11, .30, .38, .72], [.35, .29, .32, .78]]);
cue('denied', .28, .52, [[.004, .34, [[156, .45, 35], [288, .27, 41], [819, .17, 52]]]], [[.03, .17, .14, .44]]);
cue('step-stone', .23, .66, [[.014, .29, stone]], [[.0, .12, .35, .55], [.044, .12, .18, .43]]);
cue('step-wood', .25, .64, [[.01, .35, wood]], [[.04, .14, .18, .37]]);
