import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
const { Scene3D, checkSdfGeometry3D } = await import('@egret/engine/world3d');
const { createOverlay } = await import('../src/view/overlay.mjs');
const { portraitInjury } = await import('../src/hud.mjs');

test('all four brush corners stay on their tile and share one casting', () => {
  const scene = new Scene3D();
  const overlay = createOverlay(scene, { w: 5, h: 5 });
  overlay.cursor(2, 2);
  overlay.update(Math.PI / 10);
  scene.updateWorldMatrices();
  const corners = [];
  scene.traverse(m => { if (m.name === 'cursor-brush') corners.push(m); });
  assert.equal(corners.length, 4);
  const mesh = corners[0].geometry;
  assert.ok(mesh.index.data.length / 3 <= 96);
  assert.deepEqual(checkSdfGeometry3D(mesh).thin, []);
  for (const corner of corners) {
    assert.equal(corner.geometry, mesh);
    const positions = mesh.getAttribute('position').data;
    const [sx, sz] = corner.userData.dir;
    for (let i = 0; i < positions.length; i += 3) {
      const [x,,z] = corner.localToWorld([], positions.subarray(i, i + 3));
      assert.ok(x * sx > 0 && x * sx < 1 && z * sz > 0 && z * sz < 1);
    }
  }
  overlay.dispose();
  assert.equal(mesh.isDisposed, true);
  assert.equal(scene.children.length, 0);
});

test('injuries are visible below half strength and hidden by fog of war', () => {
  assert.deepEqual([100, 50, 25, 0, undefined].map(hp => portraitInjury(hp)), [0, 0, .5, 1, 0]);
  assert.equal(portraitInjury(0, true), 0);
});

test('a recycled combat number stays above newly created badges without moving logical slots', async t => {
  const { Sprite } = await import('@egret/engine');
  const { getDrawOrder } = await import('@egret/engine/display');
  const { showBattleNumber } = await import('../src/hud.mjs');
  const layer = new Sprite();
  t.after(() => layer.dispose());
  const first = layer.addChild(new Sprite()), next = layer.addChild(new Sprite());
  showBattleNumber(first, 1);
  showBattleNumber(next, 2);
  const badge = layer.addChild(new Sprite());
  assert.deepEqual(getDrawOrder(layer), [badge, first, next]);
  first.visible = false;
  showBattleNumber(first, 3);
  assert.deepEqual(getDrawOrder(layer), [badge, next, first]);
  assert.equal(layer.getChildAt(0), first);
  assert.equal(first.visible, true);
});
