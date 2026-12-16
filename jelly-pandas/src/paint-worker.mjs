import { gardenPixels } from './garden-pixels.mjs';

const pixels = gardenPixels();
self.postMessage(pixels, [pixels.buffer]);
