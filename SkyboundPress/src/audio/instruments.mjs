// Original, mono source samples. The mixer positions the players across the stereo field.
// A fixed seed keeps the fibre and breath textures identical on a replay.
export const RATE = 32000;
const tau = 2 * Math.PI;
const buffer = seconds => new Float32Array(Math.round(RATE * seconds));
const at = seconds => Math.round(seconds * RATE);
const decay = seconds => Math.exp(-1 / (seconds * RATE));

function noise(seed) {
  return () => {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    return seed / 2147483648;
  };
}

// A room small enough for the type benches. The long tails belong to the instruments.
function finish(out, peak, room = 0) {
  const wall = at(.029), rafters = at(.061);
  let loudest = 0;
  for (let i = 0; i < out.length; i++) {
    if (room && i >= rafters) out[i] += room * (out[i - wall] - .71 * out[i - rafters]);
    out[i] *= Math.min(1, i / 20, (out.length - 1 - i) / 440);
    loudest = Math.max(loudest, Math.abs(out[i]));
  }
  const scale = peak / loudest;
  for (let i = 0; i < out.length; i++) out[i] *= scale;
  return out;
}

// Ring each mode separately. Stiff strings beat against a second course, with
// much shorter treble decay. Ceramic and bronze overtones need no common pitch.
function ring(out, hz, modes, start = 0) {
  for (const [ratio, level, time] of modes) {
    const step = tau * hz * ratio / RATE, fall = decay(time);
    const length = Math.min(out.length - start, at(time * 7));
    let amp = level;
    for (let i = 0; i < length; i++) {
      out[i + start] += amp * Math.min(1, i / 68) * Math.sin(i * step);
      amp *= fall;
    }
  }
}

function silk(hz, low) {
  const out = buffer(low ? 1.15 : 1.25);
  ring(out, hz, low
    ? [[1,1,.33],[2,.65,.24],[3.002,.39,.16],[4.01,.21,.1],[5.014,.08,.09]]
    : [[1,.93,.26],[2.002,.54,.17],[3.009,.31,.112],[4.018,.12,.13],[6.061,.17,.057],[8.145,.1,.033]]);
  ring(out, hz * 1.004, [[1,.36,.27],[2,.14,.24],[3.01,.16,.087]], at(.002));
  // A short pick against the soundboard.
  const next = noise(91);
  for (let i = 0; i < 520; i++) out[i] += next() * .16 * (1 - i / 520) ** 3;
  return finish(out, low ? .58 : .55, .17);
}

function bamboo() {
  const out = buffer(1.07), next = noise(76);
  let phase = 0, air = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    const vibrato = Math.sin(tau * 5.1 * t) * Math.min(1, t * 3);
    const swell = Math.min(1, t * 16) * Math.exp(-1.3 * t) * Math.min(1, (1.07 - t) * 2.6);
    phase += tau * 440 / RATE * (1 - .043 * Math.exp(-45 * t) + .0047 * vibrato);
    air += (next() - air) * .29;
    const reed = Math.sin(phase) + .24 * Math.sin(phase * 2) + .073 * Math.sin(phase * 3);
    out[i] = swell * (reed * (.93 + .07 * vibrato) + air * (.08 + .57 * Math.exp(-23 * t)));
  }
  return finish(out, .37, .16);
}

function bronze() {
  const out = buffer(1.55);
  ring(out, 660, [[1,1,.38],[1.005,.43,.4],[2.018,.33,.21],[2.79,.14,.086],[4.13,.08,.06]]);
  return finish(out, .47, .18);
}

function drop() {
  const out = buffer(.29);
  ring(out, 660, [[1,1,.061],[2,.63,.036],[3.96,.18,.025]]);
  for (let i = 0; i < at(.056); i++) {
    const t = i / RATE;
    out[i] += .67 * Math.sin(tau * (460 + 4700 * t) * t) * Math.exp(-77 * t);
  }
  return finish(out, .52, .11);
}

// Separate transients for leather drum, paw on pear wood, and the flat stamp.
// A small delayed rebound is the loose type hitting its frame.
function strike(kind) {
  const drum = kind === 'drum', stamp = kind === 'stamp';
  const out = buffer(drum ? .38 : stamp ? .31 : .19), next = noise(21);
  const f = drum ? 95 : stamp ? 124 : 214;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    const phase = tau * f * (t + .006 * (1 - Math.exp(-120 * t)));
    out[i] = Math.sin(phase) * Math.exp(-(drum ? 13 : 31) * t)
      + (drum ? .12 : .27) * next() * Math.exp(-197 * t);
  }
  ring(out, f, drum
    ? [[1.53,.4,.058],[2.44,.21,.048]]
    : [[1.86,.63,.038],[3.17,.61,.023],[6.32,.28,.019],[11.18,.17,.009]]);
  if (!drum) ring(out, stamp ? 241 : 520, stamp
    ? [[1,.94,.045],[1.89,.7,.033],[3.62,.37,.018]]
    : [[1,.28,.021],[2.63,.29,.011]], at(stamp ? .047 : .018));
  return finish(out, stamp ? .79 : .61, .086);
}

// Shape filtered air into short fibre sounds, a folding page or a wind tunnel.
function brush(kind) {
  const wind = kind === 'wind', page = kind === 'page', snag = kind === 'snag';
  const out = buffer(wind ? .95 : page ? .34 : snag ? .32 : .19);
  const next = noise(409);
  let low = 0, high = 0, flutter = 0;
  for (let i = 0; i < out.length; i++) {
    const u = i / out.length, t = i / RATE, n = next();
    low += (n - low) * (wind ? .021 : .138);
    high += (n - high) * (wind ? .09 + .2 * u : snag ? .21 : .85 - .49 * u);
    flutter += (n - flutter) * .013;
    const grain = high - low + (snag ? 1.7 * low : 0);
    const arc = Math.sin(Math.PI * u);
    if (wind) out[i] = arc * (grain + .073 * Math.sin(tau * t * (215 + 69 * u))) * (1 + flutter);
    else if (page) out[i] = grain * (.48 + 1.9 * Math.abs(flutter)) *
      (Math.exp(-13 * t) + .49 * arc * (1 + Math.sin(32 * t)));
    else if (snag) out[i] = grain * Math.exp(-8 * t) * (1 + .3 * Math.sin(139 * t));
    else out[i] = grain * Math.min(1, u * 13) * (1 - u) ** 2;
  }
  if (page) ring(out, 188, [[1,.59,.036],[2.8,.33,.024]]);
  if (snag) ring(out, 168, [[1,1,.065],[1.51,.6,.03],[3.1,.35,.05]]);
  return finish(out, wind ? .42 : snag ? .79 : .57);
}

function fall() {
  const out = buffer(.38);
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE, p = tau * 371 * (1 - Math.exp(-4.2 * t)) / 4.2;
    out[i] = Math.min(1, t * 64) * Math.exp(-8 * t) * (Math.sin(p) + .45 * Math.sin(2 * p));
  }
  return finish(out, .41);
}

// These cadences must ring out even when the result page has stopped the game clock.
function cadence(final) {
  const out = buffer(final ? 2.05 : 1.15);
  const notes = final ? [0,7,12,14,19,14,12] : [7,12,14,19];
  for (const [i, note] of notes.entries()) {
    const t = final ? [0,.091,.18,.29,.4,.65,.85][i] : i * .087;
    const hz = (final ? 220 : 330) * 2 ** (note / 12);
    ring(out, hz, [[1,1,.21],[2.006,.39,.119],[3.025,.22,.08],[4.16,.12,.038]], at(t));
  }
  if (final) ring(out, 220, [[1,.94,.43],[1.5,.74,.35],[2,.54,.39]], at(.85));
  return finish(out, .62, .19);
}

export const SOUNDS = {
  silk: () => silk(440, false), bass: () => silk(146.832, true),
  bamboo, bronze, drop, fall,
  paw: () => strike('paw'), drum: () => strike('drum'), stamp: () => strike('stamp'),
  page: () => brush('page'), jump: () => brush('jump'), wind: () => brush('wind'), snag: () => brush('snag'),
  verse: () => cadence(false), finish: () => cadence(true)
};
