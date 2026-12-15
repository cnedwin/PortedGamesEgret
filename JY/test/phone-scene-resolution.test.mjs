import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { phoneSceneRatio } = await import('../web/jyx2/scene/world3d-renderer.mjs');

test('dense phone targets preserve the viewport and cap scene size in either orientation', () => {
  function size(w, h, budget) {
    const ratio = phoneSceneRatio(w, h, 3, budget);
    return [Math.round(w * ratio), Math.round(h * ratio)];
  }
  assert.deepEqual(size(932, 320), [2796, 960]);
  assert.deepEqual(size(320, 932), [960, 2796]);
  assert.deepEqual(size(932, 320, 2_160_000), [2508, 861]);
  assert.deepEqual(size(320, 932, 2_160_000), [861, 2508]);
  assert.deepEqual(size(320 * 16 / 9, 320, 1_700_000), [1707, 960]);
  assert.ok(phoneSceneRatio(960, 450, 4) ** 2 * 960 * 450 <= 2_800_001);
  assert.ok(phoneSceneRatio(1320, 250, 4) * 1320 <= 3200);
});

test('the existing desktop, tablet and 1x/2x sizing paths remain available', () => {
  for (const [w, h, dpr] of [[1024, 768, 3], [375, 0, 3], [0, 350, 3], [932, 320, 2], [390, 840, 1]]) {
    assert.equal(phoneSceneRatio(w, h, dpr), 0);
  }
});
