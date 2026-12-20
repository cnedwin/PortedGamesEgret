// Bake the same Egret drawings used by the game into one static sprite atlas.
// Run from any working directory with: node tools/bake-mechanisms.mjs
import '../vendor/node-register.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import { mechanismKey } from '../src/art/mechanism-key.mjs';
import { PELLETS } from '../src/sim/rules.mjs';
import { fileURLToPath } from 'node:url';
import { serve, launch } from '../../tools/lib/browser.mjs';

const { importTiledMap } = await import('@egret/engine/tilemap');
const { createLevelSim } = await import('../src/sim/sim.mjs');

const scale = 2;
const samples = 2;

const frames = new Map();
const levels = JSON.parse(readFileSync(new URL('../levels/levels.json', import.meta.url), 'utf8'));
function add(kind, spec, active = false) {
  const key = mechanismKey(kind, spec, active);
  if (!key || frames.has(key)) return;
  frames.set(key, { kind, spec, active });
}
for (const level of levels) {
  const map = importTiledMap(JSON.parse(readFileSync(new URL('../levels/' + level.file, import.meta.url), 'utf8')));
  const sim = createLevelSim(map, {
    display(kind, spec) {
      if (kind === 'spring') {
        for (let pose = 0; pose <= 20; pose++) add(kind, spec, pose / 20);
      } else {
        add(kind, spec);
        if (kind === 'lock' || kind === 'plate') add(kind, spec, true);
      }
    }
  });
  sim.dispose();
}
add('stand', {});
for (const [type, { radius }] of Object.entries(PELLETS)) add('pellet', { type, radius });

// Run a local build-only page with the game's generated import map. The same
// public BrowserGame API that prepares retained graphics in play owns all
// clipping, gradients, geometry budgets and blending here.
async function render({ scale, samples, requests }) {
  const { createBrowserGame } = await import('@egret/engine/web/game');
  const { Sprite } = await import('@egret/engine');
  const { copyImageData2DPixels } = await import('@egret/contracts');
  const art = await import('./src/art/shapes.mjs');
  const drawings = {
    block: ({ width, height }) => [art.drawBlock, width, height],
    crate: ({ width, height }) => [art.drawCrate, width, height],
    stone: ({ radius }) => [art.drawStone, radius],
    pellet: ({ type, radius }) => [art.drawPellet, type, radius],
    seesaw: ({ width }) => [art.drawPlank, width, 10],
    post: () => [art.drawPost],
    stand: () => [art.drawStand],
    gate: ({ width, height }) => [art.drawGate, width, height],
    plate: ({ width, height }, active) => [art.drawPlate, width, height, active],
    ramp: ({ points }) => [art.drawRamp, points],
    lock: ({ width, height }, active) => [art.drawLock, width, height, active],
    spring: ({ width, height }, squeeze) => [art.drawSpring, width, height, squeeze]
  };
  const game = await createBrowserGame({
    canvas: document.querySelector('canvas'), backend: 'webgl2',
    width: 32, height: 32, autoStart: false
  });
  try {
    const result = [];
    for (const { kind, spec, active } of requests) {
      const scope = game.engine.createScope();
      const root = scope.use(new Sprite());
      let lease;
      try {
        const sprite = root.addChild(new Sprite());
        const [draw, ...args] = drawings[kind](spec, active);
        draw(sprite.graphics, ...args);
        const bounds = sprite.getBounds();
        const left = Math.floor(bounds.x * scale) - 2;
        const top = Math.floor(bounds.y * scale) - 2;
        const width = Math.ceil((bounds.x + bounds.width) * scale) - left + 2;
        const height = Math.ceil((bounds.y + bounds.height) * scale) - top + 2;
        sprite.x = -left / scale;
        sprite.y = -top / scale;
        lease = await game.textureFromStaticGraphics(root, {
          width: width / scale, height: height / scale, density: scale * samples
        });
        const pixels = copyImageData2DPixels(lease.value.imageData);
        let binary = '';
        for (let i = 0; i < pixels.length; i += 16384) {
          binary += String.fromCharCode(...pixels.subarray(i, i + 16384));
        }
        result.push({ left, top, width, height, bytes: btoa(binary) });
      } finally {
        lease?.release();
        scope.dispose();
      }
    }
    return result;
  } finally {
    await game.dispose();
  }
}

async function bake() {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const imports = readFileSync(new URL('../vendor/importmap.json', import.meta.url), 'utf8');
  const server = await serve({ root });
  let browser;
  try {
    browser = await launch();
    const page = await browser.newPage();
    const url = server.url + 'bake.html';
    await page.route(url, route => route.fulfill({
      contentType: 'text/html', body: '<!doctype html><script type="importmap">' + imports + '</script><canvas></canvas>'
    }));
    await page.goto(url);
    const results = await page.evaluate(render, { scale, samples, requests: [...frames.values()] });
    let index = 0;
    for (const key of frames.keys()) frames.set(key, results[index++]);
  } finally {
    await browser?.close();
    await server.close();
  }
}
await bake();

// Average the supersampled, straight-sRGB texture in premultiplied linear light.
const linear = Array.from({ length: 256 }, (_, byte) => {
  const value = byte / 255;
  return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
});
const srgb = (value) => Math.min(255, Math.round(255 * (value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055)));
function place(atlas, atlasWidth, frame) {
  const pixels = Buffer.from(frame.bytes, 'base64');
  const width = frame.width * samples;
  for (let y = 0; y < frame.height; y++) {
    for (let x = 0; x < frame.width; x++) {
      const sum = [0, 0, 0, 0];
      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const at = ((y * samples + sy) * width + x * samples + sx) * 4;
          const alpha = pixels[at + 3] / 255;
          for (let channel = 0; channel < 3; channel++) sum[channel] += linear[pixels[at + channel]] * alpha;
          sum[3] += alpha;
        }
      }
      const alpha = sum[3];
      if (alpha === 0) continue;
      const at = ((frame.y + y) * atlasWidth + frame.x + x) * 4;
      for (let channel = 0; channel < 3; channel++) atlas[at + channel] = srgb(sum[channel] / alpha);
      atlas[at + 3] = Math.round(255 * alpha / (samples * samples));
    }
  }
}

function pngChunk(name, bytes) {
  const type = Buffer.from(name, 'ascii');
  const output = Buffer.alloc(bytes.length + 12);
  output.writeUInt32BE(bytes.length, 0);
  type.copy(output, 4);
  bytes.copy(output, 8);
  output.writeUInt32BE(crc32(output.subarray(4, -4)), output.length - 4);
  return output;
}

function png(width, height, atlas) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  const stride = width * 4;
  const scanlines = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const row = y * stride;
    const start = y * (stride + 1);
    scanlines[start] = 1; // Sub filtering compresses the RGBA changes along each row.
    for (let x = 0; x < stride; x++) scanlines[start + 1 + x] = atlas[row + x] - (x >= 4 ? atlas[row + x - 4] : 0);
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(scanlines, { level: 9 })), pngChunk('IEND', Buffer.alloc(0))]);
}

const atlasWidth = 1024;
let x = 1, y = 1, rowHeight = 0;
const packing = [...frames].sort((a, b) => b[1].height - a[1].height || b[1].width - a[1].width);
for (const [, frame] of packing) {
  if (x + frame.width + 1 > atlasWidth) {
    x = 1;
    y += rowHeight + 2;
    rowHeight = 0;
  }
  frame.x = x;
  frame.y = y;
  x += frame.width + 2;
  rowHeight = Math.max(rowHeight, frame.height);
}
const atlasHeight = y + rowHeight + 1;
const atlas = Buffer.alloc(atlasWidth * atlasHeight * 4);
for (const frame of frames.values()) place(atlas, atlasWidth, frame);
const table = [...frames].map(([key, { x, y, width, height, left, top }]) =>
  '  ' + JSON.stringify(key) + ': ' + JSON.stringify({ x, y, width, height, originX: left / scale, originY: top / scale, scale }));
writeFileSync(new URL('../art/mechanisms.png', import.meta.url), png(atlasWidth, atlasHeight, atlas));
writeFileSync(new URL('../src/art/mechanism-frames.mjs', import.meta.url),
  '// Generated by tools/bake-mechanisms.mjs.\nexport const atlasFrames = {\n' + table.join(',\n') + '\n};\n');
console.log(frames.size + ' frames, ' + atlasWidth + ' × ' + atlasHeight);
