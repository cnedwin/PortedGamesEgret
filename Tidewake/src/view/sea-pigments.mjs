// The two scenery batches own two materials. Paint the relief as well as the
// colour so wet stone, kiln-fired tile and fibres react to the moving camera.
import { copyImageData2DPixels } from '@egret/engine';
import { createStandardMaterial3D, createLambertMaterial3D, Texture3D } from '@egret/engine/world3d';
import { noiseField } from './sea-sky.mjs';

const clamp = (x) => Math.min(1, Math.max(0, x));
const byte = (x) => Math.round(255 * clamp(x));
const fract = (x) => x - Math.floor(x);
const tau = Math.PI * 2;

// A single atlas with a small gutter for mip filtering. Each facade quad maps
// to one tile. The cliff material samples a contiguous field in world space.
export const quayRows = 10;
const windowPane = [67, 58, 50, 255],
  stucco = [209, 183, 143, 255];
const flatNormal = [128, 128, 255, 255],
  matte = [255, 210, 0, 255];

// The two old swatch rows stay at the top. Fill the lower facade rows with
// recessed windows until the shared wall art arrives (also used offline).
export function loadCityWalls(game, material) {
  // Both loads start without blocking the first frame. Write only the
  // destination rows, regardless of which texture finishes first.
  return Promise.all([
    install(game, material, new URL('../../assets/harbour-walls.webp', import.meta.url), 2),
    install(game, material, new URL('../../assets/harbour-craft.webp', import.meta.url), 6),
  ]);
}

function install(game, material, url, row) {
  return game
    .loadTexture(url.href)
    .then((tex) => {
      try {
        const map = material.map;
        if (!map || map.isDisposed) return;
        const image = tex.value.imageData;
        if (image.width !== map.source.width || image.height !== image.width) throw new Error('Port wall atlas size');
        const pixels = copyImageData2DPixels(image);
        map.source.data.set(pixels, row * (pixels.length / 4));
        map.touch();
      } finally {
        tex.release();
      }
    })
    .catch((error) => console.warn('Harbour facades', error));
}

function material(quay, town) {
  const cell = quay ? 96 : 192,
    width = cell * (quay ? 4 : 1),
    base = cell * (quay ? 2 : 1),
    height = town ? cell * quayRows : base;
  const n = width * height,
    sample = noiseField();
  const albedo = new Uint8Array(n * 4),
    normal = new Uint8Array(n * 4),
    surface = new Uint8Array(n * 4);
  const heights = new Float32Array(n);
  for (let y = 0, i = 0; y < base; y++)
    for (let x = 0; x < width; x++, i++) {
      const u = ((x % cell) + 0.5) / cell,
        v = ((y % cell) + 0.5) / cell;
      const kind = quay ? Math.floor(x / cell) + 4 * Math.floor(y / cell) : -1;
      const fleck = sample(x * 0.73, y * 0.67),
        tooth = sample(x * 0.19, y * 0.13);
      const swell = sample(x * 0.028 + tooth * 0.58, y * 0.034);
      const mottle = (fleck - 0.5) * 0.22 + (tooth - 0.5) * 0.26 + (swell - 0.5) * 0.27;
      const edge = Math.min(u, v, 1 - u, 1 - v);
      let tint = 0.89 + mottle,
        relief = 0.34 * mottle,
        gloss = 0.81;
      switch (kind) {
        case -1: {
          // Sedimentary seams broken by hairline cracks and wet pitting.
          const warp = u + tooth * 0.012 + 0.14 * swell;
          const seam = Math.abs(fract((v + 0.04 * tooth + 0.3 * swell) * 4) - 0.5);
          const split = Math.abs(fract(warp * 4) - 0.5);
          const dark = clamp(1 - seam * 17) * 0.31 + clamp(1 - split * 34) * 0.28;
          const border = clamp(edge * 21);
          tint = 0.86 + border * (mottle - dark);
          relief = border * (swell * 0.86 + 0.47 * tooth + 0.12 * fleck - dark);
          gloss = 0.64 + 0.28 * tooth;
          break;
        }
        case 1: {
          // Interlocking glazed clay tile; ridges face the eaves.
          const flute = Math.cos(tau * u * 8.5);
          const course = fract(v * 6.2),
            lip = clamp(course * 14);
          tint = 0.74 + 0.15 * flute + 0.15 * course - 0.4 * (1 - lip) + 0.42 * mottle;
          relief = flute * 0.62 + course * 0.47 + tooth * 0.04;
          gloss = 0.57 + tooth * 0.23;
          break;
        }
        case 2: {
          // Weathered lacquer and fine grain along the spar.
          const ring = Math.sin(23 * tau * u + 7 * swell + tooth);
          tint = 0.76 + 0.12 * ring + mottle * 0.65;
          relief = 0.068 * ring + 0.2 * tooth;
          gloss = 0.55 + 0.22 * fleck;
          break;
        }
        case 3: {
          // Lattice in a warm recessed window.
          const slat = fract(v * 4) < 0.094 || fract(u * 3) < 0.085;
          tint = (slat ? 0.34 : 0.95) + 0.32 * mottle;
          relief = slat ? 0.16 : 0;
          gloss = slat ? 0.62 : 0.29;
          break;
        }
        case 4:
          tint = (0.9 + mottle) * (0.55 + 0.45 * clamp(edge * 17));
          relief = clamp(edge * 13) + mottle;
          gloss = 0.48 + 0.41 * swell;
          break;
        case 5:
          tint = 0.73 + 0.84 * mottle + 0.19 * Math.sin(tooth * 27);
          relief = tooth * 0.56 + fleck * 0.31;
          break;
        case 6:
          tint = (0.94 + 0.6 * mottle) * (0.54 + 0.46 * clamp(v * 4)) * (1 - 0.42 * clamp((v - 0.78) * 5));
          break;
        case 7:
          tint = 0.8 + mottle + 0.21 * Math.sin(58 * tau * u + swell * 11);
          relief = tint * 0.55;
          gloss = 0.91;
          break;
      }
      const j = i * 4;
      heights[i] = relief;
      albedo[j] = byte(tint);
      albedo[j + 1] = byte(tint * 0.992);
      albedo[j + 2] = byte(tint * (0.96 + tooth * 0.064));
      surface[j] = 255;
      surface[j + 1] = byte(gloss);
      surface[j + 2] = 0;
      albedo[j + 3] = surface[j + 3] = normal[j + 3] = 255;
    }
  for (let y = 0, i = 0; y < base; y++)
    for (let x = 0; x < width; x++, i++) {
      const dx = x % cell === 0 || x % cell === cell - 1 ? 0 : heights[i - 1] - heights[i + 1];
      const dy = y % cell === 0 || y % cell === cell - 1 ? 0 : heights[i - width] - heights[i + width];
      const f = 0.5 / Math.sqrt(dx * dx + dy * dy + 0.19);
      normal[i * 4] = byte(0.5 + dx * f);
      normal[i * 4 + 1] = byte(0.5 + dy * f);
      normal[i * 4 + 2] = byte(0.5 + 0.436 * f);
    }
  for (let y = base, i = base * width * 4; y < Math.min(height, cell * 6); y++) {
    for (let x = 0; x < width; x++, i += 4) {
      const u = x % (cell / 3),
        v = y % (cell / 2);
      const glass = u > 8 && u < 24 && v > 10 && v < 36;
      albedo.set(glass ? windowPane : stucco, i);
      normal.set(flatNormal, i);
      surface.set(matte, i);
    }
  }
  // Copy scanlines of the local material before the optional craft sheet
  // arrives. Keep timber, stone and ceramic relief even if it never arrives.
  if (town) {
    const swatches = [3, 3, 2, 1, 2, 2, 2, 7, 1, 1, 4, 2, 3, 3, 2, 2];
    for (let tile = 0; tile < swatches.length; tile++) {
      const source = swatches[tile];
      for (let row = 0; row < cell; row++) {
        const src = (((source >> 2) * cell + row) * width + (source % 4) * cell) * 4;
        const dst = (((6 + (tile >> 2)) * cell + row) * width + (tile % 4) * cell) * 4;
        albedo.copyWithin(dst, src, src + 4 * cell);
        normal.copyWithin(dst, src, src + 4 * cell);
        surface.copyWithin(dst, src, src + 4 * cell);
      }
    }
  }
  const tex = (data, colorSpace) => new Texture3D({ width, height, data }, { colorSpace });
  return createStandardMaterial3D({
    name: quay ? 'Quay • timber and kilns' : 'Shore • weathered stone',
    side: 'double',
    vertexColors: true,
    roughness: 1,
    metallic: 0,
    environmentIntensity: 0.72,
    map: tex(albedo, 'srgb'),
    normalMap: tex(normal, 'linear'),
    normalScale: quay ? 0.63 : 0.87,
    metallicRoughnessMap: tex(surface, 'linear'),
  });
}

export function coastMaterials(town = false) {
  return { quay: material(true, town), shore: material(false), leaf: foliage() };
}

// Painted procedurally at native texel density. Every bough silhouette is
// made of leaves attached to branchlets, so filtered edges have real gaps.
function foliage() {
  const size = 128,
    width = size * 4,
    height = size * 2,
    data = new Uint8Array(width * height * 4);
  let seed = 37641,
    tile = 0;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const { abs, min, max, cos, sin, sqrt, floor, ceil } = Math;
  function leaf(x0, y0, x1, y1, radius, k, twig = false) {
    const dx = x1 - x0,
      dy = y1 - y0,
      inv = 1 / (dx * dx + dy * dy + 0.000001);
    const offset = (tile % 4) * size + (tile >> 2) * size * width;
    const lo = max(1, floor(size * (min(x0, x1) - radius)));
    const hi = min(size - 2, ceil(size * (max(x0, x1) + radius)));
    const bot = max(1, floor(size * (min(y0, y1) - radius)));
    const top = min(size - 2, ceil(size * (max(y0, y1) + radius)));
    for (let y = bot; y <= top; y++)
      for (let x = lo; x <= hi; x++) {
        const u = (x + 0.5) / size - x0,
          v = (y + 0.5) / size - y0,
          t = (u * dx + v * dy) * inv;
        if (t < 0 || t > 1) continue;
        const side = ((u * dy - v * dx) * sqrt(inv)) / radius;
        if (abs(side) > (twig ? 1 - 0.51 * t : 4 * t * (1 - t))) continue;
        const i = (offset + y * width + x) * 4;
        const light = k * (0.56 + 0.38 * t + (side > 0 ? 0.12 : 0) + 0.14 * rand());
        data[i] = byte(light * (twig ? 1 : 0.83 + 0.18 * t));
        data[i + 1] = byte(light * (twig ? 0.69 : 1));
        data[i + 2] = byte(light * (twig ? 0.42 : 0.8));
        data[i + 3] = 255;
      }
  }
  // Salt pines and coastal broadleaf boughs, with two variations each.
  for (tile = 0; tile < 4; tile++) {
    const pine = tile < 2;
    for (let j = 0; j < 12; j++) {
      const angle = (j / 11 - 0.5) * 2.82 + (rand() - 0.5) * 0.22;
      const x = 0.5 + sin(angle) * (0.26 + 0.14 * rand());
      const y = 0.09 + cos(angle) * (0.43 + 0.27 * rand());
      leaf(0.5, 0.055, x, y, 0.014, 0.52, true);
      for (let n = 0; n < 15; n++) {
        const ratio = 0.22 + 0.77 * rand();
        const u = 0.5 + (x - 0.5) * ratio,
          v = 0.055 + (y - 0.055) * ratio;
        const a = angle + (rand() - 0.5) * 2.34;
        const m = u + 0.083 * sin(a),
          h = v + 0.102 * cos(a);
        leaf(u, v, m, h, 0.008, 0.7, true);
        for (let i = 0; i < (pine ? 11 : 5); i++) {
          const th = a + (rand() - 0.5) * (pine ? 2.25 : 4.96);
          const r = 0.037 + rand() * (pine ? 0.126 : 0.104);
          leaf(m, h, m + sin(th) * r, h + cos(th) * r, pine ? 0.008 : 0.027, 0.45 + 0.53 * rand() + 0.34 * v);
        }
      }
    }
  }
  // Palm leaflets grow from a rib; each side has a different torn edge.
  tile = 4;
  leaf(0.5, 0, 0.5, 1, 0.025, 0.87, true);
  for (let i = 0; i < 28; i++)
    for (let s = -1; s <= 1; s += 2) {
      const v = 0.024 + i * 0.032;
      const width = (0.27 + 0.2 * rand()) * (1 - v * 0.63);
      leaf(0.5, v, 0.5 + s * width, v + 0.13 + rand() * 0.11, 0.016 + rand() * 0.018, 0.69 + 0.51 * rand());
    }
  // Dune grass, seaweed and the band of salt-stained shellfish on masonry.
  for (tile = 5; tile <= 6; tile++)
    for (let i = 0; i < 83; i++) {
      const x = 0.27 + rand() * 0.46;
      leaf(
        x,
        0.02,
        x + 0.42 * (x - 0.5) + 0.18 * (rand() - 0.5),
        0.14 + 0.85 * rand(),
        tile === 5 ? 0.013 : 0.027,
        0.64 + 0.57 * rand(),
      );
    }
  tile = 7;
  for (let i = 0; i < 480; i++) {
    const x = rand(),
      y = 0.11 + 0.45 * rand() + 0.16 * sin(7 * x);
    leaf(x, y, x + 0.015, y + 0.084 * rand(), 0.011 + 0.011 * rand(), 0.42 + 0.71 * rand());
  }
  const map = new Texture3D({ width, height, data });
  return createLambertMaterial3D({
    name: 'Leaves and littoral life',
    map,
    side: 'double',
    vertexColors: true,
    alphaMode: 'mask',
    alphaCutoff: 0.41,
  });
}
