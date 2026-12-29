// Ship coordinates stay fixed to the planks through turns and transfers.
// Keep a bounded damage history in the voyage, never in the captain's save.
export function recordImpact(ship, shot, damage, time, rig) {
  const yaw = shot.yaw - ship.yaw;
  const along = (shot.z - ship.z) * Math.cos(ship.yaw) - (shot.x - ship.x) * Math.sin(ship.yaw);
  if (ship.impacts.length === 12) ship.impacts.shift();
  ship.impacts.push({
    id: ++ship.impactSerial,
    time,
    ammo: shot.ammo,
    damage,
    rig,
    x: -Math.sin(yaw),
    z: Math.cos(yaw),
    axial: Math.max(-1, Math.min(1, (2 * along) / ship.length)),
  });
}

// Splinters cut less cloth than a deliberate chain shot. Count only the
// damage that got through the hull, including the flagship's protected phase.
export function tornCloth(ship, ammo, damage, rig) {
  const cut = rig || Math.min(ammo === 'heavy' ? 0.18 : 0.12, (0.64 * damage) / ship.maxHp);
  return Math.min(ship.sailHp, cut * (1 - (ship.rigGuard || 0)));
}

// The jury rig preserves steerage even under bare poles. Oars are separate.
export const sailPower = (health) => 0.2 + 0.8 * health;

export function mendHull(ship, amount) {
  ship.hp = Math.min(ship.maxHp, ship.hp + amount);
  const marks = ship.impacts;
  if (!marks?.length) return;
  // Patch the oldest breaches first, leaving recent strikes in place.
  let left = ship.maxHp - ship.hp;
  let i = marks.length;
  while (i && left > 1e-8) left -= marks[--i].damage;
  if (i) marks.splice(0, i);
}
