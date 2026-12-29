import { patchSystems } from './ship-systems.mjs';
import { mendHull } from './damage.mjs';

// A local, open sailing space along the selected historical passage.
// Distances in this space are metres, independent of the chart's nautical miles.
export function startRoam(v, dest) {
  const length = scale(v.plan);
  v.plan = { ...v.plan, length };
  v.goal.z = -length;
  v.goal.radius = 16;
  v.weather.channelLength = length;
  v.weather.openSea = true;
  const r = (v.roam = {
    original: dest,
    blocks: [],
    sites: [],
    contacts: [],
    target: null,
    anchored: false,
    silver: 0,
    infamy: 0,
    boostUntil: 0,
    docked: false,
  });
  const add = (x, z, kind) => {
    r.blocks.push({ x, z, radius: 12 });
    r.sites.push({ x: x - Math.sign(x) * 24, z: z + 4, kind, taken: false, radius: 10 });
  };
  const count = Math.max(4, Math.floor(length / 105));
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1;
    const z = -65 - Math.round((i * (length - 153)) / (count - 1));
    add(side * (i ? 52 + (((v.seed + i * 19) >>> 0) % 34) : 48), z, [0, 2, 1, 3][i % 4]);
  }
  // There is also something to see behind the point of departure and off the trade lanes.
  add(85, 76, 1);
  add(-138, 36, 2);
  add(-206, -Math.round(length * 0.38), 3);
  add(205, -Math.round(length * 0.62), 0);
  // Wide off-course legs still cross outlying banks and wreck sites.
  for (const side of [-1, 1]) {
    for (let j = 1; j <= 4; j++) {
      const drift = ((v.seed + 23 * j * side) >>> 0) % 68;
      add(side * (150 + 59 * j + drift), -Math.round(length * (j * 0.2 - 0.06)), (j + (side > 0 ? 1 : 3)) % 4);
    }
  }
  r.blocks.push({ x: 0, z: v.goal.z - 57, halfWidth: 62, halfDepth: 35 });
  return r;
}

export function keepClear(r, s) {
  const bow = s.length / 2;
  for (const b of r.reefs ?? r.blocks) {
    const dx = s.x - b.x,
      dz = s.z - b.z;
    if (b.radius || b.r) {
      const limit = (b.radius ?? b.r) + bow;
      if (Math.abs(dx) >= limit || Math.abs(dz) >= limit) continue;
      const d = Math.hypot(dx, dz);
      if (d < limit) {
        s.x = b.x + (d ? dx / d : 0) * limit;
        s.z = b.z + (d ? dz / d : 1) * limit;
      }
    } else {
      const ax = b.halfWidth + bow - Math.abs(dx),
        az = b.halfDepth + bow - Math.abs(dz);
      if (ax > 0 && az > 0) {
        if (ax < az) s.x += Math.sign(dx || 1) * ax;
        else s.z += Math.sign(dz || 1) * az;
      }
    }
  }
}

export function near(v, t, range) {
  const q = v.ships[v.active];
  return !!t && Math.hypot(t.x - q.x, t.z - q.z) <= range;
}
export function salvage(v, t) {
  const r = v.roam;
  if (v.status !== 'sailing' || !r || !r.sites.includes(t) || t.taken || !near(v, t, 14)) return false;
  t.taken = true;
  if (t === r.target) r.target = null;
  r.silver += [18, 12, 45, 15][t.kind];
  if (t.kind === 0) r.boostUntil = v.t + 24;
  for (const s of v.ships)
    if (!s.enemy && s.hp > 0) {
      if (t.kind === 1) s.sailHp = 1;
      if (t.kind === 3) mendHull(s, 35);
      if (t.kind === 3) patchSystems(s);
    }
  return true;
}

export function anchorage(v, on) {
  const r = v.roam,
    q = v.ships[v.active];
  r.anchored = on;
  r.pilot = null;
  if (on) {
    r.previous = q.sail;
    q.sail = q.speed = q.turnRate = q.rudder = 0;
  } else q.sail = Math.max(0.55, r.previous ?? q.sail);
}

export function closest(v, items, range) {
  const q = v.ships[v.active];
  let result = null;
  for (const t of items) {
    if (t.taken) continue;
    const d = Math.hypot(q.x - t.x, q.z - t.z);
    if (d <= range) {
      result = t;
      range = d;
    }
  }
  return result;
}

const scale = (plan) => 720 + Math.round((plan.length - 119) * 5.5);
export function changePort(v, plan, dest) {
  const r = v.roam;
  const length = scale(plan);
  const block = r.blocks.at(-1);
  // Place alternate ports on a bearing away from the original passage.
  // Never move the fleet or spawn a new quay on top of a hull.
  let x = dest === r.original ? 0 : (dest % 2 ? 1 : -1) * (302 + (dest % 5) * 64);
  let z = -length;
  while (
    [...v.ships, ...r.contacts].some(
      (s) =>
        s.hp > 0 &&
        Math.abs((s.taken ? s.x : (s.patrol?.x ?? s.x)) - x) < 90 + (s.patrol?.radius ?? 0) &&
        Math.abs((s.taken ? s.z : (s.patrol?.z ?? s.z)) - z + 57) < 75 + (s.patrol?.radius ?? 0),
    ) ||
    v.wrecks.some((w) => Math.abs(w.x - x) < 84 && Math.abs(w.z - z + 57) < 56) ||
    r.blocks.some((b) => b.radius && Math.abs(b.x - x) < 84 && Math.abs(b.z - z + 57) < 56)
  )
    z -= 150;
  Object.assign(block, { x, z: z - 57 });
  Object.assign(v.goal, { x, z });
  v.plan = { ...plan, length: Math.hypot(x, z) };
  r.target = v.goal;
  r.pilot = null;
}
