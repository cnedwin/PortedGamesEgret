import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';

register('../tools/egret-resolve.mjs', import.meta.url);
const { SECTS } = await import('../src/data/sects.mjs');
const { createBuilding } = await import('../src/view/buildings.mjs');
const { hallArt } = await import('../src/view/hall-art.mjs');
const { batchSeatBuilding } = await import('../src/view/seat-batches.mjs');

// Sample the skyline from the front in half-metre strips. Ignore colours,
// UVs and changes smaller than a quarter metre in the height of each strip.
function profile(hall) {
  const strips = new Array(25).fill(0);
  hall.traverse(({ geometry }) => {
    if (!geometry) return;
    const p = geometry.getAttribute('position').data;
    for (let i = 0; i < p.length; i += 3) {
      const strip = Math.round(p[i] * 2) + 12;
      strips[strip] = Math.max(strips[strip], Math.round(p[i + 1] * 4));
    }
  });
  return strips.join('/');
}

test('every sect has a distinct roof silhouette before and after adding an upper floor', () => {
  assert.deepEqual(Object.keys(hallArt).sort(), SECTS.map(s => s.id).sort());
  for (const level of [1, 4]) {
    const seen = new Map();
    for (const {id} of SECTS) {
      const model = createBuilding('hall', level, id, 'high');
      assert.equal(model.lanterns.length, 2, id);
      const hall = batchSeatBuilding(model);
      const line = profile(hall);
      assert.ok(!seen.has(line), id + ' shares a skyline with ' + seen.get(line));
      seen.set(line, id);
      let triangles = 0, batches = 0;
      hall.traverse(({ geometry }) => {
        if (!geometry) return;
        triangles += geometry.index.data.length / 3;
        batches++;
      });
      assert.ok(triangles < 25000 && batches <= 3, id);
    }
  }
});
