// Aim along a clear reach. A ship cannot sail straight into the wind, so
// favour the current tack until the opposite one gains enough ground.
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clip = (n) => Math.min(1, Math.max(-1, n));

function clearance(b, x, z) {
  const dx = Math.abs(b.x - x),
    dz = Math.abs(b.z - z);
  if (b.radius) return Math.hypot(dx, dz) - b.radius;
  return Math.hypot(Math.max(0, dx - b.halfWidth), Math.max(0, dz - b.halfDepth));
}

// Clip the course to the quay's depth and test its remaining span.
// After a port change the town can be hundreds of metres off this leg.
function acrossQuay(s, target, port) {
  const front = port.z + port.halfDepth + 10;
  if (s.z >= front || target.z <= front) return false;
  const slope = (target.x - s.x) / (target.z - s.z);
  const back = port.z - port.halfDepth - 10;
  const a = s.x + slope * Math.max(0, back - s.z),
    b = s.x + slope * (front - s.z);
  const width = port.halfWidth + 10;
  return Math.min(a, b) < port.x + width && Math.max(a, b) > port.x - width;
}

function heading(v, s, target, d) {
  // From behind the quay, first clear the seaward corner. A bearing
  // straight to the beacon would send both tacks along the same wall.
  const port = v.roam.blocks.find((b) => b.halfWidth);
  let aim = Math.atan2(target.x - s.x, s.z - target.z);
  if (port && acrossQuay(s, target, port)) {
    const side = s.x < port.x ? -1 : 1;
    const x = port.x + side * (port.halfWidth + 20);
    aim = Math.atan2(x - s.x, s.z - (port.z + port.halfDepth + 18));
  }
  const reach = Math.min(d, 22);
  // Probe ahead with room for the bow and the distance travelled while
  // turning. A beacon just off a reef must still remain reachable.
  const bow = s.length / 2;
  const nearby = v.roam.blocks.filter((b) => clearance(b, s.x, s.z) < reach + bow + 7);
  let best = Infinity,
    course = aim;
  // Try the direct bearing first, then fan out in five-degree steps.
  for (let i = 0; i < 72; i++) {
    const offset = ((i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI) / 36,
      yaw = aim + offset;
    if (Math.abs(offset) >= best) break;
    const turn = Math.abs(angle(yaw - s.yaw));
    const headwind = s.kind === 'turtle' ? 0 : Math.max(0, 1.12 - Math.abs(angle(yaw - v.wind - Math.PI)));
    let score = Math.abs(offset) + Math.min(0.7, 0.46 * turn) + 4 * headwind;
    if (score >= best) continue;
    const dx = Math.sin(yaw),
      dz = -Math.cos(yaw);
    for (const b of nearby) {
      const margin = Math.max(bow + 1, Math.min(bow + 6, clearance(b, target.x, target.z) - 1));
      for (let k = 1; k <= 14; k++) {
        const u = (reach * k) / 14;
        const gap = clearance(b, s.x + u * dx, s.z + u * dz);
        score += Math.max(0, margin - gap) * 0.4;
        if (score >= best) break;
      }
      if (score >= best) break;
    }
    if (score < best) {
      best = score;
      course = yaw;
    }
  }
  return course;
}

export function oceanPilot(v, target) {
  const s = v.ships[v.active],
    d = Math.hypot(target.x - s.x, target.z - s.z);
  if (d <= 10) return { steer: 0, sail: -1 };
  let p = v.roam.pilot;
  // Reassess a moving ship five times per second. A new helm or a
  // distant waypoint change needs an immediate course correction.
  if (!p || p.index !== v.active || v.t >= p.next || Math.hypot(p.x - target.x, p.z - target.z) > 2) {
    const yaw = heading(v, s, target, d);
    p = v.roam.pilot = { index: v.active, x: target.x, z: target.z, next: v.t + 0.2, yaw };
  }
  const err = angle(p.yaw - s.yaw);
  const reef = Math.min(v.weather?.reef ?? 1, d < 15 ? 0.56 : 1, Math.abs(err) > 1.25 ? 0.5 : 1);
  return { steer: clip(2.3 * err - 0.75 * s.turnRate), sail: clip((reef - s.sail) * 6) };
}
