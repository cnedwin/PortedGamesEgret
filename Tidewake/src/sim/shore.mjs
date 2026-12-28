// The exposed strand is wider than the traversable ellipse. All solid
// scenery inside that ellipse appears in this simulation as a collision disc.
const routes = [
  [
    [-5.2, 3.1],
    [4.8, -2.8],
    [-2.3, -9],
  ],
  [
    [5.6, 3.4],
    [-4.8, -3.2],
    [2.2, -8.8],
  ],
  [
    [-6, 2.1],
    [2.4, -3.4],
    [-4.2, -8.2],
  ],
  [
    [4, 4.1],
    [-6, -2.6],
    [3.7, -8.6],
  ],
  // Landing, craft clue, second witness and a tidal cache. The high tide
  // shelf always lies north of the two dry clues, even in a steep harbour.
  [
    [-4.7, 4.2],
    [3.5, -1.9],
    [-3.1, -8.7],
  ], // Manila
  [
    [5.9, 2.6],
    [-3.3, -3.4],
    [2.1, -9.2],
  ], // Makassar
  [
    [-6, 1.8],
    [4.5, -3.8],
    [-0.8, -8.9],
  ], // Kozhikode
  [
    [3.8, 4.7],
    [-6.6, -1.3],
    [2.9, -8.8],
  ], // Galle
  [
    [5.1, 3.8],
    [2.8, -3.9],
    [-4.4, -8],
  ], // Muscat
  [
    [-5.5, 2.2],
    [-3.5, -4.1],
    [3.6, -8.4],
  ], // Aden
  [
    [-3.7, 4.2],
    [5.6, -2.7],
    [-1.7, -9.3],
  ], // Kilwa
  [
    [6.6, 2.1],
    [-4.3, -1.8],
    [1.8, -8.8],
  ], // Mozambique
  [
    [-4.4, 3.9],
    [2.4, -4.8],
    [-4.1, -8.1],
  ], // Cape Town
  [
    [5.5, 1.6],
    [-5.8, -2.1],
    [3.2, -8.6],
  ], // Elmina
  [
    [-6.5, 1.9],
    [-1.6, -4],
    [4.3, -8.1],
  ], // Lisbon
  [
    [4.8, 4.4],
    [-4.7, -3.2],
    [0.5, -9.3],
  ], // Amsterdam
  [
    [-5.8, 3.3],
    [6.1, -2],
    [-2.7, -8.9],
  ], // Marseille
  [
    [3.6, 4.4],
    [5.9, -3.2],
    [-3.1, -8.4],
  ], // Alexandria
  [
    [-6.5, 2.9],
    [2.6, -3],
    [-4.4, -7.8],
  ], // Havana
  [
    [4.4, 2.8],
    [-2.5, -4.6],
    [4.1, -8.5],
  ], // Cartagena
  [
    [-4.1, 4.1],
    [-5.7, -2.6],
    [2.7, -8.9],
  ], // Salvador
  [
    [5.8, 3.8],
    [-3.1, -2.5],
    [4.2, -8],
  ], // Montevideo
  [
    [3.4, 4],
    [-5.8, -3.3],
    [2.3, -9],
  ], // Valparaíso
  [
    [-5.3, 2.5],
    [6.5, -1.4],
    [-3.9, -8.1],
  ], // Callao
  [
    [-5.8, 3.6],
    [4.4, -3.9],
    [-1.9, -9.1],
  ], // Acapulco
  [
    [6.1, 1.8],
    [-4.7, -2.2],
    [3.6, -8.6],
  ], // Honolulu
  [
    [-4.9, 2.8],
    [3.7, -3.7],
    [-3.8, -8.6],
  ], // Sydney
  [
    [5.3, 4.2],
    [-4.4, -3.8],
    [0.8, -9.4],
  ], // Papeete
];
// Keep low estuaries distinct from the volcanic islands and lifted coast.
// Values shape both the animated walker's footing and the terrain mesh.
const relief = [
  0.84, 0.42, 1.36, 0.84, 0.45, 0.73, 0.38, 0.6, 1.19, 1.32, 0.51, 0.43, 1.17, 0.51, 0.74, 0.22, 0.79, 0.28, 0.51, 0.44,
  0.88, 0.53, 1.25, 0.72, 0.98, 0.95, 0.66, 1.29,
];
const cycle = 8;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));

export function groundHeight(s, x, z) {
  const last = s.sites[2];
  const radius = Math.hypot(x / 10, z / 11);
  const theta = Math.atan2(x, z);
  const radial =
    radius -
    Math.max(0, Math.min(1, (radius - 0.88) * 7)) *
      (0.095 + 0.064 * Math.sin(theta * (3 + (s.port % 6)) + s.port) + 0.032 * Math.cos(theta * 8 + s.port));
  const wave = Math.sin(x * 0.47 + z * 0.23 + s.port) * 0.1 + Math.sin(z * 0.71 + x * 0.33) * 0.055;
  const approach = Math.hypot(x - last.x, z - last.z);
  const ridge = 1 - Math.min(1, radius * radius);
  const swell = 0.5 + 0.5 * Math.sin(x * 0.52 + z * 0.17 + s.port * 1.64);
  const base = 0.86 + wave + Math.min(0.23, Math.max(0, -z * 0.034)) + ridge * swell * relief[s.port];
  // A tidal channel wraps around the northern tip. The surveyor can
  // wade, but the latch of the chest is only visible at low tide.
  const level = clamp((approach - 1.1) / 3.4, 0, 1);
  const shelf = Math.min(level, clamp((0.99 - radial) * 4 + 0.33, 0, 1));
  const slope = clamp(radial - 1.01, 0, 2);
  return 0.06 + (base - 0.06) * shelf - slope * (5 + 1.1 * Math.sin(x + z * 0.2));
}
function tide(s) {
  const phase = (s.t + s.offset) % cycle;
  s.low = phase >= cycle * 0.5;
  s.wait = s.low ? 0 : cycle * 0.5 - phase;
  s.water = 0.15 + 0.36 * Math.sin((phase * Math.PI * 2) / cycle);
}
export function createShore(port, companion = 0, day = 0, captain = 0) {
  const sites = routes[port].map(([x, z]) => ({ x, z }));
  const s = {
    port,
    companion,
    captain,
    sites,
    stage: 0,
    done: false,
    t: 0,
    player: { x: 0, z: 8.4, yaw: Math.PI, speed: 0, stride: 0 },
    target: sites[0],
    radius: companion === 1 ? 2.5 : 1.85,
    near: false,
    message: '',
    until: 0,
    held: false,
    hooked: false,
    offset: (day * 3 + port) % cycle,
  };
  tide(s);
  return s;
}

export function stepShore(s, input, dt = 1 / 60) {
  if (s.done) return;
  const p = s.player;
  s.t += dt;
  tide(s);
  if (s.until <= s.t) s.message = '';
  const h = Math.hypot(input.x || 0, input.z || 0);
  const prevX = p.x,
    prevZ = p.z;
  if (h > 0) {
    const speed = 4.4 / Math.max(1, h);
    const aim = Math.atan2(input.x || 0, input.z || 0);
    p.yaw += Math.atan2(Math.sin(aim - p.yaw), Math.cos(aim - p.yaw)) * (1 - Math.exp(-dt * 20));
    p.x += (input.x || 0) * speed * dt;
    p.z += (input.z || 0) * speed * dt;
    for (const point of s.sites) {
      const dx = p.x - point.x,
        dz = p.z - point.z,
        d = Math.hypot(dx, dz);
      if (d < 0.75 && d > 0) {
        p.x = point.x + (dx * 0.75) / d;
        p.z = point.z + (dz * 0.75) / d;
      }
    }
    const bound = Math.max(1, Math.hypot(p.x / 9.4, p.z / 10.55));
    p.x /= bound;
    p.z /= bound;
  }
  const dist = Math.hypot(p.x - prevX, p.z - prevZ);
  p.speed += (dist / dt - p.speed) * (1 - Math.exp(-dt * 19));
  p.stride += dist * 3.6;
  s.near = Math.hypot(s.target.x - p.x, s.target.z - p.z) <= s.radius;
  const interact = !!input.interact && !s.held;
  s.held = !!input.interact;
  if (!s.near) {
    s.hooked = false;
    if (interact) {
      s.message = 'follow';
      s.until = s.t + 1.15;
    }
    return;
  }
  if (!interact && !s.hooked) return;
  if (s.stage === 2 && !s.low) {
    s.hooked = true;
    return;
  }
  s.hooked = false;
  s.stage++;
  s.done = s.stage === 3;
  if (!s.done) s.target = s.sites[s.stage];
  s.near = false;
  s.message = 'found';
  s.until = s.t + 2.6;
}
