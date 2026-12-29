import assert from 'node:assert/strict';
import { test } from 'node:test';

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { createImageData2D } = await import('@egret/engine');
const { coastMaterials, loadCityWalls } = await import('../src/view/sea-pigments.mjs');

test('out-of-order harbour artwork never overwrites stone, fallback tiles or an earlier delivery', async () => {
  const { quay } = coastMaterials(true);
  const { data, width } = quay.map.source;
  const size = width * width * 4;
  const base = data.slice(0, size / 2);
  const requests = new Map();
  const released = [];
  const pending = loadCityWalls(
    {
      loadTexture(url) {
        return new Promise((resolve) => requests.set(new URL(url).pathname.split('/').pop(), resolve));
      },
    },
    quay,
  );
  assert.equal(requests.size, 2);
  function deliver(sheet, value) {
    const imageData = createImageData2D({
      width,
      height: width,
      pixels: new Uint8Array(size).fill(value),
      format: 'rgba8unorm',
      colorSpace: 'srgb',
      alphaMode: 'straight',
      origin: 'top-left',
    });
    requests.get(sheet)({ value: { imageData }, release: () => released.push(sheet) });
  }
  const offset = size * 1.5;
  assert.ok(data.subarray(offset).every((v, i) => i % 4 !== 3 || v === 255));
  deliver('harbour-craft.webp', 79);
  await Promise.resolve();
  assert.ok(data.subarray(offset).every((v) => v === 79));
  deliver('harbour-walls.webp', 123);
  await pending;
  assert.deepEqual(data.slice(0, base.length), base);
  assert.ok(data.subarray(base.length, offset).every((v) => v === 123));
  assert.ok(data.subarray(offset).every((v) => v === 79));
  assert.deepEqual(released, ['harbour-craft.webp', 'harbour-walls.webp']);
});
