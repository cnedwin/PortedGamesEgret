// Retain the last painting. createImageBitmap takes a snapshot without
// clearing that surface, so the next change can reuse the retained painting.
import { loadMapAssets, paintCounty } from './paint.mjs';
import { mapInput } from './map-request.mjs';

let context, daylight;
let previous = 0;

async function render({ id, visible, request }) {
  clearTimeout(preload);
  await loadMapAssets();
  const start = performance.now();
  const { width, height, transform } = request;
  if (!context || context.canvas.width !== width || context.canvas.height !== height) {
    const canvas = new OffscreenCanvas(width, height);
    // There is frequent readback for presentation, including small crops.
    context = canvas.getContext('2d', { willReadFrequently: true });
    daylight = {};
    previous = 0;
  }
  if (!context || context.isContextLost?.()) throw new Error('Map surface unavailable');
  context.setTransform(...transform);
  const change = paintCounty(context, { ...mapInput(request), daylight });
  // A skipped frame changed our retained pixels but never reached the viewer.
  // In that case even a cache hit must send the complete latest painting.
  const area = previous && visible === previous ? change : { x: 0, y: 0, w: width, h: height };
  previous = id;
  let bitmap;
  try {
    if (area) bitmap = await createImageBitmap(context.canvas, area.x, area.y, area.w, area.h);
    if (context.isContextLost?.()) throw new Error('Map surface lost during drawing');
    self.postMessage({ id, area, bitmap, workerMs: performance.now() - start }, bitmap ? [bitmap] : []);
  } catch (error) {
    bitmap?.close();
    throw error;
  }
}

const fail = error => self.postMessage({ error: String(error?.message ?? error) });
// Let the title's first frame and its own images run first. Entering the
// county immediately bypasses this delay and joins the same asset promise.
const preload = setTimeout(() => { void loadMapAssets().catch(fail); }, 750);
self.onmessage = event => { void render(event.data).catch(fail); };
self.onmessageerror = () => fail('Map request could not be decoded');
