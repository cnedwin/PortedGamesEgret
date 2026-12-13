import { Attribute3D, Geometry3D, Mesh3D, Texture3D, createCustomShader3D, createStandardMaterial3D } from '@egret/engine/world3d';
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
const shoreFragment = worldHaze + `
vec4 customFragment(vec4 lit, vec3 world, vec3 normal, vec2 uv) {
  float edge = lit.a;
  float shore = smoothstep(.21, .70, edge);
  if (shore < .0001) return vec4(landscape(lit.rgb, world), 1.0);
  float wash = smoothstep(.20, .41, edge) * (1.0 - smoothstep(.53, .73, edge));
  vec2 tile = world.xz;
  float time = uCustom[0].x;
  float turbulence = sin(tile.x * .53 + tile.y * .65) * cos(tile.y * .93 - tile.x * .38);
  float ripple = sin(tile.x * 7.1 + tile.y * 3.8 + time * 1.3 + sin(tile.y * 2.2) + turbulence * 2.45) * .5 + .5;
  float swell = sin(tile.x - tile.y * 1.25 - time * .66 + turbulence * 1.12) * .5 + .5;
  float glint = smoothstep(.86, .99, ripple) * smoothstep(.26, .79, swell);
  vec3 water = mix(vec3(.022, .118, .159), vec3(.068, .283, .293),
    ripple * .12 + swell * .38 + (1.0 - edge) * .72);
  water += vec3(.11, .15, .15) * glint * (.25 + wash * .64);
  water += vec3(.095, .105, .071) * wash * smoothstep(.64, .92, ripple);
  vec3 sand = mix(lit.rgb, vec3(.252, .209, .115), wash * .64);
  return vec4(landscape(mix(sand, water * .93, shore), world), 1.0);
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
