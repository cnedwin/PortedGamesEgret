// Voyage-only damage. Each value is the fraction of a full repair still
// needed. Ships at peace (including distant contacts) share a zero view.
const intact = Object.freeze({ rudder: 0, left: 0, right: 0, rig: 0, leak: 0 });
const systems = Object.keys(intact);
const seconds = { rudder: 8, left: 7, right: 7, rig: 8, leak: 10 };

export function systemDamage(ship) {
  return ship.systems ?? intact;
}

export function dominantSystem(ship) {
  const d = ship.systems;
  if (!d) return null;
  let key = null, worst = 0;
  for (const part of systems) {
    if (d[part] > worst) {
      key = part;
      worst = d[part];
    }
  }
  return key;
}

// Use the victim's axes at contact. A positive local Z is aft. The shooter's
// port/starboard selection alone says nothing about which battery was hit.
export function recordSystemHit(v, ship, shot, damage, sailDamage) {
  const grape = shot.ammo === 'grape';
  if (grape ? !(sailDamage > 0) : !(damage > 0)) return null;
  const dx = shot.x - ship.x, dz = shot.z - ship.z;
  const sin = Math.sin(ship.yaw), cos = Math.cos(ship.yaw);
  const aft = (2 * (dz * cos - dx * sin)) / ship.length;
  const across = dx * cos + dz * sin;
  const bank = across < 0 ? 'left' : 'right';
  let part, amount;
  if (grape) {
    // One charge fans into five rays. Spend only the cloth each ray cut,
    // after reinforcement and remaining sail health, even on a deck hit.
    part = shot.y > 1.15 + ship.beam * 0.32 ? 'rig' : bank;
    amount = sailDamage;
  } else if (shot.ammo === 'chain') {
    part = 'rig';
    amount = 1.5 * sailDamage;
  } else {
    const breach = shot.ammo === 'heavy' || aft < -0.62 || shot.y < 0.45;
    part = aft > 0.62 ? 'rudder' : breach ? 'leak' : bank;
    amount = (2 * damage) / ship.maxHp;
  }
  if (!(amount > 0)) return null;
  // Give the starting crew a lighter first passage without changing hull
  // damage, boarding thresholds, reload orders or the actual sail condition.
  if (!ship.enemy && v.roam?.day === 0) amount *= 0.5;
  const d = ship.systems ??= { ...intact };
  d[part] = Math.min(1, d[part] + amount);
  return part;
}

// Only response rates change. Water in the hold makes the helm sluggish,
// never drains HP. Even a flooded hull with a broken rudder can still tack.
export function helmFactor(ship) {
  const d = systemDamage(ship);
  return 1 - 0.36 * d.rudder - 0.12 * d.leak;
}

export function batteryFactor(ship, side) {
  return 1 - 0.38 * systemDamage(ship)[side < 0 ? 'left' : 'right'];
}

export function trimResponse(ship) {
  return 1 - 0.46 * systemDamage(ship).rig;
}

export function stepSystems(v, ship, dt) {
  const d = ship.systems;
  if (!d || v.status !== 'sailing' || !(dt > 0)) return;
  const work = dt * (1 + (ship.repair ?? 0));
  let active = false;
  for (const part of systems) {
    const left = d[part] - work / seconds[part];
    d[part] = left > 1e-9 ? left : 0;
    if (d[part]) active = true;
  }
  if (!active) patchSystems(ship);
}

export function patchSystems(ship) {
  delete ship.systems;
}
