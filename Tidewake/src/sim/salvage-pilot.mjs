const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clip = (n) => Math.max(-1, Math.min(1, n));
const reach = 1.29;

// In a narrow passage, leave six metres of turning room before the
// channel's helm assist takes over. Prefer the tack that has clear water.
function bank(v, ship, yaw) {
  const x = ship.x + 6 * Math.sin(yaw);
  const z = ship.z - 6 * Math.cos(yaw);
  return Math.max(0, Math.abs(x) - 25, z - 29, v.goal.z - 9 - z);
}

export function salvagePilot(v, wreck) {
  const s = v.ships[v.active];
  const dx = wreck.x - s.x, dz = wreck.z - s.z;
  if (Math.hypot(dx, dz) <= 10) return { steer: 0, sail: -1 };
  let heading = Math.atan2(dx, -dz);
  const upwind = v.wind + Math.PI;
  const off = angle(heading - upwind);
  if (s.kind !== 'turtle' && Math.abs(off) < reach) {
    // Carry speed through the turn. Bias the current tack until the wreck
    // lies far enough across the wind to justify going about.
    const room = bank(v, s, upwind - reach) - bank(v, s, upwind + reach);
    const tack = off + 0.28 * Math.sin(s.yaw - upwind) + room * 0.5;
    heading = upwind + (tack < 0 ? -reach : reach);
  }
  const sail = 1 - 0.5 * (s.exposure ?? 0);
  return { steer: clip(2.8 * angle(heading - s.yaw) - 0.65 * s.turnRate), sail: clip(5 * (sail - s.sail)) };
}
