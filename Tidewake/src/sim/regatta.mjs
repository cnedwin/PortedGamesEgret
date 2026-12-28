import { fraction } from './passage.mjs';

import { count } from './overseas.mjs';
// Keep the original six records first, each shared by the outward and return legs. Steering back
// through a gust or transferring the helm cannot earn a second burst.
export const legs = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [1, 3],
  [2, 3],
];
export const allLegs = legs.slice();
for (let to = 4; to < count; to++) for (let from = 0; from < to; from++) allLegs.push([from, to]);
export const freshTimes = () => allLegs.map(() => ({ best: 0, stars: 0 }));
export function validTimes(times) {
  return (
    Array.isArray(times) &&
    times.length === allLegs.length &&
    Array.from(times).every(
      (x) =>
        x &&
        Number.isSafeInteger(x.best) &&
        x.best >= 0 &&
        Number.isInteger(x.stars) &&
        x.stars >= 0 &&
        x.stars <= 3 &&
        (!x.stars || x.best > 0),
    )
  );
}
export function legNumber(from, to) {
  return allLegs.findIndex(([a, b]) => a === Math.min(from, to) && b === Math.max(from, to));
}
export function race(c, o) {
  return { leg: legNumber(c.port, o.dest), freight: c.cargo[c.port] > 0, last: 0, hits: 0, burstUntil: 0, elapsed: 0 };
}
export function windGauge(v) {
  const d = fraction(v) * 3;
  const n = Math.floor(d) + 1;
  const cursor = Math.min(1, Math.max(0, (d - n + 1 - 0.12) / 0.74));
  const open = n <= 3 && n > v.race.last;
  return { cursor, n, open, green: open && cursor >= 0.39 && cursor <= 0.64 };
}
export function catchWind(v) {
  if (!v.race || v.status !== 'sailing') return false;
  const w = windGauge(v);
  if (!w.open) return false;
  const r = v.race;
  r.last = w.n;
  if (!w.green) return false;
  r.hits++;
  r.burstUntil = v.t + 3.5;
  return true;
}
export function awardTime(c, o) {
  const r = o.race;
  if (
    o.route !== 0 ||
    !r?.freight ||
    !c.cargo[c.port] ||
    r.leg !== legNumber(c.port, o.dest) ||
    !Number.isFinite(r.elapsed) ||
    r.elapsed < 0.01 ||
    !Number.isInteger(r.hits) ||
    r.hits < 0 ||
    r.hits > 3
  )
    return 0;
  const book = c.times[r.leg];
  const time = Math.round(r.elapsed * 100);
  const reward = 12 * Math.max(0, r.hits - book.stars) + (book.stars < 3 && r.hits === 3 ? 24 : 0);
  book.stars = Math.max(book.stars, r.hits);
  if (!book.best || time < book.best) book.best = time;
  return reward;
}
