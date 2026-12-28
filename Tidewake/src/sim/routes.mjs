import { ports, passages } from './coast-lines.mjs';
export { ports };
export const lanes = Object.freeze(passages.map(([a, b]) => Object.freeze([a, b])));
const n = ports.length;
const links = Array.from({ length: n }, () => []);
const paths = new Map(),
  tables = new WeakMap();
const rad = Math.PI / 180;
const nmPerDegree = (6371008.8 / 1852) * rad;
const wrap = (x) => (x > 180 ? x - 360 : x < -180 ? x + 360 : x);
const mix = (a, b, t) => [wrap(a[0] + wrap(b[0] - a[0]) * t), a[1] + (b[1] - a[1]) * t];

// Measure the actual chart line, sampling every 0.1° or less. All voyages
// using the same pair of points share its distance lookup. No samples are
// retained as JS objects, and a copied passage can rebuild its own table.
const samples = new WeakMap();
function arc(a, b) {
  let destinations = samples.get(a);
  if (!destinations) {
    destinations = new WeakMap();
    samples.set(a, destinations);
  }
  const existing = destinations.get(b);
  if (existing) return existing;
  const dx = wrap(b[0] - a[0]),
    dy = b[1] - a[1];
  const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 10);
  const distances = new Float64Array(steps + 1);
  for (let j = 0; j < steps; j++) {
    const lat = (a[1] + (dy * (j + 0.5)) / steps) * rad;
    distances[j + 1] = distances[j] + (nmPerDegree * Math.hypot(dy, dx * Math.cos(lat))) / steps;
  }
  destinations.set(b, distances);
  return distances;
}
function measure(points) {
  const stops = new Float64Array(points.length);
  for (let i = 1; i < points.length; i++) stops[i] = stops[i - 1] + arc(points[i - 1], points[i]).at(-1);
  return stops;
}
function preceding(stops, target) {
  let lo = 0,
    hi = stops.length - 1;
  while (hi > lo + 1) {
    const mid = (lo + hi) >> 1;
    if (stops[mid] < target) lo = mid;
    else hi = mid;
  }
  return lo;
}
function record(points, via, distance) {
  const path = Object.freeze({ points: Object.freeze(points), via: Object.freeze(via), nm: distance });
  paths.set(via[0] * n + via.at(-1), path);
  return path;
}
for (const [a, b, points] of passages) {
  const stops = measure(points),
    length = stops.at(-1);
  const nm = Math.round(length);
  const first = record(points.map(Object.freeze), [a, b], nm),
    back = record([...points].reverse(), [b, a], nm);
  tables.set(first, stops);
  tables.set(back, stops.map((d) => length - d).reverse());
  links[a].push(b);
  links[b].push(a);
}
for (let i = 0; i < n; i++) {
  Object.freeze(links[i]);
  record([paths.get(i * n + links[i][0]).points[0]], [i], 0);
}
export function neighbors(id) {
  if (!Number.isInteger(id) || !links[id]) throw new RangeError('Unknown port');
  return links[id];
}

// Find the minimum sailed mileage through the network. Work from the lower
// numbered endpoint so equal-length itineraries give the same return course.
function connect(from, to) {
  const dist = new Float64Array(n).fill(Infinity),
    prev = new Int16Array(n).fill(-1),
    seen = new Uint8Array(n);
  dist[from] = 0;
  for (let k = 0; k < n; k++) {
    let i = -1;
    for (let j = 0; j < n; j++) if (!seen[j] && (i < 0 || dist[j] < dist[i])) i = j;
    if (i === to) break;
    seen[i] = 1;
    for (const j of links[i]) {
      const d = dist[i] + paths.get(i * n + j).nm;
      if (d < dist[j]) {
        dist[j] = d;
        prev[j] = i;
      }
    }
  }
  if (!Number.isFinite(dist[to])) throw new RangeError('Unreachable port');
  const via = [],
    points = [];
  for (let i = to; i >= 0; i = prev[i]) via.unshift(i);
  for (let i = 1; i < via.length; i++) points.push(...paths.get(via[i - 1] * n + via[i]).points.slice(i === 1 ? 0 : 1));
  record(points, via, dist[to]);
  record([...points].reverse(), [...via].reverse(), dist[to]);
}

export function route(from, to) {
  if (!Number.isInteger(from) || !Number.isInteger(to) || !links[from] || !links[to]) throw new RangeError('Unknown port');
  const k = from * n + to;
  if (!paths.has(k)) connect(Math.min(from, to), Math.max(from, to));
  return paths.get(k);
}
export function locate(path, fraction) {
  if (!Number.isFinite(fraction)) throw new RangeError('Expected finite voyage progress');
  const pts = path.points;
  if (fraction <= 0 || pts.length === 1) return [...pts[0]];
  if (fraction >= 1) return [...pts.at(-1)];
  let stops = tables.get(path);
  if (!stops) {
    stops = measure(pts);
    tables.set(path, stops);
  }
  const target = stops.at(-1) * fraction;
  const i = preceding(stops, target),
    a = pts[i],
    b = pts[i + 1];
  const sub = arc(a, b);
  const remaining = target - stops[i],
    j = preceding(sub, remaining);
  const offset = (remaining - sub[j]) / (sub[j + 1] - sub[j]);
  return mix(a, b, (j + offset) / (sub.length - 1));
}
