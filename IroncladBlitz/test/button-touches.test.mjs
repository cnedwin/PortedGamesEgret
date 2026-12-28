import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
const { createEngine, Sprite } = await import('@egret/engine');
const { bindButtonTouches } = await import('../src/ui/button-touches.mjs');

test('an outgoing screen disarms its held touch before a stationary release can activate it', async t => {
  const engine = await createEngine({ host: {
    surface: {}, start() {}, stop() {}, async close() {}, setTimeout() { return () => {}; }
  } });
  const canvas = new EventTarget();
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 });
  globalThis.window = canvas;
  globalThis.document = new EventTarget();
  const root = engine.stage.addChild(new Sprite());
  const face = root.addChild(new Sprite());
  face.hitArea = { x: 0, y: 0, width: 40, height: 40 };
  face.touchEnabled = true;
  let activations = 0;
  const button = {
    enabled: true, pressed: false,
    press() { this.pressed = true; },
    release() { if (this.pressed) activations++; this.pressed = false; },
    setEnabled(on) { this.enabled = on; if (!on) this.pressed = false; }
  };
  const buttons = new Map([[face, button]]);
  const input = bindButtonTouches({ overlayCanvas: canvas, game: engine, stage: { width: 100, height: 100 } }, () => ({ buttons }));
  t.after(async () => { input.dispose(); delete globalThis.window; delete globalThis.document; await engine.dispose(); });
  const send = type => canvas.dispatchEvent(Object.assign(new Event(type), {
    pointerId: 1, pointerType: 'touch', clientX: 12, clientY: 12
  }));
  send('pointerdown');
  assert.equal(input.holding, true);
  engine.stage.removeChild(root);
  assert.equal(input.holding, false);
  assert.equal(button.pressed, false);
  engine.stage.addChild(root);
  send('pointerup');
  assert.equal(activations, 0);
  send('pointerdown');
  send('pointerup');
  assert.equal(activations, 1);
});
