import assert from 'node:assert/strict';
import test from 'node:test';
import '../vendor/node-register.mjs';
const { Sprite } = await import('@egret/engine');
const { createPerspectiveCamera3D } = await import('@egret/engine/world3d');
const { mountArmorReadout } = await import('../src/ui/targeting.mjs');

test('both armor bars follow their own tank and reset after damage, repair, loss and respawn', () => {
  const root = new Sprite(), scope = { use: node => node };
  const camera = createPerspectiveCamera3D({ fov: 36, near: .5, far: 110 });
  camera.setPosition(0, 12, 14);
  camera.lookAt(0, 0, 0);
  camera.updateViewMatrices();
  const first = { id:'p1', x:-2, z:0, hp:100, maxHp:100, alive:true };
  const second = { ...first, id:'p2', x:2, hp:34 };
  const updates = [first, second].map(tank => mountArmorReadout(root, scope, tank, 960, 540, 1));
  const draw = time => updates.forEach(update => update(camera, time));
  try {
    draw(0);
    const left = root.getChildAt(0), right = root.getChildAt(1);
    assert.ok(left.visible && right.visible && left.x < right.x);
    assert.equal(left.touchEnabled || left.touchChildren, false);
    assert.equal(right.getChildAt(1).scaleX, .34);
    assert.ok(left.getChildAt(2).visible && right.getChildAt(3).visible);
    first.hp = 30;
    second.shieldTimer = 2;
    draw(.1);
    assert.ok(left.getChildAt(3).visible && right.getChildAt(4).visible);
    assert.equal(left.getChildAt(1).scaleX, 1);
    draw(.5);
    assert.ok(left.getChildAt(1).scaleX > .3 && left.getChildAt(1).scaleX < 1);
    draw(.8);
    assert.equal(left.getChildAt(1).scaleX, .3);
    first.alive = false;
    draw(.9);
    assert.ok(!left.visible && right.visible);
    Object.assign(first,{alive:true,hp:100});
    draw(1);
    assert.ok(left.visible && left.getChildAt(2).visible && left.getChildAt(1).scaleX === 1);
    assert.equal(root.numChildren, 2);
  } finally { root.dispose(); }
});
