// Run separately from timing probes. Compare the worker against the original
// image path byte for byte, including the edge texels of each cropped face.
import assert from 'node:assert/strict';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, launch, serve } from '../../tools/lib/browser.mjs';

const game = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const server = await serve();
let browser;
try {
  browser = await launch({ nativeGpu: process.argv.includes('--gpu') });
  const page = await browser.newPage();
  await page.goto(server.url + relative(ROOT, game).replaceAll('\\', '/') + '/style.css');
  const result = await page.evaluate(async () => {
    const { portraitPixels } = await import('./src/portrait-pixels.mjs');
    const cancel = new AbortController();
    const counts = [];
    for (const name of ['crew', 'complexion', 'companions']) {
      const url = new URL('./assets/' + name + '.jpg', location.href);
      const tiles = name === 'crew';
      const parts = await portraitPixels(url, tiles, cancel.signal);
      if (!parts) throw Error('Worker unavailable');
      const pic = await createImageBitmap(await (await fetch(url)).blob());
      const ctx = new OffscreenCanvas(pic.width, pic.height).getContext('2d', { willReadFrequently: true });
      ctx.drawImage(pic, 0, 0);
      for (const [id, part] of parts.entries()) {
        const ref = tiles ? ctx.getImageData(Math.round(443.5 * (id % 4)), Math.round(443.5 * Math.floor(id / 4)), 442, 442)
          : ctx.getImageData(0, 0, pic.width, pic.height);
        if (part.length !== ref.data.length || !part.every((p, n) => p === ref.data[n])) throw Error(name + '/' + id);
      }
      counts.push(parts.length);
      pic.close();
    }
    cancel.abort();
    if (await portraitPixels('missing', true, cancel.signal)) throw Error('Late decode');
    return counts;
  });
  assert.deepEqual(result, [8, 1, 1]);
  console.log('Crew tiles and full character maps match the decoded source pixels');
} finally {
  await browser?.close();
  await server.close();
}
