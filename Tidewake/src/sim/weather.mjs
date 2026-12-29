// Moving rain cells and tidal streams. Positions are metres, currents are
// velocities over the ground, and wind is the direction the air travels.
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => {
  const k = clamp(x);
  return k * k * (3 - 2 * k);
};
const cells = {
  fair: { radius: 0, offset: 0, spread: 0, shear: 0, spin: 0, stress: 0 },
  rain: { radius: 28, offset: 4, spread: 3, shear: 0.32, spin: 0, stress: 0.035 },
  typhoon: { radius: 23, offset: 8, spread: 4, shear: 1.14, spin: 0.94, stress: 0.153 },
  spout: { radius: 10, offset: 2, spread: 4, shear: 0.79, spin: 1.57, stress: 0.41 },
};

export function createWeather(seed = 7, pattern = 'fair') {
  const { radius, offset, spread } = cells[pattern];
  const phase = (Math.imul(seed ^ 0x13fc1, 2246822519) >>> 0) * ((2 * Math.PI) / 4294967296);
  const turn = Math.cos(phase) < 0 ? -1 : 1;
  const center = { x: turn * offset + spread * Math.sin(phase), z: -103 + 5 * Math.sin(phase) };
  return {
    pattern,
    phase,
    turn,
    center,
    radius,
    distance: Math.hypot(center.x, center.z),
    cloud: 0.1,
    rain: 0,
    flash: 0,
    swirl: 0,
    warning: false,
    danger: 0,
    currentX: 0,
    currentZ: 0,
    windScale: 1,
    reef: 1,
    initialWind: null,
  };
}

function sampleCurrent(ship, w, t, cell, gust, observer) {
  const dx = ship.x - w.center.x,
    dz = ship.z - w.center.z;
  const d = Math.hypot(dx, dz);
  // The strongest rotation is in the wall of the vortex. Its centre has
  // no singularity, so a stationary hull can always turn and sail out.
  const local = cell.radius ? smooth(1.44 * (1 - d / cell.radius)) : 0;
  const spin = (cell.spin * w.turn * local) / Math.max(d, 0.35 * cell.radius, 1);
  const tide = w.phase + t * 0.125 - 0.019 * ship.z;
  const stream = 0.14 + 0.19 * Math.sin(0.018 * ship.z) ** 2;
  const channel = w.openSea ? 1 : smooth((33 - Math.abs(ship.x)) / 9);
  const sheltered = w.openSea ? 1 : smooth((ship.z + (w.channelLength ?? 180)) / 29) * smooth((40 - ship.z) / 23);
  ship.currentX = (stream * Math.sin(tide) - spin * dz) * channel * sheltered;
  ship.currentZ = (0.12 * Math.cos(tide * 0.82) - 0.08 + spin * dx) * sheltered;
  ship.exposure = local;
  ship.windScale = 0.99 + gust * 0.065 + local * (0.17 + 0.1 * gust);
  if (ship.index === observer) {
    w.windScale = ship.windScale;
    w.distance = d;
    w.currentX = ship.currentX;
    w.currentZ = ship.currentZ;
    w.danger = local;
  }
}

function strain(ship, cell, dt) {
  // Reefing by half spills the gusts. A bounded amount of running rigging
  // can tear loose. Waiting out a squall cannot strand a damaged vessel.
  const canvas = Math.max(0, ship.sail * 2 - 1);
  if (!canvas || !ship.exposure) return;
  const worn = ship.weatherWear ?? 0;
  const delta = (1 - worn) * (1 - Math.exp(-cell.stress * ship.exposure * canvas ** 2 * dt));
  ship.weatherWear = worn + delta;
  ship.hp -= Math.min(Math.max(0, ship.hp - 1), ship.maxHp * 0.21 * delta);
  ship.sailHp = Math.max(0, ship.sailHp - 0.26 * delta);
}

/** Called only for opted-in voyages. Never consult wall time or global random state. */
export function stepWeather(v, dt) {
  const { weather: w, t } = v;
  const cell = cells[w.pattern];
  const { turn, phase } = w;
  w.initialWind ??= v.wind;
  const gust = Math.sin(phase + t * 0.37);
  w.center.x = turn * cell.offset + cell.spread * Math.sin(t * 0.115 + phase);
  w.center.z = (w.channelLength ? -w.channelLength * 0.57 : -103) + 5 * Math.sin(phase + t * 0.064);
  for (const ship of v.ships) {
    if (ship.hp <= 0) continue;
    sampleCurrent(ship, w, t, cell, gust, v.active);
    strain(ship, cell, dt);
  }

  // The cloud bank is visible before the warning. The approach from the
  // harbour leaves at least 25 metres to reef or turn away from the core.
  const margin = w.distance - w.radius;
  const pilot = v.ships[v.active];
  const bank = cell.radius
    ? smooth((48 - margin) / 49) * smooth((pilot.z + Math.max(167, (w.channelLength ?? 180) - 13)) / 20)
    : 0;
  const ahead = (w.center.x - pilot.x) * Math.sin(pilot.yaw) - (w.center.z - pilot.z) * Math.cos(pilot.yaw);
  w.warning = !!cell.radius && margin < 26 && (ahead > 0 || margin < 6);
  w.reef = w.warning ? 0.5 : 1;
  w.swirl = cell.spin ? bank : 0;
  w.cloud = 0.09 + 0.09 * Math.cos(phase + t * 0.09) ** 2 + 0.82 * bank;
  w.rain = bank * (w.pattern === 'spout' ? 0.63 : 1);
  // One short sheet-lightning pulse per storm cycle, with a smooth decay.
  const strike = (t + phase) % 7.6;
  w.flash = w.rain * Math.exp(-9 * strike) * smooth(strike * 24);

  const front = Math.tanh((w.center.z - pilot.z) / 13);
  const prevailing = 0.51 * w.initialWind + 0.64 * Math.sin(phase + t * 0.147);
  const desired = prevailing + 0.12 * gust + turn * cell.shear * bank * front;
  const error = Math.atan2(Math.sin(desired - v.wind), Math.cos(desired - v.wind));
  v.wind += error * (1 - Math.exp(-dt * (0.31 + 0.18 * bank)));
}

// Weather in a compressed encounter is an authored forecast, not a navigation
// service. Keep the original campaign sequence. Use passage days for seasons.
export function forecast(c, dest) {
  const cycle = ['fair', 'rain', 'typhoon', 'spout'];
  if (c.port < 4 && dest < 4) return cycle[(dest - c.port + 3 + c.day) % 4];
  const p = dest >= 4 ? dest : c.port;
  const month = Math.floor((c.world.day % 360) / 30);
  const roll = (Math.imul(37, c.day + 1) + 17 * c.port + 29 * dest + 13 * month) % 12;
  const tropical = [4, 5, 6, 7, 8, 9, 10, 11, 18, 19, 24, 25, 27].includes(p);
  const wet = [5, 10, 11, 27].includes(p) ? month < 4 || month > 9 : month >= 5 && month <= 9;
  if (tropical && wet && roll < 2) return 'typhoon';
  if (roll === 11) return 'spout';
  if (roll < ([8, 9, 17, 22, 23].includes(p) ? 1 : wet && tropical ? 7 : 4)) return 'rain';
  return 'fair';
}
