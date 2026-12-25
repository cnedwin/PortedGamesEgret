import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { createHeightField3D, Object3D } = await import('@egret/engine/world3d');
const { createFlora } = await import('../src/world/flora.mjs');
const { planFlora } = await import('../src/world/floraPlan.mjs');
const { TILE } = await import('../src/world/land.mjs');
const { geography } = await import('../src/world/route.mjs');

test('transferred tile dressing preserves the tea hillside, obstacle layout and unload', () => {
  const x = 0, z = -1, columns = 97;
  const { heights } = geography.fillTile((x + 0.5) * TILE, (z + 0.5) * TILE, TILE, columns, 128);
  const field = createHeightField3D({ width: TILE, depth: TILE, columns, rows: columns, heights });
  // A tile as the stream gives it, with the centre of its height field.
  const tile = { x, z, center: [(x + 0.5) * TILE, (z + 0.5) * TILE], field, terrain: new Object3D() };
  const bodies = [], removed = [];
  const flora = createFlora(null, {
    createBody(body) { bodies.push(body); return body; },
    removeBody(body) { removed.push(body); }
  }, { quality: 'high' });
  const plan = planFlora(geography, x, z, TILE, field, 'high');
  const { matrices } = plan.tea[0].bushes;
  const transferred = structuredClone(plan, { transfer: [matrices.buffer] });
  assert.equal(matrices.byteLength, 0);
  flora.onTile(tile, 'load', transferred);
  assert.equal(bodies.length, 29);
  assert.equal(tile.terrain.children.length, 19);
  assert.ok(tile.terrain.children.some((mesh) => mesh.instanceMatrices === transferred.tea[0].bushes.matrices));
  assert.equal(tile.terrain.children.at(-1).castShadow, true);
  const signature = createHash('sha256').update(JSON.stringify(bodies));
  for (const mesh of tile.terrain.children) {
    signature.update(Buffer.from(mesh.instanceMatrices.buffer));
    if (mesh.instanceColors) signature.update(Buffer.from(mesh.instanceColors.buffer));
  }
  // Grade-aligned curving rows, widened paths between each group of five.
  // Keep each baseline exact. The original fixture serializes full-precision
  // obstacles alongside raw Float32 transforms. On Windows x64 both the
  // previous engine (bf18c6c9) and 7.5.0 give the same distinct byte stream.
  const expected = process.platform === 'win32' && process.arch === 'x64'
    ? '02f17b850c5c95bb7f5534e870aa50a96eab3f5e9de4dc49de18df09b25192f2'
    : '4675cd886ce1d4578a584d244b63946e292c264afdddddc4e74439f3eb0c01f1';
  assert.equal(signature.digest('hex'), expected);
  flora.onTile(tile, 'unload');
  assert.deepEqual(removed, bodies);
  assert.equal(tile.terrain.children.length, 0);
  assert.deepEqual(flora.obstacles(0, 0, 500), []);
});
