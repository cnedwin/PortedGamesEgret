import { obscured } from './seamanship.mjs';

export const SHORE_WARNING = 3.2;
export const SHORE_RELOAD = 7.2;
export const MUZZLE_OVERHANG = 0.46;

// The gun sits on the fourth reef. Its fire control locks one point on
// the water, never a ship reference. Steering or changing ships during the
// warning cannot bend the ray. The line ship supplies the usual 13-point
// battery record even if it has already sunk.
export function stepShoreGun(v, dt) {
  if (v.strait?.style !== 2 || !v.reefs?.[3] || v.status !== 'sailing' || !(dt > 0)) return;
  const rock = v.reefs[3];
  const gun = v.strait.gun ??= { warning: 0, reload: 0, yaw: Math.PI };
  if (gun.reload > 0) {
    gun.reload = Math.max(0, gun.reload - dt);
    if (gun.reload > 1e-9) return;
    gun.reload = 0;
  }
  if (!gun.warning) {
    const ship = v.ships[v.active];
    if (!ship || ship.enemy || ship.hp <= 0) return;
    const dx = ship.x - rock.x, dz = ship.z - rock.z;
    const range = Math.hypot(dx, dz), muzzle = rock.r + MUZZLE_OVERHANG;
    if (range <= muzzle || range > 39) return;
    const x = rock.x + dx * muzzle / range, z = rock.z + dz * muzzle / range;
    if (obscured(v, x, z, ship.x, ship.z)) return;
    const line = v.ships.find(s => s.enemy && s.role === 'line');
    if (!line) return;
    Object.assign(gun, {
      x, z, yaw: Math.atan2(dx, -dz), targetX: ship.x, targetZ: ship.z,
      warning: SHORE_WARNING, shipIndex: line.index,
    });
    return;
  }
  gun.warning -= dt;
  if (gun.warning > 1e-9) return;
  gun.warning = 0;
  gun.reload = SHORE_RELOAD;
  const { x, z, yaw, shipIndex, targetX, targetZ } = gun;
  if (!v.ships[shipIndex] || obscured(v, x, z, targetX, targetZ)) return;
  const ray = { x, z, yaw, shipIndex, ammo: 'solid', side: 0, shore: true, enemy: true };
  v.events.push({ ...ray, type: 'fire' });
  // The normal naval tick advances this same projectile, including swept
  // reef tests, hull overlap, rigging, local system damage and splash.
  v.shots.push({
    ...ray, manual: false, range: Math.hypot(targetX - x, targetZ - z), traveled: 0, y: 1.3, muzzle: 0,
  });
}
