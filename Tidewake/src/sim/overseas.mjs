import { culture } from './cultures.mjs';
export const count = 28,
  prices = [29, 24, 38, 32, 26, 36, 32, 41, 46, 29, 39, 36, 33, 27, 42, 36, 33, 43, 38, 32, 37, 34, 47, 30, 43, 38, 41, 46];
export function premium(p, g) {
  if (p === g) return -9;
  if (g < 4 && p < 4) return 12 + ((g + 1) % 4 === p ? 9 : 0);
  return 12 + ((g ^ 1) === p ? 5 : (g + 9) % count === p ? 13 : 0);
}
export const weights = [
  0.5, 0.25, 0.8, 0.35, 0.34, 0.31, 0.21, 0.19, 0.22, 0.45, 0.41, 0.37, 0.57, 0.43, 0.4, 0.61, 0.38, 0.67, 0.33, 0.49, 0.54,
  0.51, 0.72, 0.56, 0.25, 0.36, 0.64, 0.18,
];
export const regionOf = (p) => (p < 4 ? -1 : Math.floor((p - 4) / 2));
export const yardTypes = [1, 1, 1, 0, 2, 1, 0, 4, 1, 1, 3, 0];
// Each local construction plan fits a base keel. Its handling reflects its
// purpose. No cumulative stacking as the player visits more shipyards.
export const plans = [
  // percent speed, helm, extra hull, volley, additional range
  [5, 8, 0, 0, 0],
  [0, 4, 18, 0, 0],
  [4, 0, 0, 2, 0],
  [7, 12, -6, 0, 0],
  [6, 0, 14, 0, 0],
  [6, 10, 0, 0, 0],
  [3, 17, 0, 0, 0],
  [-3, 0, 22, 7, 0],
  [6, 0, 0, 0, 3],
  [10, -5, 0, 0, 0],
  [0, 0, 14, 4, 3],
  [6, 14, 4, 0, 0],
];
export const freshSeas = () => ({
  stories: Array(24).fill(0),
  charts: Array(24).fill(false),
  hire: -1,
  refits: Array(7).fill(-1),
  trophies: Array(12).fill(false),
  award: false,
});
const list = (a, n, fn) => Array.isArray(a) && a.length === n && Array.from(a).every(fn);
const bool = (x) => typeof x === 'boolean';
export function validSeas(c) {
  const r = c.seas;
  return (
    !!r &&
    list(r.stories, 24, (x) => Number.isInteger(x) && x >= 0 && x <= 3) &&
    list(r.charts, 24, (x, i) => bool(x) && (!x || c.found[i + 4])) &&
    list(r.trophies, 12, bool) &&
    Number.isInteger(r.hire) &&
    (r.hire === -1 || (r.hire >= 4 && r.hire < count && (r.stories[r.hire - 4] & 2) !== 0)) &&
    list(
      r.refits,
      7,
      (v, i) =>
        v === -1 || (Number.isInteger(v) && v >= 0 && v < 12 && yardTypes[v] === i && c.owned.includes(i) && unlocked(c, v)),
    ) &&
    bool(r.award) &&
    (!r.award || completed(c) === 12)
  );
}
export function unlocked(c, id) {
  return !!c.seas.stories[2 * id] && !!c.seas.stories[2 * id + 1];
}
export function completed(c) {
  let n = 0;
  for (let k = 0; k < 12; k++) if (unlocked(c, k)) n++;
  return n;
}
export function localRefit(c, id) {
  const i = yardTypes[id];
  if (!Number.isInteger(id) || !c.owned.includes(i) || !unlocked(c, id)) return false;
  c.seas.refits[i] = c.seas.refits[i] === id ? -1 : id;
  return true;
}
// Guides can be recalled in any port. One berth separate from the founding
// party keeps the original captain and companion advancement independent.
export function guide(c, p) {
  if (!Number.isInteger(p) || p < 4 || p >= count || !(c.seas.stories[p - 4] & 2)) return false;
  c.seas.hire = c.seas.hire === p ? -1 : p;
  return true;
}
const trades = [0, 1, 2, 3, 4, 5, 1, 3, 0, 2, 3, 1, 2, 5, 0, 1, 4, 0, 2, 3, 4, 5, 0, 3];
export function guideSkill(p, lang = 'zh') {
  const i = lang === 'en' ? 1 : 0;
  return [
    ['补帆 · 航速 +5%', 'Rigging · Speed +5%'],
    ['加固 · 耐久 +12', 'Joinery · Hull +12'],
    ['商约 · 每件多 3 银', 'Trade · +3 S / lot'],
    ['领航 · 舵效 +12%', 'Pilot · Helm +12%'],
    ['补给 · 每航次 +16 银', 'Stores · +16 S / trip'],
    ['测深 · 炮程 +4 米', 'Sounding · Range +4 m'],
  ][trades[p - 4]][i];
}
const guideType = (c) => trades[c.seas.hire - 4];
export const rigFactor = (c, i) => (1 + (plans[c.seas.refits[i]]?.[0] ?? 0) / 100) * (guideType(c) === 0 ? 1.05 : 1);
export function vesselName(c, i, names) {
  const region = c.seas.refits[i];
  return region >= 0 ? culture(4 + region * 2, c.lang).ship : names[i];
}
export function commissionLocal(c, ships) {
  const t = guideType(c);
  c.line.forEach((id, n) => {
    const s = ships[n],
      refit = c.seas.refits[id];
    const [, helm, armor, volley, range] = plans[refit] ?? [0, 0, 0, 0, 0];
    s.livery = refit;
    s.helm *= 1 + helm / 100 + (t === 3 ? 0.12 : 0);
    s.maxHp += armor + (t === 1 ? 12 : 0);
    s.hp = s.maxHp;
    s.volley += volley;
    s.rangeBonus += range + (t === 5 ? 4 : 0);
  });
}
export const extraFreight = (c) => (c.seas.stories[c.port - 4] & 1 ? 5 : 0) + (guideType(c) === 2 ? 3 : 0);
export function localLetter(c, o) {
  const p = culture(o.dest, c.lang),
    en = c.lang === 'en',
    seen = c.seas.stories[o.dest - 4];
  return {
    ...p,
    id: o.dest + 4,
    left: p.left + (seen & 1 ? (en ? ' · +32 S' : ' · +32银') : en ? ' · Freight +5' : ' · 运费 +5'),
    right: p.right + (seen & 2 ? (en ? ' · Trust +1' : ' · 信任 +1') : en ? ' · Recruit' : ' · 招募'),
  };
}
export function visit(c, o, choice) {
  const s = c.seas,
    d = o.dest,
    i = d - 4,
    k = regionOf(d),
    en = c.lang === 'en';
  let reward = guideType(c) === 4 ? 16 : 0,
    result = '',
    letter = false;
  if (o.raid?.defeated && o.raid.id >= 3) s.trophies[o.raid.id - 3] = true;
  if (i >= 0) {
    const p = culture(d, c.lang),
      before = unlocked(c, k);
    s.stories[i] |= 1 << choice;
    result = choice ? p.afterRight : p.afterLeft;
    if (choice && s.hire < 0) s.hire = d;
    if (o.island && o.discovery && o.route === 1) {
      reward += s.charts[i] ? 24 : 86;
      s.charts[i] = true;
    }
    if (!before && unlocked(c, k)) {
      reward += 72;
      letter = true;
      if (completed(c) === 12 && !s.award) {
        s.award = true;
        reward += 600;
      }
    }
  }
  return { reward, result, letter };
}
export function expandLedger(old, blank) {
  // Preserve every legacy cargo and market cell. Reject malformed shapes
  // instead of silently truncating a damaged save.
  const grow = (a, fresh) => (a?.length === 4 ? [...a, ...fresh.slice(4)] : a);
  const market = (a) => {
    if (a?.length !== 16) return a;
    const ptr = Array(count * count).fill(0);
    a.forEach((x, i) => (ptr[Math.floor(i / 4) * count + (i % 4)] = x));
    return ptr;
  };
  const widen = (x, y) => ({
    ...x,
    cargo: grow(x.cargo, y.cargo),
    yards: grow(x.yards, y.yards),
    reputation: grow(x.reputation, y.reputation),
  });
  const w = old.world,
    b = blank.world;
  const discoveries = old.discoveries;
  return {
    ...widen(old, blank),
    discoveries:
      discoveries?.found?.length === 16
        ? { ...discoveries, found: [...discoveries.found, ...blank.discoveries.found.slice(16)] }
        : discoveries,
    seas: freshSeas(),
    found: grow(old.found, blank.found),
    pressure: market(old.pressure),
    times: old.times.length === 6 ? [...old.times, ...blank.times.slice(6)] : old.times,
    world: {
      ...w,
      pressure: market(w.pressure),
      fleets: w.fleets.map((f, i) => widen(f, b.fleets[i])),
      pirates: w.pirates.length === 3 ? [...w.pirates, ...b.pirates.slice(3)] : w.pirates,
    },
  };
}
