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
      (0.095 + 0.064 * Math.sin(theta * (3 + s.port) + s.port) + 0.032 * Math.cos(theta * 8 + s.port));
  const wave = Math.sin(x * 0.47 + z * 0.23 + s.port) * 0.1 + Math.sin(z * 0.71 + x * 0.33) * 0.055;
  const approach = Math.hypot(x - last.x, z - last.z);
  const ridge = 1 - Math.min(1, radius * radius);
  const swell = 0.5 + 0.5 * Math.sin(x * 0.52 + z * 0.17 + s.port * 1.64);
  const base =
    0.86 +
    wave +
    Math.min(0.23, Math.max(0, -z * 0.034)) +
    ridge * swell * (s.port === 2 ? 1.36 : s.port === 1 ? 0.42 : 0.84);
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
