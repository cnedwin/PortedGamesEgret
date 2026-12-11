import { writeFileSync } from 'node:fs';

const rate = 22050;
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
  let max = 0;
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
  const grain = texture(seed, 0.46, 0.065);
  return (t) => envelope(t, length, 0.003, 0.039) * (grain() * 0.25 * Math.exp(-t * 25) +
    resonances.reduce((total, [frequency, gain, damping]) => total + gain * Math.sin(tau * frequency * t) * Math.exp(-damping * t), 0));
}

function bed(name, seconds, peak, seed, layers) {
  const output = waveform(seconds);
  const grain = texture(seed, layers.hi, layers.lo);
  const far = texture(seed + 7, .038, .010);
  place(output, 0, seconds, (t) => {
    const angle = tau * t / seconds;
    const hush = 0.54 + .22 * Math.sin(angle + layers.phase) + .16 * Math.sin(angle * 3 - 0.4) + .078 * Math.sin(angle * 5);
    return (layers.breeze * (0.65 + 0.35 * Math.cos(angle * 2)) * far() + hush * grain()) * envelope(t, seconds, .045, .051);
  });
  layers.events(output);
  write(name, output, peak);
}

bed('river', 11.7, .56, 4782, { hi: .28, lo: .016, phase: .8, breeze: .39, events(output) {
  [.22, 2.13, 2.44, 5.80, 7.46, 9.64].forEach((at, i) => {
    const rippling = texture(311 + i * 137, .18, .046);
    place(output, at, .39, (t) => (rippling() * .31 + Math.sin(tau * (493 - 261 * t) * t) * .053) * envelope(t, .39, .065, .29), 0, true);
  });
  [1.09, 4.13, 6.8, 9.72].forEach((at, i) => {
    const reeds = texture(157 + i * 119, .57, .13);
    place(output, at, .8, (t) => reeds() * .21 * envelope(t, .8, .2, .43), 0, true);
  });
} });

bed('workshop', 10.2, .50, 8972, { hi: .045, lo: .01, phase: 1.17, breeze: .42, events(output) {
  [1.27, 1.71, 5.74, 8.55].forEach((at, i) => {
    const sanding = texture(158 + i * 211, .66, .12);
    place(output, at, .61, (t) => sanding() * .19 * (0.7 + .25 * Math.sin(63 * t)) * envelope(t, .61, .1, .22), 0, true);
  });
  [.6, 3.06, 5.37, 5.49, 8.03].forEach((at, i) => {
    const wood = strike(.27, [[182 + i * 3, .3, 19], [421, .45, 34], [604, .16, 48]], 83 + i * 121);
    place(output, at, .27, (t) => wood(t) * .18, 0, true);
  });
} });

bed('courtyard', 13.1, .42, 10938, { hi: .10, lo: .012, phase: 2.37, breeze: .86, events(output) {
  [.78, 4.69, 7.79, 11.77].forEach((at, i) => {
    const leaves = texture(761 + i * 61, .31, .049);
    place(output, at, .78, (t) => leaves() * .3 * envelope(t, .78, .2, .43), 0, true);
  });
  [2.27, 2.45, 5.61, 9.24, 10.05].forEach((at, i) => {
    const length = .14 + (i % 2) * .05;
    place(output, at, length, (t) => .047 * envelope(t, length, .023, .05) * Math.sin(tau * (1943 * t + 830 * t * t + .08 * Math.sin(19 * t))), 0, true);
  });
} });

const wood = [[190, .45, 23], [410, .56, 39], [589, .31, 35], [1008, .12, 56]];
const stone = [[101, .3, 22], [198, .28, 29], [401, .18, 37], [1232, .12, 74]];
function cue(name, duration, peak, hits, grains = []) {
  const output = waveform(duration);
  for (const [i, [at, gain, modes]] of hits.entries()) {
    const voice = strike(.31, modes, 28 + i * 131);
    place(output, at, .31, (t) => gain * voice(t));
  }
  for (const [i, [at, size, gain, brightness]] of grains.entries()) {
    const voice = texture(81 + i * 109, brightness, .058);
    place(output, at, size, (t) => gain * voice() * envelope(t, size, .014 + (i % 2) * .016, .06) * (0.8 + .2 * Math.sin(t * 78 + i)));
  }
  wash(output, [[.038, .09], [.071, .068], [.111, .027]], false);
  const lane = output[0];
  const tail = Math.round(.029 * rate);
  for (let i = 0; i < tail; i++) lane[lane.length - tail + i] *= 1 - i / (tail - 1);
  write(name, output, peak);
}

// Paper fibres, a brush dragged over wet paper, and the thud of a
// wooden block. A short grain burst follows each contact.
cue('open', .63, .68, [[.31,.14,wood]], [[.0,.27,.26,.47],[.11,.35,.17,.21]]);
cue('ink', .81, .71, [[.26,.115,wood]], [[.0,.36,.45,.41],[.21,.5,.33,.22]]);
cue('gate', .55, .66, [[.05,.36,wood],[.21,.29,stone]], [[.02,.33,.22,.32]]);
cue('press', .56, .78, [[.012,.66,wood],[.055,.39,stone]], [[.12,.31,.26,.58]]);
cue('stamp', .57, .76, [[.013,.74,wood],[.09,.21,stone]], [[.03,.17,.15,.57]]);
cue('finish', .92, .69, [[.49,.49,wood]], [[.03,.35,.24,.49],[.15,.46,.35,.21],[.54,.26,.15,.16]]);
cue('block', .33, .75, [[.035, .52, wood], [.098, .18, wood]], [[.0, .17, .16, .54]]);
cue('paper', .32, .59, [], [[0, .23, .55, .74], [.086, .22, .47, .49]]);
cue('food', .73, .69, [[.16, .16, [[837, .47, 13], [1234, .26, 19], [1799, .26, 31]]]], [[0, .65, .46, .66], [.11, .29, .39, .76], [.35, .28, .33, .82]]);
cue('denied', .27, .53, [[.004, .34, [[156, .45, 35], [288, .27, 41], [819, .17, 52]]]], [[.03, .17, .15, .46]]);
cue('step-stone', .23, .67, [[.014, .29, stone]], [[.0, .12, .37, .59], [.044, .12, .19, .46]]);
cue('step-wood', .25, .65, [[.01, .35, wood]], [[.04, .14, .19, .39]]);
