// One mipmapped tuft shared by all stream banks and dry road shoulders. Each
// blade bends towards its tip. The sparse pale seed heads are part of the map.
import { Attribute3D, Geometry3D, Texture3D, createStandardMaterial3D } from '@egret/engine/world3d';
import { seeded } from '../world/noise.mjs';

function sedgeMap() {
  const width = 128, height = 128;
  const data = new Uint8Array(width * height * 4);
  const rng = seeded(671);
  for (let i = 0; i < 42; i++) {
    const x0 = 27 + rng() * 73, sway = (x0 - 64) * 0.57 + rng() * 36 - 17;
    const c = 0.8 + rng() * 0.46, straw = rng() < 0.31;
    const head = i % 13 === 0, top = (head ? 19 : 36) + Math.floor(rng() * 53);
    for (let y = height - 1; y >= (head ? top - 16 : top); y--) {
      const t = (height - 1 - y) / (height - 1 - top);
      const x = x0 + sway * (t * t + 0.08 * Math.sin(5 * t));
      const w = t > 1 ? 3.23 * Math.sin((top - y) / 16 * Math.PI) : (1.32 - 0.89 * t);
      if (x - w < 1 || x + w > width - 2) continue;
      for (let ix = Math.ceil(x - w); ix <= x + w; ix++) {
        const j = 4 * (ix + width * y);
        data[j] = t > 1 ? 245 : (57 + (straw ? 106 : 87) * t) * c;
        data[j + 1] = t > 1 ? 203 : (54 + (straw ? 82 : 99) * t) * c;
        data[j + 2] = t > 1 ? 133 : (28 + 41 * t) * c;
        data[j + 3] = 255;
      }
    }
  }
  return new Texture3D({ width, height, data }, { flipY: false, mipmaps: true, wrapS: 'clamp', wrapT: 'clamp' });
}

let patch;
export function sedges() {
  if (patch) return patch;
  const positions = [], normals = [], uv = [], indices = [];
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI / 3, dx = Math.cos(a), dz = Math.sin(a);
    for (const [side, t] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
      const r = side * (0.58 + t * 0.27);
      positions.push(r * dx + 0.12 * dz * t, t * (0.88 - i * 0.07) - 0.088, r * dz - 0.12 * dx * t);
      normals.push(-dz * 0.39, 0.92, dx * 0.39);
      uv.push(side === -1 ? 0 : 1, 1 - t);
    }
    const j = i * 4;
    indices.push(j, j + 1, j + 2, j, j + 2, j + 3);
  }
  const geometry = new Geometry3D();
  geometry.setAttribute('position', new Attribute3D(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new Attribute3D(new Float32Array(normals), 3));
  geometry.setAttribute('uv', new Attribute3D(new Float32Array(uv), 2));
  geometry.setIndex(new Uint16Array(indices));
  const material = createStandardMaterial3D({ map: sedgeMap(), side: 'double', alphaMode: 'mask',
    alphaCutoff: 0.35, emissive: 0x47502e, emissiveIntensity: 0.69, roughness: 1, metallic: 0 });
  patch = { geometry, material };
  return patch;
}
