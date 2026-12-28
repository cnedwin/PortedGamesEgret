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

// Look through the rippled surface along the reflected camera ray.
// The low cabin, curved cedar hull and one oblique sail use the ship's
// actual orientation, without a second render of all 16 terrain chunks.
vec3 vesselReflection(vec3 water, vec2 tile, vec3 view, vec2 slope, float flicker) {
  vec2 offset = tile-uCustom[2].xy;
  if (uCustom[0].w < .5 || dot(offset,offset)>64.) return water;
  vec2 keel = uCustom[0].yz;
  vec2 side = vec2(keel.y,-keel.x);
  vec2 flow = view.xz/max(.19,view.y);
  vec2 wake = offset + slope*(.76+flicker*.23);
  float beam = dot(wake,side);
  float lengthwise = dot(wake,keel);
  float footprint = length(vec2(beam/.82,lengthwise/1.97));
  float contact = 1.-smoothstep(.58,1.24,footprint);
  vec2 deck = wake-flow*.34;
  float hull = 1.-smoothstep(.79,1.27,length(vec2(dot(deck,side)/.87,dot(deck,keel)/1.84)));
  vec2 roof = wake-flow*.86;
  float cabin = 1.-smoothstep(.42,.74,max(abs(dot(roof,side)),abs(dot(roof,keel))));
  // A shallow angle gradually dissolves the cloth into the sky.
  float angle = dot(flow,side);
  float height = beam*angle/(angle*angle+.014);
  float reach = dot(wake-flow*height,keel);
  float sail = smoothstep(.98,1.39,height)*(1.-smoothstep(2.48,2.89,height));
  sail *= smoothstep(.18,.56,abs(angle))*(1.-smoothstep(.54,.85,abs(reach-1.26)));
  float post = (1.-smoothstep(.03,.129,abs(reach-.67)))*smoothstep(.3,.7,height)*(1.-smoothstep(2.72,3.,height));
  water = mix(water, vec3(.025,.065,.071),.42*max(sail,post));
  water = mix(water, vec3(.054,.079,.068),.48*cabin);
  water = mix(water, vec3(.114,.074,.045),.51*hull);
  return water * (1.-.57*contact);
}

// River pebbles share world coordinates across the gutters. Stagger the
// bands, then soften their edges well before subpixel details can sparkle.
vec3 gravel(vec3 sand, vec2 p, float pixel) {
  vec2 bed = p*vec2(4.29,5.61);
  bed.x += .5*mod(floor(bed.y),2.);
  float tone = riverNoise(floor(bed)*2.13);
  vec2 uv = fract(bed)-.5;
  uv += vec2(tone-.5,fract(tone*3.52)-.5)*.27;
  float size = .12+.19*tone;
  float stone = (1.-smoothstep(size*.56,size+pixel*1.1,length(uv)))*(1.-smoothstep(.035,.12,pixel));
  vec3 flint = mix(vec3(.081,.073,.052),vec3(.337,.304,.213),tone)*(.8-uv.y);
  return mix(sand,flint,stone);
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
  float wind = riverNoise(p*vec2(1.43,2.32)+vec2(.113,-.224)*time);
  float swell = sin(3.71*p.y+.95*p.x+5.3*eddy-.91*time+.99*wind);
  float ripple = sin(9.4*p.y-1.76*p.x+4.8*eddy+1.12*swell+1.41*time+3.67*wind);
  float chop = sin(15.6*p.y+3.98*p.x+2.27*swell+.86*ripple-2.04*time-3.12*wind);
  float fine = 1.-smoothstep(.072,.24,pixel);

  // Approximate the reflected sky with a sloped normal and two bands of
  // light. Angle, cloud breaks and wind all affect the warm glint path.
  vec3 view = normalize(uCameraPosition.xyz-world);
  vec2 slope = along*(.083*swell+.057*ripple+.043*fine*chop)
             + across*(.077*(eddy-.5)+.041*ripple);
  vec3 reflected = reflect(-view,normalize(vec3(slope.x,1.,slope.y)));
  float horizon = 1.-smoothstep(.03,.74,reflected.y);
  float amber = smoothstep(.843,.998,dot(normalize(reflected.xz),vec2(-.745,-.667)));
  float sun = smoothstep(.28,.85,veil)*(.16+.84*amber);
  vec3 sky = mix(vec3(.188,.368,.422),vec3(.528,.677,.637),horizon);
  vec2 reflection = normalize(reflected.xz);
  float ridge = .083+.059*sin(reflection.x*31.)+.041*sin(reflection.y*87.);
  sky = mix(vec3(.133,.255,.286),sky,smoothstep(ridge-.095,ridge+.13,reflected.y));
  sky = mix(sky,vec3(1.,.703,.362),sun*horizon);
  float shallow = 1.-smoothstep(.48,.995,edge);
  vec3 water = mix(vec3(.006,.057,.089),vec3(.037,.189,.182),.78*veil+.22*eddy);
  water = mix(water,vec3(.096,.323,.261),.81*shallow);
  water = mix(water,sky,.057+.43*horizon*horizon+.085*sun);
  float glint = smoothstep(.67,.982,.59*ripple+.41*chop)
              * smoothstep(.44,.96,.68*wind+.36*eddy+.15*swell);
  float path = smoothstep(.81,.99,dot(reflected,normalize(vec3(-.754,.314,-.641))));
  water += mix(vec3(.105,.23,.232),vec3(1.02,.81,.45),path)*glint*fine;
  water += vec3(.091,.072,.031)*path*(.1+max(0.,swell))*(.44+.56*wind);
  water = vesselReflection(water,tile,view,slope,chop);
  water *= mix(vec3(.61,.69,.76),vec3(1.),smoothstep(.85,1.30,exposure));

  // The bed shows through inside the existing mask. Break up the wet
  // fringe along its contour without moving the land/water transition.
  vec3 sand = mix(lit.rgb,vec3(.262,.207,.111),wash*.58);
  if (shallow > .001) {
    float wet = smoothstep(.21,.395,edge);
    sand = mix(sand,gravel(sand,tile+slope*wet*.11,pixel),wet);
    sand *= mix(vec3(1.),vec3(.62,.73,.76),wet);
    float caustic = 1.-smoothstep(.01,.18+.98*pixel,abs(ripple*.44+swell+.56*chop));
    sand += vec3(.134,.172,.135)*wet*caustic*fine;
  }
  float phase = edge*34.+time*1.44+3.84*eddy+.61*ripple;
  float lace = 1.-smoothstep(.08,.47+contour*14.,abs(mod(phase,6.283185)-3.141593));
  float foam = wash*lace*(.14+.86*smoothstep(.24,.75,wind+.24*chop));
  water = mix(water,sand*vec3(.73,1.07,1.22),shallow*.57);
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
    tick(time, haze, bearing) {
      shader.uniforms[0] = time;
      shader.uniforms[1] = bearing === undefined ? 0 : Math.sin(bearing);
      shader.uniforms[2] = bearing === undefined ? 0 : Math.cos(bearing);
      shader.uniforms[3] = Number(bearing !== undefined);
      shader.uniforms.set(haze, 8);
    } };
}
