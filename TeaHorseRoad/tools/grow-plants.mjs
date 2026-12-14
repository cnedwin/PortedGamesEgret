// Offline, deterministic atlas + mesh authoring. Run with Node 22+ from TeaHorseRoad.
// A branch has solid timber and several fixed sprays of cut-out leaves. No billboards,
// per-leaf draw calls, runtime painting, external image files or alpha blending.
import { writeFile } from 'node:fs/promises';
import { crc32, deflateSync } from 'node:zlib';
import { seeded, noise2 } from '../src/world/noise.mjs';

const plants = [
  ['puer-tea-bush', [0x0d221e, 0x244433, 0x456932, 0x7e9538, 0xc1cf65]],
  ['dian-broadleaf', [0x0b191a, 0x20392d, 0x436130, 0x828e41]],
  ['gorge-pine', [0x071816, 0x122c24, 0x335342, 0x6c853a]],
  ['snow-fir', [0x101f27, 0x294645, 0x758c95, 0xd8e3e6]]
];
const TAU = 2 * Math.PI;
const mix = (a, b, t) => a + (b - a) * t;
const unit = (x, y, z) => [x, y, z].map(i => i / Math.hypot(x, y, z));

// One atlas for the whole bush. The lower half tiles across the opaque crown.
// Three transparent bouquets at the top hold the picking tips and lateral leaves.
function paintTea(set, pigment, random) {
  function leaf(x, y, angle, length, value, width) {
    const dx = Math.cos(angle), dy = Math.sin(angle), curve = (random() - 0.5) * length * 0.17;
    const glint = random() * 0.15 + 0.02, flip = random() > 0.5 ? 1 : -1;
    for (let step = 0; step <= length; step += 0.45) {
      const t = step / length, profile = Math.sin(Math.PI * t);
      const w = width * profile ** 0.84 * (1.13 - t * 0.38) + 0.16;
      for (let j = -w; j <= w; j += 0.5) {
        const u = j + curve * profile;
        const lobe = flip * j > 0 ? glint : 0;
        const c = Math.abs(j) < 0.43 ? 0.21 : lobe - 0.085 * Math.abs(j) / w;
        set(x + dx * step - dy * u, y + dy * step + dx * u, pigment(value + c + 0.09 * t));
      }
    }
  }
  // Negative space between staggered branches. Lateral shoots curve away from
  // a central bud and grow progressively lighter and more upright towards it.
  for (let y = 112; y < 256; y++) {
    for (let x = 1; x < 255; x++) set(x, y, pigment(0.19 - (y - 112) / 965));
  }
  for (let j = 0; j < 480; j++) {
    const x = random() * 256, y = 255 - random() * 132;
    const sun = 0.12 + (255 - y) * 0.0018 + noise2(x / 14, y / 25, 47) * 0.12 + random() * 0.12;
    for (let k = 0; k < 4; k++) {
      const length = 9 + 11 * random();
      leaf(x, y, k * 1.62 + random() * 1.36, length, sun + random() * 0.12 - 0.065, length * 0.17);
    }
  }
  for (let i = 0; i < 3; i++) {
    const center = i * 85 + 43;
    for (let k = 0; k < 10; k++) {
      const x = center + (random() - 0.5) * 40;
      const top = 26 + random() * 55 + Math.abs(x - center) * 0.68;
      const tilt = (x - center) / 75 + (random() - 0.5) * 0.42;
      const px = y => x - tilt * (y - top);
      const sun = random() * 0.15;
      for (let y = 117; y > top; y -= 0.57) {
        set(px(y), y, pigment(0.28 + sun));
        set(px(y) + 0.9, y, pigment(0.42 + sun));
      }
      for (let y = 115; y > top; y -= 5 + random() * 3) {
        const angle = Math.floor(y / 6.5) % 2 ? -0.31 - random() * 0.79 : -2.81 + random() * 0.79;
        const length = Math.min(14 + 14 * random(), 40 - Math.abs(center - px(y)));
        if (length < 5) continue;
        leaf(px(y), y, angle, length, 0.28 + (115 - y) / 280 + sun, length * 0.16);
      }
      leaf(x, top + 4, -1.54 + tilt, 19, 0.65 + sun, 2.25);
    }
  }
}

// Store paletted, unfiltered scanlines with one transparent entry. This keeps
// bark + foliage in a standard embedded PNG, including on iOS and WebGL.
function atlas(seed, palette) {
  const random = seeded(621 + seed), tea = seed === 0, fir = seed === 3, needles = seed >= 2;
  const data = Buffer.alloc(257 * 256);
  const colors = [39, 62, 35];
  const ramp = (stops, steps) => {
    for (let i = 0; i < steps; i++) {
      const k = i / steps * (stops.length - 1), a = Math.floor(k);
      for (const s of [16, 8, 0]) colors.push(Math.round(mix(stops[a] >> s & 255, stops[a + 1] >> s & 255, k - a)));
    }
  };
  ramp(palette, 32);
  ramp([0x271e1b, 0x594030, 0x927555], 16);
  function pigment(t) {
    return 1 + Math.min(31, Math.max(0, Math.floor(t * 32)));
  }
  const set = (x, y, color) => {
    if (x >= 1 && x < (tea ? 255 : 216) && y >= 1 && y < 255) data[Math.floor(y) * 257 + 1 + Math.floor(x)] = color;
  };
  // A tapered brush, with independent colours on the two sides of the vein.
  function stroke(x, y, dx, dy, width, hue, woody = false) {
    const len = Math.hypot(dx, dy);
    for (let step = 0; step < len * 1.4; step++) {
      const t = step / (len * 1.4), w = width * (woody ? 1 - t * 0.66 : Math.sin(t * Math.PI)) + 0.4;
      for (let i = -w; i <= w; i += 0.72) {
        set(x + t * dx + dy * i / len, y + t * dy - dx * i / len,
          woody ? 35 : pigment(hue + (i > 0 ? 0.07 : 0) + t * 0.07));
      }
    }
  }
  if (tea) paintTea(set, pigment, random);
  else {
    // A tree spray has leaf windows and a woody base so one can see through it.
    for (let y = 0; y < 256; y++) {
      for (let x = 232; x < 256; x++) {
        const bark = 0.38 + 0.32 * noise2(x / 2, y / 22, 15) + 0.26 * random();
        data[y * 257 + 1 + x] = 33 + Math.floor(16 * bark);
      }
    }
    const sprays = [];
    for (let i = 0; i < 71; i++) {
      const t = i / 71;
      const reach = 84 * Math.sin((t * 0.83 + 0.10) * Math.PI) ** 0.55;
      const cx = 108 + reach * (random() * 2 - 1), cy = 214 - 179 * t + (random() - 0.5) * 28;
      const value = 0.1 + 0.37 * t + random() * 0.35;
      if (i % 7 === 0) stroke(108, 255, cx - 108, cy - 255, 1.05, 0, true);
      sprays.push({ cx, cy, value });
    }
    for (const { cx, cy, value } of sprays) {
      const spread = 7 + random() * 14;
      for (let j = 0; j < 23; j++) {
        const a = random() * TAU, r = Math.sqrt(random()) * spread;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        const h = value - (y - cy) / 150 + random() * 0.23 - 0.16;
        const l = (needles ? 12 : 6) + 9 * random();
        const angle = a + random() - 0.5;
        stroke(x, y, l * Math.cos(angle), l * Math.sin(angle) - 4, needles ? 1.1 : 2.3,
          fir && y < cy + 2 ? 0.62 + 0.24 * random() : fir ? h * 0.62 : h);
      }
    }
  }
  function uint(v) {
    const b = Buffer.alloc(4);
    b.writeUInt32BE(v);
    return b;
  }
  function chunk(id, body) {
    const bytes = Buffer.concat([Buffer.from(id), body]);
    return Buffer.concat([uint(body.length), bytes, uint(crc32(bytes))]);
  }
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([uint(256), uint(256), Buffer.from([8, 3, 0, 0, 0])])),
    chunk('PLTE', Buffer.from(colors)), chunk('tRNS', Buffer.of(0)),
    chunk('IDAT', deflateSync(data, { level: 9 })), chunk('IEND', Buffer.alloc(0))
  ]);
}

function grow(seed) {
  const random = seeded(45 + seed), broad = seed === 1, fir = seed === 3;
  const position = [], normal = [], uv = [], indices = [];
  function quad(points, normals, wood = false, low = 1, high = 0, reverse = false, range) {
    const q = position.length / 3;
    position.push(...points.flat());
    normal.push(...normals.flat());
    const u = range ?? (wood ? [0.918, 0.989] : [0, 0.834]);
    if (!wood && random() > 0.5) u.reverse();
    uv.push(u[0], low, u[1], low, u[1], high, u[0], high);
    if (reverse) indices.push(q, q + 2, q + 1, q, q + 3, q + 2);
    else indices.push(q, q + 1, q + 2, q, q + 2, q + 3);
  }
  // Extrude tapered boughs in a radial basis, with normals continuous at seams.
  function bough(start, end, r1, r2, sides) {
    const d = unit(...end.map((n, i) => n - start[i]));
    const u = unit(d[1], -d[0], 0);
    const v = [d[2] * u[1], -d[2] * u[0], d[1] * u[0] - d[0] * u[1]];
    const axis = angle => u.map((n, i) => n * Math.cos(angle) + v[i] * Math.sin(angle));
    const add = (point, n, r) => point.map((k, i) => k + n[i] * r);
    for (let i = 0; i < sides; i++) {
      const a = axis(TAU * i / sides), b = axis(TAU * (i + 1) / sides);
      quad([add(start, b, r1), add(start, a, r1), add(end, a, r2), add(end, b, r2)], [b, a, a, b], true);
    }
  }
  function spray([x, y, z], a, width, distance, rise) {
    const dx = Math.cos(a), dz = Math.sin(a);
    const corners = [[-1, 0], [1, 0], [1, 1], [-1, 1]];
    const points = corners.map(([s, t]) => {
      const w = s * width * (0.76 + 0.24 * t) * 0.5;
      return [x + t * dx * distance + dz * w, y + t * rise, z + t * dz * distance - dx * w];
    });
    const normals = corners.map(([s, t]) => unit(dx * t + dz * s * 0.6, 0.72 + t * 0.5, dz * t - dx * s * 0.6));
    quad(points, normals, false, 1, 0, rise < distance * 0.62);
  }
  if (seed === 0) {
    // An uneven frustum, capped with a projected canopy. Separate UV islands
    // keep the leaves equally sized on the steep flanks and the flat crown.
    const ring = [];
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8, x = Math.cos(a), z = Math.sin(a);
      const foot = [0.67 * x, -0.16, 0.36 * z];
      const rim = [0.91 * x, 0.47 + random() * 0.14, 0.48 * z];
      ring.push({ foot, rim, n: unit(x * 0.59, 0.76, z * 0.73), base: unit(x, 0.23, z) });
    }
    for (let i = 0; i < 8; i++) {
      const r = ring[i], l = ring[(i + 1) % 8];
      const u = random() * 0.37;
      quad([l.foot, r.foot, r.rim, l.rim], [l.base, r.base, r.n, l.n], false, 0.98, 0.45, false, [u, u + 0.53]);
      const idx = position.length / 3;
      for (const p of [l.rim, r.rim, [0.12, 0.69, -0.05]]) {
        position.push(...p);
        uv.push(0.5 + p[0] * 0.387, 0.714 + p[2] * 0.4);
      }
      indices.push(idx, idx + 1, idx + 2);
      normal.push(...l.n, ...r.n, 0, 1, 0);
    }
    // Three staggered rings wrap a dark core in old leaves and new shoots. Bend normals
    // outwards to shade each shoot as a leafy volume even from a grazing angle.
    for (let i = 0; i < 24; i++) {
      const skirt = i >= 16, rim = i < 10;
      const a = i * TAU / (skirt ? 8 : rim ? 10 : 6) + (skirt ? 0.1 : rim ? 0 : 0.25);
      const dx = Math.cos(a), dz = Math.sin(a);
      const width = 0.69 + random() * 0.28;
      const root = skirt ? 0.64 : rim ? 0.71 : 0.24, tip = skirt ? 1.17 : rim ? 1.07 : 0.7;
      const h = (skirt ? 0.83 : rim ? 0.91 : 1.1) + random() * 0.14;
      const q = position.length / 3;
      const ox = (i % 3) * 85 / 256;
      for (const [side, t] of [[-1,0],[1,0],[1,1],[-1,1]]) {
        const radius = t ? tip : root, w = side * width * (t ? 0.5 : 0.36);
        position.push(dx * radius * 1.15 + dz * w, t ? h + side * 0.05 : skirt ? 0.03 : rim ? 0.26 : 0.46,
          dz * radius * 0.69 - dx * w);
        normal.push(...unit(dx * radius + dz * w, (skirt ? 0.33 : 0.98) + 0.57 * t, dz * radius - dx * w));
        uv.push(ox + (side === 1 ? 0.328 : 0.007), t ? 0.008 : 0.44);
      }
      indices.push(q, q + 1, q + 2, q, q + 2, q + 3);
    }
  } else {
    const top = broad ? 7.85 : 10.4;
    const elbow = [broad ? -0.27 : 0.15, top * 0.36, -0.15];
    bough([0, -0.18, 0], elbow, broad ? 0.38 : 0.27, broad ? 0.2 : 0.16, 7);
    bough(elbow, [0, top, 0], broad ? 0.2 : 0.16, 0.035, 5);
    const limbs = broad ? 15 : fir ? 17 : 20;
    for (let i = 0; i < limbs; i++) {
      const t = i / limbs, a = i * 2.4 + random() * 0.61;
      const low = broad ? 0.29 : fir ? 0.13 : 0.19;
      const y = top * mix(low, 0.955, t) + (random() - 0.5) * 0.56;
      const span = (broad ? 4.1 : 3.1) * (1 - (broad ? 0.54 : 0.73) * t ** (broad ? 4.3 : 1.65)) * (0.89 + 0.22 * random());
      const p = [elbow[0] * (1 - t), y, elbow[2] * (1 - t)];
      const reach = span * (broad ? 0.48 : 0.54), rise = broad ? 1.37 - t : fir ? -0.12 : 0.17;
      const tip = [p[0] + Math.cos(a) * reach, y + rise, p[2] + Math.sin(a) * reach];
      if (i < (broad ? 8 : 9)) bough(p, tip, 0.105 * (1 - t), 0.035, 3);
      const w = span * (broad ? 1.21 : fir ? 1.2 : 1.14);
      spray(p, a, w, span * 1.12, rise + (fir ? -0.64 : 0.52));
      spray(tip, a - 0.44, w, span * 0.65, broad ? 2.1 : fir ? 0.85 : 1.5);
      spray(tip, a + 0.86, w, span * 0.52, broad ? 1.50 : fir ? -0.52 : 1.05);
      if (!fir) {
        spray(tip, a + 1.94, w * 0.95, span * 0.23, 1.82);
        spray(tip, a - 1.32, w * 0.87, span * 0.49, 0.47 + random() * 0.58);
      }
    }
    for (let i = 0; i < 3; i++) spray([0, top - 1.25, 0], 2.09 * i, broad ? 2.5 : 1.15, 0.32, 1.79);
  }
  return [new Float32Array(position), new Float32Array(normal), new Float32Array(uv), new Uint16Array(indices)];
}

// A single alpha-tested primitive per species. The game instances this GLB across tiles.
function model(seed, name, palette) {
  const attributes = grow(seed), bytes = [], bufferViews = [];
  let length = 0;
  for (const source of [...attributes, atlas(seed, palette)]) {
    const chunk = Buffer.from(source.buffer, source.byteOffset, source.byteLength);
    const padding = Buffer.alloc((4 - chunk.length % 4) % 4);
    bufferViews.push({ buffer: 0, byteOffset: length, byteLength: chunk.length });
    bytes.push(chunk, padding);
    length += chunk.length + padding.length;
  }
  const bounds = op => [0, 1, 2].map(k => op(...attributes[0].filter((v, i) => i % 3 === k)));
  const accessors = attributes.map((a, i) => ({
    bufferView: i, componentType: i === 3 ? 5123 : 5126, count: a.length / [3, 3, 2, 1][i],
    type: ['VEC3', 'VEC3', 'VEC2', 'SCALAR'][i], ...(i === 0 ? { min: bounds(Math.min), max: bounds(Math.max) } : {})
  }));
  const json = Buffer.from(JSON.stringify({
    asset: { version: '2.0', generator: 'Tea Horse Road • grow-plants.mjs' }, scene: 0,
    scenes: [{ nodes: [0] }], nodes: [{ name, mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, material: 0, indices: 3 }] }],
    materials: [{ name, doubleSided: true, alphaMode: 'MASK', alphaCutoff: seed === 0 ? 0.49 : 0.46,
      pbrMetallicRoughness: { baseColorTexture: { index: 0 }, roughnessFactor: 0.91, metallicFactor: 0 } }],
    textures: [{ source: 0, sampler: 0 }], images: [{ bufferView: 4, mimeType: 'image/png' }],
    samplers: [{ minFilter: 9987, wrapS: 33071, wrapT: 33071 }],
    buffers: [{ byteLength: length }], bufferViews, accessors
  }));
  const header = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 32)]);
  const total = 28 + header.length + length;
  const words = (...values) => Buffer.from(new Uint32Array(values).buffer);
  return Buffer.concat([words(0x46546c67, 2, total, header.length, 0x4e4f534a), header, words(length, 0x004e4942), ...bytes]);
}

for (const [seed, [name, palette]] of plants.entries()) {
  if (process.argv[2] === '--tea' && seed !== 0) continue;
  await writeFile(new URL('../assets/models/' + name + '.glb', import.meta.url), model(seed, name, palette));
}
