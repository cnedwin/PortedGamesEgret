// The field is evaluated on the sphere, not once per screen pixel. Faces share
// the same cloud deck at their edges, including when viewed in the water.
import { createCubeTextureFromEquirect3D } from '@egret/engine/world3d';
import { clamp, fbm2, noise2, smoothstep } from './noise.mjs';

export function paintSky(size, sun, late = false) {
  // Paint a spherical panorama. Egret owns cube-face orientation, edge filtering and sRGB conversion.
  const width = 4 * size, height = 2 * size, data = new Uint8Array(width * height * 4);
  const high = late ? [31, 50, 102] : [24, 76, 116];
  const low = late ? [245, 131, 73] : [196, 204, 186];
  const cloud = late ? [227, 145, 115] : [230, 217, 189];
  for (let row = 0, at = 0; row < height; row++) {
    const polar = (row + 0.5) * Math.PI / height;
    const y = Math.cos(polar), radius = Math.sin(polar);
    for (let column = 0; column < width; column++, at += 4) {
      if (y <= -0.25) {
        data[at] = data[at + 1] = data[at + 2] = 48;
        data[at + 3] = 255;
        continue;
      }
      const angle = ((column + 0.5) / width - 0.5) * 2 * Math.PI;
      const x = radius * Math.sin(angle), z = -radius * Math.cos(angle);
      const toward = Math.max(0, x*sun[0] + y*sun[1] + z*sun[2]);
      const grad = Math.pow(clamp(y * 1.4), 0.64), floor = smoothstep(-0.25,0,y);
      let cover = 0, shade = 0;
      if (y > 0) {
        const u = x * 2.1 / (y + 0.12), v = z * 3.5 / (y + 0.12);
        const drift = fbm2(u,v,5,517);
        const detail = fbm2(u*3.1 + drift, v*3.1 + drift,4,265);
        const n = drift + 0.27 * detail;
        cover = smoothstep(-0.03, 0.32, n) * smoothstep(0, 0.23, y);
        shade = 1 - smoothstep(0.14, 0.64, n) * 0.31 - detail * 0.08 + noise2(u*20, v*20,75) * 0.02;
      }
      const glow = 0.45 * toward ** 5 + 0.37 * toward ** 35 + 0.2 * toward ** 180;
      const disk = 160 * smoothstep(0.99946, 0.99993, toward);
      for (let c = 0; c < 3; c++) {
        const sky = low[c] + (high[c] - low[c]) * grad;
        const lit = sky + (cloud[c] * shade - sky) * cover;
        const rayleigh = c === 0 ? 137 : c === 1 ? 78 : 21;
        data[at + c] = clamp(48 + (lit + glow * rayleigh + disk - 48) * floor, 0, 255);
      }
      data[at + 3] = 255;
    }
  }
  const cube = createCubeTextureFromEquirect3D({ width, height, data }, { size });
  const faces = cube.faces;
  cube.dispose();
  return faces;
}
