import { route, locate } from './routes.mjs';

// Long crossings take longer in play. Distances in the chart describe geography;
// the tactical camera operates in a compressed stretch of sea with a local bow axis.
export function makePassage(from, to) {
  const path = route(from, to);
  if (!path.nm) throw new RangeError('Departure and destination must differ');
  const days = Math.ceil(path.nm / (5 * 24));
  return {
    path,
    days,
    nm: path.nm,
    length: Math.round(106 + Math.min(path.nm, 2600) / 31 + Math.log1p(Math.max(0, path.nm - 2600) / 2000) * 42),
    freight: Math.min(18, Math.floor(path.nm / 360)),
  };
}
export function setPassage(v, from, to) {
  const plan = makePassage(from, to);
  v.plan = plan;
  v.goal.z = -plan.length;
  v.weather.channelLength = plan.length;
  return plan;
}
export function fraction(v) {
  if (v.status === 'won') return 1;
  if (v.roam) {
    const q = v.ships[v.active];
    const d = Math.hypot(q.x - v.goal.x, q.z - v.goal.z);
    return Math.max(0, Math.min(0.999, 1 - d / v.plan.length));
  }
  return Math.max(0, Math.min(0.999, -v.ships[v.active].z / (-v.goal.z - v.goal.radius)));
}
export function bearings(v) {
  const f = fraction(v);
  const [lon, lat] = locate(v.plan.path, f);
  return { lon, lat, remain: Math.ceil((1 - f) * v.plan.nm), fraction: f };
}
