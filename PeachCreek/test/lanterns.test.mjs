import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';

const { createEngine, Sprite } = await import('@egret/engine');
const { createView } = await import('../src/view.mjs');

test('the lantern wash follows the map layer, leaves labels alone, and releases it at noon', async t => {
  const engine = await createEngine({ host: { surface: {}, close() {}, setTimeout(fn, ms) {
    const timer = setTimeout(fn, ms);
    return () => clearTimeout(timer);
  } } });
  t.after(() => engine.dispose());
  const scope = engine.createScope(), world = engine.stage.addChild(new Sprite());
  const view = createView({
    scope, world, screen: { x: 0, y: 0 },
    sprite(paint, parent) {
      const node = parent.addChild(new Sprite());
      paint?.(node.graphics);
      return node;
    },
    text() { return {}; }
  });
  const map = world.getChildAt(0), walking = map.getChildAt(0);
  walking.graphics.beginFill(0xffffff).drawRect(0, 0, 40, 40).endFill();
  const frame = () => engine.captureSharedFrame({ width: 200, height: 200 });
  view.setWeather(1, 1);
  const ink = walking.material;
  assert.deepEqual((await ink.ready).messages, []);
  assert.deepEqual([...frame().shaderRows], [1480, 1025, 1190, 1]);
  assert.equal(map.getChildAt(map.numChildren - 1).material, null);
  view.setCamera(-2, -3, 1.2);
  view.setWeather(1, .5);
  assert.equal(walking.material, ink);
  assert.deepEqual([...frame().shaderRows], [1480, 1025, 1190, .5]);
  view.setWeather(1, 0);
  assert.equal(walking.material, null);
  assert.equal(frame().shaderRows, undefined);
  scope.dispose();
});
