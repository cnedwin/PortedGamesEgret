import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';

const { createEngine, Sprite } = await import('@egret/engine');
const { paintMember, showStrain, strainInk } = await import('../src/view/paint.mjs');
const { materialButton } = await import('../src/view/workbench.mjs');

test('a timber choice leaves the display material free for the renderer', () => {
  const app = { say: id => id, kit: {
    text: () => ({}),
    button: () => Object.assign(new Sprite(), { setOn() {} })
  } };
  const button = materialButton(app, null, 'wood', { w: 160 }, () => {});
  button.setOn(true);
  assert.equal(button.materialId, 'wood');
  assert.equal(button.material, null);
  button.dispose();
});

test('danger stripes reverse with the load and leave both arrows intact after unloading', async t => {
  const engine = await createEngine({ host: { surface: {}, close() {}, setTimeout(fn, ms) {
    const id = setTimeout(fn, ms);
    return () => clearTimeout(id);
  } } });
  t.after(() => engine.dispose());
  const scope = engine.createScope(), ink = strainInk(scope);
  assert.deepEqual((await ink.ready).messages, []);
  const beam = engine.stage.addChild(paintMember('plank', 2));
  beam.x = beam.y = 20;
  beam.scaleX = beam.scaleY = 40;
  const frame = load => {
    showStrain(beam, load, ink);
    return engine.captureSharedFrame({ width: 150, height: 100 }).shaderRows;
  };
  assert.equal(frame(.7), undefined);
  assert.deepEqual(Array.from(frame(.71)).slice(0, 2), [1, 1]);
  assert.ok(beam.pull.visible && !beam.push.visible);
  assert.deepEqual(Array.from(frame(-.82)).slice(0, 2), [-1, 1]);
  assert.ok(beam.push.visible && !beam.pull.visible);
  assert.equal(frame(0), undefined);
  assert.equal(beam.push.material, null);
  assert.equal(beam.pull.material, null);
  scope.dispose();
});
