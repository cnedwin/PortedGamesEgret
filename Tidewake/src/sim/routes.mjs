// WGS 84 [longitude, latitude]. Labels sit in town, voyages begin and end
// outside the harbour. The approach through the docks is a local 3D scene.
// Sources and the scale limits of the coastline check are in ROUTES.md.
export const ports = Object.freeze(
  [
    [118.59, 24.905667], // Quanzhou, old city
    [102.2625, 2.191667], // Melaka, historic city
    [129.87, 32.75], // Nagasaki
    [108.333333, 15.883333], // Hội An, ancient town
  ].map(Object.freeze),
);
const quanzhou = [118.86, 24.766];
const melaka = [102.217, 2.131];
const nagasaki = [129.79, 32.687];
const hoiAn = [108.433, 15.86];
const moorings = [quanzhou, melaka, nagasaki, hoiAn];
const fujian = [119.07, 24.48];
const eastSea = [
  [119.51, 24.83],
  [120.54, 25.64],
  [122.64, 27.12],
  [126.65, 29.9],
  [129.2, 32.3],
  [129.58, 32.59],
  [129.69, 32.64],
  [129.765, 32.643],
  nagasaki,
];
const southChinaSea = [
  [118.75, 23.6],
  [117.73, 22.52],
  [115.68, 20.15],
];
const singapore = [
  melaka,
  [102.88, 1.622],
  [103.29, 1.35],
  [103.6, 1.23],
  [103.74, 1.174],
  [103.83, 1.17],
  [103.95, 1.219],
  [104.1, 1.225],
  [104.29, 1.266],
  [104.45, 1.36],
  [104.8, 1.8],
  [107, 5.6],
];
const offshore = [
  [109.65, 10],
  [110.2, 13.2],
  [112.38, 16.72],
];
const cham = [108.62, 15.76];
const centralCoast = [[111.46, 17.16], [110.15, 16.34], cham, hoiAn];
const reverse = (list) => list.slice().reverse();
const south = [...southChinaSea, ...reverse(offshore), ...reverse(singapore)];
const itineraries = [
  [0, 1, [quanzhou, fujian, ...south]],
  [0, 2, [quanzhou, ...eastSea]],
  [0, 3, [quanzhou, fujian, ...southChinaSea, ...centralCoast]],
  [1, 2, [...reverse(south), fujian, ...eastSea]],
  [1, 3, [...singapore, [109.65, 10], [109.93, 12.56], [109.69, 14.41], cham, hoiAn]],
  [2, 3, [...reverse(eastSea), fujian, ...southChinaSea, ...centralCoast]],
];

// Subdivide chart segments for distance only. Both the ship marker and the
// visible polyline stay on the very same legs, including in narrow straits.
const rad = Math.PI / 180;
const earthRadiusNM = 6371008.8 / 1852;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function measure(points) {
  const stops = [{ position: points[0], distance: 0 }];
  let distance = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i],
      dx = b[0] - a[0],
      dy = b[1] - a[1];
    const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 10);
    for (let j = 1; j <= n; j++) {
      const lat = (a[1] + (dy * (j - 0.5)) / n) * rad;
      distance += (earthRadiusNM * rad * Math.hypot(dy, dx * Math.cos(lat))) / n;
      stops.push({ position: j === n ? b : mix(a, b, j / n), distance });
    }
  }
  return stops;
}
const tables = new WeakMap();
const routes = new Map();
for (const [from, to, points] of itineraries) {
  for (const [i, j, legs] of [
    [from, to, points],
    [to, from, reverse(points)],
  ]) {
    const stops = measure(legs);
    const path = Object.freeze({ points: Object.freeze(legs.map(Object.freeze)), nm: Math.round(stops.at(-1).distance) });
    tables.set(path, stops);
    routes.set(i * 4 + j, path);
  }
}

export function route(from, to) {
  if (![from, to].every((id) => Number.isInteger(id) && id >= 0 && id < ports.length)) throw new RangeError('Unknown port');
  if (from === to) return { points: [moorings[from]], nm: 0 };
  return routes.get(from * 4 + to);
}

export function locate(path, fraction) {
  if (!Number.isFinite(fraction)) throw new RangeError('Expected finite voyage progress');
  const stops = tables.get(path) ?? measure(path.points);
  if (fraction <= 0 || stops.length === 1) return [...stops[0].position];
  if (fraction >= 1) return [...stops.at(-1).position];
  const target = stops.at(-1).distance * fraction;
  let lo = 0,
    hi = stops.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (stops[mid].distance < target) lo = mid;
    else hi = mid;
  }
  const a = stops[lo],
    b = stops[hi];
  return mix(a.position, b.position, (target - a.distance) / (b.distance - a.distance));
}
