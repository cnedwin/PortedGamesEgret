// Physical noises only. Generate once per Egret mixer and let that mixer
// own decoding, output unlock, voices, visibility handling and disposal.
import { encodeWav } from '@egret/engine/kit';
import { obscured } from '../sim/seamanship.mjs';

const hz = 16000;
const { min, max, cos, sin, PI, abs, sqrt, exp } = Math;
const clamp = (x) => min(1, max(0, x));
const blend = { fade: 0.18 }, release = { fade: 0.032 };
const wash = 0, canvas = 1, deck = 2, pass = 3;

function samples(effect) {
  const count = [67840, 7040, 6016, 4928][effect];
  const overlap = effect === wash ? 4800 : 0;
  const data = new Float32Array(count + overlap);
  let seed = 9467 + 17713 * effect;
  let low = 0, chest = 0, spray = 0, cloth = 0, y1 = 0, y2 = 0, swell = 0, body = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / hz;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const air = seed / 2147483648 - 1;
    // Separate the roll against the planking from spray, cloth and air.
    chest += 0.071 * (air - chest);
    low += 0.015 * (chest - low);
    spray += 0.59 * (air - spray);
    cloth += 0.23 * (spray - cloth);
    const rumble = chest - low, hiss = spray - cloth;
    body += 0.081 * (rumble - body);
    if (effect === wash) {
      if (i % 32 === 0) swell = 0.58 + 0.24 * sin(3.23 * t) + 0.13 * sin(5.77 * t + 0.5);
      data[i] = body * (0.64 + 1.11 * swell) + 0.42 * rumble * swell + 0.26 * (cloth - chest) * swell ** 2 + 0.14 * hiss * swell ** 3;
    } else if (effect === canvas) {
      // A broad pull followed by two diminishing snaps at the free edge.
      const flutter = t - 0.138, tail = t - 0.237;
      const pull = t * 25 * exp(-18 * t);
      const folds = (flutter > 0 ? flutter * 115 * exp(-52 * flutter) : 0)
        + (tail > 0 ? tail * 60 * exp(-57 * tail) : 0);
      data[i] = (2.1 * rumble + 0.82 * cloth) * (pull + folds) + hiss * (pull * 0.28 + folds * 0.48);
    } else if (effect === deck) {
      // Heels on hollow boards and a sliding line, underneath the reload.
      const step = t < 0.173 ? t : t - 0.173;
      const heel = min(1, 250 * step) * exp(-34 * step) * (t < 0.173 ? 1 : 0.68);
      const rub = t * 9 * exp(-12 * t);
      // A short, damped board resonance survives the initial heel tap.
      const board = 1.966 * y1 - 0.970225 * y2 + 0.0041 * air * heel;
      y2 = y1;
      y1 = board;
      data[i] = board + (1.84 * body + 0.42 * cloth + 0.13 * hiss) * heel + 0.17 * hiss * rub;
    } else {
      // A moving resonance in turbulent air, with a short pressure peak
      // at closest approach. Excite it with noise, never a pitched oscillator.
      const side = Math.tanh((t - 0.122) * 21);
      const f = 1510 - 642 * side + 44 * sin(t * 63);
      const band = 1.926 * cos(2 * PI * f / hz) * y1 - 0.927369 * y2 + 0.037 * air;
      y2 = y1;
      y1 = band;
      const pressure = 1 / (1 + ((t - 0.12) * 24) ** 2);
      data[i] = (band * 1.46 + hiss * 0.49 + rumble * pressure * 1.8) * pressure;
    }
  }
  // Blend the tail over the leading samples. The last frame of the loop
  // and its successor then come from adjacent samples of the same noise.
  for (let i = 0; i < overlap; i++) {
    const k = i * PI / (2 * overlap);
    data[i] = cos(k) * data[count + i] + sin(k) * data[i];
  }
  let peak = 0;
  for (let i = 0; i < count; i++) {
    if (!overlap) data[i] *= min(1, i / 96, (count - 1 - i) / 256);
    peak = max(peak, abs(data[i]));
  }
  const gain = 0.74 / peak;
  for (let i = 0; i < count; i++) data[i] *= gain;
  return encodeWav([data.subarray(0, count)], hz);
}

export function createSeaSound(mixer) {
  const sounds = [], voices = [], heard = new WeakSet();
  for (let i = 0; i < 4; i++) {
    mixer.decode(samples(i)).then((sound) => { sounds[i] = sound; }).catch((cause) => {
      if (mixer.state !== 'closed') console.warn('Tidewake sea effect', cause);
    });
  }

  let voyage, ship, previous = -1, mixAt, tension, broadside, trimAt, passAt, from, to;
  function stop() {
    if (!voyage) return;
    for (let i = 0; i < voices.length; i++) {
      voices[i]?.stop(mixer.state === 'running' ? release : undefined);
      voices[i] = null;
    }
    voyage = ship = null;
    previous = -1;
  }

  function play(id, volume, rate, pan) {
    if (!sounds[id]) return;
    voices[id] = mixer.play(sounds[id], {
      loop: id === wash, fadeIn: id === wash ? 0.32 : 0, maxInstances: 1, volume, rate, pan,
    });
  }

  // Pan from the listener's actual starboard axis. Only a hostile round
  // with enough travel left to skim past the hull can open a pass.
  function flyby(v, s, time) {
    const age = time - passAt;
    if (age < 0.52) {
      const voice = voices[pass];
      if (voice?.state === 'playing') voice.setPan(from + (to - from) * clamp(age / 0.224));
      return;
    }
    let nearest = 3.4, candidate;
    const rightX = cos(s.yaw), rightZ = sin(s.yaw);
    for (let i = 0; i < v.shots.length; i++) {
      const shot = v.shots[i];
      if (!shot.enemy || heard.has(shot)) continue;
      const x = shot.x - s.x, z = shot.z - s.z;
      if (x * x + z * z > 144) continue;
      const speed = shot.ammo === 'heavy' ? 29 : shot.ammo === 'chain' ? 32 : shot.ammo === 'grape' ? 34 : 38;
      const dx = sin(shot.yaw) - rightZ * s.speed / speed;
      const dz = -cos(shot.yaw) + rightX * s.speed / speed;
      const length = sqrt(dx * dx + dz * dz);
      const along = -(x * dx + z * dz) / (length * length);
      if (along <= 0 || along > speed * 0.15 || shot.range - shot.traveled < along) continue;
      const cross = dx * rightX + dz * rightZ;
      const half = s.beam / 2 + abs(cross) * (s.length - s.beam) / (2 * length);
      const clearance = abs(x * dz - z * dx) / length - half;
      if (clearance < 0.1 || clearance >= nearest) continue;
      if (obscured(v, shot.x, shot.z, shot.x + along * sin(shot.yaw), shot.z - along * cos(shot.yaw))) continue;
      nearest = clearance;
      candidate = shot;
      const side = x * rightX + z * rightZ;
      from = 1.8 * clamp(0.5 + side / 10) - 0.9;
      to = 1.8 * clamp(0.5 + (side + cross * speed * 0.224) / 10) - 0.9;
    }
    if (candidate) {
      passAt = time;
      heard.add(candidate);
      // Mark the whole fan, even across a pause and a mixer restart.
      if (candidate.ammo === 'grape') {
        for (let i = 0; i < v.shots.length; i++) {
          const shot = v.shots[i];
          if (shot.ammo === 'grape' && shot.shipIndex === candidate.shipIndex && shot.side === candidate.side)
            heard.add(shot);
        }
      }
      const rate = candidate.ammo === 'heavy' ? 0.85 : candidate.ammo === 'grape' ? 1.14 : 1;
      play(pass, 0.39 - 0.074 * nearest, rate, from);
    }
  }

  function update(v, enabled) {
    const s = v?.ships?.[v.active];
    if (!enabled || !s || s.hp <= 0 || v.status !== 'sailing' || mixer.state !== 'running') {
      stop();
      return;
    }
    const time = v.t;
    if (v !== voyage || time < previous) stop();
    if (previous === time && ship === s) return;
    const relative = v.wind - s.yaw;
    const load = s.sail * s.sailHp * max(0, cos(relative - s.sailAngle));
    if (s !== ship) {
      ship = s;
      voyage = v;
      mixAt = trimAt = time;
      passAt = -Infinity;
      tension = load;
      broadside = s.broadside?.t;
    }
    previous = time;

    // Automation runs at most eight times a second and only on this voice.
    // The music, gun and interface effects remain under their own controls.
    if (time >= mixAt) {
      mixAt = time + 0.125;
      const way = clamp(s.speed / s.topSpeed), wind = sin(relative);
      const volume = 0.084 + way * 0.137 + 0.048 * clamp(v.weather?.rain ?? 0);
      const rate = 0.81 + way * 0.28, pan = 0.19 * wind;
      const loop = voices[wash];
      if (loop?.state !== 'playing') play(wash, volume, rate, pan);
      else {
        if (abs(loop.volume - volume) > 0.003) loop.setVolume(volume, blend);
        if (abs(loop.rate - rate) > 0.012) loop.setRate(rate);
        if (abs(loop.pan - pan) > 0.022) loop.setPan(pan);
      }

      // A tautening sail makes a single pull, not one crack per tick.
      if (time >= trimAt && load - tension > 0.094) {
        play(canvas, 0.15 + load * 0.09, 0.9 + 0.19 * way, 0.54 * wind);
        trimAt = time + 1.46;
      }
      if (time < trimAt || load < tension) tension = load;
      else tension += 0.18 * (load - tension);
    }
    const bank = s.broadside;
    if (bank && bank.t !== broadside && time - bank.t >= 0.32) {
      broadside = bank.t;
      if (time - bank.t < 0.68) play(deck, 0.24, bank.side > 0 ? 1.03 : 0.94, bank.side * 0.47);
    }
    flyby(v, s, time);
  }
  return { update, stop };
}
