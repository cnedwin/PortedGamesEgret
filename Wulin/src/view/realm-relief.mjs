// Elevation, surface colour and road cuttings for the realm. Distances here
// are in map units, except for grid positions and heights, which are metres.
import { PLACES, PLACE_BY_ID } from '../data/places.mjs';
import { mix, scatter, shade } from './shapes.mjs';

export const S = 3, SPAN = 132;
const cities = new Set(['shuntian', 'yingtian', 'yangzhou', 'yuzhou', 'quanzhou']);
const towns = new Set(['dongting', 'lingnan', 'guilin', 'dali']);
export const kindOf = id => cities.has(id) ? 'city' : towns.has(id) ? 'town' : 'mountain';
export const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
export const lerp = (a, b, t) => a + (b - a) * t;

// Fixed integer lattice, shared between the different levels of detail.
function hash(x, y) {
  let h = Math.imul(x, 0x1f1f1f1f) ^ Math.imul(y, 0x45d9f3b);
  h = Math.imul(h ^ h >>> 16, 0x7feb352d);
  return ((h ^ h >>> 15) >>> 0) / 4294967296;
}
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j);
  return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b);
}

const peaks = PLACES.map(({id, at}) => {
  const mountain = kindOf(id) === 'mountain';
  return {
    x: at.x, z: at.y, mountain,
    elevation: id === 'kunlun' ? 15 : id === 'changbai' ? 13 : mountain ? 9 : kindOf(id) === 'city' ? 1.5 : 1.8,
    weight: id === 'kunlun' || id === 'changbai' ? 1.35 : 0.9,
    radius: id === 'kunlun' ? 17 : 9,
  };
});

// A route has a single centreline. Cut a valley for it before triangulation
// and use those exact same stations for the rendered track, carts and troops.
export function roadSurvey() {
  const random = scatter(20261114), routes = {};
  for (const place of PLACES) for (const id of place.roads) {
    if (id <= place.id) continue;
    const a = place.at, b = PLACE_BY_ID[id].at, dx = b.x - a.x, dz = b.y - a.y;
    const length = Math.hypot(dx, dz), bend = (random() - 0.5) * 0.21 * length;
    const steps = Math.ceil(length * 5);
    const line = routes[place.id + '|' + id] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const swing = Math.sin(t * Math.PI) * bend + Math.sin(t * Math.PI * 3) * Math.min(0.65, length / 18);
      line.push([a.x + dx * t - dz * swing / length, a.y + dz * t + dx * swing / length]);
    }
  }
  return routes;
}

function* roadCuttings(n, paths) {
  const cuts = new Float32Array((n + 1) ** 2);
  const radius = 2.7 * n / SPAN, inv = SPAN / n;
  for (const line of Object.values(paths)) {
    for (const [u, v] of line) {
      const x = (u - 50 + SPAN / 2) * n / SPAN, z = (v - 50 + SPAN / 2) * n / SPAN;
      for (let j = Math.ceil(z - radius); j <= z + radius; j++) for (let i = Math.ceil(x - radius); i <= x + radius; i++) {
        const k = j * (n + 1) + i;
        const d = ((x - i) ** 2 + (z - j) ** 2) * inv * inv;
        cuts[k] = Math.max(cuts[k], 1 - smooth((d - 0.13) / 6.8));
      }
    }
    yield;
  }
  return cuts;
}

// Let the northern and western ranges taper into the water beyond the
// strategic map, so even an oblique view cannot see the lattice edge.
export function inland(u, v) {
  const east = 91 + 3 * Math.sin(v * 0.11) - Math.max(0, v - 62) * 0.22 - u;
  const south = 91 + 2.5 * Math.sin(u * 0.13) - v;
  return Math.min(east, south, u + 12, v + 12) + (noise(u * 0.4, v * 0.4) - 0.5) * 5;
}

function relief(u, v, mass, pass) {
  // Warp and rotate the folds between octaves to break up parallel ridges.
  const x = u + 5 * noise(u * 0.13, v * 0.14);
  const z = v + 4 * noise(v * 0.12 + 40, u * 0.11);
  const fold = 1 - Math.abs(2 * noise(x * 0.088 + z * 0.046, z * 0.12 - x * 0.052) - 1);
  const vein = 1 - Math.abs(2 * noise(x * 0.24 - z * 0.14, z * 0.25 + x * 0.1) - 1);
  const crags = noise(u * 0.73 + v * 0.33, v * 0.6 - u * 0.25);
  const ridge = fold * fold * (6 + vein * 10 + crags * 6) + vein * 3 + crags * 1.6;
  return 1.15 + 1.2 * noise(u * 0.23, v * 0.18) + mass * lerp(1 + ridge, 2 + fold * 2, pass * 0.93);
}

function landColour(u, v, y, dx, dz, slope, pass) {
  if (y <= 0) return 0x6a9e90;
  const fleck = noise(u * 1.7, v * 1.7);
  const wash = noise(u * 0.46, v * 0.37);
  const dry = smooth((29 - u) / 24) * 0.75 + smooth((29 - v) / 22) * 0.65;
  const grass = mix(mix(0x3c7558, 0x9ead62, wash), 0xb09a61, Math.min(1, dry));
  const cliff = smooth((slope - 1.04) / 0.65);
  const shadow = smooth((dx * 0.8 - dz * 0.6 + 0.98) / 1.8);
  const green = mix(grass, 0x175755, smooth((y - 2) / 8) * 0.82);
  const slate = mix(0x244858, 0x90a581, 0.35 * fleck + shadow * 0.65);
  let colour = mix(green, slate, Math.max(cliff, smooth((y - 11) / 9)));
  colour = mix(colour, 0xe4eee4, smooth((y + Math.max(0, 28 - v) * 0.22 - 21 - 2.8 * cliff - fleck * 3) / 4));
  colour = mix(colour, 0xb49b63, pass * 0.38);
  colour = mix(0xcfb98a, colour, smooth(y / 1.35));
  return shade(colour, 0.73 + 0.27 * fleck + 0.14 * shadow);
}

export function* reliefRows(n, riverCuts, lake) {
  const count = (n + 1) ** 2, step = SPAN * S / n, grid = i => 50 - SPAN / 2 + i * SPAN / n;
  const paths = roadSurvey(), cuts = yield* roadCuttings(n, paths);
  const heights = new Float32Array(count), base = new Uint32Array(count);
  const first = new Int16Array(count).fill(-1), second = new Int16Array(count).fill(-1);
  const firstDistance = new Float64Array(count), secondDistance = new Float64Array(count);
  for (let j = 0; j <= n; j++) {
    const v = grid(j);
    for (let i = 0; i <= n; i++) {
      const u = grid(i), k = j * (n + 1) + i, edge = inland(u, v);
      if (edge < 0) { heights[k] = Math.max(-12, edge - 2.8); continue; }
      let mass = 0.18 + 0.64 * smooth((39 - u) / 27) + 0.33 * smooth((v - 53) / 21) * smooth((75 - u) / 35);
      let flat = 0, d1 = Infinity, d2 = Infinity, a = -1, b = -1;
      // Plateau, watershed and territorial tint all need the nearest site.
      for (let p = 0; p < peaks.length; p++) {
        const peak = peaks[p], d = (u - peak.x) ** 2 + (v - peak.z) ** 2;
        if (d < d1) { b = a; d2 = d1; a = p; d1 = d; }
        else if (d < d2) { b = p; d2 = d; }
        if (d > peak.radius * peak.radius * 5) continue;
        const influence = Math.exp(-d / (peak.radius * peak.radius));
        if (peak.mountain) mass += peak.weight * influence;
        else flat = Math.max(flat, influence);
      }
      let y = relief(u, v, Math.min(1.6, mass) * (1 - 0.93 * flat), cuts[k]);
      y = lerp(-2.8, y, smooth(edge / 5.5));
      const near = Math.sqrt(d1), peak = peaks[a];
      const apron = peak.mountain ? 2.35 : 1.85;
      if (near < 7) {
        // Leave the approach in front of a mountain hall open to the camera.
        const shoulder = smooth((near - apron) / (v > peak.z ? 4.5 : 3.1));
        y = lerp(peak.elevation, y, shoulder);
      }
      for (const distance of riverCuts) {
        const d = distance(u, v);
        if (d === Infinity) continue;
        const breadth = 0.54 + 0.44 * noise(u * 0.21, v * 0.2);
        const valley = smooth((d - breadth) / 2.1);
        const bed = -1.7 + 1.65 * smooth(d / (breadth + 0.32));
        y = Math.min(y, bed + valley * (y + 0.12) + 0.35 * smooth((d - breadth) / 0.48));
      }
      const shore = Math.sqrt((u - lake[0]) ** 2 + ((v - lake[1]) * 1.25) ** 2);
      if (shore < 6) y = Math.min(y, lerp(-1.75, y, smooth((shore - lake[2] + 0.95) / 2.5)));
      if (near < apron) y = lerp(peak.elevation, y, smooth((near - 1.45) / (apron - 1.45)));
      heights[k] = y;
      if (y > 0.3) {
        first[k] = a; second[k] = b; firstDistance[k] = near; secondDistance[k] = Math.sqrt(d2);
      }
    }
    yield;
  }
  const positions = new Float32Array(count * 3), normals = new Float32Array(count * 3), uvs = new Float32Array(count * 2);
  const faces = count > 65535 ? new Uint32Array(n * n * 6) : new Uint16Array(n * n * 6);
  let used = 0;
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const k = j * (n + 1) + i, x = (grid(i) - 50) * S, z = (grid(j) - 50) * S, y = heights[k];
      const dx = (heights[i < n ? k + 1 : k] - heights[i ? k - 1 : k]) / (2 * step);
      const dz = (heights[j < n ? k + n + 1 : k] - heights[j ? k - n - 1 : k]) / (2 * step);
      const length = Math.sqrt(dx * dx + dz * dz + 1);
      positions[k * 3] = x; positions[k * 3 + 1] = y; positions[k * 3 + 2] = z;
      normals[k * 3] = -dx / length; normals[k * 3 + 1] = 1 / length; normals[k * 3 + 2] = -dz / length;
      uvs[k * 2] = (x + z * 0.2) * 0.056; uvs[k * 2 + 1] = (z + y * 0.33) * 0.078;
      base[k] = landColour(grid(i), grid(j), y, dx, dz, length, cuts[k]);
      // Opaque water covers every triangle whose three corners are submerged.
      if (i === n || j === n) continue;
      const b = k + n + 1;
      if (Math.max(y, heights[b], heights[k + 1]) >= 0) {
        faces[used++] = k; faces[used++] = b; faces[used++] = k + 1;
      }
      if (Math.max(heights[b + 1], heights[b], heights[k + 1]) >= 0) {
        faces[used++] = k + 1; faces[used++] = b; faces[used++] = b + 1;
      }
    }
    yield;
  }
  return { n, heights, positions, normals, uvs, indices: faces.subarray(0, used), base, first, second, firstDistance, secondDistance, paths, cuts };
}

// Piecewise affine, with the same diagonal as the rendered surface. Bilinear
// interpolation would bury one edge of a road or lift trees off a ridge.
export function sampler(n, grid) {
  const unit = n / (SPAN * S);
  return (x, z) => {
    const fx = Math.max(0, Math.min(n, x * unit + n / 2));
    const fz = Math.max(0, Math.min(n, z * unit + n / 2));
    const i = Math.min(n - 1, Math.floor(fx)), j = Math.min(n - 1, Math.floor(fz)), a = j * (n + 1) + i;
    const u = fx - i, v = fz - j;
    return u + v <= 1
      ? grid[a] * (1 - u - v) + grid[a + 1] * u + grid[a + n + 1] * v
      : grid[a + n + 2] * (u + v - 1) + grid[a + 1] * (1 - v) + grid[a + n + 1] * (1 - u);
  };
}
