import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
const { blocksChaseCamera } = await import('../src/view.mjs');

test('chase camera clips a trailing driver without hiding the pack ahead, a parallel kart or another road', () => {
  const driver = Object.freeze({ x: 100, y: 4, z: 15 });
  const behind = [100, 6.75, 8];
  const blocks = (x, y, z, hidden) => blocksChaseCamera(behind, driver, { x, y, z }, hidden);
  assert.equal(blocksChaseCamera(behind, driver, driver), false);
  assert.equal(blocks(99.6, 4, 10), true);
  assert.equal(blocks(100.7, 4, 15), false);
  assert.equal(blocks(100, 4, 19), false);
  assert.equal(blocks(102.3, 4, 12), false);
  assert.equal(blocks(100, -2, 10), false);
  assert.equal(blocks(100, 10, 10), false);
  assert.equal(blocks(100, 4, 2), false);
  assert.equal(blocks(101.55, 4, 11, false), false);
  assert.equal(blocks(101.55, 4, 11, true), true);
  assert.equal(blocks(101.95, 4, 11, true), false);
});

test('the same sight line follows a rotated camera and immediately releases on looking back', () => {
  const driver = { x: 0, y: 0, z: 0 };
  const rival = { x: -3, y: 0, z: 3 };
  assert.equal(blocksChaseCamera([-5, 2.75, 5], driver, rival), true);
  assert.equal(blocksChaseCamera([5, 2.75, -5], driver, rival, true), false);
  assert.equal(blocksChaseCamera([0, 2.75, 0], driver, rival), false);
});
