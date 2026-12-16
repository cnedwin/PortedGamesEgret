// One mono sample per instrument, built on first use and pitched by Web
// Audio. The bank is local to an audio context. No network or worklets.
const rate = 24000, tau = 2 * Math.PI;
const { sin, exp } = Math;
const partials = {
  // Reference MIDI key, seconds, sample function (elapsed seconds, radians,
  // noise). Harmonics fade independently, so the attack is brighter than
  // the body even on short notes.
  pipa: [66, 1.1, (t, p, n) => {
    p += .33 * (1 - exp(-95 * t));
    const pick = .29 * sin(5.02 * p) + .16 * sin(7.04 * p) + .2 * sin(9.07 * p) + .32 * n * exp(-108 * t);
    const wire = .33 * sin(p * 2.003) + .24 * sin(p * 3.007) + .13 * sin(4.011 * p);
    return exp(-3 * t) * (.68 * sin(p) + .19 * sin(p * 1.004) + wire * exp(-3.8 * t) + pick * exp(-16 * t));
  }],
  // A cushioned, slightly beating pair of strings under the soloist.
  strings: [64, 1.6, (t, p) => {
    const bow = .52 * sin(.997 * p) + .4 * sin(1.004 * p) + .22 * sin(2 * p) + .12 * sin(3.01 * p);
    return bow * (.84 + .1 * sin(21 * t)) * exp(-.42 * t);
  }],
  dizi: [69, 2.6, (t, p, n) => {
    const air = 1 - exp(-6 * t), vibrato = sin(tau * 5.3 * t) * air;
    p += 3.7 * exp(-36 * t) + .38 * vibrato;
    return (.91 + .073 * vibrato - .14 * air) *
      (.75 * sin(p) + .22 * sin(2 * p) + .135 * sin(3 * p) + .071 * sin(5 * p)) +
      (.11 * exp(-45 * t) + .017) * n;
  }],
  bass: [38, 1.08, (t, p) => {
    p += .36 * (1 - exp(-72 * t));
    return exp(-2.6 * t) * (.72 * sin(p) + .35 * sin(p * 2) + .21 * exp(-8 * t) * sin(3 * p));
  }],
  glass: [81, 1.15, (t, p) =>
    .76 * exp(-4.5 * t) * sin(p) + .21 * exp(-10 * t) * sin(2.01 * p) +
    .16 * exp(-19 * t) * sin(3.98 * p)],
  drum: [36, .38, (t, p, n) => {
    p += 10.2 * (1 - exp(-78 * t));
    return exp(-12 * t) * (.91 * sin(p) + .35 * exp(-22 * t) * sin(2.15 * p)) + .18 * n * exp(-150 * t);
  }],
  block: [62, .18, (t, p, n) =>
    exp(-40 * t) * (.8 * sin(p * 1.93) + .37 * sin(p * 3.92) + .24 * n)],
  gong: [50, 1.95, (t, p, n) => {
    p += 5 * exp(-8 * t);
    const rim = sin(5.42 * p) + sin(6.37 * p) + sin(7.11 * p) + sin(10.31 * p) + sin(13.53 * p);
    return .127 * exp(-4.72 * t) * rim + exp(-2.3 * t) * (.31 * sin(p) + .28 * sin(1.52 * p) + .19 * sin(2.06 * p) +
      .16 * sin(2.31 * p) + .15 * sin(3.55 * p) + .12 * sin(4.79 * p) + .2 * n * exp(-26 * t));
  }],
  sand: [60, .14, (t, p, n, prev) => .48 * (n - prev) * exp(-29 * t)],
  brush: [60, .42, (t, p, n, prev) => .55 * (n + prev) * exp(-12 * t)],
  drop: [69, .45, (t, p) => exp(-9 * t) * (.87 * sin(p) + .14 * sin(2 * p))],
  boing: [57, .54, (t, p) => {
    p += 1.5 * exp(-10 * t) * sin(tau * 16 * t);
    return exp(-6 * t) * (.77 * sin(p) + .23 * sin(2 * p) + .1 * sin(3 * p));
  }],
};

export function sampleBank(context) {
  const samples = new Map();
  return function get(name) {
    if (samples.has(name)) return samples.get(name);
    const [key, seconds, waveform] = partials[name];
    const buffer = context.createBuffer(1, Math.round(seconds * rate), rate);
    const data = buffer.getChannelData(0);
    const frequency = 440 * 2 ** ((key - 69) / 12);
    let seed = 23457, prev = 0;
    for (let i = 0; i < data.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const n = seed / 2147483648 - 1;
      const t = i / rate;
      data[i] = waveform(t, tau * frequency * t, n, prev) * Math.min(1, (data.length - i) / 240);
      prev = n;
    }
    const sample = { key, buffer };
    samples.set(name, sample);
    return sample;
  };
}
