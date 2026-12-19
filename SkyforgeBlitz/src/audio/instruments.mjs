// Original offline instruments. All timing is local to a note, including its
// phase, so a pitch change never jumps to the phase of the previous note.
export const RATE = 32000;
export const hz = key => 440 * 2 ** ((key - 69) / 12);

export function stereo(seconds, wrap = false) {
  const length = Math.round(seconds * RATE);
  const left = new Float32Array(length), right = new Float32Array(length);
  let seed = 31681;
  const noise = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };

  // Pitch glides use integrated frequency. The extra partials die sooner
  // than the fundamental, keeping the attack audible above a busy battle.
  function note(at, duration, frequency, gain, pan = 0, voice = 'bell', glide = 0) {
    const count = Math.round(duration * RATE);
    const pad = voice === 'pad', horn = voice === 'horn' || voice === 'section', bass = voice === 'bass';
    const metal = voice === 'steel', pluck = voice === 'pluck', drum = voice === 'drum';
    const attack = pad ? 0.19 : horn ? 0.043 : bass ? 0.009 : pluck ? 0.003 : 0.001;
    const tail = Math.min(duration * 0.45, pad ? 0.38 : horn ? 0.16 : bass ? 0.046 : 0.023);
    const decay = pad ? 0.22 : horn ? 0.54 : bass ? 1.6 : drum ? 5.8 : pluck ? 5.5 : 3.9;
    const step = frequency * 2 * Math.PI / RATE;
    const bend = (glide * 2 * Math.PI / RATE) / (2 * count);
    const peakL = gain * (1 - Math.max(pan, 0)), peakR = gain * (1 + Math.min(pan, 0));
    const factor = Math.exp(-decay / count);
    let env = 1, i = Math.round(at * RATE) % length;
    for (let k = 0; k < count; k++) {
      if (i === length) {
        if (!wrap) break;
        i = 0;
      }
      const t = k / RATE;
      const ramp = Math.min(1, t / attack, (count - 1 - k) / (RATE * tail));
      let p = k * (step + k * bend);
      let v;
      if (voice === 'section') {
        // Slightly spread horn desks with a brighter lip attack.
        const lip = p + 0.14 * Math.sin(28 * t) + 0.83 * Math.exp(-31 * t);
        const desk = p * 1.0044 + 0.17 * Math.sin(33 * t);
        v = 0.71 * Math.sin(lip) + 0.45 * Math.sin(desk) + 0.5 * Math.sin(2 * lip)
          + 0.31 * Math.sin(3 * desk) + env * (0.19 * Math.sin(4 * lip) + 0.21 * Math.sin(5 * desk) + 0.116 * Math.sin(7 * lip));
      } else if (horn) {
        p += Math.sin(30 * t) * 0.18 * Math.min(1, t * 3) - 0.7 * Math.exp(-40 * t);
        v = Math.sin(p) + 0.46 * Math.sin(2 * p) + (0.16 + 0.14 * env) * Math.sin(3 * p) + 0.09 * Math.sin(5 * p);
      } else if (pad) {
        v = Math.sin(p) + 0.37 * Math.sin(p * 1.004 + 0.8) + 0.29 * Math.sin(2.003 * p) + 0.12 * Math.sin(p * 3.006);
      } else if (bass) {
        v = Math.sin(p + env * 0.42 * Math.sin(p)) + 0.28 * Math.sin(2 * p) + env * 0.24 * Math.sin(p * 3);
      } else if (drum) {
        p += 17 * (1 - Math.exp(-39 * t));
        v = Math.sin(p) + 0.26 * env * Math.sin(2.12 * p);
      } else if (metal) {
        v = Math.sin(p) + 0.4 * Math.sin(1.486 * p) + env * (0.51 * Math.sin(2.75 * p) + 0.32 * Math.sin(4.21 * p));
      } else if (pluck) {
        v = Math.sin(p) + 0.56 * Math.sin(2.001 * p) + env * (0.26 * Math.sin(3 * p) + 0.19 * Math.sin(4.004 * p));
      } else {
        v = Math.sin(p) + 0.28 * Math.sin(2.006 * p) + env * 0.25 * Math.sin(3.982 * p);
      }
      const sample = v * env * ramp;
      left[i] += sample * peakL;
      right[i++] += sample * peakR;
      env *= factor;
    }
  }

  // Two independent, band-limited noise paths give the blast a wide tail.
  // The low frequencies of a shot stay centred via its pitched drum layer.
  function air(at, duration, gain, colour, pan = 0, rise = 0.001) {
    const count = Math.round(duration * RATE);
    const a = colour === 'boom' ? 0.079 : colour === 'sand' ? 0.28 : 0.68;
    const b = colour === 'boom' ? 0.009 : colour === 'sand' ? 0.069 : 0.27;
    const factor = Math.exp(-5.2 / Math.max(1, count - rise * RATE));
    let l = 0, r = 0, lowL = 0, lowR = 0, env = 1;
    let i = Math.round(at * RATE) % length;
    for (let k = 0; k < count; k++) {
      if (i === length) {
        if (!wrap) break;
        i = 0;
      }
      const sample = noise(), other = sample * 0.58 + noise() * 0.81;
      l += a * (sample - l);
      r += a * (other - r);
      lowL += b * (l - lowL);
      lowR += b * (r - lowR);
      const power = gain * env * Math.min(1, k / (rise * RATE), (count - 1 - k) / 128);
      left[i] += power * (l - lowL) * (1 - Math.max(0, pan));
      right[i++] += power * (r - lowR) * (1 + Math.min(0, pan));
      if (k >= rise * RATE) env *= factor;
    }
  }

  function finish(room = 0) {
    // Fold late reflections across the loop seam, without a silent gap.
    if (room) {
      const dryL = left.slice(), dryR = right.slice();
      for (let i = 0; i < length; i++) {
        left[i] += room * (dryR[(i + length - 1319) % length] + 0.64 * dryL[(i + length - 3847) % length] + 0.35 * dryR[(i + length - 7879) % length]);
        right[i] += room * (dryL[(i + length - 1753) % length] + 0.64 * dryR[(i + length - 4769) % length] + 0.35 * dryL[(i + length - 9119) % length]);
      }
    }
    for (let i = 0; i < length; i++) {
      left[i] = Math.tanh(left[i]);
      right[i] = Math.tanh(right[i]);
    }
    return [left, right];
  }

  return { note, air, finish };
}
