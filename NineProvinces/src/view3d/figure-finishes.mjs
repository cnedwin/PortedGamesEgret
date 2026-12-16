// Two shared 64 KiB tiles. The horizontal strips correspond to the local
// coordinates in figure-sculpt. All detail stays attached to the animated
// figure, and minifies through the standard material's mip chain.
import { Texture3D } from '@egret/engine/world3d';

export function figureFinishes() {
  const n = 128;
  const albedo = new Uint8ClampedArray(n * n * 4);
  const surface = new Uint8ClampedArray(n * n * 4);
  let seed = 190;
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296 - 0.5;
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = 4 * (y * n + x),
        grain = noise(),
        h = y % 32;
      const stain = Math.sin(x * 0.294 + 0.63 * Math.cos(y * 0.37)) + Math.sin(x * 0.49 + y * 0.53);
      let value,
        warm = 0,
        rough = 238,
        metal = 2;
      if (y < 32) {
        // Dark interlocking seams, polished edge and paired bronze rivets.
        const u = x % 16,
          v = h - 2,
          edge = Math.min(u, 15 - u);
        const seam = edge === 0 || v < 0 || v > 27;
        const bevel = u === 1 || v === 1;
        const pit = (edge - 3) ** 2 + (v - 5) ** 2;
        value = seam ? 83 : bevel ? 252 : 198 + grain * 57 + stain * 12 - 1.9 * v;
        rough = seam ? 230 : bevel ? 131 : 176 + grain * 45;
        metal = seam ? 44 : 169;
        if (pit <= 4) {
          value = pit === 4 ? 87 : v > 4 ? 242 : 166;
          warm = value * 0.31;
          rough = 107;
          metal = 218;
        }
        if (noise() > 0.486) value += 71;
      } else if (y < 64) {
        // Uneven dyed silk, with both warp and weft under the highlights.
        value = 214 + stain * 8 + grain * 41 + (x % 2 ? 10 : -10) + (h % 2 ? 6 : -6);
      } else if (y < 96) {
        const strand = x + 0.83 * Math.sin(h * 0.24 + 0.45 * Math.sin(x * 0.29));
        value = 179 + Math.sin(strand * 2.85) * 59 + Math.sin(strand * 1.18) * 47 + grain * 24;
        rough = 179 + grain * 24;
      } else {
        // Scuffs, skin pores and mottled hide; no large polished highlights.
        value = 225 + grain * 46 + stain * 10;
        warm = grain * 9;
        rough = 221 + grain * 41;
      }
      albedo[i] = value + warm;
      albedo[i + 1] = value;
      albedo[i + 2] = value - warm;
      albedo[i + 3] = surface[i + 3] = 255;
      surface[i] = 255;
      surface[i + 1] = rough;
      surface[i + 2] = metal;
    }
  function tile(data) {
    return new Texture3D(
      { width: n, height: n, data: new Uint8Array(data.buffer) },
      { colorSpace: 'linear', mipmaps: true, wrapS: 'repeat', wrapT: 'clamp' }
    );
  }
  return { map: tile(albedo), metallicRoughnessMap: tile(surface) };
}
