import { Mesh3D, Texture3D, createGeometry3D, createStandardMaterial3D, createUnlitMaterial3D } from '@egret/engine/world3d';
import { mix, rgb, shade, TOON } from './shapes.mjs';
import { noise, smooth, SPAN, S } from './realm-relief.mjs';

// Sea, lake and both rivers share one opaque surface. Use the land grid to
// paint shallow margins and river channels. The outer row reaches the horizon.
export function* waterSurface({n, heights}) {
  const positions = [], normals = [], uvs = [], colors = [], indices = [];
  const lookup = new Int32Array((n + 3) ** 2).fill(-1);
  const at = (i, j) => i < 0 || j < 0 || i > n || j > n ? -12 : heights[j * (n + 1) + i];
  const metre = i => i < 0 ? -1700 : i > n ? 1700 : (i / n - 0.5) * SPAN * S;
  const point = (i, j) => {
    const k = (j + 1) * (n + 3) + i + 1;
    if (lookup[k] >= 0) return lookup[k];
    const x = metre(i), z = metre(j), depth = -at(i, j);
    const wave = noise(x * 0.11, z * 0.53);
    const pool = mix(0x7fc2aa, 0x116070, smooth((depth + 0.35) / 2.15));
    const colour = mix(pool, 0x153d5a, smooth((depth - 1.5) / 10));
    positions.push(x, 0, z);
    normals.push(0, 1, 0);
    uvs.push(x * 0.055, z * 0.22 + wave * 0.04);
    colors.push(...rgb(shade(colour, 0.965 + wave * 0.18)));
    return lookup[k] = positions.length / 3 - 1;
  };
  for (let j = -1; j <= n; j++) {
    for (let i = -1; i <= n; i++) {
      if (Math.min(at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)) > 0) continue;
      const a = point(i, j), b = point(i + 1, j), c = point(i, j + 1), d = point(i + 1, j + 1);
      indices.push(a, c, b, b, c, d);
    }
    yield;
  }
  // Independent scroll, sharing the pixels of the painted colour texture. Egret applies the
  // transform of the colour map to both the colour and the normal samples.
  const ripples = new Texture3D(TOON.map.source, { colorSpace: 'srgb', mipmaps: true });
  const material = createStandardMaterial3D({
    vertexColors: true, roughness: 0.29, metallic: 0.08, map: ripples, normalMap: TOON.normalMap, normalScale: 0.85,
  });
  const water = new Mesh3D(createGeometry3D({ positions, normals, uvs, colors, indices }), material);
  water.castShadow = false;
  water.receiveShadow = true;
  return water;
}

// A low layer of elongated wisps drifts between the peaks. One small alpha
// texture for the whole valley, with feathering on all four sides.
export function valleyMist() {
  const width = 128, height = 64, data = new Uint8Array(width * height * 4);
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    const x = i / width, z = j / height;
    const a = noise(x * 6, z * 9) * 0.7 + noise(x * 16, z * 23) * 0.3;
    const r = ((x - 0.5) * 2) ** 2 + ((z - 0.5) * 2) ** 2;
    const k = (j * width + i) * 4;
    data[k] = 237; data[k + 1] = 246; data[k + 2] = 242;
    data[k + 3] = 255 * smooth(1 - r) * smooth((a - r * 0.2) * 1.45);
  }
  return {
    geometry: createGeometry3D({
      positions: [-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1],
      uvs: [0, 0, 1, 0, 0, 1, 1, 1], indices: [0, 2, 1, 1, 2, 3],
    }),
    material: createUnlitMaterial3D({ color: 0xffffff, map: new Texture3D({ width, height, data }), opacity: 0.18, alphaMode: 'blend' }),
  };
}
