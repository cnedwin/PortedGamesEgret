import { copyImageData2DPixels, createImageData2D } from '@egret/engine';
import { pictureId } from './kys-navigation.mjs';

export const animates = event => event && event.beginPic >= 0 && event.endPic > event.beginPic;
export const contactDepth = (x, y) => (x + y) * 1024 + x;
const worldRadius = 34;

export function mapObjects(scene, scale, project) {
  const { earth, building, decoration, eventIndex, buildingHeight, decorationHeight } = scene.layers;
  const ground = [];
  const objects = [];
  for (let y = 0; y < scene.height; y++) {
    for (let x = 0; x < scene.width; x++) {
      const index = x + y * scene.width;
      const [px, py] = project(x, y);
      const depth = contactDepth(x, y);
      function add(list, raw, height, rank, event) {
        const id = pictureId(raw);
        if (id > 0) list.push({ id, event, x, y, px, py: py - height * scale, depth, rank });
      }
      const elevation = buildingHeight[index];
      // The original scene caches low ground separately. Raised ground is drawn in the depth pass.
      add(elevation <= 2 ? ground : objects, earth[index], 0, 0);
      add(objects, building[index], elevation, 1);
      const event = scene.events[eventIndex[index]];
      add(objects, event?.currentPic ?? 0, elevation, 3, event);
      add(objects, decoration[index], decorationHeight[index], 4);
    }
  }
  ground.sort((a, b) => a.depth - b.depth);
  objects.sort((a, b) => a.depth - b.depth || a.rank - b.rank);
  return { ground, objects };
}

export function mapArtIds(map) {
  return [...map.ground, ...map.objects].flatMap(({ id, event }) => {
    if (!animates(event)) return [id];
    const first = pictureId(event.beginPic), last = pictureId(event.endPic);
    return [id, ...Array.from({ length: last - first + 1 }, (_, index) => first + index)];
  });
}

export function worldObjects(scene, center, project, available) {
  const ground = [];
  const objects = [];
  for (let y = Math.max(0, center.y - worldRadius); y <= Math.min(scene.height - 1, center.y + worldRadius); y++) {
    for (let x = Math.max(0, center.x - worldRadius); x <= Math.min(scene.width - 1, center.x + worldRadius); x++) {
      const index = x + y * scene.width;
      const [px, py] = project(x, y);
      const depth = contactDepth(x, y);
      const land = pictureId(scene.layers.earth[index]);
      const surface = pictureId(scene.layers.surface[index]);
      const building = pictureId(scene.layers.building[index]);
      if (land > 0 && available.has(land)) ground.push({ id: land, px, py, depth, rank: 0 });
      if (surface > 0 && available.has(surface)) ground.push({ id: surface, px, py, depth, rank: 1 });
      if (building > 0 && available.has(building)) objects.push({ id: building, px, py, x, y, depth, rank: 1 });
    }
  }
  ground.sort((a, b) => a.depth - b.depth || a.rank - b.rank);
  return { ground, objects };
}

export function orderWorldBuildings(map, textures, scale) {
  // MainScene offsets building depth by its width and projected foot position.
  for (const item of map.objects) {
    const { region, dy } = textures.get(item.id);
    const widthInTiles = Math.trunc((region.width + 36 * scale - 1) / (36 * scale));
    const heightOffset = Math.trunc((dy - region.height + 1) / Math.trunc(9 * scale / 2));
    item.depth = contactDepth(item.x, item.y) - (widthInTiles + heightOffset) * 1024;
  }
  map.objects.sort((a, b) => a.depth - b.depth);
  return map;
}

export async function loadArt(group, ids, red = false, atlasSize = 1024) {
  const records = [];
  try {
    for (let start = 0; start < ids.length; start += 12) {
      const batch = await Promise.allSettled(ids.slice(start, start + 12).map(async id => {
        const response = await fetch(`/art/${group}/${id}.png`);
        if (!response.ok) throw new Error(`贴图 ${group}/${id} 读取失败（${response.status}）`);
        return {
          id,
          dx: Number(response.headers.get('X-Kys-Anchor-X')),
          dy: Number(response.headers.get('X-Kys-Anchor-Y')),
          bitmap: await createImageBitmap(await response.blob()),
        };
      }));
      for (const result of batch) if (result.status === 'fulfilled') records.push(result.value);
      const failure = batch.find(result => result.status === 'rejected');
      if (failure) throw failure.reason;
    }
    return makeAtlas(records, red, atlasSize);
  } finally {
    for (const record of records) record.bitmap.close();
  }
}

function makeAtlas(records, red, size) {
  const textures = new Map();
  let rows = [];
  let x = 0, y = 0, rowHeight = 0;
  function writePage(entries, width, height) {
    const page = document.createElement('canvas');
    page.width = width;
    page.height = height;
    const context = page.getContext('2d', { willReadFrequently: true });
    for (const { record, region } of entries) context.drawImage(record.bitmap, region.x, region.y);
    const rgba = context.getImageData(0, 0, page.width, page.height);
    if (red) for (let index = 0; index < rgba.data.length; index += 4) {
      rgba.data[index + 1] = 0;
      rgba.data[index + 2] = 0;
    }
    const image = createImageData2D({ width: page.width, height: page.height, pixels: new Uint8Array(rgba.data) });
    for (const { record, region } of entries) textures.set(record.id, { dx: record.dx, dy: record.dy, image, region });
  }
  function flush() {
    if (!rows.length) return;
    writePage(rows, size, y + rowHeight);
    rows = [];
    x = 0;
    y = 0;
    rowHeight = 0;
  }
  for (const record of records.sort((a, b) => b.bitmap.height - a.bitmap.height)) {
    const { width, height } = record.bitmap;
    if (width > size || height > size) {
      writePage([{ record, region: { x: 0, y: 0, width, height } }], width, height);
      continue;
    }
    if (x + width > size) {
      y += rowHeight;
      rowHeight = 0;
      x = 0;
    }
    if (y + height > size) flush();
    rows.push({ record, region: { x, y, width, height } });
    x += width;
    rowHeight = Math.max(rowHeight, height);
  }
  flush();
  return textures;
}

export function bakeGround(items, textures, nextId) {
  // Native SubScene composites low ground below the depth pass. Clip that same
  // painter order into disjoint pages so a busy inn fits the shared-frame view budget.
  const size = 256;
  const sources = new Map();
  const pages = new Map();
  for (const item of items) {
    const texture = textures.get(item.id);
    if (!texture) continue;
    const { image, region, dx, dy } = texture;
    let source = sources.get(image);
    if (!source) {
      source = document.createElement('canvas');
      source.width = image.width;
      source.height = image.height;
      const pixels = new Uint8ClampedArray(copyImageData2DPixels(image).buffer);
      source.getContext('2d').putImageData(new ImageData(pixels, image.width, image.height), 0, 0);
      sources.set(image, source);
    }
    const left = Math.round(item.px - dx);
    const top = Math.round(item.py - dy);
    for (let y = Math.floor(top / size) * size; y < top + region.height; y += size) {
      for (let x = Math.floor(left / size) * size; x < left + region.width; x += size) {
        const key = `${x},${y}`;
        let page = pages.get(key);
        if (!page) {
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = size;
          page = { x, y, context: canvas.getContext('2d', { willReadFrequently: true }) };
          pages.set(key, page);
        }
        page.context.drawImage(source, region.x, region.y, region.width, region.height,
          left - x, top - y, region.width, region.height);
      }
    }
  }
  return Array.from(pages.values(), ({ x, y, context }) => {
    const id = nextId();
    const pixels = new Uint8Array(context.getImageData(0, 0, size, size).data.buffer);
    const image = createImageData2D({ width: size, height: size, pixels });
    textures.set(id, { image, region: { x: 0, y: 0, width: size, height: size }, dx: 0, dy: 0 });
    return { id, px: x, py: y };
  });
}
