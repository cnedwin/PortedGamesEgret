// Bake road wear and canopy contact into the tile on its worker. Material UVs are the
// height-field UVs, so a bend, a stream and a tyre rut agree at every terrain LOD.
import { spurOffset } from './geography.mjs';
import { clamp, noise2, smoothstep } from './noise.mjs';

export function tileLighting(geography, cx, cz, size, weights, resolution, flora) {
  const n = {}, stride = size / resolution;
  const data = new Uint8Array(resolution * resolution * 4);
  for (let j = 0, at = 0; j < resolution; j++) {
    const z = cz - size * 0.5 + (j === 0 ? 0 : j === resolution-1 ? size : (j + 0.5) * stride);
    for (let i = 0; i < resolution; i++, at += 4) {
      const x = cx - size * 0.5 + (i === 0 ? 0 : i === resolution-1 ? size : (i + 0.5) * stride);
      const light = noise2(x * 0.026, z * 0.035, 29);
      const near = noise2(x * 0.21, z * 0.24, 43);
      const wi = 4 * (Math.floor(j / 2) * (resolution / 2) + Math.floor(i / 2));
      let shade = 0.72 + light * 0.21 + near * 0.095, wet = 0;
      if (weights[wi + 1] > 0) {
        geography.nearestRoad(x, z, n);
        // The well-travelled lane drifts gently around the road centre. Damp ruts,
        // scuffed banks of grit, a drier crown and a less travelled second line.
        const branch = spurOffset(n.s);
        const lane = n.side * n.d - (branch > 0 && n.side * n.d > branch * 0.5 ? branch : 0);
        const offset = lane + 0.41 * noise2(x / 19, z / 19, 102) + 0.13 * near;
        const d = Math.abs(offset);
        const groove = Math.abs(d - 1.03);
        const track = 1 - smoothstep(0.09, 0.68, groove);
        const shoulder = smoothstep(2.6, 5.4, d + near);
        const stone = noise2(x * 1.5, z * 1.5, 37);
        const drain = 1 - smoothstep(6, 25, Math.abs(z - geography.FORD.z(x)));
        wet = clamp((0.69 + near * 0.38) * track + drain * 0.66 + 0.32 * shoulder);
        const wear = 0.83 - track * (0.4 + 0.13 * near) - shoulder * 0.25 + light * 0.11 +
          stone * 0.105 + 0.12 * near - drain * 0.29 - 0.16 * (1 - smoothstep(0, 0.55, Math.abs(d - 2.84)));
        shade += (wear - shade) * smoothstep(0, 100, weights[wi + 1]);
      }
      data[at] = 255 * clamp(shade * (1 - wet * 0.25));
      data[at + 1] = 255 * clamp(shade * (0.99 - wet * 0.12));
      data[at + 2] = 255 * clamp(shade * (1.02 + wet * 0.06));
      data[at + 3] = 255;
    }
  }
  // Soft occlusion uses existing placement data, including the actual spacing of the
  // tea bushes. No shadow atlas, extra scene nodes or additional drawing passes.
  function shadow(x, z, rx, rz, strength) {
    const u = (x + size * 0.5) / stride - 0.5, v = (z + size * 0.5) / stride - 0.5;
    const du = rx / stride, dv = rz / stride;
    const left = Math.max(0, Math.ceil(u - du)), top = Math.max(0, Math.ceil(v - dv));
    const right = Math.min(resolution - 1, Math.floor(u + du)), bottom = Math.min(resolution - 1, Math.floor(v + dv));
    for (let j = top; j <= bottom; j++) for (let i = left; i <= right; i++) {
      const falloff = 1 - ((i - u) / du) ** 2 - ((j - v) / dv) ** 2;
      if (falloff <= 0) continue;
      const at = 4 * (j * resolution + i), f = strength * falloff * falloff;
      data[at] *= 1 - f;
      data[at + 1] *= 1 - f * 0.89;
      data[at + 2] *= 1 - f * 0.69;
    }
  }
  for (const [kind, { matrices: m }] of flora.batches) {
    const tree = ['broadleaf','fir','pine'].includes(kind);
    if (!tree && kind !== 'boulder' && kind !== 'slab') continue;
    for (let i = 0; i < m.length; i += 16) {
      const x = m[i+12], z = m[i+14], scale = Math.max(0.75, Math.abs(m[i+5]));
      shadow(x, z, 2.4 * scale, 2.1 * scale, 0.8);
      if (tree) shadow(x - 2 * scale, z + 3.2 * scale, 4.7 * scale, 5.9 * scale, 0.56);
    }
  }
  for (const { bushes: { matrices: m } } of flora.tea)
    for (let i = 0; i < m.length; i += 16) shadow(m[i+12] - 0.17, m[i+14] + 0.35, 2.4, 1.42, 0.71);
  // The four splat layers own all base-map slots. The shader normalizes
  // their proportions, so their common multiplier is free to carry luminance.
  const width = resolution >> 1;
  for (let row = 0, at = 0; row < resolution; row++) {
    const v = row * 0.5 - 0.25, y = Math.max(0, Math.floor(v)), b = Math.min(width-1, Math.ceil(v));
    for (let col = 0; col < resolution; col++, at += 4) {
      const u = col * 0.5 - 0.25, x = Math.max(0, Math.floor(u)), r = Math.min(width-1, Math.ceil(u));
      const luma = Math.max(0.09, (data[at] + data[at+1] + data[at+2]) / 765);
      const tx = Math.max(0,u-x), ty = Math.max(0,v-y);
      for (let c = 0; c < 4; c++) {
        const a = weights[4*(y*width+x)+c]*(1-tx) + weights[4*(y*width+r)+c]*tx;
        const d = weights[4*(b*width+x)+c]*(1-tx) + weights[4*(b*width+r)+c]*tx;
        data[at+c] = Math.round((a + (d-a)*ty) * luma);
      }
    }
  }
  return data;
}
