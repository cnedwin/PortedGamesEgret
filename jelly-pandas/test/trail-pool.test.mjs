import assert from 'node:assert/strict';
import { test } from 'node:test';

await import('../vendor/node-register.mjs');
const { Scene3D, disposeSubtree3D } = await import('@egret/engine/world3d');
const { createGame } = await import('../src/sim.mjs');
const { createView } = await import('../src/view.mjs');

test('expired projectile trails can be reused beyond the pool capacity without stealing a fading ribbon', () => {
  const scene = new Scene3D();
  const view = createView(scene, { jelly: false, reflectionSize: 0 });
  const game = createGame({ seed: 7 });
  const trails = () => scene.children.filter(node => typeof node.pointCount === 'number');
  try {
    view.attach(game);
    for (let i = 0; i < 60; i++) {
      const bullet = { x: i % 4, y: 1, z: 2 };
      game.bullets.push(bullet);
      view.update(1 / 30, game);
      bullet.x += .4;
      view.update(1 / 30, game);
      game.bullets.length = 0;
      view.update(1 / 30, game);
      assert.ok(trails().some(t => t.visible && t.pointCount >= 3), 'bullet ' + i + ' leaves a fading trail');
      for (let frame = 0; frame < 8; frame++) view.update(1 / 30, game);
      assert.ok(trails().every(t => !t.visible));
    }
    assert.equal(trails().length, 1, 'sequential bullets share a single native trail');
    const panda = game.pandas[0];
    panda.rolling = true;
    view.update(1 / 30, game);
    panda.x += .4;
    view.update(1 / 30, game);
    panda.rolling = false;
    game.bullets.push({ x: 1, y: 1, z: 2 });
    view.update(1 / 30, game);
    assert.equal(trails().length, 2, 'a bullet must not overwrite the fading panda trail');
    assert.ok(trails().every(t => t.visible));
  } finally {
    disposeSubtree3D(scene);
  }
});
