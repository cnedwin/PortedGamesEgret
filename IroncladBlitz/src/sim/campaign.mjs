// Optional objectives never affect damage, drops, enemy behaviour or the next sector.
// The three independent bits are banked only at victory. A replay can fill a gap.
export const CLEAR = 1, GUARD = 2, TACTIC = 4;
export const SALVO_SECONDS = 4;
export const LONG_SHOT = 10;
const orders = [
  ['barrels', 2], ['supplies', 1], ['range', 2], ['barrels', 4],
  ['moving', 5], ['ults', 2], ['salvo', 3], ['supplies', 3],
  ['ice', 2], ['range', 3], ['salvo', 4], ['turret', 1]
];

export function sectorOrder(stage) {
  const [task, goal] = orders[stage - 1];
  return { task, goal, guard: stage % 2 ? 'hq' : 'reserve' };
}

export function beginMission(stage) {
  return { ...sectorOrder(stage), progress: 0, intact: true, recent: [] };
}

export function trackMission(world, from) {
  const m = world.mission;
  for (let i = from; i < world.events.length; i++) {
    const e = world.events[i];
    if (e.kind === (m.guard === 'hq' ? 'hqHit' : 'allyRespawn')) m.intact = false;
    if (m.progress >= m.goal) continue;
    switch (m.task) {
      case 'barrels':
        if (e.kind === 'barrelExplode' && e.team === 'ally') m.progress++;
        break;
      case 'supplies':
        if (e.kind === 'powerupPickup') m.progress++;
        break;
      case 'ults':
        if (e.kind === 'ultCast') m.progress++;
        break;
      case 'turret':
        if (e.kind === 'bossPartBreak') m.progress++;
        break;
      case 'salvo':
        if (e.kind === 'tankDestroy' && e.team === 'enemy' && e.byAlly) {
          m.recent.push(world.time);
          while (world.time - m.recent[0] > SALVO_SECONDS + 1e-8) m.recent.shift();
          m.progress = Math.max(m.progress, m.recent.length);
        }
        break;
      default:
        // Count only a shell's actual damaging contact. Fire pools, explosions,
        // blocked rounds and the tank's position at the later impact do not count.
        if (e.kind === 'tankHit' && e.shot?.team === 'ally' &&
          (m.task === 'moving' && e.shot.moving || m.task === 'ice' && e.shot.ice ||
           m.task === 'range' && e.shot.range >= LONG_SHOT)) m.progress++;
    }
  }
}

export function earnedMedals(world) {
  const m = world.mission;
  if (!m || world.outcome !== 'victory') return 0;
  return CLEAR | (m.intact ? GUARD : 0) | (m.progress >= m.goal ? TACTIC : 0);
}

export function countMedals(mask) {
  return Number(Boolean(mask & CLEAR)) + Number(Boolean(mask & GUARD)) + Number(Boolean(mask & TACTIC));
}
