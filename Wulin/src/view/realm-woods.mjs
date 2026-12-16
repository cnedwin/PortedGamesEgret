// Small silhouettes for the realm's instanced groves. Each crown is a stack
// of irregular rings. The compressed lower skirt stays in deep ink while
// branches at the top turn towards the light.
import { createGeometry3D } from '@egret/engine/world3d';
import { rgb, shade } from './shapes.mjs';

function cluster(recipe) {
  const positions = [], normals = [], colors = [], uvs = [], indices = [];
  const tuft = (x, y, z, radius, height, color, sides = 5, stem = false) => {
    const first = positions.length / 3;
    const rings = stem ? [[0, 1, 0.55], [1, 0.65, 1]] : [[0, 0.42, 0.5], [0.18, 1, 0.86], [0.7, 0.62, 1.15]];
    for (let r = 0; r < rings.length; r++) {
      const [up, width, tint] = rings[r];
      for (let i = 0; i < sides; i++) {
        const a = i * Math.PI * 2 / sides + (stem ? 0 : r * 0.31 + first);
        const dx = Math.cos(a), dz = Math.sin(a), wobble = Math.sin(i * 18.34 + r * 5.1);
        const w = radius * width * (stem ? 1 : 1 + wobble * 0.22);
        const h = height * (up + (stem ? 0 : wobble * 0.09));
        positions.push(x + dx * w, y + h, z + dz * w);
        uvs.push((dx + 1) * 0.35 + first, (dz + 1) * 0.35 + up);
        const ny = stem ? 0 : [-0.55, 0.49, 0.82][r], horizontal = Math.sqrt(1 - ny * ny);
        normals.push(dx * horizontal, ny, dz * horizontal);
        colors.push(...rgb(shade(color, tint * (1 + wobble * 0.12))));
        if (r > 0) {
          const a = first + (r - 1) * sides + i, b = first + (r - 1) * sides + (i + 1) % sides;
          indices.push(a, a + sides, b, b, a + sides, b + sides);
        }
      }
    }
    if (stem) return;
    const tip = positions.length / 3;
    positions.push(x + radius * 0.16, y + height, z);
    uvs.push(0.4 + first, 1.3);
    normals.push(0, 1, 0);
    colors.push(...rgb(shade(color, 1.4)));
    for (let i = 0; i < sides; i++) indices.push(tip, tip - sides + (i + 1) % sides, tip - sides + i);
  };
  recipe(tuft);
  return createGeometry3D({ positions, normals, colors, uvs, indices });
}

export function woodland() {
  const trunk = tuft => tuft(0, -0.19, 0, 0.085, 1.11, 0x503728, 3, true);
  const pine = cluster(tuft => {
    trunk(tuft);
    tuft(-0.08, 0.36, 0, 0.65, 0.83, 0x1f473e);
    tuft(0.06, 0.75, 0, 0.47, 0.94, 0x296256);
    tuft(0.05, 1.15, 0, 0.34, 1.05, 0x427961);
  });
  const grove = (base, tips) => cluster(tuft => {
    trunk(tuft);
    tuft(-0.16, 0.47, -0.08, 0.59, 0.92, base, 6);
    tuft(0.26, 0.72, 0, 0.5, 0.85, tips);
    tuft(-0.06, 0.79, 0.32, 0.38, 0.61, base);
  });
  const bamboo = cluster(tuft => {
    for (const x of [-0.23, 0, 0.19]) {
      const h = x === 0 ? 1.56 : 1.18 - x;
      tuft(x, -0.08, 0, 0.03, h, 0x759161, 3, true);
      tuft(x, h - 0.35, 0, 0.31, 0.88, 0x42784b, 4);
    }
  });
  const reed = cluster(tuft => {
    for (const x of [-0.1, 0, 0.1]) tuft(x, -0.12, 0, 0.051, x ? 0.52 : 0.75, 0x96af59, 3);
  });
  const boulder = cluster(tuft => {
    tuft(0, -0.15, 0, 0.6, 0.74, 0x6f7d79, 6);
    tuft(0.35, -0.11, 0.3, 0.35, 0.5, 0x546967);
  });
  return [pine, grove(0x286044, 0x53783d), grove(0x943627, 0xd47928), grove(0xc5686b, 0xefbb9b), bamboo, reed, boulder];
}
