import { offer } from './career.mjs';
import { planFinds } from './discoveries.mjs';
import { makePassage } from './passage.mjs';
import { changePort, startRoam, anchorage, near } from './roaming.mjs';
import { populate, cruise } from './encounters.mjs';
import { oceanPilot } from './ocean-pilot.mjs';

export function embark(c, v, o) {
  const r = startRoam(v, o.dest);
  Object.assign(r, { day: c.day, from: c.port, to: o.dest });
  o.roam = r;
  o.legs = {};
  populate(v);
  r.target = r.sites[0];
}

export function surveyMark(v, dest) {
  return { x: Math.round(v.goal.x * 0.44) + (dest % 2 ? 14 : -14), z: Math.round(v.goal.z * 0.44) };
}

// Only port-specific story and discovery state changes with a new bearing.
// Never reroll loot, heal the fleet, rewind traffic or abandon a pursuer.
export function reroute(c, v, o, dest) {
  if (
    !v.roam ||
    v.status !== 'sailing' ||
    dest === c.port ||
    dest === o.dest ||
    !Number.isInteger(dest) ||
    dest < 0 ||
    dest >= c.reputation.length
  )
    return false;
  const plan = makePassage(c.port, dest);
  const { discovery, island, finds } = o;
  o.legs[o.dest] = { discovery, island, finds };
  const next = offer(c, dest, o.route);
  const leg = o.legs[dest] ?? { discovery: false, island: false, finds: planFinds(c, dest, o.route, o.talent.id) };
  delete o.legs[dest];
  Object.assign(o, leg, { dest, event: next.event, seed: next.seed });
  v.roam.to = dest;
  changePort(v, plan, dest);
  return true;
}

export function trimPilot(v, target, order, dt, auto) {
  const n = v.ships.length;
  cruise(v, dt);
  if (v.ships.length > n) return 'intercept';
  if (!auto) return;
  if (near(v, target, target.patrol ? 20 : 10)) {
    anchorage(v, true);
    return 'stop';
  }
  Object.assign(order, oceanPilot(v, target));
}
