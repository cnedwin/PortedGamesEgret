// The little doubles all use the same unmodified rig. Cache their single-clip
// poses as one leather cutout each. No extra downloads, no baked hero or boss.
// A transition still renders its exact mixed pose from the live Bones player.
import { copyImageData2DPixels, createImageData2D, createTexture, createAssetType,
  createAssetRef, isTexture } from '@egret/engine';

const clips = { idle: 12, run: 18, jump: 7, fall: 10, attack1: 12, attack2: 13, attack3: 20 };
const edge = 2048, pad = 2;

function shape(draws, scale) {
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (const { positions: p } of draws) {
    for (let i = 0; i < p.length; i += 2) {
      left = Math.min(left, scale * p[i]);
      right = Math.max(right, scale * p[i]);
      top = Math.min(top, -scale * p[i + 1]);
      bottom = Math.max(bottom, -scale * p[i + 1]);
    }
  }
  left = Math.floor(left) - pad;
  top = Math.floor(top) - pad;
  return { left, top, width: Math.ceil(right) + pad - left, height: Math.ceil(bottom) + pad - top };
}

// Keep source texel edges on integer coordinates. Down is positive in the
// texture, up is positive in the rig. Slots are ordered BL, TL, TR, BR.
function stamp(ctx, source, draw, x, y, scale) {
  const { uvs: uv, positions: p } = draw;
  const sx = Math.round(uv[2] * source.width), sy = Math.round(uv[3] * source.height);
  const w = Math.round(uv[4] * source.width) - sx, h = Math.round(uv[1] * source.height) - sy;
  ctx.setTransform(scale * (p[4] - p[2]) / w, scale * (p[3] - p[5]) / w,
    scale * (p[0] - p[2]) / h, scale * (p[3] - p[1]) / h, x + scale * p[2], y - scale * p[3]);
  ctx.drawImage(source, sx, sy, w, h, 0, 0, w, h);
}

export function layoutClones(rig) {
  const frames = [], animations = new Map();
  for (const [name, count] of Object.entries(clips)) {
    const loop = ['idle', 'run', 'fall'].includes(name);
    const duration = rig.animations.find(a => a.name === name).duration;
    const step = duration / (loop ? count : count - 1);
    const cells = Array.from({ length: count }, (_, index) => ({
      draws: rig.pose({ animation: name, time: index * step }).draws
    }));
    frames.push(...cells);
    animations.set(name, { cells, duration, step, loop });
  }
  // Bound the whole derived page to the engine's four-megapixel source limit.
  for (const scale of [1.25, 1.2, 1.15, 1.1]) {
    for (const cell of frames) Object.assign(cell, shape(cell.draws, scale));
    frames.sort((a, b) => b.height - a.height);
    let x = 0, y = 0, bottom = 0;
    for (const cell of frames) {
      if (x + cell.width > edge) { x = 0; y = bottom; }
      cell.x = x;
      cell.y = y;
      x += cell.width;
      bottom = Math.max(bottom, y + cell.height);
    }
    if (bottom <= edge) return { scale, height: bottom, frames, animations };
  }
  throw Error('Clone cutouts exceed the cache page');
}

export async function prepareClones(engine, scope, asset) {
  const { scale, height, frames, animations } = layoutClones(asset.rig);
  const sheet = document.createElement('canvas'), source = document.createElement('canvas');
  const image = asset.lease.value.imageData;
  try {
    source.width = image.width;
    source.height = image.height;
    source.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(copyImageData2DPixels(image).buffer), image.width, image.height), 0, 0);
    sheet.width = edge;
    sheet.height = height;
    const ctx = sheet.getContext('2d', { willReadFrequently: true });
    let since = performance.now();
    for (const cell of frames) {
      if (performance.now() - since > 4) {
        await new Promise(resolve => requestAnimationFrame(resolve));
        if (scope.state !== 'open') return;
        since = performance.now();
      }
      for (const draw of cell.draws) stamp(ctx, source, draw, cell.x - cell.left, cell.y - cell.top, scale);
      cell.data = {
        x: cell.x + 1, y: cell.y + 1, width: cell.width - 2, height: cell.height - 2,
        left: (cell.left + 1) / scale, top: (cell.top + 1) / scale
      };
      delete cell.draws;
    }
    const type = createAssetType('lantern-clone-page', isTexture);
    const pixels = new Uint8Array(ctx.getImageData(0, 0, edge, height).data.buffer);
    const page = createImageData2D({ width: edge, height, pixels });
    engine.assets.register(type, { load: async () => createTexture(page), dispose: texture => texture.dispose() });
    const lease = scope.use(await engine.assets.acquire(createAssetRef(type, 'wukong')));
    return {
      lease, scale,
      frame(clip, time) {
        const animation = animations.get(clip);
        if (!animation) return;
        const { cells, duration, step, loop } = animation;
        const index = Math.round((loop ? time % duration : Math.min(duration, time)) / step);
        return cells[loop ? index % cells.length : index].data;
      }
    };
  } finally {
    sheet.width = sheet.height = source.width = source.height = 0;
  }
}
