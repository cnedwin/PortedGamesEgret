import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import '../vendor/node-register.mjs';

const { paintTerrain, terrainColumns } = await import('../web/jyx2/scene/native-world-terrain.mjs');
const { chunkSize } = await import('../web/jyx2/scene/world-terrain-stream.mjs');
const edge = chunkSize * 12 + 4;

function fixture() {
  let seed = 725;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const width = 53, height = 51;
  const grain = Array.from({ length: 3 }, () => Float32Array.from({ length: 4096 }, random));
  const biomes = Uint8Array.from({ length: width * height * 4 }, (_, i) =>
    i % 4 === 2 || random() < .35 ? Math.floor(random() * 256) : 0);
  const path = { width: width * 4, height: height * 4, data: new Uint8Array(width * height * 64) };
  for (let i = 0; i < path.data.length; i += 4) if (random() < .1) path.data[i] = Math.floor(random() * 256);
  const columns = terrainColumns();
  return (out, x, y, start = 0, end = edge) =>
    paintTerrain({ width, height, biomes }, path, grain, columns, out, x, y, start, end);
}

test('terrain RGBA matches the original painter across strips, gutters and clipped map edges', () => {
  const paint = fixture();
  const hash = createHash('sha256');
  for (const [x,y] of [[0,0], [24,0], [24,24], [48,24], [48,48], [24,0]]) {
    const pixels = new Uint8Array(edge * edge * 4);
    for (let row = 0; row < edge; row += 7) paint(pixels, x, y, row, Math.min(row + 7, edge));
    hash.update(pixels);
  }
  // Captured from the previous scalar implementation at identical density.
  assert.equal(hash.digest('hex'), 'ce6bd574c04958e9d9255e374a732687486bb0cc5d733de769ebc8f2932ee92e');
});

test('an intervening chunk cannot pollute a partially painted scanline band', () => {
  const paint = fixture();
  const whole = new Uint8Array(edge * edge * 4);
  const partial = new Uint8Array(whole.length);
  paint(whole, 0, 0);
  paint(partial, 0, 0, 0, 15);
  assert.ok(partial.subarray(15 * edge * 4).every(byte => byte === 0));
  paint(new Uint8Array(whole.length), 24, 0, 0, 15);
  paint(partial, 0, 0, 15, edge);
  assert.equal(Buffer.compare(partial, whole), 0);
});
