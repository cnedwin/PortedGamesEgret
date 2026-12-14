// Authoring tool. The 12 km relief is static; 5 cm precision is well below
// one screen pixel on a peak. Store that once instead of sampling every boot.
import '../vendor/node-register.mjs';
import { fileURLToPath } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
const { geography } = await import('../src/world/route.mjs');
const { grassPixels, rockPixels, soilPixels, snowPixels } = await import('../src/art/textures.mjs');
const dir = fileURLToPath(new URL('../assets/terrain/', import.meta.url));
await mkdir(dir, { recursive: true });
const heights = geography.fillBackdrop(140, -2100, 12000, 201);
const buffer = Buffer.alloc(heights.length * 2);
heights.forEach((h,i) => buffer.writeInt16LE(Math.round(h * 20), 2*i));
await writeFile(dir+'relief.bin',buffer);
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const layers = { lush: grassPixels(320,'lush'), dry: grassPixels(320,'dry'), alpine: grassPixels(320,'alpine'),
    soil: soilPixels(512), rock: rockPixels(384), snow: snowPixels(320) };
  for (const [key, { width, height, data }] of Object.entries(layers)) {
    const encoded = await page.evaluate(({width,height,pixels}) => {
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.canvas.width=width;
      ctx.canvas.height=height;
      const input = new ImageData(Uint8ClampedArray.from(atob(pixels), ch=>ch.charCodeAt(0)),width,height);
      ctx.putImageData(input,0,0);
      return ctx.canvas.toDataURL('image/webp',0.94).split(',')[1];
    }, {width,height,pixels:Buffer.from(data).toString('base64')});
    await writeFile(dir + key + '.webp',Buffer.from(encoded,'base64'));
  }
} finally { await browser.close(); }
