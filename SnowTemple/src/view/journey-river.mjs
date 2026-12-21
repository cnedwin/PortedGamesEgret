// The third chapter is a flooded landing. The old route is a shallow ford, bordered
// by deeper water and reeds. All solid cargo, piles and rails use the arena footprints.
import { createCustomShader3D, createGeometry3D } from '@egret/engine/world3d';
import { ROUNDS, WALLS, BARS, edge } from '../rules/arena.mjs';
import { createBuilder, rgb, shade } from './build.mjs';

const oak = rgb(0x865138), hemp = rgb(0xc39b6d), black = rgb(0x302934),
  teak = rgb(0xc58f5f), lacquer = rgb(0xb0352a), ash = rgb(0xb29579);

// Three staggered slopes, silvered mist along the foot and the silhouettes of
// an old watchtower and its village. The setting moon sits behind the ridge.
function farBank(kit) {
  const bank = createBuilder(), rand = kit.rand;
  const moon = [-24, 3.2, -42];
  bank.ball(...moon, 2.67, 2.67, 2.67, { tint: [1.52, 1.91, 2.17], sides: 24, rings: 12 });
  for (let layer = 0; layer < 3; layer++) {
    const z = -37 + layer * 9;
    const top = [[0.038,0.089,0.171],[0.014,0.044,0.084],[0.006,0.024,0.046]][layer];
    const mist = [0.063 - layer*0.02, 0.116 - layer*0.03, 0.198 - layer*0.052];
    const crest = x => {
      const d = x - (moon[0] + 0.45 * (z - moon[2]));
      const mass = Math.min(1, Math.abs(d) / 14);
      const h = (3.2 + 1.3*Math.sin(x*0.49 + z) + 1.41*Math.sin(x*0.21 + z*0.57)) * mass;
      return [x, 0.65 + (h + 0.53*rand()) * (1.47 - layer*0.49), z];
    };
    let prev = crest(-70);
    for (let x = -69; x <= 50; x++) {
      const p = crest(x);
      bank.sheet([x-1,-0.5,z],[x,-0.5,z],p,prev,{ tint: mist, tintB: top });
      prev = p;
    }
  }
  const dark = [0.009,0.019,0.036], light = [1.12,0.44,0.14];
  function roof(x, y, z, span) {
    bank.box(x,y-0.46,z,span,0.93,span*0.75,{ tint: dark });
    for (let i = -1; i <= 1; i++) {
      bank.box(x+i*span*0.28,y-0.48,z+span*0.38,0.15,0.27,0.04,{ tint: light });
    }
    for (const side of [-1,1]) {
      const a = [x, y+0.72,z], b = [x+span*0.58*side,y,z], c = [x+span*0.86*side,y+0.17,z];
      bank.sheet(a, b, [b[0],y-0.085,z], [x,y-0.085,z], { tint: dark });
      bank.limb(a,b,0.17,0.16,{ tint: dark, sides: 4, flat: 2 });
      bank.limb(b,c,0.17,0.044,{ tint: dark, sides: 4 });
    }
  }
  for (const x of [-30,-27,-22,-5,0,3,6,12]) roof(x, 1.04, -17 - rand(), 1.81 + rand());
  for (let i = 0; i < 4; i++) roof(-5, 1.5+i*1.06, -17, 2.77-i*0.41);
  bank.limb([-5,4.45,-17],[-5,6.35,-17],0.135,0.009,{ tint: dark });
  kit.mesh('moonlit-bank', bank, kit.unlit({ vertexColors: true, fog: false }), kit.root, false);
  const veil = createBuilder(), levels = [2.6, 3.4, 6.1, 11.6];
  const rim = (i, r) => [moon[0]+r*Math.cos(i*Math.PI/16), moon[1]+r*Math.sin(i*Math.PI/16), moon[2]-0.3];
  const glow = [0.25,0.104,0.029,0].map(v => [v*0.51,v*0.81,v]);
  for (let k = 1; k < levels.length; k++) for (let i = 0; i < 32; i++) {
    const a = levels[k-1], b = levels[k];
    veil.sheet(rim(i,a), rim(i+1,a), rim(i+1,b), rim(i,b), { tint: glow[k-1], tintB: glow[k] });
  }
  kit.mesh('moon-haze', veil, kit.unlit({ vertexColors: true, blending: 'additive', fog: false }), kit.root, false);
}

// Two moving trains of capillary waves across a broader swell. Moonlight falls
// in a broken path down the channel. The lamps lengthen that path as they catch.
const WATER = `
float waveHash(vec2 p) {
    vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}
float waveNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(waveHash(i), waveHash(i + vec2(1,0)), f.x),
        mix(waveHash(i + vec2(0,1)), waveHash(i + 1.0), f.x), f.y);
}
float waveHeight(vec2 p) {
    float t = uCustom[0].x;
    vec2 h = p * vec2(0.74, 3.7);
    float swell = waveNoise(h * 0.33 + vec2(-t * 0.23, t * 0.64));
    float crest = waveNoise(h + vec2(0.37*t, swell * 1.7 - 0.59*t));
    return swell * 0.62 + crest * 0.38;
}
float beaconRay(vec2 dp) {
    return 1.0 / (1.0 + 2.9*dp.x*dp.x + 0.13*dp.y*dp.y);
}
vec4 customFragment(vec4 color, vec3 worldPosition, vec3 normal, vec2 uv) {
    vec2 p = worldPosition.xz;
    float h = waveHeight(p);
    float rip = waveNoise(p * vec2(3.8, 18.0) + vec2(h * 2.0, uCustom[0].x * 2.1));
    float crest = smoothstep(0.68, 0.96, mix(h, rip, 0.55));
    float offset = p.x - 0.31*p.y + 3.1 + (h-0.5)*2.9;
    float moon = 1.0 / (1.0 + 0.32 * offset * offset);
    vec2 d = p + vec2((rip-0.5)*1.4, -1.4);
    float fires = beaconRay(d - uCustom[2].xy)*uCustom[1].x + beaconRay(d - uCustom[2].zw)*uCustom[1].y;
    float distanceToFoot = length(p - uCustom[0].yz);
    float ring = sin(distanceToFoot*21.0 - uCustom[0].x*9.0 + h*1.7);
    float wake = smoothstep(0.72, 1.0, ring) * (1.0 - smoothstep(0.15, 1.68, distanceToFoot)) * uCustom[0].w;
    vec3 base = mix(vec3(0.016,0.052,0.095), vec3(0.067,0.238,0.334), h);
    base *= 0.8 + rip * 0.37;
    vec3 blue = vec3(0.51,0.82,1.0) * (moon * (0.054 + crest*2.05) + wake*0.34 + crest*0.074);
    vec3 gold = vec3(1.0,0.39,0.08) * fires * (0.36 + 3.8*crest);
    return vec4(base * color.b + blue + gold + 0.12 * color.rgb,1.0);
}`;
const NORMAL = `
vec3 customNormal(vec3 normal, vec3 worldPosition, vec2 uv) {
    vec2 p = worldPosition.xz;
    float h = waveHeight(p);
    float hx = waveHeight(p + vec2(0.094,0.0));
    float hz = waveHeight(p + vec2(0.0,0.052));
    return normal + vec3((h-hx)*1.1, 0.0, (h-hz)*0.78);
}`;

function water(kit) {
  const mat = kit.standard({ roughness: 0.31, metallic: 0.06, emissive: [0.002, 0.016, 0.022] });
  // Across the playable bank the blue channel stores depth. All points remain on
  // the level of the actors' feet, including over the former courtyard walls.
  const nx = 42, nz = 62;
  const positions = new Float32Array(nx * nz * 3), normals = new Float32Array(positions.length);
  const colors = new Float32Array(positions.length), indices = new Uint16Array((nx - 1) * (nz - 1) * 6);
  let i = 0;
  for (let row = 0; row < nz; row++) for (let col = 0; col < nx; col++) {
    const x = col === 0 ? -95 : col === nx-1 ? 95 : col - 21;
    const z = row === 0 ? -90 : row === nz-1 ? 95 : row - 17;
    const k = row*nx + col;
    positions.set([x,-0.016,z], k*3);
    normals[k*3+1] = 1;
    colors.set([0.25,0.57,1 - 0.84 * Math.max(0, Math.min(1, edge(x, z)/2.4 + 0.25))], k*3);
    if (row && col) {
      indices.set([k-nx-1,k-1,k,k-nx-1,k,k-nx], i);
      i += 6;
    }
  }
  const low = kit.detail === 'low';
  mat.shader = createCustomShader3D({ key: low ? 'journey-water-low' : 'journey-water', glsl: WATER, glslNormal: low ? undefined : NORMAL });
  const plane = kit.own(createGeometry3D({ positions, normals, colors, indices }));
  kit.mesh('flooded-ford', plane, mat, kit.root, false);
  return mat.shader.uniforms;
}

const REED_WIND = `
vec3 customVertex(vec3 worldPosition, vec3 localPosition, vec3 normal, vec2 uv, vec4 color) {
    float t = uCustom[0].x;
    float gust = sin(t * 1.9 - worldPosition.x * 0.52 + worldPosition.z * 0.26);
    float wind = 0.10 * gust + 0.038 * sin(t * 3.7 + worldPosition.x * 1.5);
    float h = max(0.0, worldPosition.y);
    return worldPosition + vec3(wind, -abs(wind) * 0.11, 0.046 * gust) * h * h;
}`;

function reeds(kit) {
  const { rand } = kit, b = createBuilder(), material = kit.standard({ side: 'double', emissive: [0.018, 0.028, 0.028] });
  const straw = rgb(0xd4caaa), leaf = rgb(0x64826d), head = rgb(0xfff2cf);
  // Tufts line the depth break. Keep openings clear for the moored boats.
  for (let i = 0; i < (kit.detail === 'low' ? 1500 : 3200); i++) {
    const x = (rand() - 0.5) * 39, z = rand() * 53 - 13, d = edge(x, z);
    if (d < 0.06 || d > 2.85 || (Math.abs(x) > 13 && Math.abs(z - 6) < 4.5)) continue;
    const scale = 0.36 + Math.min(1.0, d * 0.74) * (0.54 + rand() * 0.52);
    for (let k = 0; k < 7; k++) {
      const x0 = x + rand() * 0.56, z0 = z + rand() * 0.37;
      const h = (k ? 0.26 + rand() * 0.52 : 1.09) * scale;
      const end = x0 + (k ? rand() - 0.4 : 0.17) * scale;
      const w = k ? 0.041 : 0.019;
      b.sheet([x0 - w, -0.08, z0], [x0 + w, -0.08, z0], [end + 0.007, h, z0 - 0.09], [end - 0.007, h, z0 - 0.09],
        { tint: shade(leaf, 0.34), tintB: k % 2 ? leaf : straw });
      if (!k) {
        // Pale plume and a second, angled vane read even across the ford.
        for (const side of [-1, 1]) {
          const a = [end, h, z0 - 0.09], c = [end + 0.10, h + 0.34 * scale, z0 - 0.095];
          b.sheet(a, [end + 0.10, h + 0.13, z0 - 0.09 + side * 0.033], c,
            [end - 0.025, h + 0.12, z0 - 0.09 - side * 0.033], { tint: straw, tintB: head });
        }
      }
    }
  }
  material.shader = createCustomShader3D({ key: 'journey-reed-plumes', glslVertex: REED_WIND });
  kit.mesh('windward-reeds', b, material, kit.root, false);
  return material.shader.uniforms;
}

function post(b, x, z, height, r) {
  b.limb([x, -0.24, z], [x, height, z], r, r, { tint: oak, tintB: teak, sides: 9 });
  for (let i = 0; i < 3; i++) {
    const y = height - 0.08 - 0.047 * i;
    b.limb([x, y, z], [x, y + 0.042, z], r + 0.025, r + 0.025, { tint: hemp, sides: 9, caps: false });
  }
}

function rope(b, a, c, sag) {
  let start = a;
  for (let i = 1; i <= 5; i++) {
    const t = i / 5, end = a.map((x, j) => x + (c[j] - x) * t - (j === 1 ? sag * t * (1 - t) * 4 : 0));
    b.limb(start, end, 0.036, 0.036, { tint: hemp, sides: 5, caps: false });
    start = end;
  }
}

function boardwalk(kit) {
  const b = createBuilder(), { rand } = kit;
  // Leave water between parallel stringers. Each worn plank has two pegs and a
  // broken grain line, all in one draw. The long south spur follows the road.
  function deck(start, end, width, cross) {
    const point = (across, along) => cross ? [along, 6 + across] : [across, along];
    const ry = cross ? Math.PI / 2 : 0;
    for (let u = start; u < end; u += 0.41) {
      const shift = rand() * 0.13, size = width + rand() * 0.25;
      const [x, z] = point(shift, u);
      const tint = shade(ash, 0.53 + rand() * 0.54);
      const top = 0.011 + rand() * 0.009;
      b.box(x, top - 0.055, z, size, 0.11, 0.382, { tint: oak, top: tint, ry });
      for (const side of [-1, 1]) {
        const [px, pz] = point(side * (width * 0.42), u - 0.06);
        // The inset square nail and the split need only their exposed faces.
        const y = top + 0.003;
        b.sheet([px-0.023,y,pz], [px,y,pz+0.03], [px+0.023,y,pz], [px,y,pz-0.03],
          { tint: black, tintB: shade(black, 2.1) });
        const [gx, gz] = point(side * rand() * 0.28 * size, u + rand() * 0.26 - 0.13);
        const w = rand() * 0.012 + 0.007, span = size * (rand() * 0.12 + 0.075);
        const knot = (dx,dz) => cross ? [gx+dz,y,gz+dx] : [gx+dx,y,gz+dz];
        b.sheet(knot(-span,0),knot(-0.071,w),knot(span,0.006),knot(0.078,-w),
          { tint: shade(tint, 0.51), tintB: shade(tint, 0.91) });
      }
    }
  }
  deck(7.72, 38.6, 3.36, false);
  deck(-10.35, 4.32, 3.18, false);
  deck(-10.1, 10.14, 2.85, true);
  for (const side of [-1, 1]) {
    post(b, side * 14.5, 7.8, 0.72, 0.16);
    rope(b, [side * 1.9, 0.59, -11.5], [side * 2.3, 0.53, -11.39], 0.12);
    rope(b, [side * 14.5, 0.62, 7.8], [side * 15.7, 0.48, 8.5], 0.23);
  }
  for (const wall of [...WALLS, BARS.gate]) {
    let prev;
    for (let i = 0; i <= 3; i++) {
      const x = wall.ax + (wall.bx - wall.ax) * i / 3, z = wall.az + (wall.bz - wall.az) * i / 3;
      const h = 0.66 + 0.25 * rand();
      if (wall !== BARS.gate || (i > 0 && i < 3)) post(b, x, z, h, 0.107);
      const p = [x, h - 0.11, z];
      if (prev) rope(b, prev, p, 0.17);
      prev = p;
    }
  }
  const wood = kit.standard({ roughness: 0.56, side: 'double' });
  wood.shader = createCustomShader3D({ key: 'journey-cedar', glsl: `
    vec4 customFragment(vec4 color, vec3 worldPosition, vec3 normal, vec2 uv) {
        vec2 p = worldPosition.xz;
        vec2 grain = abs(p.y-6.0) < 1.61 ? p.yx : p;
        float phase = grain.y*88.0 + 2.2*sin(grain.x*2.6 + grain.y*2.5);
        float knot = sin(phase + sin(grain.x*6.0) * 0.77);
        float w = 1.0 - smoothstep(0.058,0.19,length(fwidth(grain)));
        return vec4(color.rgb * (0.82 + w * (knot*0.11 + sin(phase*0.47)*0.08)), color.a);
    }` });
  kit.mesh('cedar-piers', b, wood, kit.root, false);
}

function cargo(kit) {
  const b = createBuilder(), lamps = createBuilder();
  for (const { kind, x, z, r } of ROUNDS) {
    if (z < BARS.gate.az) continue;
    if (r < 1) {
      post(b, x, z, 0.78, r * 0.64);
      b.limb([x, 0.77, z], [x, 0.98, z], r * 0.46, r * 0.42, { tint: black });
      lamps.limb([x, 0.95, z], [x, 1.25, z], 0.133, 0.121, { tint: [1, 0.51, 0.12], tintB: [1,0.21,0.03], sides: 8 });
      b.limb([x, 0.911, z], [x, 0.97, z], 0.176, 0.192, { tint: teak, sides: 8 });
      b.limb([x, 1.24, z], [x, 1.27, z], 0.235, 0.236, { tint: hemp, sides: 8 });
      b.limb([x, 1.27, z], [x, 1.37, z], 0.246, 0.096, { tint: black, sides: 8 });
      b.limb([x, 1.37, z], [x, 1.49, z], 0.074, 0.002, { tint: teak, sides: 6 });
      for (const dx of [-0.109, 0.109]) for (const dz of [-0.109, 0.109]) {
        b.limb([x+dx,0.958,z+dz], [x+dx,1.26,z+dz], 0.021, 0.015, { tint: black, sides: 4, caps: false });
      }
      if (kind === 'brazier' || kind === 'lantern') kit.lamp(x, 1.05, z, 5.8, 6.5, kind === 'brazier');
      continue;
    }
    // A low raft under the entire collision circle with bundles of bamboo floats.
    b.limb([x, -0.15, z], [x, 0.19, z], r, r * 0.98, { tint: black, tintB: oak, sides: 13 });
    const reach = r * 0.83;
    for (let layer = 0; layer < 3; layer++) {
      for (let i = layer - 3; i <= 3 - layer; i++) {
        const dx = i * reach * 0.18, y = 0.28 + layer * 0.196;
        b.limb([x + dx, y, z - reach], [x + dx, y, z + reach], 0.104, 0.112, { tint: layer % 2 ? teak : hemp, sides: 6 });
      }
    }
    for (const dz of [-reach * 0.68, reach * 0.68]) {
      b.box(x, 0.745, z + dz, reach * 0.67, 0.068, 0.12, { tint: ropeTint(kind) });
      for (const side of [-1, 1]) b.limb([x + side * reach * 0.32, 0.75, z + dz],
        [x + side * reach * 0.83, 0.19, z + dz], 0.065, 0.065, { tint: ropeTint(kind), sides: 6 });
    }
    if (kind === 'stack' && x > 0) {
      b.limb([x, 0.61, z], [x, 0.91, z], 0.3, 0.52, { tint: black });
      lamps.limb([x, 0.91, z], [x, 0.95, z], 0.48, 0.36, { tint: [1.8, 0.22, 0.03] });
      kit.lamp(x, 1.34, z, 8, 7.1, true);
    }
  }
  kit.mesh('mooring-cargo', b, kit.standard({ side: 'double' }));
  kit.mesh('bank-lamps', lamps, kit.unlit({ vertexColors: true, color: [2.1, 2.1, 2.1] }), kit.root, false);
}

function ropeTint(kind) {
  return kind === 'stack' ? lacquer : black;
}

function ferry(fine) {
  const b = createBuilder();
  // Swept gunwales, upturned ends and a boarded bottom.
  function hull(t, side, top) {
    const bend = t * t;
    return [side * (1.04 - bend * 0.86) * (top ? 1 : 0.72), (top ? 0.54 : -0.29) + bend * bend * (0.62 + t*0.12), t * 3.9];
  }
  for (let i = -7; i < 7; i++) {
    const a = i / 7, c = (i + 1) / 7;
    for (const side of [-1, 1]) {
      const p = hull(a, side, true), q = hull(c, side, true);
      // Overlapping strakes flare outward under the gunwale, then narrow
      // just below it. Exposed end grain and tarred seams follow the bow.
      const plank = (t, h, lip) => {
        const [x,y,z] = hull(t, side, true);
        return [x * (1.0 - 0.28*h*h) + side*lip, y - h*0.83, z];
      };
      const strips = fine ? 5 : 3;
      for (let k = 0; k < strips; k++) {
        const h = k/strips, j = (k+1)/strips;
        b.sheet(plank(a,h,0),plank(c,h,0),plank(c,j,0.017),plank(a,j,0.017),
          { tint: shade(oak, 0.52 - 0.29*h), tintB: shade(teak, (0.53 - h*0.27) * (1+0.07*Math.sin(i+k))) });
        b.sheet(plank(a,j,0),plank(c,j,0),plank(c,j,0.017),plank(a,j,0.017), { tint: black });
      }
      b.limb(p, q, 0.056, 0.056, { tint: lacquer, tintB: shade(lacquer,0.83), sides: 6, caps: false });
      if (fine && i%2 === 0) {
        const pin = plank(a,0.14,0.019);
        b.ball(...pin,0.024,0.027,0.027,{ tint: hemp, sides: 5, rings: 3 });
      }
    }
    // Each floorboard follows both gunwales, including their taper at the bow.
    const inset = (t, side) => {
      const p = hull(t, side, true);
      return [p[0] * 0.85, p[1] - 0.28, p[2]];
    };
    b.sheet(inset(a,-1), inset(a,1), inset(c,1), inset(c,-1), { tint: shade(teak, 0.82 + (i%2)*0.12) });
    for (const side of [-1,1]) {
      const stripe = t => {
        const p = hull(t, side, true);
        return [p[0]*1.014, p[1]-0.169, p[2]];
      };
      b.limb(stripe(a), stripe(c), 0.019, 0.019, { tint: hemp, caps: false, sides: 5 });
    }
  }
  // Woven bamboo canopy, with transverse battens and a red edge.
  function canopy(i, z) {
    const a = i * Math.PI / 10;
    const crown = Math.sin(a), flare = 0.946 - 0.056 * Math.sin((z+2.06)*1.15);
    return [Math.cos(a) * flare, 0.56 + crown * (1.24 - 0.036*Math.cos(z*3)), z];
  }
  const rushes = fine ? 6 : 3;
  for (let i = 0; i < 10; i++) {
    for (let j = 0; j < rushes; j++) {
      const k = i + j / rushes, next = k + 1 / rushes;
      const dye = (i === 0 || i === 9) ? oak : hemp;
      const tint = shade(dye, (0.65 + 0.3*Math.sin(k*4.7)) * (1 - 0.42*Math.abs(k-5)/5));
      for (let span = 0; span < 5; span++) {
        const z = -2.06 + 2.72*span/5, end = z + 2.72/5;
        b.sheet(canopy(k,z), canopy(next,z), canopy(next,end), canopy(k,end),
          { tint, tintB: shade(tint, (j+span)%2 ? 1.19 : 0.79) });
      }
    }
    for (let k = 0; k < 6; k++) {
      const z = -2.06 + 2.72 * k / 5;
      const a = canopy(i,z), c = canopy(i+1,z), band = k === 5 || !k ? lacquer : black;
      b.limb(a, c, 0.041, 0.041, { tint: band, sides: 5, caps: false });
      if (fine && i%2 === 0) {
        const start = a.map((n,index) => n + 0.21*(c[index]-n));
        b.limb(a, start, 0.048, 0.048, { tint: hemp, sides: 5, caps: false });
      }
    }
  }
  for (const side of [-1,1]) {
    // The rail, its ties and the bundled bamboo blinds sit on the cabin frame.
    for (let k = 0; k < 3; k++) {
      const y = 0.61 + k*0.049;
      b.limb([side*0.96,y,-2.16],[side*0.96,y,0.75],0.031,0.029,{tint:k===1?oak:teak,sides:5});
    }
    for (const z of [-1.82,-0.98,0.32]) {
      b.limb([side*0.984,0.548,z],[side*0.984,0.733,z],0.028,0.024,{tint:hemp,sides:5});
    }
    b.limb([side*0.92,0.49,0.64],[side*0.91,1.03,0.64],0.046,0.041,{tint:oak,sides:5});
    rope(b,[side*0.91,0.91,0.64],[side*0.76,0.653,2.16],0.146);
    b.limb([side*0.76,0.47,2.16],[side*0.76,0.71,2.16],0.047,0.043,{tint:oak,sides:5});
  }
  b.limb([0, 0.52, 2], [0, 2.07, 2], 0.066, 0.043, { tint: oak });
  b.limb([-0.28, 1.91, 2], [0.56, 1.91, 2], 0.049, 0.042, { tint: black });
  b.ball(0.36, 1.62, 2, 0.169, 0.24, 0.169, { tint: [1.58,0.23,0.041], sides: 12, rings: 5 });
  for (const y of [1.475,1.766]) b.limb([0.36,y,2], [0.36,y+0.019,2], 0.143,0.143,{ tint: hemp, sides: 10, caps: false });
  for (const y of [1.37,1.81]) b.limb([0.36,y,2], [0.36,y+0.051,2], 0.099, 0.094, { tint: black });
  b.limb([0.36,1.38,2], [0.36,1.14,2], 0.019, 0.043, { tint: lacquer });
  for (const side of [-1,1]) {
    const t = side;
    b.sheet(hull(t,-1,true), hull(t,1,true), hull(t,1,false), hull(t,-1,false), { tint: oak });
    b.limb(hull(t,-1,true), hull(t,1,true), 0.064, 0.064, { tint: black });
    const mooring = hull(t,side,true);
    b.limb(mooring, [mooring[0],mooring[1]+0.165,mooring[2]+0.10*side], 0.109, 0.051, { tint: lacquer, sides: 6 });
    for (let i = 0; i < 4; i++) {
      const y = 0.246 + 0.081*i;
      b.limb([0.356*side,y,1.26], [0.356*side,y+0.082,1.26], 0.205, 0.201, { tint: i%2 ? hemp : teak, sides: 9, caps:i===3 });
    }
  }
  b.limb([-0.32, 1.02, 1.10], [1.66, 0.19, 2.78], 0.041, 0.048, { tint: teak });
  b.limb([1.66, 0.19, 2.78], [2.15, -0.04, 3.2], 0.092, 0.15, { tint: oak, flat: 0.33 });
  return b;
}

export function buildLanding(kit) {
  farBank(kit);
  const waves = water(kit), grass = reeds(kit);
  boardwalk(kit);
  cargo(kit);
  const art = ferry(kit.detail !== 'low'), hull = kit.standard({ side: 'double', roughness: 0.63 });
  hull.shader = createCustomShader3D({ key: 'journey-hull', glsl: `
    vec4 customFragment(vec4 color, vec3 worldPosition, vec3 normal, vec2 uv) {
        // Grain follows each board's local coordinates as the hull rolls.
        float knot = sin(uv.x * 8.6 + uv.y * 5.3);
        float warp = sin(uv.y * 36.0 + 1.3*knot);
        float area = max(fwidth(uv.x), fwidth(uv.y));
        float grain = 1.0 + (1.0-smoothstep(0.06,0.23,area)) * (0.16*warp + 0.063*knot);
        float wet = smoothstep(0.05,0.36,worldPosition.y);
        return vec4(color.rgb * grain * mix(0.46,1.0,wet),color.a);
    }` });
  const moorings = [[0, -12.05, Math.PI / 2], [-15.9, 6, -0.08], [15.9, 6, 0.08]];
  let shared;
  const boats = moorings.map(([x, z, yaw], i) => {
    const node = kit.mesh('ferry-' + i, shared ?? art, hull);
    shared = node.geometry;
    node.setPosition(x, 0, z).setRotation(0, yaw, 0);
    return node;
  });
  kit.lamp(2, 1.61, -12.41, 7.5, 8);
  return {
    update(game, time, dt) {
      grass[0] = waves[0] = time;
      waves[1] = game.hero.x;
      waves[2] = game.hero.z;
      waves[3] += ((game.hero.moving ? 1 : 0.15) - waves[3]) * Math.min(1, dt * 4);
      for (let i = 0; i < 2; i++) {
        const marker = game.journey.markers[i];
        waves[4+i] = marker.progress;
        waves[8+i*2] = marker.x;
        waves[9+i*2] = marker.z;
      }
      for (let i = 0; i < boats.length; i++) {
        const [x, z, yaw] = moorings[i], phase = time * 1.63 + i * 2.1;
        boats[i].setPosition(x, Math.sin(phase) * 0.067, z);
        boats[i].setRotation(Math.sin(phase * 0.9) * 0.016, yaw, Math.cos(phase) * 0.043);
      }
    }
  };
}
