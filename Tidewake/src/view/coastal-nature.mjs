import { createGrovePlan3D, createRockGeometry3D } from '@egret/engine/world3d';

// Bake the engine's mineral colours and chipped silhouettes into the current
// shore batch. Retain only CPU samples, never a mesh or material per stone.
const stones = new Map();
function prototype(kind, variant) {
  const key = kind + variant;
  if (stones.has(key)) return stones.get(key);
  const geometry = createRockGeometry3D({ kind, seed: 367 + variant * 173, detail: 0 });
  try {
    const p = geometry.getAttribute('position').data, c = geometry.getAttribute('color').data;
    const box = geometry.boundingBox, vertices = [];
    let radius = 0;
    for (let i = 0; i < p.length; i += 3) radius = Math.max(radius, Math.hypot(p[i], p[i + 2]));
    for (let i = 0; i < p.length; i += 3) {
      const up = (p[i + 1] - box[1]) / (box[4] - box[1]);
      vertices.push([p[i] / radius, up, p[i + 2] / radius, (c[i] + 2 * c[i + 1] + c[i + 2]) / 4]);
    }
    const rock = { vertices, indices: geometry.index.data.slice() };
    stones.set(key, rock);
    return rock;
  } finally {
    geometry.dispose();
  }
}

// Horizontal radius is a hard bound even on slanted basalt. Coordinates,
// tidal stain and grain all use world metres, independent of prototype size.
export function coastalRock(batch, kind, x, y, z, radius, height, tone, turn, width, mapped = false) {
  const rock = prototype(kind, Math.abs(Math.round(x * 71 + z * 157)) % 3);
  const u = radius * Math.cos(turn), v = radius * Math.sin(turn);
  let first;
  for (const [a, t, b, light] of rock.vertices) {
    const X = x + a * u - b * width * v, Y = y + t * height, Z = z + a * v + b * width * u;
    const dry = Math.max(0, Math.min(1, (Y - 0.05) * 3.5));
    const k = light * (0.76 + 0.74 * t) * (0.57 + 0.43 * dry);
    const uv = mapped ? [(X + Z * 0.56) * 0.19, (Y + Z * 0.35) * 0.27] : undefined;
    const index = batch.point([X, Y, Z], tone, k, uv);
    first ??= index;
  }
  const ids = rock.indices;
  for (let i = 0; i < ids.length; i += 3) batch.triangle(first + ids[i], first + ids[i + 1], first + ids[i + 2]);
}

// Salt grass favours the lower rim, ferns the sheltered interior. Exclude
// the survey route before spacing, so missing plants never block neighbours.
export function shoreGrove(port, height, pathGap, dry) {
  const ages = [{ age: 1, weight: 2 }, { age: 2, weight: 3 }];
  return createGrovePlan3D({
    seed: 30371 + port, version: 'v1', layer: 'strand', cellCm: 104,
    species: [
      { kind: 'grass', weight: 3, spacingCm: 34, ages },
      { kind: 'fern', weight: dry ? 1 : 4, spacingCm: 56, ages, habitat: { elevation: [47, 78, 175] } },
    ],
    sample(xCm, zCm) {
      const x = xCm / 100, z = zCm / 100;
      if (Math.hypot(x / 10, z / 11) > 0.93 || pathGap(x, z) < 0.96) return null;
      const elevation = Math.round(height(x, z) * 100);
      if (elevation < 38) return null;
      return { heightCm: elevation, elevation, density: dry ? 118 : 391 };
    },
  }).region(-10, -11, 20, 22);
}
