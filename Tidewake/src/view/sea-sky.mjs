// A single directional sky probe for the horizon, the brasswork and the water.
// The cloud field is evaluated only when building the probe, never per fragment.
import { CubeTexture3D } from '@egret/engine/world3d';

const clamp = (n) => Math.max(0, Math.min(1, n));
const lerp = (a, b, t) => a + (b - a) * t;

export function noiseField() {
  const table = new Float32Array(128 * 128);
  let seed = 25037;
  for (let i = 0; i < table.length; ++i) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    table[i] = seed / 4294967296;
  }
  return (x, y) => {
    const ix = Math.floor(x),
      iy = Math.floor(y);
    const dx = x - ix,
      dy = y - iy;
    const s = dx * dx * (3 - 2 * dx),
      t = dy * dy * (3 - 2 * dy);
    const a = (iy & 127) << 7,
      b = ((iy + 1) & 127) << 7;
    const u = ix & 127,
      v = (ix + 1) & 127;
    return lerp(lerp(table[a + u], table[a + v], s), lerp(table[b + u], table[b + v], s), t);
  };
}

function skyProbe(size, dusk = false) {
  const noise = noiseField();
  // Cube directions in +X -X +Y -Y +Z -Z order. Deriving the cloud plane
  // from the ray rather than the face UV keeps it continuous across the seams.
  const faces = Array.from({ length: 6 }, () => ({ width: size, height: size, data: new Uint8Array(size * size * 4) }));
  let row = 0;
  function step() {
    const face = Math.floor(row / size);
    const first = row % size;
    const limit = Math.min(first + 16, size);
    const { data } = faces[face];
    for (let iy = first, i = first * size * 4; iy < limit; iy++) {
      const v = (2 * iy + 1) / size - 1;
      for (let ix = 0; ix < size; ix++) {
        const u = (2 * ix + 1) / size - 1;
        const k = 1 / Math.sqrt(1 + u * u + v * v);
        const x = k * (face === 0 ? 1 : face === 1 ? -1 : face === 5 ? -u : u);
        const y = k * (face === 2 ? 1 : face === 3 ? -1 : -v);
        const z = k * (face === 4 ? 1 : face === 5 ? -1 : face === 0 ? -u : face === 1 ? u : face === 2 ? v : -v);
        const high = clamp(y * 2.52),
          deep = clamp((-y - 0.105) * 6);
        const dx = x + 0.064,
          dy = y - 0.117,
          dz = z + 0.991;
        const d = dx * dx + dy * dy + dz * dz;
        const warmth = 1 / (1 + d * 6);
        const halo = 1 / (1 + d * 110);
        const rim = 1 - high;
        let r = 45 + rim * (135 + 45 * warmth);
        let g = 94 + rim * (94 + 8 * warmth);
        let b = 143 + rim * (62 - 61 * warmth);
        if (y > 0.004) {
          const p = 1.08 / (y + 0.091);
          const u0 = x * p + 11.8,
            v0 = z * p + 4.25;
          // Rotate successive octaves to avoid axis-aligned blocks in low clouds.
          let u1 = u0 + 0.78 * noise(v0 * 0.87, u0 * 1.3),
            v1 = v0 + 0.43 * noise(u0 * 2.7, v0 * 2.8);
          let f = 0,
            gain = 0.472;
          for (let j = 0; j < 6; j++) {
            f += noise(u1, v1) * gain;
            gain *= 0.54;
            const b1 = 1.77 * u1 + 1.29 * v1;
            v1 = 1.77 * v1 - 1.29 * u1;
            u1 = b1;
          }
          const body = clamp((f - 0.496) * 5.2);
          const edge = clamp(1 - Math.abs(0.51 - f) * 12) * warmth;
          const cloud = clamp((f - 0.41) * 5.7) * clamp(y * 34) * 0.93;
          r = lerp(r, 231 + 20 * warmth - 88 * body + 54 * edge, cloud);
          g = lerp(g, 230 + 9 * warmth - 75 * body + 28 * edge, cloud);
          b = lerp(b, 226 - 26 * warmth - 60 * body + 7 * edge, cloud);
        }
        if (dusk) {
          const belt = rim * rim;
          r = 0.67 * r + 19 + 86 * belt;
          g = 0.48 * g + 21 * belt + 29 * warmth;
          b = 0.57 * b + 23 * high + 12;
        }
        const disk = clamp(((dusk ? 0.0025 : 0.00084) - d) / 0.00071);
        const sun = disk * disk * (3 - 2 * disk) + 0.13 / (1 + 750 * d);
        data[i++] = Math.min(255, lerp(r + 84 * warmth + 140 * halo + 236 * sun, 29, deep));
        data[i++] = Math.min(255, lerp(g + 27 * warmth + 76 * halo + 224 * sun, 64, deep));
        data[i++] = Math.min(255, lerp(b + 15 * halo + 210 * sun, 82, deep));
        data[i++] = 255;
      }
    }
    row += limit - first;
    return row < size * 6;
  }
  return { step, finish: () => new CubeTexture3D(faces, { mipmaps: true }) };
}

export function* skyRows(size, dusk = false) {
  const sky = skyProbe(size, dusk);
  while (sky.step()) yield;
  return sky.finish();
}

export function seaSky(size = 416, dusk = false) {
  const sky = skyProbe(size, dusk);
  while (sky.step()) { /* Small secondary skies build synchronously. */ }
  return sky.finish();
}

// Use the time spent waiting on overlay modules and shaders. Keep the
// browser responsive without changing the sample positions or mipmaps.
export async function prepareSky() {
  const sky = skyProbe(416);
  let start = performance.now();
  while (sky.step()) {
    if (performance.now() - start < 9) continue;
    if (globalThis.scheduler?.yield) await globalThis.scheduler.yield();
    else await new Promise(resolve => setTimeout(resolve, 0));
    start = performance.now();
  }
  return sky.finish();
}
