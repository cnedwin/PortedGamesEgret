import { wrapAngle } from './track.mjs';

// Detect the apex of each distinct bend from the existing centre line.
// Smooth across 12 m and suppress neighbouring peaks within 24 m so one
// broad corner never pays twice. All distances are measured along the lap.
export function findApexes(track) {
  const { count, step, curvature } = track;
  const radius = Math.round(6 / step), spacing = Math.round(24 / step);
  const mean = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    for (let j = -radius; j <= radius; j++) mean[i] += curvature[(i + j + count) % count];
    mean[i] /= 2 * radius + 1;
  }
  const bends = [];
  for (let i = 0; i < count; i++) {
    const peak = Math.abs(mean[i]);
    if (peak < 1 / 75) continue;
    let strongest = true;
    for (let j = 1; j <= spacing; j++) {
      if (Math.abs(mean[(i - j + count) % count]) >= peak || Math.abs(mean[(i + j) % count]) > peak) {
        strongest = false;
        break;
      }
    }
    if (strongest) bends.push({ s: i * step, direction: -Math.sign(mean[i]) });
  }
  return bends;
}

// Demand a forward, on-road entry on the inside of the bend followed by
// an actual unwind. Use travel direction, including rear slip, at the apex.
export function cleanExit(kart, at, previous, input, track, bends) {
  if (kart.finished || kart.airborne || kart.spin || kart.stall || kart.cloud || kart.grass ||
      kart.mud || kart.wallWait || kart.thudWait || kart.speed < 16 || track.delta(previous, kart.s) <= 0) {
    kart.apexEntry = undefined;
    return false;
  }
  const tangent = Math.abs(wrapAngle(kart.heading - Math.atan2(kart.slip, kart.speed) - at.heading));
  if (kart.apexEntry !== undefined) {
    const distance = kart.total - kart.apexEntry;
    if (distance > 32 || tangent > 0.55 || Math.abs(kart.lateral) > at.halfWidth - 0.4) kart.apexEntry = undefined;
    else if (distance >= 7 && tangent < 0.19 && Math.abs(kart.steer) < 0.31 &&
        Math.abs(input.steer) < 0.31 && !kart.drifting && !input.brake) {
      kart.apexEntry = undefined;
      kart.apexes++;
      return true;
    }
    return false;
  }
  if (kart.total < kart.nextApex || tangent > 0.30 || Math.abs(kart.lateral) > at.halfWidth - 0.8) return false;
  for (const bend of bends) {
    if (track.delta(previous, bend.s) <= 0 || track.delta(kart.s, bend.s) > 0) continue;
    if (kart.lateral * bend.direction < at.halfWidth * 0.25) return false;
    const committed = kart.drifting ? kart.driftDir === bend.direction :
      !kart.assisting && kart.steer * bend.direction > 0.3;
    if (committed) {
      kart.apexEntry = kart.total;
      kart.nextApex = kart.total + 35;
    }
    break;
  }
  return false;
}
