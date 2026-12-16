// 地形：按镜头远近加载的地块（每块 64 个单位见方，每个单位一个采样点），高度和颜色都由 sim/land.mjs 算出；地面材质在
// 像素上补上草地、泥土、岩石的细纹，再画出六角格的细线、鼠标所指和选中的格子，以及打仗时战场的范围。
// The land: tiles loaded around the view (64 units square, a sample every unit), their heights and colours worked out
// by sim/land.mjs; the ground material adds the fine grain of grass, earth and rock per pixel, then draws the thin lines
// of the hex grid, the hex under the pointer and the chosen one, and the bounds of the battlefield during a battle.
import { createCustomShader3D, createHeightField3D, createStandardMaterial3D, createTerrainStream3D, Texture3D } from '@egret/engine/world3d';
import { MAP } from '../data/map.mjs';
import { HEX_H, HEX_R, HEX_W } from '../sim/hexgrid.mjs';
import { landAt } from '../sim/land.mjs';

import { TILE, COLUMNS, ROCK, sampleTerrainTile } from './terrain-sampling.mjs';
import { createTerrainSampler } from './terrain-sampler.mjs';
export { TILE, groundColour } from './terrain-sampling.mjs';

// One tileable 256 KiB data map for the entire realm. The standard material
// uses R for occlusion (neutral here); G holds earth clumps, B the exposed
// edges of gravel, and A broken straw. Native mip levels filter the grain.
function soilTexture() {
  const size=256, n=size*size, data=new Uint8ClampedArray(n*4);
  const sample=(x,z)=>((z&255)<<8)+(x&255);
  let seed=0x75a21b;
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  // Periodic midpoint displacement. Start with independent 32-texel cells
  // and displace their shared centres down to individual grains.
  const dirt=new Float32Array(n);
  for(let z=0;z<size;z+=32)for(let x=0;x<size;x+=32)dirt[sample(x,z)]=random();
  let amplitude=0.81;
  for(let step=32;step>1;step/=2) {
    const h=step/2;
    for(let z=0;z<size;z+=step)for(let x=0;x<size;x+=step) {
      const a=dirt[sample(x,z)], b=dirt[sample(x+step,z)], c=dirt[sample(x,z+step)];
      dirt[sample(x+h,z)]=(a+b)*0.5+(random()-0.5)*amplitude;
      dirt[sample(x,z+h)]=(a+c)*0.5+(random()-0.5)*amplitude;
      dirt[sample(x+h,z+h)]=(a+b+c+dirt[sample(x+step,z+step)])*0.25+(random()-0.5)*amplitude;
    }
    amplitude*=0.73;
  }
  for(let z=0;z<size;z++)for(let x=0;x<size;x++) {
    const i=sample(x,z), j=i*4;
    const slope=dirt[sample(x+1,z+1)]-dirt[sample(x-1,z-1)];
    data[j]=255;
    data[j+1]=dirt[i]*255;
    data[j+2]=128+slope*300+(random()-0.5)*95;
    data[j+3]=128;
  }
  // Paired dark and sunlit flecks on pebbles and clumps of short stubble.
  for(let i=0;i<1300;i++) {
    const x=random()*size|0,z=random()*size|0,dx=random()*2-1,dz=random()-0.5;
    const length=1+random()*4;
    for(let j=0;j<length;j++) {
      const u=x+Math.round(dx*j),v=z+Math.round(dz*j);
      data[sample(u,v)*4+3]=30;
      data[sample(u,v-1)*4+3]=245;
    }
  }
  return new Texture3D({width:size,height:size,data:new Uint8Array(data.buffer)},
    {colorSpace:'linear',mipmaps:true,wrapS:'repeat',wrapT:'repeat'});
}

// The ground material: grain by pixel, then the grid and its highlights, on top of the lit colour.
const GROUND_GLSL = /* glsl */ `
float gHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
// Distance from a point to the edge of its hex, and that hex's centre.
vec3 hexEdge(vec2 p) {
  const float W = ${HEX_W.toFixed(6)};
  const float RH = ${HEX_H.toFixed(6)};
  float row = floor(p.y / RH);
  vec2 best = vec2(0.0);
  float bestD = 1e9;
  for (int k = 0; k < 2; k++) {
    float r = row + float(k);
    float odd = mod(r, 2.0);
    float c = floor(p.x / W - odd * 0.5 + 0.5);
    vec2 centre = vec2((c + odd * 0.5) * W, r * RH);
    float d = dot(p - centre, p - centre);
    if (d < bestD) { bestD = d; best = centre; }
  }
  vec2 q = abs(p - best);
  float e = max(q.x, q.x * 0.5 + q.y * 0.8660254) - W * 0.5;
  return vec3(-e, best);
}
float changedDomain(vec4 a, vec4 b) {
  return max(step(0.05, distance(a.rgb, b.rgb)), abs(step(0.01, a.a) - step(0.01, b.a)));
}
float domainFrontier(vec2 atlas, vec2 px) {
  ivec2 last = textureSize(uEmissiveMap, 0) - 1;
  vec2 grid = atlas * vec2(last + 1);
  ivec2 cell = ivec2(grid);
  vec2 around = fract(grid);
  ivec2 direction = ivec2(step(vec2(0.5), around) * 2.0 - 1.0);
  vec2 edge = min(around, 1.0 - around);
  vec2 width = clamp(px * 0.71, vec2(0.036), vec2(0.23));
  vec2 falloff = 1.0 - smoothstep(width * 0.35, width * 1.65, edge);
  if (max(falloff.x, falloff.y) <= 0.0) return 0.0;
  vec4 current = texelFetch(uEmissiveMap, cell, 0);
  float line = 0.0;
  if (falloff.x > 0.0) {
    vec4 across = texelFetch(uEmissiveMap, clamp(cell + ivec2(direction.x, 0), ivec2(0), last), 0);
    line = falloff.x * changedDomain(current, across);
  }
  if (falloff.y > 0.0) {
    vec4 across = texelFetch(uEmissiveMap, clamp(cell + ivec2(0, direction.y), ivec2(0), last), 0);
    line = max(line, falloff.y * changedDomain(current, across));
  }
  return line;
}
vec4 customFragment(vec4 color, vec3 worldPosition, vec3 normal, vec2 uv) {
  vec2 p = worldPosition.xz;
  float pixel = max(length(dFdx(p)), length(dFdy(p)));
  // Three octaves from the same seamless sheet. Rotate each layer so
  // scuffs and loose gravel never line up with the planting or the hexes.
  vec2 district = mat2(0.8,0.6,-0.6,0.8)*p;
  vec3 land = texture(uOcclusionMap,district/157.0).gba;
  vec3 loam = texture(uOcclusionMap,mat2(0.96,-0.28,0.28,0.96)*p/24.7).gba;
  vec3 earth = texture(uOcclusionMap,p/4.9).gba;
  float humus = loam.x;
  float level = smoothstep(0.75,0.95,normal.y);
  float tuft = smoothstep(0.34,0.68,land.x*0.56+humus*0.3+earth.x*0.14);
  float clods = smoothstep(0.23,0.72,earth.x*0.56+humus*0.44);
  vec3 c = color.rgb * mix(vec3(0.93,0.80,0.79),vec3(0.68,0.91,0.75),tuft*level);
  c *= 0.75 + 0.26*land.x + 0.16*(humus-0.5);
  // Small groups of worked strips in open lowlands. Staggered lengths,
  // a broken ditch and weathered headlands merge back into rough pasture.
  vec2 plot = mat2(0.91,0.415,-0.415,0.91)*p;
  plot += vec2(1.3,-1.7)*land.x+vec2(0.11,0.19)*humus;
  vec2 q = plot*vec2(0.10,0.207);
  q.x += floor(q.y)*0.381;
  float crop = gHash(floor(q));
  vec2 rim = (0.5-abs(fract(q)-0.5))*vec2(10.0,4.83);
  float edge = min(rim.x,rim.y)+(earth.x-0.5)*0.16;
  float head = smoothstep(0.0,0.24+pixel,edge);
  float ditch = (1.0-smoothstep(0.06,0.16+pixel,edge))*smoothstep(-0.1,0.05,edge);
  float worked = smoothstep(0.38,0.63,land.x*0.74+humus*0.26)
    * smoothstep(0.91,0.986,normal.y) * smoothstep(0.35,1.15,worldPosition.y)
    * (1.0-smoothstep(7.0,14.0,worldPosition.y)) * (1.0-smoothstep(0.22,0.63,pixel))
    * smoothstep(0.29,0.42,crop);
  float along = mix(plot.x,plot.y,step(0.48,crop))+(earth.x-0.5)*0.05;
  float row = fract(along*3.6);
  float furrow = smoothstep(0.06,0.29,row)*(1.0-smoothstep(0.32,0.92,row));
  vec3 dye = mix(vec3(0.49,0.80,0.54),vec3(1.32,1.06,0.70),smoothstep(0.48,0.91,crop));
  dye *= 1.0+(furrow-0.42)*0.59*(1.0-smoothstep(0.055,0.145,pixel));
  c *= mix(vec3(1.0),dye,head*worked);
  c *= 1.0 - 0.52*ditch*worked;
  // Relief in the dry soil comes from broken rims at two physical scales.
  // Filtering at grazing angles is left to the GPU's mip chain.
  float grit = (loam.y-0.5)*0.50 + (earth.y-0.5)*0.84;
  float stubble = (earth.z-0.5)*(0.48+0.79*tuft)+(loam.z-0.5)*0.32;
  c *= max(0.26,0.82+0.32*clods+(grit+stubble)*(1.0-0.42*smoothstep(0.04,0.19,pixel)));
  // The last few centimetres of gravel only resolve in a close study.
  float nearby=1.0-smoothstep(0.015,0.07,pixel);
  vec2 grain=texture(uOcclusionMap,district/1.83).ba-0.5;
  c *= 1.0 + nearby*(grain.x*0.69+grain.y*0.60);
  // Date-driven seasons occupy the three unused ground uniforms. No tile rebuild.
  float vegetation = smoothstep(-0.025, 0.08, color.g - color.r * 0.82);
  c = mix(c, c * vec3(1.35, 0.89, 0.65), uCustom[3].y * vegetation * 0.72);
  c *= mix(vec3(1.0), vec3(0.93, 1.09, 0.98), uCustom[3].w * vegetation * 0.48);
  float north = 1.0 - smoothstep(1050.0, 2050.0, p.y);
  float warm = smoothstep(0.12, 0.46, c.r - c.b);
  float snow = uCustom[3].z * clamp(north * 0.32 + smoothstep(12.0, 31.0, worldPosition.y) * 0.55, 0.0, 0.82);
  snow *= 1.0 - warm * 0.73;
  float snowPatch = smoothstep(0.15, 0.7, humus) * smoothstep(0.55, 0.93, normal.y);
  c = mix(c, vec3(0.72, 0.78, 0.77), snow * snowPatch * step(0.35, worldPosition.y));
  // Cold raised ground retains a slate midtone and exposes its rocky folds.
  float upland = smoothstep(0.025, 0.19, c.b - c.r) * smoothstep(10.0, 18.5, worldPosition.y);
  c *= mix(vec3(1.0), vec3(0.65, 0.73, 0.89), upland * (0.53 + 0.32 * (1.0 - level)));
  // In the low camera, expose the trampled soil below the grass.
  // Share the filtered gravel and clod samples with the wide shot.
  if (uCustom[0].z < -0.5) {
    vec2 rel = p - uCustom[0].xy;
    float cut = smoothstep(0.19, 0.77, earth.x + 0.36*grain.x + 0.32*grit);
    float dirtMix = smoothstep(0.25, 0.78, humus + 0.23*cut - 0.12 + 0.18*stubble);
    vec3 soil = mix(vec3(0.291,0.259,0.287),vec3(0.50,0.424,0.39),dirtMix);
    soil *= 0.92+cut*0.19;
    float nearField = 1.0-smoothstep(0.018,0.19,pixel);
    c *= mix(vec3(0.48,0.414,0.401),soil,nearField);
    if(uCustom[0].z < -1.5){
      vec2 forward = uCustom[1].xy;
      vec2 local = vec2(dot(rel,forward.yx*vec2(1.0,-1.0)),dot(rel,forward));
      float scuff = abs(abs(local.x)-0.675+(earth.x-0.5)*0.074);
      float groove = 1.0-smoothstep(0.018,0.085+pixel,scuff);
      float rut = (0.68*groove-0.13*(1.0-smoothstep(0.082,0.143+pixel,scuff))) * cut;
      c *= 1.0 - rut * smoothstep(-4.8,-1.25,local.y)*(1.0-smoothstep(0.43,0.86,local.y));
      vec2 base = local * vec2(1.04,0.685);
      c *= 0.55 + 0.45*smoothstep(0.12,1.8,dot(base,base));
    }
    // Skylight scattered in the dust keeps the deep red shadow from
    // losing all detail on the high-contrast sunset preset.
    c += vec3(0.034,0.029,0.033)*(0.84+0.42*cut);
  }
  // The hex grid: thin pale lines, faded out when far.
  vec3 hx = hexEdge(p);
  float width = 0.008 + pixel * 0.24;
  float line = 1.0 - smoothstep(width, width + pixel * 0.68, hx.x);
  float gridFade = (1.0 - smoothstep(0.1, 0.24, pixel)) * uCustom[1].w;
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  vec3 lineCol = c * 1.25 + vec3(lum) * 0.5 + 0.02;
  // The battlefield: inside its bounds the grid is brighter, outside the land is dimmed.
  gridFade *= mix(0.26,1.0,uCustom[3].x);
  if (uCustom[3].x > 0.5) {
    vec2 lo = uCustom[2].xy, hi = uCustom[2].zw;
    vec2 dd = max(lo - p, p - hi);
    float outside = smoothstep(0.0, 2.5, max(dd.x, dd.y));
    c *= mix(1.0, 0.62, outside);
    gridFade *= mix(1.62, 0.08, outside);
  }
  c = mix(c, lineCol, line * gridFade * 0.24);
  // The hex under the pointer and the chosen hex.
  float inner = smoothstep(0.0, 0.5, hx.x);
  if (uCustom[0].z > 0.5 && distance(hx.yz, uCustom[0].xy) < 0.1) {
    c = mix(c, c * 1.35 + vec3(0.05, 0.045, 0.02), 0.6 * (1.0 - inner * 0.5));
  }
  if (uCustom[1].z > 0.5 && distance(hx.yz, uCustom[1].xy) < 0.1) {
    float ring = 1.0 - smoothstep(0.08, 0.22, hx.x);
    c = mix(c, vec3(1.0, 0.86, 0.45), ring * 0.85);
  }
  // The engine binds the atlas through the emissive sampler. The material
  // emits no light. Read in realm coordinates, independently of the tile UV.
  if (uCustom[0].w > 0.0 && uCustom[3].x < 0.5) {
    vec2 atlas = p / vec2(${MAP.width.toFixed(1)}, ${MAP.height.toFixed(1)});
    vec2 territoryPixel = fwidth(atlas) * vec2(textureSize(uEmissiveMap, 0));
    if (all(greaterThanEqual(atlas, vec2(0.0))) && all(lessThan(atlas, vec2(1.0)))) {
      vec4 domain = texture(uEmissiveMap, atlas);
      float light = clamp(dot(c, vec3(0.299, 0.587, 0.114)), 0.0, 1.1);
      vec3 ink = domain.rgb * (0.9 + light * 0.55) + vec3(light * 0.09);
      float held = smoothstep(0.06, 0.34, domain.a);
      float rim = smoothstep(0.53, 0.72, domain.a);
      c = mix(c, ink, held * 0.37 * uCustom[0].w);
      // At the frontier, draw a narrow line in screen pixels instead of a broad band.
      float border = domain.a > 0.54 ? domainFrontier(atlas, territoryPixel) : 0.0;
      c *= 1.0 - (rim * 0.11 + border * 0.43) * uCustom[0].w;
    }
  }
  return vec4(c, color.a);
}`;

/**
 * The streamed land. `quality` sets how far tiles reach. Returns the stream, the ground material (whose `grid` sets
 * hover, choice and battlefield), `heightAt` and `update(x, z, reach)`.
 */
export function createLand(scene, { quality = 'medium', onTile, samplerOptions } = {}) {
  const material = createStandardMaterial3D({ vertexColors: true, roughness: 0.92, metallic: 0 });
  const atlas = new Texture3D({ width: 1, height: 1, data: new Uint8Array(4) },
    { wrapS: 'clamp', wrapT: 'clamp', mipmaps: false });
  const soil = soilTexture();
  material.occlusionMap = soil;
  material.emissiveMap = atlas;
  material.shader = createCustomShader3D({ key:'nine-ground-domains', glsl:GROUND_GLSL });
  const u = material.shader.uniforms;
  u.set([0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
  // Each tile's colours are worked out with its heights, in one pass over the land, and read back as its chunks are built.
  const colours = new WeakMap();
  const sample = {}, sampler=createTerrainSampler({limit:32,...samplerOptions});
  let retired=false;
  function fieldFromSamples(tx,tz,data){
    // The stream is retired before stopping its worker: an outstanding job
    // can settle, but it cannot construct or publish another live tile.
    if(retired||data===undefined)return undefined;
    const n=COLUMNS*COLUMNS;
    if(!(data.heights instanceof Float32Array)||data.heights.length!==n||!(data.tint instanceof Float32Array)||data.tint.length!==n*4)data=sampleTerrainTile(tx,tz);
    const field=createHeightField3D({columns:COLUMNS,rows:COLUMNS,width:TILE,depth:TILE,heights:data.heights});
    colours.set(field,data.tint);
    return field;
  }
  const stream = createTerrainStream3D({
    tileSize: TILE,
    viewDistance: quality === 'low' ? 200 : 280,
    loadsPerUpdate: 2,
    material,
    terrain(tx, tz, field) {
      // The native per-tile options factory binds the tint once. No dependency
      // on the terrain construction's JavaScript receiver in colorAt.
      const tile = colours.get(field);
      colours.delete(field);
      return {
        chunkCells: 32,
        levels: 3,
        lodDistance: quality === 'low' ? 45 : 110,
        skirtDepth: 1.5,
        colorAt(height, slope, x, z, out) {
          if (!tile) return;
          const c = Math.round(x + TILE / 2),
            r = Math.round(z + TILE / 2);
          const i = r * COLUMNS + c,
            k = i * 3;
          // Steep faces turn to rock, which only the drawn slope knows.
          const rock = Math.min(1, Math.max(0, (slope - 0.2) * 3.2)) * (tile[COLUMNS * COLUMNS * 3 + i] ?? 0);
          out[0] = tile[k] + (ROCK[0] - tile[k]) * rock;
          out[1] = tile[k + 1] + (ROCK[1] - tile[k + 1]) * rock;
          out[2] = tile[k + 2] + (ROCK[2] - tile[k + 2]) * rock;
        }
      };
    },
    load(tx, tz, { signal }) {
      // Native TerrainStream3D accepts a Promise of its actual HeightField3D.
      // The unavailable-worker path is still synchronous, like the original.
      const result=sampler.request(tx,tz,signal);
      return result&&typeof result.then==='function'?result.then(data=>fieldFromSamples(tx,tz,data)):fieldFromSamples(tx,tz,result);
    },
    onLoad(tile) {
      tile.terrain.setShadows(false, true);
      onTile?.(tile, true);
    },
    onUnload(tile) {
      onTile?.(tile, false);
    }
  });
  scene.addChild(stream);
  return {
    stream,
    material,
    get usingWorker(){return sampler.usingWorker;},get cancelledSamples(){return sampler.cancelled;},
    setTerritory(source) {
      atlas.setSource(source);
    },
    setTerritoryOpacity(opacity) {
      u[3] = opacity;
    },
    /** Update palette only: streamed geometry and simulation terrain stay unchanged. */
    setSeason(season) {
      u[13] = season.autumn;
      u[14] = season.winter;
      u[15] = season.spring;
    },
    /** Ground height from loaded tiles, or worked out where none is loaded. */
    heightAt: (x, z) => stream.heightAt(x, z) ?? landAt(x, z, sample).height,
    update(x, z, reach) {
      stream.viewDistance = Math.min(290, reach);
      stream.update(x, z);
    },
    /** The hex under the pointer and the chosen hex (centres, or null), and how strong the grid is. */
    setHexes(hover, chosen, grid = 1, inspection = null) {
      // The close-up has no selection. Reuse the two hex centres for
      // origin and heading and a negative hover flag to mark this mode.
      if (inspection?.subject) {
        const {x,z,heading}=inspection.subject;
        u[0]=x; u[1]=z; u[2]=inspection.vehicle ? -2 : -1;
        u[4]=Math.sin(heading); u[5]=Math.cos(heading);
        u[6]=u[7]=0;
        return;
      }
      u[0] = hover?.x ?? 0;
      u[1] = hover?.z ?? 0;
      u[2] = hover ? 1 : 0;
      u[4] = chosen?.x ?? 0;
      u[5] = chosen?.z ?? 0;
      u[6] = chosen ? 1 : 0;
      u[7] = grid;
    },
    /** The battlefield's bounds in map units, or null. */
    setField(bounds) {
      if (!bounds) return void (u[12] = 0);
      u[8] = bounds[0];
      u[9] = bounds[1];
      u[10] = bounds[2];
      u[11] = bounds[3];
      u[12] = 1;
    },
    ready(x, z, radius = 60) {
      for (let dx = -radius; dx <= radius; dx += TILE / 2) for (let dz = -radius; dz <= radius; dz += TILE / 2) if (!stream.tileAt(x + dx, z + dz)) return false;
      return true;
    },
    dispose(){
      if(retired)return;retired=true;
      try{stream.dispose();}finally{
        sampler.dispose();stream.removeFromParent();material.dispose();atlas.dispose();soil.dispose();
      }
    }
  };
}

export { HEX_R };
