// Never move the camera away from a live selection just because another
// opponent crossed the player's path. Cycle in stable roster order.
export function selectTarget(game, current, cycle = false) {
  const h = game.hero;
  let nearest = null, best = Infinity, first = null, found = false;
  for (const actor of game.men) {
    if (!actor.alive || actor.side === h.side || actor.waiting) continue;
    first ??= actor;
    if (found && cycle) return actor;
    if (actor.id === current) {
      if (!cycle) return actor;
      found = true;
    }
    const d = (actor.x-h.x)**2 + (actor.z-h.z)**2;
    if (d < best) { best = d; nearest = actor; }
  }
  return found ? first : nearest;
}
