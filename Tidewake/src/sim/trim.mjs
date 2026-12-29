// The breeze travels toward +X on a positive bearing. At zero the yard
// crosses the beam. Its normal points forward, along local -Z.
const stop = Math.PI / 3;
const noGo = Math.acos(0.82);
const limit = (angle) => Math.max(-stop, Math.min(stop, angle));
const forward = (wind, angle) => Math.max(0, Math.cos(wind - angle)) * Math.cos(angle);

export function preferredAngle(v, ship) {
  const wind = v.wind - ship.yaw;
  const bearing = Math.atan2(Math.sin(wind), Math.cos(wind));
  // For a square sail, cos(wind - angle) * cos(angle) peaks halfway
  // between wind and bow. Inside the stalled cone ease through centre
  // instead of flipping the yards across both stops as the bow crosses upwind.
  const centre = stop * (Math.PI - Math.abs(bearing)) / noGo;
  return Math.sign(bearing) * Math.min(stop, Math.abs(bearing) / 2, centre);
}

export function trimFactor(v, ship) {
  if (!ship.trimManual || ship.sail <= 0 || ship.sailHp <= 0) return 1;
  const wind = v.wind - ship.yaw;
  if (Math.cos(wind) <= -0.82) return 1;
  const best = preferredAngle(v, ship);
  const filled = Math.min(1, forward(wind, ship.sailAngle) / forward(wind, best));
  // Keep the original sailing polar and reserve some drive for steerage.
  // The extra purchase comes from crosswind only, peaking at a beam reach.
  return 1 + ship.sailHp * (0.08 * Math.sin(wind) ** 2 * filled - 0.48 * (1 - filled));
}

export function stepTrim(v, ship, orders, dt) {
  if (!orders || orders.autoTrim) ship.trimManual = false;
  else if (orders.lockTrim && !ship.trimManual) ship.trimManual = true;
  else if (Number.isFinite(orders.brace) && orders.brace !== 0) {
    ship.trimManual = true;
    ship.sailAngle = limit(ship.sailAngle + Math.max(-1, Math.min(1, orders.brace)) * stop * dt);
  }

  if (ship.trimManual) return;
  const travel = (preferredAngle(v, ship) - ship.sailAngle) * (1 - Math.exp(-6 * dt));
  const max = 2 * stop * dt;
  ship.sailAngle = limit(ship.sailAngle + Math.max(-max, Math.min(max, travel)));
}
