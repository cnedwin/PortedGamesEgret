import { Texture3D, createGeometry3D } from '@egret/engine/world3d';

const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const ramp = t => smooth(Math.max(0, Math.min(1, t)));

// A small deterministic lattice supplies both the wet cloud ceiling and the
// scraps of vapour in the valleys. Only the finished colour maps go to the GPU.
function lattice() {
  let seed = 137;
  const values = Float32Array.from({ length: 256 * 256 }, () =>
    ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) - .5);
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y);
    const a = i & 255, b = (i + 1) & 255, c = (j & 255) << 8, d = ((j + 1) & 255) << 8;
    const f = smooth(x - i);
    return mix(mix(values[c + a], values[c + b], f), mix(values[d + a], values[d + b], f), smooth(y - j));
  };
}

// Give the cloud break most of the texels. The upper sky opens up in portrait.
const elevation = t => .18 - .24 * t - 1.82 * t ** 7;
const opening = -.305;
const extent = 1.8;

function weatherMap(noise, bank) {
  const width = bank ? 640 : 1024, height = bank ? 64 : 192;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let j = 0, at = 0; j < height; j++) {
    const t = (j + .5) / height;
    const y = bank ? (t - .5) * .18 : elevation(t);
    const high = ramp((.105 - y) * 4.8), zenith = ramp(-y * 1.9);
    for (let i = 0; i < width; i++, at += 4) {
      const x = ((i + .5) / width - .5) * 2 * extent;
      const wind = noise(3.1 * x + 9, y * 12) + .28 * noise(8 * x, y * 24);
      const u = 5 * x + wind * .33, v = 21 * y + x * .65 + wind * .71;
      const rolls = noise(u, v) + .52 * noise(2.2 * u, 2.05 * v + 6)
        + .26 * noise(4.5 * u, 4.3 * v) + .13 * noise(9.4 * u, 9.2 * v + 5);
      const ripples = noise(14 * x, 112 * y + wind) + .43 * noise(37 * x, 230 * y);
      if (bank) {
        const edge = Math.abs(t - .46 + wind * .25 + rolls * .22);
        const billow = ramp(1.22 - 3.2 * edge + .88 * rolls + .19 * ripples);
        const light = ramp(.07 + t + .51 * rolls + .12 * ripples);
        data[at] = 171 + 79 * light;
        data[at + 1] = 196 + 47 * light;
        data[at + 2] = 198 + 26 * light;
        data[at + 3] = 255 * billow * ramp(3.5 * Math.min(t, 1 - t));
        continue;
      }

      const dx = x - opening, dy = y - .036;
      const amber = 1 / (1 + 6.2 * dx * dx + 28 * dy * dy);
      const glow = 1 / (1 + 114 * dx * dx + 495 * dy * dy);
      const front = .52 + .53 * wind + .78 * rolls + .12 * ripples - .56 * glow + .09 * x;
      const cloud = ramp((front - .18) * 1.9);
      const lining = ramp((front - .1) * 5) * (1 - ramp((front - .3) * 3.6));
      const shade = (1 - .72 * amber) * ramp(.16 + .95 * front);
      const sun = amber * .74 + glow * .26;
      const r = mix(214 - high * 75 - zenith * 56, 251, sun);
      const g = mix(222 - high * 39 - zenith * 37, 218 + glow * 13, sun);
      const b = mix(207 - high * 16 - zenith * 23, 166 + glow * 19, sun);
      // Fine, wind-sheared rain strands sit under the cooler eastern cloud.
      const rain = ramp(x * 5) * ramp((y + .06) * 10) * shade
        * noise(93 * (x + .36 * y) + 2 * wind, y * 9);
      const silver = (13 + 20 * amber) * lining + 8 * ripples + 19 * rain;
      data[at] = mix(r, 224 - 115 * shade + 15 * amber, cloud) + silver;
      data[at + 1] = mix(g, 228 - 83 * shade, cloud) + silver;
      data[at + 2] = mix(b, 222 - 64 * shade - 24 * amber, cloud) + silver * .85;
      data[at + 3] = 255 * (1 - ramp((y - .081 + .012 * wind) / .09));
    }
  }
  return new Texture3D({ width, height, data: new Uint8Array(data.buffer) }, {
    colorSpace: 'srgb', flipY: false, wrapS: 'clamp', wrapT: 'clamp', mipmaps: true,
  });
}

// Distance varies down each strip so that nearby roofs can break its silhouette.
function strip(rows, sample, mirror = false) {
  const positions = [], colors = [], indices = [], uvs = [];
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const [y, depth, alpha] = sample(t);
    for (const side of [-1, 1]) {
      positions.push(side * extent * depth, (.5 - y) * depth, -depth);
      uvs.push((1 + (mirror ? -side : side)) / 2, t);
      colors.push(1, 1, 1, alpha);
    }
    const k = 2 * j;
    if (j) indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
  }
  return createGeometry3D({ positions, colors, uvs, indices });
}

export function riverWeather() {
  const noise = lattice();
  const sky = strip(32, t => {
    const y = elevation(t);
    return [y, 46.5 - 46 * Math.max(-.09, y), 1];
  });
  const high = strip(5, t => [.143 - .09 * t, 38.3 + t * 3.7, .67]);
  const low = strip(5, t => [.218 - .126 * t, 33.6 + t * 4.8, .51], true);
  return { sky, high, low, light: weatherMap(noise, false), vapour: weatherMap(noise, true) };
}

// Soft penumbrae travel through the pass, disappearing in front of its foot.
export function sunbeams() {
  const positions = [], colors = [], indices = [];
  const profile = [0, .18, .78, 1, .78, .18, 0];
  for (const [slope, width, strength] of [[-.34,.037,.13],[.49,.09,.21],[1.08,.026,.16],[1.41,.056,.09]]) {
    for (let j = 0; j <= 6; j++) {
      const t = j / 6, y = .013 + t * .179, d = 41.8 - 6.6 * t;
      for (let i = 0; i < profile.length; i++) {
        const x = opening + slope * (y - .018) + (i / 3 - 1) * width * (.29 + t);
        const k = positions.length / 3;
        positions.push(x * d, (.5 - y) * d, -d);
        colors.push(1, .825, .517, strength * profile[i] * Math.sin(Math.PI * t));
        if (i && j) indices.push(k - 8, k - 1, k, k - 8, k, k - 7);
      }
    }
  }
  return createGeometry3D({ positions, colors, indices });
}
