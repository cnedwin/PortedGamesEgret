// Four finishes in one swatch book. Colours are vertex dyes; relief, roughness
// and reflectance live in the atlas. UVs stay in the joint's bind space.
import { Mesh3D, Attribute3D, Texture3D, createStandardMaterial3D } from '@egret/engine/world3d';
import { noiseField } from './sea-sky.mjs';
const brass = new Set([0xdde8ef, 0x8f9fab, 0xb08a57, 0xe0c087, 0x27313c, 0x98764a, 0xc3aa76, 0xbba071, 0xe8c988, 0x8f7542]);
const hide = new Set([0x47352c, 0x74503a, 0x583d32, 0x34242a, 0x342520, 0x342521, 0x49332a, 0x594238, 0x3c2824]);
const face = new Set([
  0x985533, 0xe8a682, 0xb26a46, 0xdca07a, 0xba6943, 0xb97652, 0xe6a581, 0x975d44, 0xc08965, 0xe5af86, 0xd68c72, 0xb57151,
  0xab6249, 0xe7a077, 0xc88a6a, 0x9b583f, 0x974b43, 0xc97462, 0x49262a, 0xf0dbbf, 0x412627, 0x241822, 0x19161a, 0x362831,
  0x513834, 0x281f26, 0xf8e2c1, 0x805449,
]);
let livery, loom;
function* swatches() {
  const noise = noiseField(),
    width = 256,
    height = 512,
    count = width * height;
  const dye = new Uint8Array(count * 4),
    normal = new Uint8Array(count * 4),
    mr = new Uint8Array(count * 4),
    relief = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    if (i && !(i % 4096)) yield;
    const x = i % width,
      y = (i >> 8) % 128,
      s = i >> 15;
    const fine = noise(x, y) - 0.5,
      grain = noise(x * 0.3, y * 0.5) - 0.5,
      mottling = noise(x / 16, y / 14) - 0.5;
    let v,
      h,
      r,
      m = 0;
    if (s === 0) {
      const weave = Math.sin(((x + y) * Math.PI) / 2) * Math.cos(((x - y) * Math.PI) / 4);
      const repeat = Math.cos((x * Math.PI) / 16) * Math.sin((y * Math.PI) / 16);
      const jacquard = Math.exp(-(((Math.abs(repeat) - 0.55) * 13) ** 2));
      v = 230 + 19 * fine + 21 * mottling + 13 * weave + 17 * jacquard;
      h = 0.07 * weave + 0.085 * jacquard + 0.06 * fine;
      r = 204 + 31 * grain - 34 * jacquard;
    } else if (s === 1) {
      const crease = Math.pow(Math.max(0, 1 - 8 * Math.abs(noise(x / 7, y / 5) - 0.5)), 2);
      v = 222 + 26 * grain + 31 * mottling + 18 * fine - 33 * crease;
      h = 0.13 * grain + 0.05 * fine - 0.12 * crease;
      r = 137 + 42 * mottling + 28 * grain + 38 * crease;
    } else if (s === 2) {
      const scratch = noise(x / 32, y * 0.92) > 0.88 ? 1 : 0;
      v = 241 + 18 * mottling + 14 * grain - 25 * scratch;
      h = 0.018 * fine - 0.066 * scratch;
      r = 80 + 30 * mottling + 17 * grain + 46 * scratch;
      m = 201;
    } else {
      v = 248 + 8 * grain + 7 * fine + 6 * mottling;
      r = 161 + 14 * fine + 13 * mottling;
      h = 0.018 * fine + 0.012 * grain;
    }
    const k = i * 4;
    dye[k] = dye[k + 1] = dye[k + 2] = Math.min(v, 255);
    dye[k + 3] = 255;
    mr[k] = mr[k + 3] = 255;
    mr[k + 1] = r;
    mr[k + 2] = m;
    relief[i] = h;
  }
  for (let i = 0; i < count; i++) {
    if (i && !(i % 8192)) yield;
    const dx = relief[i % width ? i - 1 : i + 255] - relief[(i + 1) % width ? i + 1 : i - 255];
    const dy = relief[Math.max(i - width, 0)] - relief[Math.min(i + width, count - 1)];
    const n = 127 / Math.hypot(1, dx, dy);
    normal.set([128 + dx * n, 128 + dy * n, 128 + n, 255], 4 * i);
  }
  const layer = (name, data, colorSpace = 'linear') =>
    new Texture3D({ width, height, data }, { colorSpace, anisotropy: 4, name });
  return createStandardMaterial3D({
    vertexColors: true,
    side: 'double',
    map: layer('Damask, saddle leather, gilt and skin', dye, 'srgb'),
    normalMap: layer('Twills, tooling and pores', normal),
    normalScale: 0.73,
    metallicRoughnessMap: layer('Wardrobe reflectance', mr),
    metallic: 1,
    roughness: 1,
    environmentIntensity: 0.69,
  });
}
// Share the same fabric atlas between the crew study and the boarding deck.
export function* weaveFabric() {
  // A portrait opened mid-build finishes the same atlas as the deck.
  while (!livery) {
    loom ??= swatches();
    const part = loom.next();
    if (!part.done) yield;
    else {
      livery = part.value;
      loom = null;
    }
  }
  return livery;
}

export function tailor(b) {
  const geo = b.build(),
    uv = new Float32Array((b.positions.length / 3) * 2);
  if (b.skin) {
    uv.fill(0.018);
    uv.set(b.skin.uv);
    for (const [index, u, v] of b.skin.attachments) {
      uv[index * 2] = u;
      uv[index * 2 + 1] = v;
    }
    geo.setAttribute('uv', new Attribute3D(uv, 2));
    const obj = new Mesh3D(geo, b.skin.material);
    obj.castShadow = true;
    if (b.skin.close) {
      const { blinks } = b.skin,
        point = geo.getAttribute('position');
      let last = 0;
      obj.blink = (amount) => {
        if (amount === last) return;
        last = amount;
        for (const [i, y, z, dy, dz, arch] of blinks) {
          point.data[i] = y + (dy - y) * amount;
          point.data[i + 1] = z + (dz - z) * amount + 0.0034 * arch * Math.sin(Math.PI * amount);
        }
        point.touch();
      };
    }
    return obj;
  }
  let top = -Infinity,
    base = Infinity;
  for (let i = 1; i < b.positions.length; i += 3) {
    top = Math.max(top, b.positions[i]);
    base = Math.min(base, b.positions[i]);
  }
  const mid = (base + top) * 0.5,
    scale = 0.66 / Math.max(0.31, top - base);
  for (let i = 0, k = 0; i < b.positions.length; i += 3, k += 2) {
    const c = b.pigments[k >> 1],
      s = face.has(c) ? 3 : brass.has(c) ? 2 : hide.has(c) ? 1 : 0;
    const x = b.positions[i],
      y = b.positions[i + 1],
      z = b.positions[i + 2];
    uv[k] = 0.5 + 1.38 * x + 0.99 * z;
    uv[k + 1] = (s + 0.5 + Math.max(-0.443, Math.min(0.443, scale * (y - mid) + 0.45 * z - 0.17 * x))) / 4;
  }
  geo.setAttribute('uv', new Attribute3D(uv, 2));
  if (!livery) {
    const fabric = weaveFabric();
    while (!fabric.next().done) { /* The crew portrait is requested directly. */ }
  }
  const obj = new Mesh3D(geo, livery);
  obj.castShadow = true;
  return obj;
}
