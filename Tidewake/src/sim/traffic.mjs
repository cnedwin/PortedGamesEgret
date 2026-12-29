import { advanceWorld, pirateRisk, stance } from './world.mjs';
import { fraction } from './passage.mjs';

// A letter of credit funds a particular house. The counterparty needs to be
// at one end of the player's passage to underwrite local goods.
export function charter(c, id) {
  const house = c.world.fleets[id];
  if (!house || house.affinity >= 40 || c.gold < 48) return false;
  house.gold += 48;
  c.gold -= 48;
  house.affinity = 45;
  return true;
}
export function underwriting(c, dest) {
  return c.world.fleets.some((h) => stance(h.affinity) === 'ally' && [h.port, h.to].some((p) => p === c.port || p === dest))
    ? 4
    : 0;
}
export function beginTraffic(c, o) {
  o.world = structuredClone(c.world);
  o.escortDefeats = 0;
  if (o.route === 2 && !o.finale && !o.strait) {
    const risk = pirateRisk(c.world, c.port, o.dest);
    if (risk) o.raid = { ...risk, defeated: false };
  }
}
export function sailTraffic(c, o, v) {
  const end = c.world.day + Math.floor(fraction(v) * v.plan.days);
  if (end > o.world.day) advanceWorld(o.world, end - o.world.day);
}
export function landTraffic(c, o, days) {
  const end = c.world.day + days;
  const w = o.world ?? c.world;
  if (end > w.day) advanceWorld(w, end - w.day);
  c.world = w;
  if (o.strait || !o.raid?.defeated) return 0;
  const p = w.pirates[o.raid.id];
  p.disabled = 8;
  w.news.push({
    day: end,
    kind: 'hunt',
    zh: '我方击退' + p.zh + '，八天内不再出没',
    en: p.en + ' driven off for eight days',
  });
  w.news = w.news.slice(-16);
  return o.raid.strength * 2;
}
