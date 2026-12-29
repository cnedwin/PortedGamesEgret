// All timers are voyage seconds. A boarding capture never enters this path.
export const SINK_SECONDS = 4;
export const FLOAT_SECONDS = 600;
export const RECOVER_RADIUS = 11;
export const WRECK_SILVER = 76;
const epsilon = 1e-7;

export function sinkShip(v, ship) {
  if (ship.hp > 0 || ship.sunkAt != null) return;
  ship.sunkAt = v.t;
  ship.speed = ship.turnRate = 0;
  if (!ship.enemy) return;
  const readyAt = v.t + SINK_SECONDS;
  v.wrecks.push({
    id: ship.index, x: ship.x, z: ship.z, yaw: ship.yaw, sunkAt: v.t,
    readyAt, expiresAt: readyAt + FLOAT_SECONDS, silver: WRECK_SILVER,
  });
}

export function sinking(v, ship) {
  return ship.hp <= 0 && Number.isFinite(ship.sunkAt) && v.t >= ship.sunkAt && v.t + epsilon < ship.sunkAt + SINK_SECONDS;
}

export function floating(v, wreck) {
  return v.t + epsilon >= wreck.readyAt && v.t + epsilon < wreck.expiresAt;
}

export function expireWrecks(v) {
  for (let i = v.wrecks.length - 1; i >= 0; i--) {
    if (v.t + epsilon >= v.wrecks[i].expiresAt) v.wrecks.splice(i, 1);
  }
}

export function nearestWreck(v, range = Infinity) {
  const ship = v.ships[v.active];
  let best = null;
  range += epsilon;
  for (const wreck of v.wrecks) {
    const d = Math.hypot(wreck.x - ship.x, wreck.z - ship.z);
    if (d <= range && floating(v, wreck)) {
      best = wreck;
      range = d;
    }
  }
  return best;
}

export function withinReach(ship, wreck) {
  return Math.hypot(wreck.x - ship.x, wreck.z - ship.z) <= RECOVER_RADIUS + epsilon;
}

// Recheck the actual crate and current helm on release, even if the HUD
// button was painted a few ticks earlier or the player just changed ships.
export function recoverWreck(v, offer, wreck) {
  const ship = v.ships[v.active], index = v.wrecks.indexOf(wreck);
  if (v.status !== 'sailing' || !ship || ship.hp <= 0 || ship.enemy || index < 0 ||
      !floating(v, wreck) || !withinReach(ship, wreck) ||
      offer.paid || !(offer.salvaged < offer.kills)) return false;
  v.wrecks.splice(index, 1);
  offer.salvaged++;
  return true;
}

export const spoils = (offer) => WRECK_SILVER * (offer.salvaged ?? 0) + 90 * offer.prizes;
