// The daily round is scenery. It only reads public letter status and occupied
// sites, and never advances the county clock or draws from its random stream.
import { letters } from './sim/governance.mjs';
import { LAYOUT, MAP } from './paint.mjs';

const [north, middle, south] = LAYOUT.roads.rows;
const { street, spines } = LAYOUT.roads;
const first = LAYOUT.plots[0];
const doorstep = first.x - 12;
const roads = [north, middle, south];

export function daylight(hour) {
  if (hour < 5 || hour >= 20) return 'night';
  if (hour < 8) return 'dawn';
  if (hour < 11) return 'morning';
  if (hour < 14) return 'noon';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

export function lifeContext(state, period, weather) {
  const sites = {};
  state.plots.forEach(({ kind, level }, i) => {
    if (level && kind) (sites[kind] ??= []).push(LAYOUT.plots[i]);
  });
  const homes = [...(sites.house ?? []), ...(sites.manor ?? [])];
  const markets = [...(sites.market ?? []), ...(sites.teahouse ?? []), ...(sites.inn ?? [])];
  const mail = letters(state);
  const visits = mail.map(({ id, phase, choice, choices, album }) => {
    const pending = state.mail?.[id]?.pending?.[0];
    const task = choices[choice];
    const site = phase === 'active' && task?.action === 'build' && task.kind !== 'forest'
      ? LAYOUT.plots[pending] : undefined;
    return { phase, affinity: album.length, site, task: phase === 'active' ? task.kind : undefined };
  });
  return { sites, visits, period, homes, markets, weather };
}

// Walk in front of urban plots. A doorstep outside the central city uses
// the same local lane, so nobody cuts diagonally over the river or walls.
function lane(x, y, distance, slope = 0) {
  return [[x, y], [x + distance, y + slope], [x, y]];
}

function outside(site, i) {
  const x = site.x + 13, y = site.y + site.h + 3;
  return lane(i % 2 ? x + 76 : x, y, i % 2 ? -76 : 76);
}

function market(markets, i) {
  const site = markets[i % markets.length];
  if (!site) return lane(doorstep + 32 + i * 124 % 1330, middle + (i % 3) * 5, 76);
  const side = i % 2 ? -1 : 1;
  // Keep a queue on the side lane and customers walking in both directions.
  if (i % 3 === 0) return outside(site, i);
  return lane(site.x + (side < 0 ? -6 : site.w + 6), site.y + site.h + 2, 0, -42 - i % 3 * 12);
}

function homeward(homes, i) {
  const site = homes[i % homes.length] ?? first;
  const x = site.x, y = site.y + site.h + 4;
  const col = Math.floor(i / Math.max(1, homes.length)) % 4;
  const edge = Math.min(y + 88, MAP.height - 14);
  if (col === 0) return lane(x - 8, edge, 0, y + 13 - edge);
  if (col === 1) return lane(x - 6, y - 110, 0, 75);
  if (col === 2) return lane(x + site.w + 7, edge, 0, y + 11 - edge);
  return lane(x + site.w - 7, y, -56);
}

function workday(id, { period, sites, visits, markets, homes }) {
  const { phase, site, task, affinity } = visits[id];
  if (phase === 'ready') return ['deliver', lane(street - 210 + id * 108, north + 5, 52)];
  if (period === 'night' || period === 'evening') {
    if (id === 3 && (period === 'evening' || affinity)) {
      return ['teach', sites.school ? outside(sites.school[0], id) : lane(doorstep + 324, middle, -97)];
    }
    return ['home', homeward(homes, id)];
  }
  if (site) return ['visit', outside(site, id)];
  if (phase === 'active') {
    if (task === 'forest') return ['measure', lane(doorstep + 154, north, -136)];
    if (task === 'registrar' || task === null) return ['visit', lane(street - 106 + id * 45, north + 7, 50)];
    if (sites[task]?.length) return ['visit', outside(sites[task][0], id)];
  }
  if (period === 'noon' && id !== 3) return ['market', market(markets, id)];
  if (id === 0) {
    const paddies = sites.paddy;
    if (paddies && (period !== 'morning' || affinity)) return ['plant', outside(paddies.at(-1), id)];
    return ['sow', lane(doorstep, first.y + first.h + 6, 0, 104)];
  }
  if (id === 1) {
    if (homes.length > 1 || affinity) return ['measure', outside(homes.at(-1) ?? first, id)];
    return ['measure', lane(doorstep + 210, north, -115)];
  }
  if (id === 2) return ['peddle', markets.length ? market(markets, id) : lane(doorstep + 232, middle + 4, -136)];
  if (sites.school?.length) return ['teach', outside(sites.school[0], id)];
  return ['read', lane(street + 270, middle, -165)];
}

// A reply can reunite a household. Give a nearby resident the part of
// the mother, apprentice, sister or pupil, without adding anyone to the census.
function companion(id, context) {
  if (id === undefined || !context.visits[id].affinity || context.visits[id].phase === 'ready') return;
  const [action, [from, to]] = workday(id, context);
  if (action === 'visit' || action === 'home') return;
  const direction = from[0] < to[0] ? 1 : -1;
  const vertical = from[0] === to[0];
  const x = vertical ? to[0] + 35 : to[0] + direction * 28;
  const y = vertical ? to[1] + 4 : to[1];
  return [['share', 'learn', 'trade', 'listen'][id], lane(x, y, direction * 17)];
}

function rounds({ id, role, home, relative }, context, i) {
  const { period, homes, markets, weather } = context;
  if (id !== undefined) return workday(id, context);
  const kin = companion(relative, context);
  if (kin) return kin;
  if (role === 'guard') return ['patrol', lane(home.x + 11, home.y + home.h - 5, home.w - 22)];
  if (period === 'night' || period === 'evening') {
    if (period === 'evening' && role === 'merchant' && markets.length) return ['market', market(markets, i)];
    if (homes.length > 2) return ['home', homeward(homes, i)];
    const y = roads[Math.floor(i / spines.length) % roads.length];
    return ['home', lane(spines[i % spines.length] - 92, y, 92)];
  }
  if (period === 'noon' && (role === 'merchant' || (role === 'resident' && i % 3))) {
    return ['market', market(markets, i)];
  }
  if (home) {
    if (role === 'merchant') {
      const y = home.y + home.h + 2, x = home.x - 5;
      const bank = LAYOUT.wards[10];
      const lanes = y > LAYOUT.river.y ? [bank.y + 117, bank.y + bank.h + 19] : roads;
      const to = lanes.reduce((a, b) => Math.abs(a - y) < Math.abs(b - y) ? a : b);
      const start = [x + 85, y];
      return ['peddle', [start, [x, y], [x, to], [x + (x < street ? 98 : -98), to], [x, to], [x, y], start]];
    }
    return [role === 'farmer' ? 'plant' : role === 'artisan' ? 'craft' : 'chores', outside(home, i)];
  }
  if (weather === 'rain' || weather === 'snow') return ['shelter', lane(doorstep + 140 + i * 91 % 1170, north, 53)];
  const x = spines[i % 3], y = roads[Math.floor(i / 2) % 3];
  return ['walk', [[x - 108, y], [x + 155, y], [x, y], [x, middle], [x, y], [x - 108, y]]];
}

export function planDay(entry, context, index) {
  const { period, visits, weather, homes } = context;
  const i = entry.id ?? index + 4;
  const [action, path] = rounds(entry, context, i);
  const { affinity = 0, phase } = visits[entry.id] ?? {};
  const wet = weather === 'rain' || weather === 'snow';
  const dark = period === 'evening' || period === 'night';
  const prop = wet ? 'umbrella' : dark ? 'lantern' : null;
  const badge = phase === 'ready' ? 'letter' : affinity ? 'knot' : null;
  const scale = action === 'listen' ? .72 : action === 'learn' ? .87 : 1;
  const indoors = period === 'night' && action !== 'listen' && entry.id === undefined && entry.role !== 'guard' && (i % 3 !== 0 || homes.length === 1);
  return { action, path, scale, affinity, phase, prop, badge, visible: !indoors, pace: wet ? 1.19 : dark ? .87 : weather === 'mist' ? .92 : 1 };
}
