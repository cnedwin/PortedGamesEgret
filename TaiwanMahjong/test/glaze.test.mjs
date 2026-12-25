import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';

test('trial A/B overrides readiness and the flying tile pool keeps no old tint', async () => {
  const { tintTile, glazeShader } = await import('../src/view.mjs');
  const { createShader2D } = await import('@egret/engine/shader2d');
  assert.equal((await createShader2D(glazeShader).ready).state, 'ready');
  const glaze = {};
  const tile = { material: null, setShaderParameter(name, color) { assert.equal(name, 'rim'); this.rim = color; } };
  tintTile(tile, glaze, false, -1, true);
  const ready = tile.rim;
  tintTile(tile, glaze, true, 0, true);
  const a = tile.rim;
  tintTile(tile, glaze, true, 1, true);
  assert.equal(new Set([ready, a, tile.rim]).size, 3);
  tintTile(tile, glaze, false, -1, false);
  assert.equal(tile.rim, undefined);
  assert.equal(tile.material, null);
  tintTile(tile, null, true, 1, true);
  assert.equal(tile.material, null);
});
