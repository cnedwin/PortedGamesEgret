import { colorFromHex, createGeometry3D } from '@egret/engine/world3d';
import { mounts } from './river-mounts.mjs';
import { buildDistantTown } from './river-lod-town.mjs';
import { buildDistantWild } from './river-lod-wild.mjs';

// Hard edges separate tile, stone and plaster. Rings on a continuous
// canopy or cliff share vertices so the raking sunlight travels across it.
function atelier() {
  const positions = [], colors = [], indices = [], palette = new Map();
  function vertex(p, tone) {
    let rgb = palette.get(tone);
    if (!rgb) palette.set(tone, rgb = colorFromHex([], tone));
    colors.push(...rgb);
    positions.push(...p);
    return positions.length / 3 - 1;
  }
  function tri(a, b, c) { indices.push(a, b, c); }
  function face(a, b, c, d, tone, highlight = tone) {
    const i = vertex(a, tone);
    vertex(b, tone);
    vertex(c, highlight);
    tri(i, i + 1, i + 2);
    if (d) tri(i, i + 2, vertex(d, highlight));
  }
  function box(x, y, z, w, h, d, tone, top = tone) {
    const a = x - w / 2, b = x + w / 2, u = z - d / 2, v = z + d / 2, t = y + h;
    face([a,y,v], [b,y,v], [b,t,v], [a,t,v], tone, top);
    face([b,y,u], [a,y,u], [a,t,u], [b,t,u], tone, top);
    face([a,y,u], [a,y,v], [a,t,v], [a,t,u], tone, top);
    face([b,y,v], [b,y,u], [b,t,u], [b,t,v], tone, top);
    face([a,t,v], [b,t,v], [b,t,u], [a,t,u], top);
  }
  // Horizontal rings in increasing azimuth. Single-vertex rings form
  // tapered tips without stacked triangles of zero area.
  function join(low, high) {
    const n = Math.max(low.length, high.length);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (high.length > 1) tri(low.length === 1 ? low[0] : low[i], high[i], high[j]);
      if (low.length > 1) tri(low[i], high.length === 1 ? high[0] : high[j], low[j]);
    }
  }
  function lathe(n, rings, phase = 0) {
    let low;
    for (const [x, y, z, w, d, tone] of rings) {
      const row = [];
      if (!w) row.push(vertex([x,y,z], tone));
      else for (let i = 0; i < n; ++i) {
        const a = phase + Math.PI * 2 * i / n;
        row.push(vertex([x + w * Math.cos(a), y, z + d * Math.sin(a)], tone));
      }
      if (low) join(low, row);
      low = row;
    }
  }
  function finish(bounds, foot) {
    for (const axis of [0, 2, 1]) {
      let lo = Infinity, hi = -Infinity;
      for (let i = axis; i < positions.length; i += 3) {
        lo = Math.min(lo, positions[i]);
        hi = Math.max(hi, positions[i]);
      }
      const start = bounds[axis], end = bounds[axis + 3];
      const pivot = axis === 1 ? undefined : foot?.[axis / 2];
      for (let i = axis; i < positions.length; i += 3) {
        const value = positions[i];
        const t = pivot === undefined ? (value - lo) / (hi - lo)
          : value < 0 ? pivot * (1 - value / lo) : pivot + (1 - pivot) * value / hi;
        positions[i] = start + t * (end - start);
      }
    }
    return createGeometry3D({ positions, indices, colors });
  }
  return { vertex, tri, face, box, join, lathe, finish };
}

export function createLodGeometry(name, level) {
  if (!Object.hasOwn(mounts, name) || (level !== 1 && level !== 2)) throw RangeError('Unknown river model or level');
  const b = atelier(), far = level === 2;
  const foot = buildDistantTown(b, name, far) ? undefined : buildDistantWild(b, name, far);
  return b.finish(mounts[name], foot);
}
