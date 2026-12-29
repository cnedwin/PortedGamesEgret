import { obscured } from './seamanship.mjs';

const gap = (ship, target) => Math.hypot(target.x - ship.x, target.z - ship.z);
export const hookRange = ship => ship.grapnels ? 13 : 11;
export const vulnerable = enemy => enemy.sailHp < 0.65 || enemy.hp < enemy.maxHp * 0.55;

export function inContact(v, target) {
  return !!target && target.hp > 0 && target.enemy && v.ships.includes(target) &&
    (!v.roam || gap(v.ships[v.active], target) <= 65);
}

// Hold an explicit pursuit across a crossing escort. Before the order, prefer
// a ship that can be boarded over a nearer, intact escort.
export function boardingTarget(v, pursuit) {
  if (inContact(v, pursuit)) return pursuit;
  const ship = v.ships[v.active];
  let nearest = null, range = Infinity, choice = -1;
  for (const enemy of v.ships) {
    if (!enemy.enemy || enemy.hp <= 0) continue;
    const d = gap(ship, enemy);
    if (v.roam && d > 65) continue;
    const priority = vulnerable(enemy) ? (hookState(ship, enemy, v) === 'ready' ? 2 : 1) : 0;
    if (priority > choice || (priority === choice && d < range)) {
      nearest = enemy;
      range = d;
      choice = priority;
    }
  }
  return nearest;
}

export function hookState(ship, target, v) {
  if (!target || !vulnerable(target)) return 'intact';
  if (gap(ship, target) > hookRange(ship)) return 'close';
  return obscured(v, ship.x, ship.z, target.x, target.z) ? 'blocked' : 'ready';
}
