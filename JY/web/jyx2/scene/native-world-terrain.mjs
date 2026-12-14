import { Attribute3D, Geometry3D, Mesh3D, Texture3D, createCustomShader3D, createStandardMaterial3D } from '@egret/engine/world3d';
import { softenTrails, groundWash } from './dream-landscape.mjs';
import { createWorldPathPixels, worldHaze } from './world-map-data.mjs';
import { chunkSize, createTerrainStream } from './world-terrain-stream.mjs';

const density = 12;
const gutter = 2;
const edge = chunkSize * density + gutter * 2;
const clamp = value => Math.max(0, Math.min(1, value));
const mix = (a, b, t) => a + (b - a) * t;
const linear = Uint8Array.from({ length: 256 }, (_, i) => Math.round(255 *
  (i <= 10 ? i / 3294.6 : ((i / 255 + .055) / 1.055) ** 2.4)));
const encoded = Uint8Array.from({ length: 4097 }, (_, i) => Math.round(255 *
  (i / 4096 <= .0031308 ? i / 4096 * 12.92 : 1.055 * (i / 4096) ** (1 / 2.4) - .055)));
const shoreFragment = worldHaze + groundWash + `
// Four corners in one pass. All frequencies are in world units, so a
// recycled chunk has exactly the same brushwork as its neighbours.
float riverNoise(vec2 p) {
  vec2 cell = floor(p), t = fract(p);
  t = t*t*(3.-2.*t);
  vec4 h = fract((cell.x+vec4(0.,1.,0.,1.))*.1031
               + (cell.y+vec4(0.,0.,1.,1.))*.11369);
  h *= h+33.33;
  h = fract(h*(h+h));
  return mix(mix(h.x,h.y,t.x),mix(h.z,h.w,t.x),t.y);
}

vec3 riverMeadow(vec3 base, vec2 p, float pixel) {
  float turf = smoothstep(.005,.073,base.g-base.r)
             * smoothstep(-.012,.055,base.g-base.b);
  vec2 wind = vec2(dot(p,vec2(.88,-.475)),dot(p,vec2(.475,.88)));
  float wash = riverNoise(wind*vec2(.213,.347));
  float clump = riverNoise(wind*vec2(.92,1.85)+2.7*wash);
  float grain = riverNoise(wind*vec2(3.9,6.7)+clump);
  float light = smoothstep(.31,.77,.52*wash+.34*clump+.14*grain);
  vec3 moss = mix(vec3(.60,.78,.91),vec3(1.17,1.12,.83),light);
  vec3 earth = mix(vec3(.82,.85,.89),vec3(1.11,1.07,.96),light);
  base *= mix(earth,moss,turf) * (.92+.16*grain);
  base += turf*mix(vec3(.001,.009,.016),vec3(.026,.017,.003),light);

  // Scatter tapered, leaning leaf strokes, changing to rounder ochre
  // grit on dry ground. Feather them out before they become subpixel.
  float detail = 1.-smoothstep(.043,.14,pixel);
  if (detail > .001) {
    vec2 field = wind*vec2(3.7,3.1)+vec2(.81*wash+clump,.93*clump-.61*wash);
    vec3 seed = fract(floor(field).xyx*vec3(.1031,.1030,.0973));
    seed += dot(seed,seed.yzx+33.33);
    vec3 jitter = fract((seed.xxy+seed.yzz)*seed.zyx);
    vec2 q = fract(field)-.5+(jitter.xy-.5)*vec2(.68,.46);
    q.x += q.y*(jitter.z-.56)*.55;
    vec2 size = mix(vec2(.119,.103),vec2(.068,.258),turf);
    size *= .64+.54*jitter.y;
    size.x *= clamp(1.+q.y*turf*1.8,.48,1.42);
    float stroke = 1.-smoothstep(.32,1.29+.95*pixel,length(q/size));
    float tip = smoothstep(-.09,.06,-q.y);
    float fleck = detail*stroke*smoothstep(.22,.79,.47*jitter.z+.53*clump);
    base *= 1.-.31*fleck*(1.-tip);
    base += mix(vec3(.091,.059,.032),vec3(.084,.086,.032),turf)*fleck*tip;
  }
  return base;
}

vec4 customFragment(vec4 lit, vec3 world, vec3 normal, vec2 uv) {
  float edge = lit.a;
  float shore = smoothstep(.21, .70, edge);
  vec2 tile = world.xz;
  vec2 footprint = fwidth(tile);
  float pixel = max(footprint.x,footprint.y);
  float contour = min(.12,fwidth(edge));
  // Recover illumination from the existing albedo sample before tinting it.
  // This keeps cast shadows from the hull and banks on the painted water.
  float exposure = lit.g / max(.035,texture(uMap,uv).g);
  if (edge < .73) {
    lit.rgb = riverMeadow(daybreak(lit.rgb,tile),tile,pixel);
    // Ground contact survives even on adapters without the shadow atlas.
    vec2 stepFromHero = tile-uCustom[2].xy;
    float contact = max(0.,1.-dot(stepFromHero,stepFromHero)*2.15);
    lit.rgb *= 1.-.42*contact*contact;
  }
  if (shore < .0001) return vec4(landscape(lit.rgb, world), 1.0);
  float wash = smoothstep(.20, .41, edge) * (1.0 - smoothstep(.53, .73, edge));
  float time = uCustom[0].x;
  vec2 along = vec2(.566,.824);
  vec2 across = vec2(along.y,-along.x);
  vec2 p = vec2(dot(tile,across),dot(tile,along));
  float eddy = riverNoise(p*vec2(.46,.64)+vec2(.023,-.041)*time);
  float veil = riverNoise(p*vec2(.128,.19)+.52*eddy);
  float swell = sin(3.71*p.y+.95*p.x+5.3*eddy-.91*time);
  float ripple = sin(9.4*p.y-1.76*p.x+4.8*eddy+1.12*swell+1.41*time);
  float chop = sin(15.6*p.y+3.98*p.x+2.27*swell+.86*ripple-2.04*time);
  float fine = 1.-smoothstep(.072,.24,pixel);

  // Approximate the reflected sky with a sloped normal and two bands of
  // light. Angle, cloud breaks and wind all affect the warm glint path.
  vec3 view = normalize(uCameraPosition.xyz-world);
  vec2 slope = along*(.083*swell+.057*ripple+.043*fine*chop)
             + across*(.077*(eddy-.5)+.041*ripple);
  vec3 reflected = reflect(-view,normalize(vec3(slope.x,1.,slope.y)));
  float horizon = 1.-smoothstep(.03,.74,reflected.y);
  float amber = smoothstep(.62,.97,dot(reflected.xz,vec2(-.827,-.562)));
  float sun = smoothstep(.28,.85,veil)*(.39+.61*amber);
  vec3 sky = mix(vec3(.224,.409,.464),vec3(.546,.675,.628),horizon);
  sky = mix(sky,vec3(.94,.702,.418),sun*horizon);
  float shallow = 1.-smoothstep(.46,.96,edge);
  vec3 water = mix(vec3(.013,.093,.127),vec3(.061,.236,.233),.82*veil+.18*eddy);
  water = mix(water,vec3(.112,.324,.258),.74*shallow);
  water = mix(water,sky,.089+.37*horizon*horizon+.084*sun);
  float spark = smoothstep(.63,.985,.64*ripple+.36*chop)
              * smoothstep(.18,.87,swell*.62+eddy);
  water += mix(vec3(.27,.39,.36),vec3(.94,.679,.332),sun)*spark*fine;
  water *= mix(vec3(.61,.69,.76),vec3(1.),smoothstep(.85,1.30,exposure));

  // The bed shows through inside the existing mask. Break up the wet
  // fringe along its contour without moving the land/water transition.
  vec3 sand = mix(lit.rgb,vec3(.262,.207,.111),wash*.56);
  float phase = edge*34.+time*1.44+3.84*eddy+.61*ripple;
  float lace = 1.-smoothstep(.08,.47+contour*14.,abs(mod(phase,6.283185)-3.141593));
  float foam = wash*lace*(.29+.71*smoothstep(.09,.66,eddy+.31*chop));
  water = mix(water,sand*vec3(.73,1.07,1.22),wash*.28);
  water += vec3(.356,.416,.332)*foam;
  return vec4(landscape(mix(sand, water, shore), world), 1.0);
}`;

async function loadGrain(name) {
  const response = await fetch(new URL(`world-${name}.webp`, import.meta.url));
  if (!response.ok) throw Error(`Could not load world ${name} texture.`);
  const bitmap = await createImageBitmap(await response.blob());
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(bitmap, 0, 0, size, size);
  bitmap.close();
  const rgba = context.getImageData(0, 0, size, size).data;
  return Float32Array.from({ length: size * size }, (_, i) =>
    (.30 * linear[rgba[i * 4]] + .59 * linear[rgba[i * 4 + 1]] + .11 * linear[rgba[i * 4 + 2]]) / 255);
}

const grainIndex = value => Math.floor(value * 64) & 63;
const bounded = (value, size) => Math.max(0, Math.min(value, size - 1));

// Cache horizontal interpolation and its vertical delta for the twelve
// scanlines crossing a map row. Keep double precision across strip boundaries.
export function terrainColumns() {
  const fx = new Float64Array(edge), phaseX = new Float64Array(edge), phaseY = new Float64Array(edge);
  const col = new Uint16Array(edge), nextCol = new Uint16Array(edge), pathX = new Uint16Array(edge);
  const grassX = new Uint8Array(edge), stoneX = new Uint8Array(edge), roadX = new Uint8Array(edge);
  const bands = new Float64Array(edge * 8);
  let previous, sampledRow;
  return {phaseX, phaseY, pathX, grassX, stoneX, roadX, bands,
    prepare(left, width, pathWidth) {
      if (left === previous) return;
      previous = left;
      sampledRow = undefined;
      for (let i = 0; i < edge; i++) {
        const u = left + (i + .5 - gutter) / density, ix = Math.floor(u);
        phaseX[i] = u * .31;
        phaseY[i] = u * .19;
        fx[i] = u - ix;
        col[i] = bounded(ix, width) * 4;
        nextCol[i] = bounded(ix + 1, width) * 4;
        pathX[i] = bounded(Math.floor((u + .5) * 4), pathWidth) * 4;
        grassX[i] = grainIndex(u * .45);
        stoneX[i] = grainIndex(u * .36);
        roadX[i] = grainIndex(u * .76);
      }
    },
    sample(iy, { width, height, biomes }) {
      if (sampledRow === iy) return;
      sampledRow = iy;
      const row = bounded(iy, height) * width * 4;
      const next = bounded(iy + 1, height) * width * 4;
      for (let i = 0; i < edge; i++) {
        const a = col[i], b = nextCol[i], fraction = fx[i];
        for (let k = 0; k < 4; k++) {
          const lo = mix(biomes[row+a+k], biomes[row+b+k], fraction);
          const hi = mix(biomes[next+a+k], biomes[next+b+k], fraction);
          bands[i*8+k] = lo;
          bands[i*8+k+4] = hi-lo;
        }
      }
    },
  };
}

export function paintTerrain(data, path, grain, columns, bytes, left, top, start, end) {
  const [grass, stone, road] = grain;
  const { bands, pathX, grassX, stoneX, roadX, phaseX, phaseY } = columns;
  const routes = path.data;
  columns.prepare(left, data.width, path.width);
  for (let py = start, pixel = start * edge * 4; py < end; py++) {
    const y = top + (py + .5 - gutter) / density;
    const iy = Math.floor(y), fy = y - iy;
    columns.sample(iy, data);
    const pathY = bounded(Math.floor((y + .5) * 4), path.height) * path.width * 4;
    const grassY = grainIndex(y * .45) * 64, stoneY = grainIndex(y * .36) * 64, roadY = grainIndex(y * .76) * 64;
    const phaseA = y * .21, phaseB = y * .29;
    for (let px = 0, i = 0; px < edge; px++, i += 8, pixel += 4) {
      const grit = bands[i+1] + bands[i+5] * fy;
      const soil = (bands[i+2] + bands[i+6] * fy) / 255;
      const snow = bands[i+3] + bands[i+7] * fy;
      const cloud = Math.sin(phaseX[px] + phaseA) * Math.sin(phaseB - phaseY[px]);
      const g = grass[grassY + grassX[px]];
      const lush = clamp(g * 1.45 + cloud * .28), dirt = clamp(g * 1.18 + cloud * .18);
      let r = mix(mix(.075, .229, lush), mix(.100, .265, dirt), soil);
      let green = mix(mix(.136, .314, lush), mix(.044, .144, dirt), soil);
      let b = mix(mix(.047, .120, lush), mix(.013, .043, dirt), soil);
      // Only fetch the extra texture and shade its layer where it contributes.
      if (grit || snow) {
        const rock = stone[stoneY + stoneX[px]];
        if (grit) {
          const weight = grit / 255;
          r = mix(r, mix(.360, .543, rock), weight);
          green = mix(green, mix(.280, .436, rock), weight);
          b = mix(b, mix(.136, .229, rock), weight);
        }
        if (snow) {
          const weight = snow / 255;
          r = mix(r, mix(.435, .726, rock), weight);
          green = mix(green, mix(.488, .768, rock), weight);
          b = mix(b, mix(.467, .708, rock), weight);
        }
      }
      const route = routes[pathY + pathX[px]];
      if (route) {
        const trail = .40 + road[roadY + roadX[px]] * .56;
        const weight = route / 255 * .88;
        r = mix(r, mix(.240, .495, trail), weight);
        green = mix(green, mix(.156, .359, trail), weight);
        b = mix(b, mix(.082, .179, trail), weight);
      }
      // Each palette channel and blend weight is bounded to [0,1].
      bytes[pixel] = encoded[Math.round(r * 4096)];
      bytes[pixel + 1] = encoded[Math.round(green * 4096)];
      bytes[pixel + 2] = encoded[Math.round(b * 4096)];
      bytes[pixel + 3] = Math.round(bands[i] + bands[i+4] * fy);
    }
  }
}

// All 24 × 24 chunks share immutable UVs by attribute identity. Positions
// and normals remain private so recycling a chunk cannot affect a neighbour.
const stride = chunkSize + 1;
const vertices = stride * stride;
const uv = new Attribute3D(new Float32Array(vertices * 2), 2);
const indices = new Uint16Array(chunkSize * chunkSize * 6);
for (let y = 0; y <= chunkSize; y++) for (let x = 0; x <= chunkSize; x++) {
  const a = y * stride + x;
  uv.data[a * 2] = (x * density + gutter) / edge;
  uv.data[a * 2 + 1] = (y * density + gutter) / edge;
  if (x !== chunkSize && y !== chunkSize) {
    indices.set([a, a + stride + 1, a + 1, a, a + stride, a + stride + 1], (y * chunkSize + x) * 6);
  }
}

export async function createNativeWorldTerrain(data) {
  const grain = await Promise.all(['grass', 'rock', 'road'].map(loadGrain));
  const path = createWorldPathPixels(data);
  softenTrails(path,data.routes);
  const shader = createCustomShader3D({ key: 'kys-world-shore', glsl: shoreFragment });
  const { heightAt } = data;

  const columns = terrainColumns();
  const paint = (...args) => paintTerrain(data, path, grain, columns, ...args);
  const stream = createTerrainStream(edge, paint, 16);

  function chunk(left, top) {
    let bytes = stream.pixels(left, top);
    // Initial draw, teleport or a late prefetch must render completely on
    // this frame. No blank tiles, reduced resolution or wait for queued work.
    if (!bytes) {
      bytes = new Uint8Array(edge * edge * 4);
      paint(bytes, left, top, 0, edge);
    }
    const texture = new Texture3D({ width: edge, height: edge, data: bytes }, {
      colorSpace: 'srgb', wrapS: 'clamp', wrapT: 'clamp', mipmaps: true, anisotropy: 4,
    });
    const positions = new Float32Array(vertices * 3), normals = new Float32Array(vertices * 3);
    let v = 0;
    for (let y = top; y <= top + chunkSize; y++) for (let x = left; x <= left + chunkSize; x++) {
      const sx = heightAt(x - 1, y) - heightAt(x + 1, y), sy = heightAt(x, y - 1) - heightAt(x, y + 1);
      const norm = Math.hypot(sx, 2, sy);
      positions[v] = x;
      positions[v + 1] = heightAt(x, y);
      positions[v + 2] = y;
      normals[v] = sx / norm;
      normals[v + 1] = 2 / norm;
      normals[v + 2] = sy / norm;
      v += 3;
    }
    const geometry = new Geometry3D()
      .setAttribute('position', new Attribute3D(positions, 3))
      .setAttribute('normal', new Attribute3D(normals, 3))
      .setAttribute('uv', uv)
      .setIndex(indices);
    const material = createStandardMaterial3D({ map: texture, metallic: 0, roughness: 1 });
    material.shader = shader;
    material.touch();
    const mesh = new Mesh3D(geometry, material);
    mesh.castShadow = false;
    return { mesh, dispose() {
      stream.retire(left, top, bytes);
      geometry.dispose();
      material.dispose();
      texture.dispose();
    } };
  }
  return { chunk, prefetch: stream.update, pump: stream.pump, dispose: stream.dispose,
    tick(time, haze) {
      shader.uniforms[0] = time;
      shader.uniforms.set(haze, 8);
    } };
}
