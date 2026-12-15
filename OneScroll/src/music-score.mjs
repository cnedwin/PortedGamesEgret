// Physical-modelling traditional Chinese chamber score for the three districts:
// - river:   《信安晓雾》 Guqin harmonics & open strings with Jiangnan xiao flute (E yu / G gong pentatonic)
// - huizhou: 《坊巷丹青》 Huizhou pipa plucking, dizi bamboo flute dialogue & light pearwood tap (D gong / A zhi)
// - temple:  《银杏夜读》 Evening guqin, Nankong jade chimes & warm low xiao (C gong pentatonic)
// Rendered to 28 kHz stereo PCM WAV with wrap-around hall reflections for seamless zero-click looping.

export const SCORE_RATE = 28000;
const TAU = Math.PI * 2;

const hz = midi => 440 * 2 ** ((midi - 69) / 12);

function prng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 2147483648 - 1;
  };
}

function bandNoise(length, frequency, q, seed) {
  const out = new Float32Array(length);
  const random = prng(seed);
  const w0 = TAU * frequency / SCORE_RATE;
  const alpha = Math.sin(w0) / (2 * q);
  const b0 = alpha / (1 + alpha);
  const a1 = 2 * Math.cos(w0) / (1 + alpha);
  const a2 = (alpha - 1) / (1 + alpha);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < length; i++) {
    const x = random();
    const y = b0 * (x - x2) + a1 * y1 + a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    out[i] = y;
  }
  return out;
}

function placeStereo(leftBuf, rightBuf, atSeconds, mono, gain = 1, pan = 0) {
  const total = leftBuf.length;
  const start = Math.round(atSeconds * SCORE_RATE);
  const angle = (Math.max(-1, Math.min(1, pan)) + 1) * Math.PI * 0.25;
  const gL = Math.cos(angle) * gain;
  const gR = Math.sin(angle) * gain;
  for (let i = 0; i < mono.length; i++) {
    const idx = ((start + i) % total + total) % total;
    const sample = mono[i];
    leftBuf[idx] += sample * gL;
    rightBuf[idx] += sample * gR;
  }
}

// Silk-and-cedar guqin note with subtle pitch inflection (yin-nao) and body resonance.
function guqin(midi, duration, { harmonic = false, slide = 0 } = {}) {
  const tail = harmonic ? 1.5 : 1.8;
  const length = Math.ceil((duration + tail) * SCORE_RATE);
  const out = new Float32Array(length);
  const f0 = hz(midi);
  const partials = harmonic
    ? [[1, 0.86, 1.45], [2, 0.34, 2.2], [3, 0.14, 3.3], [4, 0.05, 4.6]]
    : [
        [1, 0.92, 1.35], [2, 0.56, 1.85], [3.002, 0.34, 2.5],
        [4.005, 0.20, 3.3], [5.01, 0.11, 4.4], [6.016, 0.06, 5.8], [7.024, 0.03, 7.5],
      ];
  const nail = bandNoise(Math.min(length, Math.round(0.06 * SCORE_RATE)), harmonic ? 2400 : 1650, 1.8, midi * 31 + 7);
  const phases = partials.map((_, k) => k * 0.37);
  let body = 0;

  for (let i = 0; i < length; i++) {
    const t = i / SCORE_RATE;
    const bend = slide ? slide * Math.exp(-t / 0.16) : 0;
    const yinNao = !harmonic && t > 0.18 ? 0.0024 * Math.sin(TAU * 3.4 * (t - 0.18)) * Math.exp(-(t - 0.18) * 0.6) : 0;
    const freq = f0 * (1 + bend + yinNao);
    let sum = 0;
    for (let p = 0; p < partials.length; p++) {
      const [ratio, amp, damp] = partials[p];
      if (freq * ratio > SCORE_RATE * 0.45) continue;
      phases[p] += TAU * freq * ratio / SCORE_RATE;
      sum += Math.sin(phases[p]) * amp * Math.exp(-damp * t);
    }
    if (i < nail.length) {
      sum += nail[i] * (harmonic ? 0.14 : 0.28) * Math.exp(-t * 75);
    }
    const attack = Math.min(1, t / (harmonic ? 0.008 : 0.005));
    const release = t < duration ? 1 : Math.exp(-(t - duration) * (harmonic ? 2.4 : 2.9));
    const fadeEnd = Math.min(1, (length - 1 - i) / (0.04 * SCORE_RATE));
    body += (sum - body) * (harmonic ? 0.62 : 0.44);
    out[i] = body * attack * release * fadeEnd;
  }
  return out;
}

// Crisp pearwood Huizhou pipa pluck with slight string inharmonicity.
function pipa(midi, duration, accent = 1) {
  const length = Math.ceil((duration + 0.9) * SCORE_RATE);
  const out = new Float32Array(length);
  const f0 = hz(midi);
  const B = 0.00028;
  const partials = [
    [1, 0.85, 2.8], [2, 0.68, 3.6], [3, 0.52, 4.7], [4, 0.36, 6.1],
    [5, 0.24, 7.8], [6, 0.16, 9.6], [7, 0.10, 12.0], [8, 0.06, 15.0],
  ];
  const pick = bandNoise(Math.min(length, Math.round(0.035 * SCORE_RATE)), 3100, 1.4, midi * 53 + 19);
  const phases = partials.map((_, k) => k * 0.21);

  for (let i = 0; i < length; i++) {
    const t = i / SCORE_RATE;
    const pitchDrop = 1 + 0.0045 * accent * Math.exp(-t / 0.035);
    let sum = 0;
    for (let p = 0; p < partials.length; p++) {
      const [n, amp, damp] = partials[p];
      const fn = f0 * pitchDrop * n * Math.sqrt(1 + B * n * n);
      if (fn > SCORE_RATE * 0.45) continue;
      phases[p] += TAU * fn / SCORE_RATE;
      sum += Math.sin(phases[p]) * amp * Math.exp(-damp * t);
    }
    if (i < pick.length) sum += pick[i] * 0.42 * accent * Math.exp(-t * 120);
    const attack = Math.min(1, t / 0.0025);
    const release = t < duration ? 1 : Math.exp(-(t - duration) * 4.5);
    const fadeEnd = Math.min(1, (length - 1 - i) / (0.03 * SCORE_RATE));
    out[i] = sum * attack * release * fadeEnd * 0.55;
  }
  return out;
}

// Bamboo xiao (mellow vertical flute) or dizi (bright transverse flute with membrane buzz).
function bambooFlute(midi, duration, bright = false, graceFrom = 0) {
  const releaseTime = 0.24;
  const total = duration + releaseTime;
  const length = Math.ceil(total * SCORE_RATE);
  const out = new Float32Array(length);
  const f0 = hz(midi);
  const startRatio = graceFrom ? hz(graceFrom) / f0 - 1 : -0.012;
  const breathNoise = bandNoise(length, bright ? 2450 : 1580, 2.1, midi * 41 + (bright ? 97 : 13));
  let p1 = 0, p2 = 0, p3 = 0, p4 = 0, lp = 0;

  for (let i = 0; i < length; i++) {
    const t = i / SCORE_RATE;
    const attack = Math.min(1, t / (bright ? 0.048 : 0.085));
    const swell = 0.78 + 0.22 * Math.sin(Math.PI * Math.min(1, t / duration));
    const decay = t < duration ? 1 : Math.max(0, 1 - (t - duration) / releaseTime);
    const env = attack * attack * (3 - 2 * attack) * swell * decay * decay;

    const vibOnset = Math.max(0, Math.min(1, (t - 0.16) * 3.2));
    const vibrato = vibOnset * (bright ? 0.0042 : 0.0033) * Math.sin(TAU * (bright ? 4.9 : 4.2) * t);
    const glide = startRatio * Math.exp(-t / (graceFrom ? 0.055 : 0.03));
    const freq = f0 * (1 + glide + vibrato);

    const step = TAU * freq / SCORE_RATE;
    p1 += step;
    p2 += step * 2;
    p3 += step * 3;
    p4 += step * 4;

    const tone = bright
      ? 0.54 * Math.sin(p1) + 0.29 * Math.sin(p2 + 0.3) + 0.16 * Math.sin(p3) + 0.07 * Math.sin(p4)
      : 0.68 * Math.sin(p1) + 0.17 * Math.sin(p2) + 0.09 * Math.sin(p3 + 0.4) + 0.02 * Math.sin(p4);
    const air = breathNoise[i] * (bright ? 0.065 : 0.085) * (0.65 + 0.5 * Math.exp(-t * 14));
    lp += (tone + air - lp) * (bright ? 0.68 : 0.48);
    out[i] = lp * env * 0.52;
  }
  return out;
}

// Nankong jade/bronze chime (bianqing) with modal inharmonic partials.
function jadeChime(midi, duration = 2.6) {
  const length = Math.ceil(duration * SCORE_RATE);
  const out = new Float32Array(length);
  const f0 = hz(midi);
  const modes = [
    [1, 0.72, 1.15], [2.008, 0.32, 1.9], [2.756, 0.18, 2.8], [3.984, 0.09, 4.2], [5.13, 0.04, 6.5],
  ];
  const mallet = bandNoise(Math.min(length, Math.round(0.02 * SCORE_RATE)), 2900, 2.2, midi * 71);
  for (let i = 0; i < length; i++) {
    const t = i / SCORE_RATE;
    let sum = 0;
    for (const [ratio, amp, damp] of modes) {
      const fn = f0 * ratio;
      if (fn > SCORE_RATE * 0.45) continue;
      sum += Math.sin(TAU * fn * t) * amp * Math.exp(-damp * t);
    }
    if (i < mallet.length) sum += mallet[i] * 0.2 * Math.exp(-t * 140);
    const env = Math.min(1, t / 0.004) * Math.min(1, (length - 1 - i) / (0.06 * SCORE_RATE));
    out[i] = sum * env * 0.44;
  }
  return out;
}

// Gentle pearwood block tap for Huizhou workshop rhythm.
function woodTap(accent = false) {
  const duration = 0.14;
  const length = Math.ceil(duration * SCORE_RATE);
  const out = new Float32Array(length);
  const base = accent ? 760 : 920;
  const knock = bandNoise(length, 2100, 1.9, accent ? 401 : 409);
  for (let i = 0; i < length; i++) {
    const t = i / SCORE_RATE;
    const tone = 0.62 * Math.sin(TAU * base * t) * Math.exp(-t * 48)
      + 0.31 * Math.sin(TAU * base * 1.59 * t) * Math.exp(-t * 72)
      + knock[i] * 0.28 * Math.exp(-t * 95);
    out[i] = tone * Math.min(1, t / 0.002) * 0.25;
  }
  return out;
}

// Wrap-around stereo cross-delay reverb so the end of the last bar tails seamlessly into bar 1.
function applyCircularReverb(left, right, wet = 0.24) {
  const len = left.length;
  const srcL = left.slice();
  const srcR = right.slice();
  const taps = [
    [0.029, 0.34, false],
    [0.053, 0.28, true],
    [0.089, 0.22, false],
    [0.137, 0.17, true],
    [0.211, 0.13, false],
    [0.307, 0.09, true],
  ];
  let lpL = 0, lpR = 0;
  for (const [delaySec, gain, cross] of taps) {
    const shift = Math.round(delaySec * SCORE_RATE);
    const g = gain * wet;
    for (let i = 0; i < len; i++) {
      const from = (i - shift + len) % len;
      const sL = cross ? srcR[from] : srcL[from];
      const sR = cross ? srcL[from] : srcR[from];
      lpL += (sL - lpL) * 0.52;
      lpR += (sR - lpR) * 0.52;
      left[i] += lpL * g;
      right[i] += lpR * g;
    }
  }
}

function encodeStereoWav(left, right, peak = 0.72) {
  const frames = left.length;
  let max = 1e-6;
  for (let i = 0; i < frames; i++) {
    max = Math.max(max, Math.abs(left[i]), Math.abs(right[i]));
  }
  const scale = (peak / max) * 32767;
  const dataBytes = frames * 4;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const writeAscii = (offset, text) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, SCORE_RATE, true);
  view.setUint32(28, SCORE_RATE * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (let i = 0; i < frames; i++) {
    const l = Math.max(-32767, Math.min(32767, Math.round(left[i] * scale)));
    const r = Math.max(-32767, Math.min(32767, Math.round(right[i] * scale)));
    view.setInt16(offset, l, true);
    view.setInt16(offset + 2, r, true);
    offset += 4;
  }
  return buffer;
}

// District 1: Shuiting Gate —《信安晓雾》 (60 BPM, 8 bars = 32.0s)
function composeRiver() {
  const beat = 1.0;
  const totalBeats = 32;
  const frames = Math.round(totalBeats * beat * SCORE_RATE);
  const left = new Float32Array(frames);
  const right = new Float32Array(frames);
  const cache = new Map();
  const note = (key, make) => {
    if (!cache.has(key)) cache.set(key, make());
    return cache.get(key);
  };

  // Guqin open & stopped accompaniment (E3=52, G3=55, A3=57, B3=59, D4=62, E4=64, G4=67, A4=69, B4=71)
  const qinNotes = [
    // Bar 1-2 (Em pentatonic)
    [0, 52, 2.8, 0.44, -0.24], [1.5, 59, 2.0, 0.32, -0.18], [3, 64, 1.8, 0.30, -0.14],
    [4, 55, 2.6, 0.40, -0.24], [5.5, 62, 1.8, 0.30, -0.16], [7, 76, 1.8, 0.24, 0.26, true],
    // Bar 3-4 (G -> A -> Em)
    [8, 55, 2.4, 0.40, -0.22], [9.5, 62, 1.6, 0.28, -0.15], [11, 67, 1.6, 0.27, -0.10],
    [12, 57, 2.5, 0.38, -0.22], [13.5, 64, 1.8, 0.30, -0.14], [15, 79, 1.8, 0.22, 0.28, true],
    // Bar 5-6 (Rising over the painted bridge)
    [16, 52, 2.6, 0.42, -0.24], [17.5, 59, 1.8, 0.31, -0.18], [19, 67, 1.6, 0.28, -0.12],
    [20, 57, 2.4, 0.38, -0.22], [21.5, 62, 1.8, 0.30, -0.15], [23, 81, 1.8, 0.22, 0.25, true],
    // Bar 7-8 (Settling back to the misty water)
    [24, 55, 2.4, 0.40, -0.22], [25.5, 59, 1.8, 0.30, -0.16], [27, 64, 1.6, 0.28, -0.12],
    [28, 50, 2.2, 0.38, -0.24], [29.5, 57, 1.6, 0.29, -0.18], [30.5, 52, 2.6, 0.38, -0.20],
  ];
  for (const [b, midi, dur, gain, pan, harmonic] of qinNotes) {
    const clip = note(`q:${midi}:${dur}:${Boolean(harmonic)}`, () => guqin(midi, dur * beat, { harmonic: Boolean(harmonic), slide: harmonic ? 0 : -0.008 }));
    placeStereo(left, right, b * beat, clip, gain, pan);
  }

  // Jiangnan xiao melody
  const xiaoLine = [
    [1.0, 71, 1.8, 69], [3.0, 74, 0.9, 0], [4.0, 76, 2.3, 74], [6.5, 74, 1.2, 0],
    [8.5, 71, 1.4, 0], [10.0, 69, 0.9, 0], [11.0, 67, 2.4, 69],
    [14.5, 69, 1.3, 0], [16.0, 71, 1.8, 69], [18.0, 76, 1.8, 74], [20.0, 79, 1.4, 0], [21.5, 76, 2.0, 0],
    [24.5, 74, 1.3, 76], [26.0, 71, 1.4, 0], [27.5, 69, 1.3, 0], [29.0, 64, 2.4, 67],
  ];
  for (const [b, midi, dur, grace] of xiaoLine) {
    const clip = note(`x:${midi}:${dur}:${grace}`, () => bambooFlute(midi, dur * beat, false, grace));
    placeStereo(left, right, b * beat, clip, 0.44, 0.20);
  }

  applyCircularReverb(left, right, 0.30);
  return encodeStereoWav(left, right, 0.68);
}

// District 2: Huizhou Print Workshop —《坊巷丹青》 (84 BPM, 12 bars ≈ 34.29s)
function composeHuizhou() {
  const beat = 60 / 84;
  const totalBeats = 48;
  const frames = Math.round(totalBeats * beat * SCORE_RATE);
  const left = new Float32Array(frames);
  const right = new Float32Array(frames);
  const cache = new Map();
  const note = (key, make) => {
    if (!cache.has(key)) cache.set(key, make());
    return cache.get(key);
  };

  // Warm bass guqin foundation (D3=50, F#3=54, G3=55, A3=57, B3=59, D4=62)
  const bassBars = [50, 57, 59, 54, 55, 50, 57, 62, 59, 55, 57, 50];
  bassBars.forEach((midi, bar) => {
    const b = bar * 4;
    placeStereo(left, right, b * beat, note(`qb:${midi}`, () => guqin(midi, 2.4 * beat)), 0.34, -0.22);
    placeStereo(left, right, (b + 2.5) * beat, note(`qb2:${midi + 7}`, () => guqin(midi + 7, 1.3 * beat)), 0.22, -0.15);
    if (bar % 2 === 1) {
      placeStereo(left, right, (b + 3.5) * beat, note('tap0', () => woodTap(false)), 0.24, 0.08);
    } else if (bar % 4 === 0) {
      placeStereo(left, right, (b + 2) * beat, note('tap1', () => woodTap(true)), 0.20, -0.06);
    }
  });

  // Lively Huizhou pipa motif (D major pentatonic: 62 D4, 64 E4, 66 F#4, 69 A4, 71 B4, 74 D5, 76 E5, 78 F#5, 81 A5)
  const pipaNotes = [
    // Phrase A (Bars 1-4)
    [0, 69, 0.9], [1, 74, 0.5], [1.5, 76, 0.5], [2, 78, 1.0], [3, 74, 0.9],
    [4, 71, 0.9], [5, 74, 0.5], [5.5, 71, 0.5], [6, 69, 1.4], [7.5, 66, 0.5],
    [8, 64, 0.9], [9, 66, 0.5], [9.5, 69, 0.5], [10, 74, 1.0], [11, 71, 0.9],
    [12, 69, 1.5], [13.5, 66, 0.5], [14, 62, 1.8],
    // Phrase B (Bars 5-8: market bustle & colour blocks)
    [16, 66, 0.5], [16.5, 69, 0.5], [17, 74, 0.9], [18, 76, 0.5], [18.5, 78, 0.5], [19, 81, 1.0],
    [20, 78, 0.9], [21, 76, 0.5], [21.5, 74, 0.5], [22, 71, 1.0], [23, 74, 0.9],
    [24, 76, 0.9], [25, 74, 0.5], [25.5, 71, 0.5], [26, 69, 1.0], [27, 66, 0.9],
    [28, 64, 0.9], [29, 69, 0.9], [30, 74, 1.8],
    // Phrase C (Bars 9-12: Xu Guo Arch vista & return)
    [32, 71, 0.9], [33, 74, 0.9], [34, 78, 1.0], [35, 81, 0.9],
    [36, 78, 0.5], [36.5, 76, 0.5], [37, 74, 0.9], [38, 71, 1.0], [39, 69, 0.9],
    [40, 66, 0.9], [41, 69, 0.5], [41.5, 74, 0.5], [42, 71, 1.0], [43, 69, 0.9],
    [44, 66, 0.9], [45, 64, 0.9], [46, 62, 1.9],
  ];
  for (const [b, midi, dur] of pipaNotes) {
    const accent = (b % 2 === 0) ? 1.08 : 0.86;
    const clip = note(`p:${midi}:${dur}:${accent}`, () => pipa(midi, dur * beat, accent));
    placeStereo(left, right, b * beat, clip, 0.44, 0.26);
  }

  // Dizi bamboo flute lyrical counter-phrases
  const diziLine = [
    [6.0, 76, 1.4, 74], [7.5, 78, 0.5, 0], [8.0, 76, 1.8, 0], [10.0, 74, 1.8, 76],
    [22.0, 78, 1.8, 76], [24.0, 81, 1.4, 0], [25.5, 78, 1.4, 0], [27.0, 74, 2.4, 76],
    [34.0, 74, 1.8, 71], [36.0, 76, 1.8, 0], [38.0, 74, 1.8, 0],
    [42.0, 71, 1.4, 74], [43.5, 69, 1.4, 0], [45.0, 69, 2.2, 66],
  ];
  for (const [b, midi, dur, grace] of diziLine) {
    const clip = note(`d:${midi}:${dur}:${grace}`, () => bambooFlute(midi, dur * beat, true, grace));
    placeStereo(left, right, b * beat, clip, 0.36, -0.22);
  }

  applyCircularReverb(left, right, 0.24);
  return encodeStereoWav(left, right, 0.70);
}

// District 3: Nankong Reading Hall —《银杏夜读》 (56 BPM, 8 bars ≈ 34.29s)
function composeTemple() {
  const beat = 60 / 56;
  const totalBeats = 32;
  const frames = Math.round(totalBeats * beat * SCORE_RATE);
  const left = new Float32Array(frames);
  const right = new Float32Array(frames);
  const cache = new Map();
  const note = (key, make) => {
    if (!cache.has(key)) cache.set(key, make());
    return cache.get(key);
  };

  // Scholarly guqin (C3=48, G3=55, A3=57, C4=60, D4=62, E4=64, G4=67, A4=69, C5=72)
  const qin = [
    [0, 48, 3.2, 0.46, -0.20], [1.5, 55, 2.4, 0.34, -0.14], [3, 60, 2.0, 0.32, -0.10],
    [4, 57, 3.0, 0.42, -0.20], [5.5, 64, 2.2, 0.31, -0.12], [7, 67, 1.8, 0.28, -0.08],
    [8, 53, 2.8, 0.38, -0.22], [9.5, 60, 2.0, 0.30, -0.14], [11, 62, 1.8, 0.28, -0.10],
    [12, 55, 3.2, 0.42, -0.20], [14, 62, 2.2, 0.30, -0.12],
    [16, 48, 3.0, 0.44, -0.20], [17.5, 55, 2.2, 0.33, -0.14], [19, 64, 2.0, 0.30, -0.10],
    [20, 57, 3.0, 0.40, -0.20], [21.5, 60, 2.0, 0.30, -0.14], [23, 69, 1.8, 0.28, -0.08],
    [24, 55, 2.8, 0.40, -0.20], [25.5, 62, 2.0, 0.30, -0.14], [27, 64, 1.8, 0.28, -0.10],
    [28, 48, 3.4, 0.44, -0.20], [29.5, 55, 2.2, 0.32, -0.14], [30.5, 60, 2.4, 0.34, -0.10],
  ];
  for (const [b, midi, dur, gain, pan] of qin) {
    const clip = note(`tq:${midi}:${dur}`, () => guqin(midi, dur * beat, { slide: -0.006 }));
    placeStereo(left, right, b * beat, clip, gain, pan);
  }

  // Nankong jade chimes & guqin harmonics glistening like lantern light on ginkgo leaves
  const chimes = [
    [0, 72, 0.28, 0.30], [4, 76, 0.24, -0.28], [8, 74, 0.24, 0.30], [12, 79, 0.26, -0.30],
    [16, 81, 0.24, 0.28], [20, 76, 0.24, -0.28], [24, 74, 0.24, 0.30], [28, 72, 0.28, -0.26],
  ];
  for (const [b, midi, gain, pan] of chimes) {
    placeStereo(left, right, b * beat, note(`jc:${midi}`, () => jadeChime(midi, 3.0)), gain, pan);
  }

  // Warm evening xiao cantilena
  const xiao = [
    [2.0, 67, 2.0, 64], [4.0, 69, 2.2, 0], [6.5, 72, 1.5, 0],
    [8.5, 74, 1.8, 72], [10.5, 72, 1.5, 0], [12.0, 67, 2.8, 69],
    [17.0, 72, 2.0, 69], [19.0, 76, 2.0, 74], [21.0, 74, 1.8, 0], [23.0, 69, 2.0, 72],
    [25.5, 67, 1.8, 0], [27.5, 62, 1.5, 64], [29.0, 60, 2.6, 62],
  ];
  for (const [b, midi, dur, grace] of xiao) {
    const clip = note(`tx:${midi}:${dur}:${grace}`, () => bambooFlute(midi, dur * beat, false, grace));
    placeStereo(left, right, b * beat, clip, 0.42, 0.18);
  }

  applyCircularReverb(left, right, 0.34);
  return encodeStereoWav(left, right, 0.68);
}

const COMPOSERS = {
  river: composeRiver,
  huizhou: composeHuizhou,
  temple: composeTemple,
};

export function renderDistrictScore(district) {
  const compose = COMPOSERS[district];
  return compose ? compose() : null;
}
