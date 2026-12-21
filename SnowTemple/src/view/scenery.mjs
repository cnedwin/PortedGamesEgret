// The place: a snowed-in road, the burnt fodder yard, the gate and the Mountain God's temple.
// All of it is modelled here from the layout in rules/arena.mjs, so what is drawn is what is walked on.
import {
  InstancedMesh3D,
  Mesh3D,
  Object3D,
  createCustomShader3D,
  createGeometry3D,
  createPointLight3D,
  createStandardMaterial3D
} from '@egret/engine/world3d';
import { PLACES, ROUNDS, WALLS, WET, ZONES, edge } from '../rules/arena.mjs';
import { createBuilder, rgb, shade } from './build.mjs';

const SNOW = rgb(0xe4e5e7),
  SNOW_DIM = rgb(0xb5babe),
  STONE = rgb(0x5d636e),
  STONE_DARK = rgb(0x41444a),
  TIMBER = rgb(0x4a2a1c),
  LACQUER = rgb(0x7a1f1a),
  TILE = rgb(0x2c3038),
  STRAW = rgb(0xb3924a),
  ASH = rgb(0x2a2624),
  BARK = rgb(0x2e221b),
  NEEDLE = rgb(0x1f3a2e);

/** Repeatable scatter: the same numbers every visit. */
function scatter(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return a / 4294967296;
  };
}
const hash = (x, z) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x, z) {
  const ix = Math.floor(x),
    iz = Math.floor(z),
    fx = x - ix,
    fz = z - iz,
    ux = fx * fx * (3 - 2 * fx),
    uz = fz * fz * (3 - 2 * fz);
  return hash(ix, iz) * (1 - ux) * (1 - uz) + hash(ix + 1, iz) * ux * (1 - uz) + hash(ix, iz + 1) * (1 - ux) * uz + hash(ix + 1, iz + 1) * ux * uz;
}

/** Stone follows the worn approach through the snow, then widens into the forecourt. */
export function paved(x, z) {
  const court = z <= -19 && z > -43 && Math.abs(x) < 13.5;
  const approach = z > -20 && z < 12;
  const trace = Math.sin((z + 6.5) * 0.32) * Math.min(0.45, Math.max(0, z + 6.5) * 0.09);
  const width = 3.4 - Math.max(0, z + 6.5) * 0.074;
  return (court || (approach && Math.abs(x - trace) < width)) && edge(x, z) < 0.58;
}

function pavingSnow(x, z) {
  const bank = noise(x * 0.40 + 28, z * 0.47) * 0.63 + noise(x * 1.1, z * 1.3 - 41) * 0.37;
  return Math.max(0, Math.min(1, (bank - 0.39 + Math.max(0, z) * 0.018) * 2.48));
}
/** Where the fire has been: the middle of the fodder yard. */
const burnt = (x, z) => Math.max(0, 1 - Math.hypot(x - 0.5, z - 8.5) / 9.5);
const saturate = (value) => Math.max(0, Math.min(1, value));
function smooth(lo, hi, value) {
  const t = saturate((value - lo) / (hi - lo));
  return t * t * (3 - 2 * t);
}

const roadCenter = (z) => Math.sin((z - 16) * 0.4) * 0.65;
const roadSpan = (z) => smooth(15, 18, z) * (1 - smooth(38, 41.5, z));

/** The compacted footway widens and frays into the snow along the verges. */
function compactedRoad(x, z) {
  return (1 - smooth(0.63, 2.65, Math.abs(x - roadCenter(z)))) * roadSpan(z);
}

/** Broken pockets of shade behind the bright windrows. Baked into the snow grid. */
function bankShade(x, z) {
  const span = roadSpan(z);
  if (!span || Math.abs(x) > 15) return 0;
  const cross = x - roadCenter(z);
  const gap = noise(x * 0.26 + z * 0.14, z * 0.43);
  const side = smooth(2.4, 5.6, Math.abs(cross) + gap * 1.5);
  return span * side * (0.44 + 0.34 * gap) * (1 - smooth(9, 15, Math.abs(x)));
}

function roadTrace(x, z) {
  if (z <= 16 || z >= 38) return 0;
  return Math.max(0, 1 - Math.abs(x - roadCenter(z)) / 2.7) * Math.min(1, (z - 16) * 0.5, (38 - z) * 0.5);
}

function landHeight(x, z, distance) {
  const out = Math.max(0, distance - 0.4);
  return Math.min(7, out * out * 0.05 + out * 0.16) * (0.6 + noise(x * 0.13, z * 0.13) * 0.9) + (out > 0 ? noise(x * 0.5, z * 0.5) * 0.25 : 0);
}

/** Height of the land: flat where one walks, rising into drifts and slopes beyond the edge. */
export function height(x, z) {
  return landHeight(x, z, edge(x, z));
}

function snowSurface(x, z, distance = edge(x, z)) {
  const base = landHeight(x, z, distance), window = roadSpan(z);
  if (window === 0) return base;
  const across = Math.abs(x - roadCenter(z));
  const ripples = noise(x * 0.89 + z * 0.21, z * 0.38);
  const berm = smooth(1.6, 3.4, across) * (1 - smooth(4.7, 8.1, across));
  // Save the deep drifts for the unwalkable slope. Keep marks at 3 cm visible.
  const shoulder = berm * (0.009 + smooth(0.1, 1.2, distance) * (0.1 + 0.25 * ripples * ripples));
  const crust = (ripples - 0.58) * 0.038;
  const tread = (1 - smooth(0.6, 2.3, across)) * -0.021;
  // Visible relief leaves the collision surface and the actor foot plane untouched.
  return base + (shoulder + crust + tread) * window;
}

const GROUND_GLSL = `
float gHash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}
float gNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(gHash(i), gHash(i + vec2(1.0, 0.0)), u.x), mix(gHash(i + vec2(0.0, 1.0)), gHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
vec4 customFragment(vec4 color, vec3 worldPosition, vec3 normal, vec2 uv) {
    vec2 p = worldPosition.xz;
    float pixel = max(length(dFdx(p)), length(dFdy(p)));
    float fine = 1.0 - smoothstep(0.022, 0.080, pixel);
    // Packed crust, soft windrows, and small glints that disappear at distance.
    float streak = gNoise(vec2(p.x * 0.84 + p.y * 0.27, p.y * 2.15));
    float crust = gNoise(p * 5.3);
    float grain = gHash(floor(p * 26.0)) - 0.5;
    float glint = step(0.992, gHash(floor(p * 34.0))) * smoothstep(0.55, 1.0, color.b);
    // Broader packed/swept contrast and restrained crystal glints, keeping the
    // moonlit snow neutral before lighting. No additional noise or texture read.
    vec3 c = color.rgb * (0.80 + streak * 0.23 + crust * 0.09 + grain * fine * 0.075);
    return vec4(c + glint * fine * 0.085, color.a);
}`;
const GROUND_NORMAL_GLSL = `
float snowGrain(vec2 p) {
    return gNoise(vec2(p.x * 1.4 + p.y * 0.45, p.y * 1.88)) + gNoise(p * 5.4) * 0.29;
}
vec3 customNormal(vec3 normal, vec3 worldPosition, vec2 uv) {
    vec2 p = worldPosition.xz;
    float pixel = max(length(dFdx(p)), length(dFdy(p)));
    float h0 = snowGrain(p), hx = snowGrain(p + vec2(0.087, 0.0)), hz = snowGrain(p + vec2(0.0, 0.087));
    return normal + vec3(h0 - hx, 0.0, h0 - hz) * mix(0.67, 1.69, 1.0 - smoothstep(0.02, 0.13, pixel));
}`;

function buildGround(scene) {
  // A grid fine enough to carry the paths, the ash and the drifts as colour at its corners.
  const X0 = -46,
    X1 = 46,
    Z0 = -74,
    Z1 = 50,
    STEP = 0.5,
    nx = Math.round((X1 - X0) / STEP) + 1,
    nz = Math.round((Z1 - Z0) / STEP) + 1,
    positions = new Float32Array(nx * nz * 3),
    normals = new Float32Array(nx * nz * 3),
    colors = new Float32Array(nx * nz * 3),
    indices = new Uint32Array((nx - 1) * (nz - 1) * 6);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = X0 + i * STEP,
        z = Z0 + j * STEP,
        d = edge(x, z),
        k = (j * nx + i) * 3;
      positions.set([x, snowSurface(x, z, d), z], k);
    }
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = X0 + i * STEP,
        z = Z0 + j * STEP,
        k = (j * nx + i) * 3,
        left = Math.max(0, i - 1), right = Math.min(nx - 1, i + 1),
        near = Math.max(0, j - 1), far = Math.min(nz - 1, j + 1),
        sx = (positions[(j * nx + right) * 3 + 1] - positions[(j * nx + left) * 3 + 1]) / ((right - left) * STEP),
        sz = (positions[(far * nx + i) * 3 + 1] - positions[(near * nx + i) * 3 + 1]) / ((far - near) * STEP),
        nl = Math.hypot(sx, 1, sz);
      normals.set([-sx / nl, 1 / nl, -sz / nl], k);
      // Colour: fresh snow, trodden grey along the way, ash where the yard burned, bare rock on steep ground.
      const d = edge(x, z),
        packed = compactedRoad(x, z),
        tread = Math.max(packed, saturate(-d / 3.4) * 0.42),
        trodden = tread * (0.68 + packed * 0.1 + noise(x * 1.1, z * 0.52) * 0.21),
        ash = burnt(x, z) * (0.66 + noise(x * 0.75, z * 0.75) * 0.45),
        steep = saturate((Math.hypot(sx, sz) - 0.55) * 2.2),
        drift = 0.89 + noise(x * 0.22, z * 0.22) * 0.15,
        shade = bankShade(x, z),
        grout = paved(x, z) ? (1 - pavingSnow(x, z) * 0.93) * 0.77 : 0;
      for (let c = 0; c < 3; c++) {
        let v = SNOW[c] * drift;
        v += (SNOW_DIM[c] * 0.67 - v) * trodden;
        v += (ASH[c] - v) * Math.min(0.85, ash);
        v += (STONE_DARK[c] - v) * steep;
        v += (STONE_DARK[c] * 0.74 - v) * grout;
        colors[k + c] = v * (1 - shade * (1 - c * 0.13));
      }
    }
  let q = 0;
  for (let j = 0; j < nz - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i,
        b = a + 1,
        c = a + nx,
        d = c + 1;
      indices.set([a, c, b, b, c, d], q);
      q += 6;
    }
  const shader = createCustomShader3D({ key: 'snow-ground', glsl: GROUND_GLSL, glslNormal: GROUND_NORMAL_GLSL });
  const material = createStandardMaterial3D({ vertexColors: true, roughness: 0.82, metallic: 0 });
  material.shader = shader;
  const ground = new Mesh3D(createGeometry3D({ positions, normals, colors, indices }), material);
  ground.receiveShadow = true;
  scene.addChild(ground);
}

const PAVING_GLSL = `
float pHash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}
float pNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(pHash(i), pHash(i + vec2(1.0, 0.0)), u.x),
               mix(pHash(i + vec2(0.0, 1.0)), pHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
vec4 customFragment(vec4 color, vec3 worldPosition, vec3 normal, vec2 uv) {
    vec2 p = worldPosition.xz;
    float pixel = max(length(dFdx(p)), length(dFdy(p)));
    float fine = 1.0 - smoothstep(0.018, 0.068, pixel);
    float mottled = pNoise(p * 3.0 + vec2(p.y * 0.85, p.x * -0.40));
    float pores = pHash(floor(p * 29.0));
    float pits = smoothstep(0.7, 0.98, pores) * fine;
    float seam = abs(pNoise(p * 2.7 + vec2(4.7, -5.1)) - 0.54);
    float fracture = (1.0 - smoothstep(0.009, 0.036, seam)) * smoothstep(0.27, 0.72, mottled);
    float deposit = (1.0 - smoothstep(0.023, 0.075, seam)) * smoothstep(0.47, 0.81, mottled);
    // Frost belongs to the whole path. Drift shapes continue across neighbouring flags.
    float drift = pNoise(p * 0.73 + vec2(24.1, -8.5)) * 0.83 + mottled * 0.17;
    float frost = smoothstep(0.46, 0.80, drift) * uCustom[0].y;
    // Charcoal fissures reveal the worn mineral below, while deposits and frost
    // blend toward a pale separate surface rather than bleaching every stone blue.
    float detail = 0.71 + mottled * 0.43 + (pores - 0.5) * 0.13 * fine - pits * 0.18 - fracture * 0.27;
    vec3 mineral = color.rgb * (vec3(detail) + deposit * vec3(0.20, 0.18, 0.16));
    vec3 ice = vec3(0.48, 0.50, 0.53) * (0.89 + mottled * 0.20);
    return vec4(mix(mineral, ice, frost * 0.27), color.a);
}`;
const PAVING_NORMAL_GLSL = `
vec3 customNormal(vec3 normal, vec3 worldPosition, vec2 uv) {
    vec2 p = worldPosition.xz;
    float pixel = max(length(dFdx(p)), length(dFdy(p)));
    float relief = (1.0 - smoothstep(0.022, 0.11, pixel)) * uCustom[0].x;
    vec2 grain = vec2(pNoise(p * 10.0), pNoise(p.yx * 10.0 + vec2(11.2, -6.0))) - 0.5;
    return normalize(normal + vec3(grain.x, 0.0, grain.y) * relief);
}`;

const tinted = (a, b, t) => a.map((value, channel) => value + (b[channel] - value) * t);

/** A chipped flag with a broad, worn face and stone exposed on the shoulders of the bevel. */
function flagstone(builder, x, z, width, depth, angle, crown, tint, rand) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const left = -width / 2, right = width / 2, back = -depth / 2, front = depth / 2;
  const cut = () => Math.min(width, depth) * (0.026 + rand() * 0.15);
  const shape = [
    [left + cut(), back], [left, back + cut()], [left, front - cut()], [left + cut(), front],
    [right - cut(), front], [right, front - cut()], [right, back + cut()], [right - cut(), back]
  ];
  const rim = [], face = [];
  for (const [px, pz] of shape) {
    const localX = px + (rand() - 0.5) * 0.046, localZ = pz + (rand() - 0.5) * 0.046;
    const dx = localX * cos + localZ * sin, dz = localZ * cos - localX * sin;
    const base = height(x + dx, z + dz);
    rim.push([x + dx, base + 0.007, z + dz]);
    const bevel = 0.903 + rand() * 0.070;
    face.push([x + dx * bevel, base + crown * (0.76 + rand() * 0.28), z + dz * bevel]);
  }
  const center = [x, height(x, z) + crown * 0.97, z];
  const frost = shade(SNOW_DIM, 0.76);
  const faceTint = tinted(tint, frost, pavingSnow(x, z) * 0.36);
  for (let i = 0; i < rim.length; i += 2) {
    const side = face[(i + 1) % face.length];
    const edgeTint = tinted(tint, frost, pavingSnow(side[0], side[2]) * 0.48);
    builder.sheet(center, face[i], side, face[(i + 2) % face.length], { tint: faceTint, tintB: edgeTint });
  }
  for (let i = 0; i < rim.length; i++) {
    const next = (i + 1) % rim.length;
    builder.sheet(rim[i], rim[next], face[next], face[i], { tint: shade(tint, 0.71 + rand() * 0.15), tintB: faceTint });
  }
}

/** Little melt runnels in trodden snow. Their rims fade out in the surrounding frost. */
function meltRunnel(builder, x, z, width, length, angle, rand) {
  const outer = [], inner = [];
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const wet = rgb(0x738091), crust = shade(SNOW_DIM, 0.90), snow = shade(SNOW, 0.86);
  const first = [x, snowSurface(x, z) + 0.017, z];
  for (let i = 0; i < 12; i++) {
    const turn = i * Math.PI / 6;
    const u = Math.sin(turn) * width * (0.69 + rand() * 0.31), v = Math.cos(turn) * length * (0.76 + rand() * 0.24);
    const dx = u * cos + v * sin, dz = v * cos - u * sin;
    outer.push([x + dx, snowSurface(x + dx, z + dz) + 0.012, z + dz]);
    const irregular = 0.45 + rand() * 0.27;
    inner.push([x + dx * irregular, snowSurface(x + dx * irregular, z + dz * irregular) + 0.015, z + dz * irregular]);
  }
  for (let i = 0; i < inner.length; i += 2) {
    builder.sheet(first, inner[i], inner[(i + 1) % inner.length], inner[(i + 2) % inner.length], { tint: wet, tintB: crust });
  }
  for (let i = 0; i < outer.length; i++) {
    const next = (i + 1) % outer.length;
    builder.sheet(inner[i], outer[i], outer[next], inner[next], { tint: crust, tintB: snow });
  }
}

/** A worn mountain seal set into the forecourt. All relief sits below combat scars. */
function courtPaving(flags) {
  const { x, z } = PLACES.court;
  const point = (angle, radius, y) => [x + Math.sin(angle) * radius, y, z + Math.cos(angle) * radius];
  const slab = rgb(0x959a9b), slate = rgb(0x50575d), edge = rgb(0xb5b0a0);
  const step = Math.PI / 12;
  for (let i = 0; i < 24; i += 2) {
    const rim = j => point((i + j) * step, 1.43, 0.035);
    flags.sheet([x, 0.035, z], rim(0), rim(1), rim(2), { tint: slab, tintB: shade(slab, 0.86) });
  }
  // A line of three peaks and a broken foot. The two tones suggest a chipped
  // cut in the stone, leaving the warning colours to the combat effects.
  const ridge = [[-1.18, 0.38], [-0.74, -0.25], [-0.5, -0.01], [0, -0.98],
    [0.46, -0.1], [0.71, -0.35], [1.16, 0.34]];
  const strip = ([ax, az], [bx, bz]) => {
    const p = (dx, dz, offset) => [x + dx, 0.041, z + dz + offset];
    flags.sheet(p(ax, az, 0), p(ax, az, 0.14), p(bx, bz, 0.14), p(bx, bz, 0), { tint: slate });
    flags.sheet(p(ax, az, 0.14), p(ax, az, 0.2), p(bx, bz, 0.2), p(bx, bz, 0.14), { tint: edge });
  };
  for (let i = 1; i < ridge.length; i++) strip(ridge[i - 1], ridge[i]);
  strip([-0.88, 0.65], [0.16, 0.65]);
  strip([0.29, 0.65], [0.73, 0.65]);

  // Radial joints alternate between courses. A slightly deeper rim meets
  // the surrounding irregular flags without a bright gap below the stone.
  for (const [inner, outer, count, tone] of [
    [1.43, 1.62, 24, slate], [1.62, 2.77, 16, rgb(0x878883)],
    [2.77, 3.04, 24, slate], [3.04, 4.29, 24, rgb(0x777d80)]
  ]) {
    const arc = 2 * Math.PI / count;
    for (let i = 0; i < count; i++) {
      const seam = (i + (inner === 2.77 ? 0.5 : 0)) * arc;
      const lift = 0.034 + hash(i, inner) * 0.009;
      const tint = shade(tone, 0.78 + hash(inner, i) * 0.41);
      const lip = shade(tint, 0.55);
      const band = (r, y, inset) =>
        [point(seam + inset, r, y), point(seam + arc - inset, r, y)];
      const [a, b] = band(inner + 0.027, lift, 0.031 / inner);
      const [c, d] = band(outer - 0.027, lift, 0.031 / outer);
      const [e, f] = band(inner, 0.007, 0);
      const [g, h] = band(outer, 0.007, 0);
      flags.sheet(a, c, d, b, { tint });
      flags.sheet(e, a, b, f, { tint: lip });
      flags.sheet(c, g, h, d, { tint: lip });
      flags.sheet(e, g, c, a, { tint: lip, tintB: tint });
      flags.sheet(h, f, b, d, { tint: lip, tintB: tint });
    }
  }
}

function buildPaving(scene) {
  const rand = scatter(20261117);
  const flags = createBuilder(), sheen = createBuilder();
  const stone = [0x74716d, 0x545b5c, 0x77736a, 0x656b69, 0x5c5e62, 0x8a8680].map(rgb);
  const damp = WET; // the same patches the rules let a dodge slide on
  const runnels = [[1.18, 24.5, 0.42, 0.9, -0.24], [-1.1, 17.2, 0.35, 0.82, 0.24], [2.8, 10.1, 0.35, 0.79, 0.42], [-2.45, -2.1, 0.28, 0.70, 0.33]];
  const { x: cx, z: cz } = PLACES.court;
  let row = 0;
  for (let baseZ = -43.2; baseZ < 12; row++) {
    const depth = 0.91 + rand() * 0.63, z = baseZ + depth * 0.5;
    for (let baseX = -13.9 + (row % 2) * 0.7; baseX < 13.6;) {
      const width = 1.03 + rand() * 0.77, x = baseX + width * 0.5;
      baseX += width;
      if (!paved(x, z) || Math.hypot(x - cx, z - cz) < 4.26) continue;
      const frost = pavingSnow(x, z);
      if (z > 4 && rand() < frost * (z - 4) * 0.094) continue;
      const wet = frost < 0.64 && damp.some(([px, pz, reach]) => Math.hypot(x - px, (z - pz) * 0.78) < reach);
      const tint = shade(stone[Math.floor(rand() * stone.length)], (0.86 + rand() * 0.38) * (wet ? 0.72 : 1.0));
      flagstone(wet ? sheen : flags, x, z, width - 0.039, depth - 0.034, (rand() - 0.5) * 0.058, 0.020 + rand() * 0.025, tint, rand);
    }
    baseZ += depth;
  }
  courtPaving(flags);
  // Old stone still shows through where feet wear down the road snow. The banks
  // naturally cover the lower edges, so the flagstones merge into the same crust.
  const roadRand = scatter(1637086557);
  for (let front = 17.5; front < 39.7;) {
    const depth = 0.89 + roadRand() * 0.69;
    const z = front + depth / 2;
    front += depth;
    for (let left = roadCenter(z) - 2.63 + roadRand() * 0.28; left < roadCenter(z) + 2.14;) {
      const width = 0.79 + roadRand() * 0.71, x = left + width / 2;
      left += width;
      const wear = compactedRoad(x, z);
      if (wear <= 0.16 || roadRand() > 0.37 + wear * 0.54) continue;
      const base = shade(stone[Math.floor(roadRand() * stone.length)], 0.83 + roadRand() * 0.36);
      const tint = tinted(base, shade(SNOW_DIM, 0.86), 0.1 + (1 - wear) * 0.57);
      flagstone(flags, x, z, width - 0.051, depth - 0.055, (roadRand() - 0.5) * 0.074,
        0.011 + roadRand() * 0.015, tint, roadRand);
    }
  }
  // Keep the original wet outlines independent of the number of terrace stones.
  const iceRand = scatter(3983810454);
  for (const [x, z, width, length, angle] of runnels) meltRunnel(sheen, x, z, width, length, angle, iceRand);

  // Use one matte batch and one small damp batch. Mid/low light both with the normal scene pass.
  function surface(builder, roughness, normalGrain, frost) {
    const material = createStandardMaterial3D({ vertexColors: true, roughness, metallic: 0.0 });
    material.shader = createCustomShader3D({ key: 'snow-flagstone', glsl: PAVING_GLSL, glslNormal: PAVING_NORMAL_GLSL });
    material.shader.uniforms[0] = normalGrain;
    material.shader.uniforms[1] = frost;
    const mesh = builder.mesh(material, { shadow: false });
    scene.addChild(mesh);
    return { material, mesh };
  }
  surface(flags, 0.79, 0.62, 1);
  const wet = surface(sheen, 0.30, 0.26, 0.24);
  return { ...wet, nearReflection: (x, z) => damp.some(([px, pz]) => Math.hypot(x - px, z - pz) < 10.5) };
}

const GRASS_GLSL = `
vec3 customVertex(vec3 worldPosition, vec3 localPosition, vec3 normal, vec2 uv, vec4 color) {
    float bend = uv.y * uv.y;
    float t = uCustom[0].x;
    vec2 root = worldPosition.xz - localPosition.xz * 0.5;
    // Gusts cross the field as slow waves; each tuft shivers on top of that.
    float gust = sin(root.x * 0.35 + root.y * 0.22 + t * 1.3) + sin(root.x * 0.11 - root.y * 0.4 + t * 0.7) * 0.7;
    float shiver = sin(t * 5.3 + root.x * 3.1 + root.y * 2.3) * 0.25;
    vec3 p = worldPosition;
    p.x += (gust * 0.08 + shiver * 0.035 + 0.04) * bend;
    p.z += (gust * 0.045 + shiver * 0.03) * bend;
    // Whoever walks through pushes the stalks aside.
    vec2 away = root - uCustom[0].yz;
    float near = 1.0 - smoothstep(0.2, 1.5, length(away));
    p.xz += normalize(away + vec2(0.001)) * near * 0.5 * bend;
    p.y -= near * 0.25 * bend;
    return p;
}`;

function buildGrass(scene, rand, density) {
  // Broken dry leaves and pale frost tips share the single instanced tuft.
  const b = createBuilder(),
    low = rgb(0xad9c85),
    straw = rgb(0xc8bba5),
    frost = rgb(0xe0e1df);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4,
      lean = [0.17,0.13,0.06,0.1,0.18][i],
      w = i % 2 === 0 ? 0.039 : 0.026,
      dx = Math.cos(a),
      dz = Math.sin(a),
      h = [.15,.32,.22,.38,.19][i],
      base = [dx * 0.05, 0, dz * 0.05],
      top = [dx * (0.05 + lean) + h*.2, h, dz * (0.05 + lean)+h*.09];
    b.sheet([base[0] - dz * w, 0, base[2] + dx * w], [base[0] + dz * w, 0, base[2] - dx * w], [top[0] + dz * w * 0.2, top[1], top[2] - dx * w * 0.2], [top[0] - dz * w * 0.2, top[1], top[2] + dx * w * 0.2], { tint: low, tintB: i % 2 ? straw : frost });
  }
  const shader = createCustomShader3D({ key: 'snow-reeds', glslVertex: GRASS_GLSL });
  const material = createStandardMaterial3D({ vertexColors: true, roughness: 0.9, side: 'double',
    emissive: [0.046, 0.041, 0.036] });
  material.shader = shader;
  const places = [];
  const want = Math.round(15100 * density);
  for (let tries = 0; places.length < want * 3 && tries < want * 12; tries++) {
    const x = -34 + rand() * 68,
      z = -52 + rand() * 96,
      d = edge(x, z);
    if (d > 13 || paved(x, z)) continue;
    // Thick along the edges of the way, thin where feet and fire have been.
    const patch = noise(x * 0.18 + 3, z * 0.18) * 1.3,
      keep = (d > -0.6 ? patch : patch * 0.12) * (1 - roadTrace(x, z) * 0.94) * (1 - burnt(x, z) * 0.9);
    if (rand() > keep) continue;
    if (ROUNDS.some((round) => Math.hypot(x - round.x, z - round.z) < round.r + 0.2)) continue;
    places.push(x, snowSurface(x, z, d), z);
  }
  const count = places.length / 3,
    geometry = b.geometry(),
    cells = new Map(),
    slots = new Array(count),
    quat = [0, 0, 0, 1];
  for (let i = 0; i < count; i++) {
    // Count first so that every visible cell owns exactly one tightly sized instance buffer.
    const column = Math.floor((places[i * 3] + 34) / 23);
    const row = Math.floor((places[i * 3 + 2] + 52) / 24);
    const key = count < 512 ? 0 : row * 3 + column;
    let cell = cells.get(key);
    if (!cell) cells.set(key, cell = { count: 0, next: 0 });
    cell.count++;
    slots[i] = cell;
  }
  for (const cell of cells.values()) {
    const grass = new InstancedMesh3D(geometry, material, cell.count, 3);
    grass.count = cell.count;
    grass.frustumCulled = true;
    // Wind (<0.41 m) and passing characters (<0.56 m) displace tips in world space.
    // Even the smallest tuft needs that margin, including in the shadow pass.
    grass.boundsScale = 1 + 1.05 / (0.7 * geometry.boundingSphere[3]);
    grass.layers = 2; // left out of the mirror picture
    grass.receiveShadow = true;
    scene.addChild(grass);
    cell.mesh = grass;
  }
  // Turn the blades into short, scattered clumps with deep snow between them.
  // Use the existing wind field so the scatter stream for the props is unchanged.
  for (let i = 0; i < count; i++) {
    const cell = slots[i], grass = cell.mesh, slot = cell.next++;
    const gust = noise(places[i*3]*.48,places[i*3+2]*.48),
      turn = (rand()-.5)*2.9 + (gust-.5)*1.32,
      size = 0.56 + rand()*.34 + .25*gust,
      buried = 1 - smooth(0.21, 0.7, gust);
    quat[1] = Math.sin(turn / 2);
    quat[3] = Math.cos(turn / 2);
    grass.setTransformAt(slot, [places[i * 3], places[i * 3 + 1] - 0.035 - 0.19 * buried, places[i * 3 + 2]], quat, [size, size * (0.8 + rand() * 0.5), size]);
    const tone = 0.75 + rand() * 0.5,
      cold = rand();
    grass.setColorAt(slot, tone * (0.92 + cold * 0.1), tone * 0.95, tone * (1.05 - cold * 0.2));
  }
  return { shader, count };
}

// ---- things that stand on the ground ------------------------------------------------------

/** Move three trees from the surrounding stand down to the outer snowbanks.
 * Keep the tree count, atlas and authored model shared across detail levels. */
function frameRoad(pines) {
  const distance = mesh => Math.hypot(mesh.position[0], mesh.position[2] - 28);
  pines.sort((a, b) => distance(a) - distance(b));
  const sites = [[-7.8, 25.5, 0.65], [7.2, 30.1, 0.73], [-8.2, 36.6, 0.82]];
  for (let i = 0; i < sites.length && i < pines.length; i++) {
    const [x, z, scale] = sites[i], pine = pines[i];
    pine.name = 'snow-road-pine';
    pine.setPosition(x, snowSurface(x, z) - 0.19, z);
    pine.setScale(scale, scale * 0.9, scale);
  }
}

/** A folded iron lip, an open firebox and cracked billets viewed from above.
 * The embers share the flickering window batch. Leave the existing flame source
 * just above the wood and the feet inside the circular collision footprint. */
function brazier(b, glow, x, z) {
  const iron = rgb(0x27282d), rim = rgb(0x443933), soot = rgb(0x170f11);
  const point = (angle, radius, y) => [x + Math.cos(angle) * radius, y, z + Math.sin(angle) * radius];
  // Three splayed legs, forged shoes and a triangular stretcher under the pan.
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 - 0.47;
    b.box(...point(a, 0.33, 0.29), 0.077, 0.64, 0.083, { tint: iron, ry: -a, rz: 0.28 });
    b.box(...point(a, 0.408, 0.041), 0.17, 0.074, 0.12, { tint: rim, ry: -a });
    const mid = a + Math.PI / 3;
    b.box(...point(mid, 0.17, 0.25), 0.045, 0.055, 0.59, { tint: iron, ry: -mid });
  }
  // Trace from the underside up the outer wall and back down into the coals.
  // Each band faces out of the iron, including the inside edge of the rim.
  const ring = (i, r, h) => point(i * Math.PI / 8, r, h);
  const profile = [
    [0.269, 0.535, iron], [0.452, 0.787, iron],
    [0.49, 0.796, rim], [0.49, 0.846, iron], [0.41, 0.835, soot], [0.334, 0.679, soot]
  ];
  for (let i = 0; i < 16; i++) {
    const hammer = 0.69 + hash(i, z) * 0.51;
    for (let j = 1; j < profile.length; j++) {
      const [r, h, tint] = profile[j - 1], [nextR, nextH, metal] = profile[j];
      b.sheet(ring(i, r, h), ring(i, nextR, nextH), ring(i + 1, nextR, nextH), ring(i + 1, r, h),
        { tint: shade(tint, hammer), tintB: shade(metal, hammer) });
    }
    if (i % 2 === 0) {
      const coal = k => ring(i + k, 0.334, 0.679);
      glow.sheet([x, 0.723, z], coal(2), coal(1), coal(0), { tint: [0.88, 0.1, 0.012], tintB: [0.16, 0.019, 0.002] });
    }
  }
  // Split logs settle across each other. Short, hot seams show through dark bark.
  const turn = z > 0 ? 0.38 : -0.62;
  for (const [angle, offset, height, length, tilt] of [
    [turn, -0.17, 0.727, 0.51, 0.11], [turn, 0.006, 0.739, 0.64, -0.06],
    [turn, 0.18, 0.73, 0.4, 0.14], [turn + 1.24, -0.084, 0.809, 0.58, -0.10],
    [turn + 1.49, 0.11, 0.805, 0.39, 0.16]
  ]) {
    const at = (u, v, w) => {
      const along = u * Math.cos(tilt) - v * Math.sin(tilt), across = offset + w;
      return [x + along * Math.cos(angle) + across * Math.sin(angle),
        height + u * Math.sin(tilt) + v * Math.cos(tilt),
        z - along * Math.sin(angle) + across * Math.cos(angle)];
    };
    b.box(...at(0, 0, 0), length, 0.115, 0.136, { tint: rgb(0x251111), top: soot, ry: angle, rz: tilt });
    const end = length * 0.5;
    glow.sheet(at(-end, 0.06, 0.031), at(end * 0.38, 0.06, 0.016),
      at(end * 0.24, 0.06, -0.003), at(-end, 0.06, -0.015), { tint: [1, 0.14, 0.02] });
  }
}

/** The two scorched fences follow the rule segments, including the broken upper rail.
 * Keep the two scatter samples per stake so distant trees stay in their original places. */
function yardFence(b, wall, rand) {
  const dx = wall.bx - wall.ax, dz = wall.bz - wall.az;
  const length = Math.hypot(dx, dz), yaw = -Math.atan2(dz, dx);
  const at = (t, y, front = 0) =>
    [wall.ax + t * dx - front * dz / length, y, wall.az + t * dz + front * dx / length];
  const char = rgb(0x372422), split = rgb(0x906044), rope = rgb(0xa4794d);
  for (let i = 0; i <= 4; i++) {
    const lean = (rand() - 0.5) * 0.19, h = 1.08 + rand() * 0.46;
    b.box(...at(i / 4, h * 0.5 - 0.055), 0.16, h + 0.11, 0.145,
      { tint: shade(char, 0.79 + hash(i, wall.ax) * 0.64), top: i % 3 ? SNOW_DIM : split, ry: yaw, rz: lean });
  }
  function rail(a, start, end, finish, tint, frost) {
    const run = (end - a) * length, rise = finish - start;
    const span = Math.hypot(run, rise), rz = Math.atan2(rise, run);
    b.box(...at((a + end) / 2, (start + finish) / 2, 0.105), span, 0.124, 0.097, { tint, top: split, ry: yaw, rz });
    if (start > 0.5) {
      // Tie only at the intact joints. The middle stake lost both bindings.
      for (const t of [0, 0.25, 0.75, 1]) {
        if (t < a || t > end) continue;
        const y = start + rise * (t - a) / (end - a);
        for (const sign of [-1, 1]) {
          const tie = (side, up, fold = 0) => at(t + (side * 0.027 + sign * up * 0.078) / length,
            y + up * (0.079 + sign * 0.004), 0.17 + sign * 0.006 - fold);
          b.sheet(tie(-1, -1), tie(1, -1), tie(1, 1), tie(-1, 1), { tint: shade(rope, 0.48), tintB: rope });
          b.sheet(tie(-1, 1), tie(1, 1), tie(1, 1, 0.14), tie(-1, 1, 0.14), { tint: rope });
        }
      }
    }
    if (frost) b.box(...at(a * 0.65 + end * 0.35, start + rise * 0.35 + 0.077, 0.105),
      span * 0.58, 0.044, 0.113, { tint: SNOW_DIM, top: SNOW, ry: yaw, rz });
  }
  rail(-0.035, 0.4, 1.035, 0.49, char, true);
  if (wall.ax < 0) {
    rail(-0.036, 0.97, 0.51, 0.85, TIMBER, true);
    rail(0.56, 0.73, 1.038, 1.02, char, false);
  } else {
    rail(-0.035, 0.88, 0.43, 0.97, TIMBER, true);
    rail(0.52, 0.56, 1.034, 1.05, char, false);
  }
}

/** Split planks and a spoked carriage use the same merged scene geometry as the old cart. */
function buildCart(mesh, x, z) {
  const yaw = 0.5, c = Math.cos(yaw), s = Math.sin(yaw),
    at = (across, y, along) => [x + c * across + s * along, y, z - s * across + c * along];
  const plank = (across, y, along, w, h, d, tint, top) => mesh.box(...at(across, y, along), w, h, d, { tint, top, ry: yaw });
  const metal = rgb(0x33383c), rims = rgb(0x595047), oak = rgb(0x674337);
  for (let i = 0; i < 5; i++) plank((i - 2) * 0.28, 0.75, 0, 0.265, 0.11, 2.48, i % 2 ? TIMBER : oak, i < 2 ? SNOW_DIM : undefined);
  for (const side of [-1, 1]) {
    plank(side * 0.68, 0.91, 0, 0.12, 0.28, 2.3, TIMBER);
    plank(side * 0.685, 1.066, -0.24, 0.1, 0.046, 1.56, SNOW_DIM);
    mesh.limb(at(side * 0.63, 0.59, -1.13), at(side * 0.79, 0.24, -2.23), 0.045, 0.032, { tint: TIMBER, sides: 6 });
    const wheel = (angle) => at(side * 0.88, 0.57 + Math.sin(angle) * 0.51, Math.cos(angle) * 0.51);
    const hub = at(side * 0.88, 0.57, 0);
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      mesh.limb(wheel(angle), wheel(angle + Math.PI / 6), 0.052, 0.052, { tint: rims, sides: 5, caps: false });
      if (i % 2 === 0) mesh.limb(hub, wheel(angle), 0.037, 0.024, { tint: oak, sides: 4, caps: false });
    }
    mesh.limb(at(side * 0.62, 0.57, 0), at(side * 0.95, 0.57, 0), 0.13, 0.104, { tint: metal, sides: 8 });
  }
  for (const end of [-1, 1]) plank(0, 0.885, end * 1.15, 1.34, 0.21, 0.12, oak);
}


/** The far wings are scenery beyond the collision walls. Bury every section in
 * both corners of the real slope; one center-height box floated at the inner end. */
export function gateWallPlan() {
  const { x, z } = PLACES.gate, segments = [], width = 2, depth = 0.9;
  for (const side of [-1, 1]) for (let i = 0; i < 8; i++) {
    const center = x + side * (9.2 + width * (i + 0.5));
    const heights = [-width / 2, 0, width / 2].flatMap(dx =>
      [-depth / 2, 0, depth / 2].map(dz => height(center + dx, z + dz)));
    segments.push({ x: center, z, width, depth,
      bottom: Math.min(...heights) - 0.23, top: Math.max(...heights) + 2.48 });
  }
  return segments;
}
function buildGate(scene, tall, models) {
  const { x, z } = PLACES.gate,
    // Cold bounce from the snow keeps the unlit post and end tiles legible
    // opposite the fire. Keep the roof's independent camera fade.
    material = createStandardMaterial3D({ vertexColors: true, roughness: 0.87,
      color: [1.15, 1.2, 1.26], emissive: [0.013, 0.017, 0.022] }),
    place = (name, mat) => {
      const mesh = new Mesh3D(models[name], mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.setPosition(x, 0, z);
      scene.addChild(mesh);
      return mesh;
    };
  place('gate', material);
  // The wall continues as stepped masonry into the trees. Every foundation is
  // fitted to the slope, with a dark plinth, a dressed course and a snowy cap.
  // The sixteen sections are still a single mesh/material, and their footprint
  // sits beyond the original walkable bounds; no rule or collision is changed.
  const far = createBuilder(), mortar = rgb(0x645e57), cap = rgb(0x444951);
  for (const section of gateWallPlan()) {
    const { x: wallX, z: wallZ, width, depth, bottom, top } = section;
    const tint = shade(mortar, 0.88 + hash(wallX, wallZ) * 0.22);
    far.box(wallX, (bottom + top) / 2, wallZ, width, top - bottom, depth, { tint });
    far.box(wallX, bottom + 0.16, wallZ, width, 0.31, depth + 0.06, { tint: shade(STONE_DARK, 0.91) });
    far.box(wallX, top - 0.47, wallZ, width, 0.14, depth + 0.055, { tint: shade(tint, 1.12) });
    far.box(wallX, top + 0.07, wallZ, width, 0.18, depth + 0.15, { tint: cap, top: SNOW });
  }
  const wall = far.mesh(material);
  wall.name = 'gate-wing-foundation';
  scene.addChild(wall);
  // The roof is its own piece: the camera may need to see through it.
  const cover = createStandardMaterial3D({ vertexColors: true, roughness: 0.8,
    color: [1.28, 1.32, 1.39], emissive: [0.016, 0.021, 0.026] }),
    roofMesh = place('gateRoof', cover);
  tall.push({ x, z, r: 4.2, top: 8.6, material: cover, mesh: roofMesh });
  // The two leaves of the door, hung on the inner posts.
  const doors = [];
  for (const side of [1, -1]) {
    const hinge = new Object3D(),
      leaf = createBuilder();
    leaf.box(-side * 0.98, 1.7, 0, 1.94, 3.4, 0.14, { tint: LACQUER });
    for (let i = 0; i < 9; i++) leaf.ball(-side * (0.4 + (i % 3) * 0.55), 0.8 + Math.floor(i / 3) * 0.9, 0.08, 0.06, 0.06, 0.04, { tint: rgb(0xb58a3a), sides: 6, rings: 3 });
    leaf.box(-side * 0.98, 1.7, -0.08, 1.9, 0.14, 0.06, { tint: TIMBER });
    hinge.setPosition(x + side * 1.96, 0, z);
    hinge.addChild(leaf.mesh(material));
    scene.addChild(hinge);
    doors.push({ hinge, side, open: 0 });
  }
  return doors;
}

function buildTemple(scene, material, glow, models) {
  const { x, z } = PLACES.temple,
    hall = new Mesh3D(models.temple, material);
  hall.castShadow = true;
  hall.receiveShadow = true;
  hall.setPosition(x, 0, z);
  scene.addChild(hall);
  // Lamplight behind the door and the two lattice windows.
  glow.box(x, 2.7, z + 1.95, 2.26, 3.45, 0.05, { tint: [0.84, 0.4, 0.13] });
  for (const side of [1, -1]) glow.box(x + side * 5.6, 3.0, z + 1.98, 2.0, 1.7, 0.05, { tint: [0.9, 0.5, 0.2] });

  // Lower wooden panels frame a lit lattice above and a narrow seam between the leaves.
  const details = createBuilder();
  const lattice = rgb(0x4b2c24);
  for (const side of [1, -1]) {
    const leaf = x + side * 0.59, face = z + 2.17;
    details.box(leaf, 1.83, face, 1.08, 1.74, 0.09, { tint: rgb(0x492b25) });
    details.box(leaf, 2.64, face + 0.055, 1.09, 0.16, 0.035, { tint: lattice });
    for (const stile of [-0.50, 0.50]) details.box(leaf + stile, 2.61, face + 0.055, 0.081, 3.31, 0.056, { tint: lattice });
    for (const rail of [3.11, 3.59, 4.04]) details.box(leaf, rail, face + 0.04, 1.07, 0.070, 0.057, { tint: lattice });
    details.box(leaf, 3.48, face + 0.062, 0.067, 1.53, 0.05, { tint: lattice });
    details.ball(x + side * 0.23, 1.92, face + 0.07, 0.062, 0.064, 0.043, { tint: rgb(0x8d6841), sides: 8, rings: 4 });
    // Draw the muntins outside the emissive panes at every model detail level.
    // They share this existing trim mesh, and leave the recess open to lamplight.
    const wx = x + side * 5.6, wz = z + 2.195;
    for (let column = -2; column <= 2; column++) details.box(wx + column * 0.32, 3.0, wz, 0.064, 1.69, 0.065, { tint: lattice });
    for (let row = -2; row <= 2; row++) details.box(wx, 3.0 + row * 0.29, wz, 2.0, 0.055, 0.065, { tint: lattice });
    const lx = x + side * 2.65;
    details.limb([lx, 3.1, z + 2.25], [lx, 3.55, z + 2.25], 0.036, 0.036, { tint: TIMBER, sides: 5 });
    details.box(lx, 2.97, z + 2.25, 0.58, 0.12, 0.43, { tint: LACQUER, top: SNOW });
    details.box(lx, 2.38, z + 2.25, 0.43, 0.11, 0.35, { tint: LACQUER });
    glow.box(lx, 2.66, z + 2.25, 0.42, 0.48, 0.32, { tint: [0.95, 0.3, 0.08] });
  }
  scene.addChild(details.mesh(material, { shadow: false }));
}

/** Layered profiles for the skyline visible from the title and the temple's forecourt. */
function buildRidges(b) {
  for (let layer = 0; layer < 3; layer++) {
    const distance = -84 - layer * 29;
    const seed = 3.4 + layer * 4.1;
    const base = rgb(0x202c43 + layer * 0x070706);
    const crest = rgb(0x475973 + layer * 0x080806);
    const point = (x) => {
      const t = x * 0.026 + seed;
      const height = 8 + layer * 3 + noise(t, seed) * 17 + noise(t * 2.8, seed + 1) * 5;
      return [x, height, distance + noise(t * 0.7, seed + 4) * 7];
    };
    for (let x = -135; x < 135; x += 4.5) {
      const left = point(x),
        right = point(x + 4.5);
      b.sheet([left[0], -3, left[2]], [right[0], -3, right[2]], right, left, { tint: base, tintB: crest });
    }
  }
}

function buildProps(scene, rand, material, glow, tall, lights, models, propAtlas) {
  const b = createBuilder(),
    stone = createStandardMaterial3D({ ...propAtlas, vertexColors: true, roughness: 0.94, metallic: 0,
      normalScale: 0.36, emissive: [0.009, 0.012, 0.018] }),
    sculpted = propAtlas ? createStandardMaterial3D({ ...propAtlas, vertexColors: true, metallic: 1, roughness: 1, normalScale: 0.49 }) : null;
  /** Stand a sculpted model on the ground. */
  const stand = (name, x, z, size, turn, material = stone, tallness = size) => {
    const mesh = new Mesh3D(models[name], material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.setPosition(x, height(x, z) - 0.03, z);
    mesh.setRotation(0, turn, 0);
    mesh.setScale(size, tallness, size);
    scene.addChild(mesh);
    return mesh;
  };
  // Snow bounces a little light into the bundled straw under each deep cap.
  // Keep the two existing material slots distinct from the distant trees and
  // leave stone and bronze on their original atlas settings.
  const thatch = createStandardMaterial3D({ ...propAtlas, vertexColors: true, metallic: 0,
    roughness: 0.98, normalScale: 0.32, color: [1.2, 1.14, 1.08], emissive: [0.033, 0.025, 0.016] });
  const scorched = thatch.clone().setColor(0xc9b3a5).setEmissive([0.029, 0.015, 0.01]);
  for (const round of ROUNDS) {
    const { x, z, r } = round;
    if (round.kind === 'stack') {
      const material = x > 0 ? scorched : thatch;
      const mesh = stand('stack', x, z, r, x * 3, material);
      tall.push({ x, z, r, top: 4.5, material, mesh });
      if (x > 0) {
        // Split sheaves at the fire-facing edge, within the existing stack's snow skirt.
        const char = rgb(0x3c2925), fibre = rgb(0x795943);
        for (let i = 0; i < 5; i++) {
          const dx = (i - 2) * 0.22, turn = i * 0.71;
          b.limb([x + dx, 0.18 + i * 0.021, z + r * 0.65], [x + dx + 0.38 * Math.sin(turn), 0.09, z + r * 1.03],
            0.09, 0.035, { tint: char, tintB: fibre, sides: 6 });
        }
        lights.push({ x, y: 5, z, color: 0xff6a20, intensity: 13.0, range: 17, flicker: 0.4 });
      }
    }
    else if (round.kind === 'rock') stand('rock', x, z, r * 0.95, rand() * 6);
    else if (round.kind === 'lantern') {
      stand('lantern', x, z, 1, 0, sculpted ?? stone);
      glow.box(x, height(x, z) + 1.29, z, 0.26, 0.3, 0.26, { tint: [1, 0.62, 0.25] });
      lights.push({ x, y: 1.4, z, color: 0xffb66b, intensity: 8.5, range: 8.5, flicker: 0.1 });
    } else if (round.kind === 'brazier') {
      brazier(b, glow, x, z);
      lights.push({ x, y: 1.3, z, color: 0xff8f48, intensity: 15.5, range: 11, flicker: 0.25, fire: true });
    } else if (round.kind === 'cart') {
      buildCart(b, x, z);
    } else if (round.kind === 'censer') {
      const material = sculpted?.clone() ?? createStandardMaterial3D({ vertexColors: true, roughness: 0.45, metallic: 0.7 });
      const mesh = stand('censer', x, z, 1, 0, material);
      tall.push({ x, z, r: 1.32, top: 2.55, material, mesh });
      lights.push({ x, y: 2.6, z, color: 0xffb070, intensity: 24, range: 16, flicker: 0.2, fire: true });
    } else if (round.kind === 'lion') {
      const material = (sculpted ?? stone).clone();
      const mesh = stand('lion', x, z, 0.9, x < 0 ? 0.25 : -0.25, material);
      tall.push({ x, z, r: 1.1, top: 2.75, material, mesh });
    } else if (round.kind === 'stele') {
      stand('stele', x, z, 1, 0);
    } else if (round.kind === 'pine') {
      const cover = sculpted?.clone() ?? createStandardMaterial3D({ vertexColors: true, roughness: 0.9 }),
        mesh = stand('pine', x, z, 0.95, rand() * 6, cover, 1.1);
      tall.push({ x, z, r: 2.7, top: mesh.position[1] + 7.6, material: cover, mesh });
    }
  }
  for (const wall of WALLS.slice(2)) yardFence(b, wall, rand);
  // Round the edges of the way: rocks, and pines standing back in the dark.
  const roadside = [];
  for (let i = 0; i < 150; i++) {
    const x = -38 + rand() * 76,
      z = -56 + rand() * 100,
      d = edge(x, z);
    if (d > 1.2 && d < 4 && rand() < 0.5) stand('rock', x, z, 0.5 + rand() * 1.0, rand() * 6);
    else if (d > (z > 15 ? 6 : 4.5) && d < 22 && !(Math.abs(x) < 14 && z < -40)) {
      const size = 0.95 + rand() * 0.6;
      const pine = stand('pine', x, z, size, rand() * 6, sculpted ?? stone, size * (1 + rand() * 0.35));
      if (z > 17) roadside.push(pine);
    }
  }
  frameRoad(roadside);
  const fixtures = b.mesh(material);
  fixtures.name = 'yard-and-road-fixtures';
  scene.addChild(fixtures);
  const ridges = createBuilder();
  buildRidges(ridges);
  scene.addChild(ridges.mesh(material, { shadow: false }));
  return sculpted;
}

/** Build the whole place. Returns what the view animates: grass, doors, lamps and what may hide the hero. */
export function buildScenery(scene, models, { density = 1, propAtlas } = {}) {
  // Seed the dressing after the former shared paving stream so unaffected scenery keeps its layout.
  const rand = scatter(1683703667),
    material = createStandardMaterial3D({ vertexColors: true, roughness: 0.85, metallic: 0 }),
    glowMaterial = createStandardMaterial3D({ vertexColors: true, roughness: 1, emissive: 0xff8a3a, emissiveIntensity: 1.55 }),
    glow = createBuilder(),
    tall = [],
    lamps = [];
  buildGround(scene);
  const paving = buildPaving(scene);
  const grass = buildGrass(scene, rand, density);
  const doors = buildGate(scene, tall, models);
  buildTemple(scene, material, glow, models);
  const propMaterial = buildProps(scene, rand, material, glow, tall, lamps, models, propAtlas);
  const glowMesh = glow.mesh(glowMaterial, { shadow: false });
  scene.addChild(glowMesh);
  // Lamps: each has a light of its own; the view lets the nearest burn.
  const lights = lamps.map((lamp) => {
    const light = createPointLight3D({ color: lamp.color, intensity: 0, range: lamp.range });
    light.setPosition(lamp.x, lamp.y + height(lamp.x, lamp.z), lamp.z);
    scene.addChild(light);
    return { ...lamp, light, share: 0 };
  });
  void ZONES;
  return { grass, doors, lights, tall, glowMaterial, paving, propMaterial };
}
