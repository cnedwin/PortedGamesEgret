// The verge uses short stretches of the sampled road rather than whole terrain tiles.
// All placement runs on the tile worker. The main thread only swaps visibility as the
// camera crosses a cell, independent of terrain and tree LOD.
import { mat4Compose } from '../../vendor/engine/dist/rendering/world3d/math3D.js';
import { spurOffset } from './geography.mjs';
import { noise2, random2, smoothstep } from './noise.mjs';

const LENGTH = 48;
const SPACING = { low: 1.12, medium: 0.79, high: 0.61 };
const PALETTE = [
  [1.11, 1.07, 0.89], // shaded tea
  [1.34, 0.9, 0.53],  // dry gorge
  [1.02, 0.95, 1.1]  // alpine
];

export function planVerge(geo, cx, cz, size, ground, quality, batches) {
  const fit = size / 2, { BRIDGE, FORD } = geo;
  const step = SPACING[quality] ?? SPACING.medium;
  const samples = Math.ceil(LENGTH / step);
  const p = [];
  const inside = (x, z) => x >= cx - fit && x < cx + fit && z >= cz - fit && z < cz + fit;
  for (let start = 0; start < geo.ROAD_LENGTH; start += LENGTH) {
    const mid = geo.pointAt(start + LENGTH / 2);
    if (Math.abs(mid[0] - cx) > fit + LENGTH || Math.abs(mid[2] - cz) > fit + LENGTH) continue;
    const grass = [], gravel = [];
    for (let i = 0; i < samples; i++) for (const side of [-1, 1]) {
      const rnd = k => random2(start + i, side, k);
      const s = start + (i + rnd(111)) * LENGTH / samples;
      if (s >= geo.ROAD_LENGTH || (s > BRIDGE.from - 7 && s < BRIDGE.to + 7)) continue;
      geo.pointAt(s, p);
      const [dx, dz] = geo.directionAt(s);
      const leg = geo.legAt(s);
      const zone = noise2(s / 12, side * 3.35, 174);
      const yard = geo.STATIONS.some(station => Math.abs(s - station.s) < 11 && (station.id === 'gorge' ? -1 : 1) === side);
      if (yard) continue;
      const wet = Math.abs(s - FORD.s) < 25;
      const foot = 5.06 + zone * 0.76;
      const plant = (list, d, scale, seed) => {
        const fork = spurOffset(s);
        if (side > 0 && fork > 0 && Math.abs(d - fork) < 5.2) return;
        const x = p[0] - side * dz * d, z = p[2] + side * dx * d;
        if (!inside(x, z)) return;
        const y = ground(x, z);
        if (wet && y < FORD.y + 0.04) return;
        const light = 0.82 + rnd(seed) * 0.31 + zone * 0.25;
        list.push(x - mid[0], y - mid[1], z - mid[2], rnd(seed + 1) * Math.PI, scale, leg, light);
      };
      // Tufts grow together in islands, with bare banks through the ford.
      if (zone > -0.55 && leg !== 2) {
        const vigor = (0.41 + rnd(113) * 0.63) * (wet ? 1.24 : 1);
        plant(grass, foot + rnd(114) * 1.3, vigor, 120);
        if (rnd(115) < 0.63) plant(grass, foot + 1.5 + 4.7 * rnd(116), vigor * 1.42, 122);
      }
      if (rnd(117) < 0.35 + (leg === 1 || wet ? 0.31 : 0)) {
        const d = foot + rnd(118) ** 2 * 3.1 - 1.36;
        const scale = (0.47 + 1.16 * smoothstep(4, 6.3, d)) * (0.62 + rnd(119));
        plant(gravel, d, scale, 124);
      }
    }
    for (const [kind, list] of [['grass', grass], ['gravel', gravel]]) {
      if (!list.length) continue;
      const count = list.length / 7;
      const matrices = new Float32Array(count * 16), colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const k = i * 7, a = list[k + 3], r = list[k + 4], leg = list[k + 5], light = list[k + 6];
        mat4Compose(matrices.subarray(i * 16, i * 16 + 16), [list[k], list[k + 1], list[k + 2]],
          [0, Math.sin(a), 0, Math.cos(a)], [r, r * (kind === 'grass' ? 0.73 : 0.93) + r * Math.sin(3 * a) * 0.21, r]);
        const tint = PALETTE[leg];
        if (kind === 'gravel') colors.fill(light * (leg === 2 ? 1.67 : 1), i * 3, i * 3 + 3);
        else {
          // Alternate warm seed-bearing stems and cooler leaf clusters.
          const warm = 0.5 * Math.sin(a * 4.8);
          colors[i * 3] = (tint[0] + warm) * light;
          colors[i * 3 + 1] = (tint[1] + warm * 0.09) * light;
          colors[i * 3 + 2] = (tint[2] - warm * 0.5) * light;
        }
      }
      batches.push([kind, { matrices, colors, origin: mid }]);
    }
  }
}
