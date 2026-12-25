// Projection only. These durations are checked against live rules in telegraph.test.mjs.
import { ENEMIES } from './sim/data.mjs';
import { PLAYER } from './sim/world.mjs';

const windup = { shark: 0.45, yaksha: 0.60, aoBing: 0.55 };
export const BLAST = 64;
export function chargeReach(enemy) {
  const rage = enemy.kind === 'aoBing' && enemy.hp < enemy.max / 2;
  return ENEMIES[enemy.kind].speed * (enemy.kind === 'shark' ? 3.4 * 0.7 : 3 * 0.8) * (rage ? 1.3 : 1);
}

export function chargeProgress(enemy) {
  return Math.max(0, Math.min(1, 1 - enemy.stateLeft / windup[enemy.kind]));
}

// The projected lane shows the attacker. The player's own radius matters at either end.
export function inDanger(enemy, player) {
  const x = player.x - enemy.x, y = player.y - enemy.y;
  if (enemy.state === 'fuse') return x*x + y*y < (BLAST + PLAYER.radius) ** 2;
  if (enemy.state !== 'aim') return false;
  const dx = Math.cos(enemy.dir), dy = Math.sin(enemy.dir);
  const along = Math.max(0, Math.min(chargeReach(enemy), x*dx + y*dy));
  const nearestX = enemy.x + dx*along, nearestY = enemy.y + dy*along;
  return Math.hypot(player.x - nearestX, player.y - nearestY) < ENEMIES[enemy.kind].radius + PLAYER.radius;
}
