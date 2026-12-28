import assert from 'node:assert/strict';
import { test } from 'node:test';
import { heldShotPower } from '../src/sim/charge.mjs';

test('power rises once in 2.35s and stays at full until release', () => {
  assert.equal(heldShotPower(0), 6);
  assert.equal(heldShotPower(1), 46);
  assert.equal(heldShotPower(2.35), 100);
  for (const hz of [12, 30, 60, 120]) {
    let before = 6;
    for (let i = 0; i < hz * 10; i++) {
      const power = heldShotPower(i / hz);
      assert.ok(before <= power && power <= 100);
      before = power;
    }
    assert.equal(before, 100);
  }
});

test('a tapped preset stays exact, then charges from that mark only after the grace interval', () => {
  assert.equal(heldShotPower(.32, 78), 78);
  assert.equal(heldShotPower(.37, 78), 80);
  assert.equal(heldShotPower(2, 78), 100);
  assert.equal(heldShotPower(20, 100), 100);
});

test('fire and drag charges are cancelled on stage exit or context loss, never by same-stage reparenting', async t => {
  await import('../vendor/node-register.mjs');
  const { Sprite, createEngine } = await import('@egret/engine');
  const { watchAim } = await import('../src/ui/aim-interruption.mjs');
  const engine = await createEngine({ host: { surface: {}, start(){}, stop(){}, async close(){}, setTimeout(){ return () => {}; } } });
  t.after(() => engine.dispose());
  const a = engine.stage.addChild(new Sprite()), b = engine.stage.addChild(new Sprite());
  const fire = a.addChild(new Sprite()), aim = b.addChild(new Sprite());
  const world = new EventTarget(), overlay = new EventTarget();
  for (const key of ['window', 'document']) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value: new EventTarget() });
    t.after(() => { if (old) Object.defineProperty(globalThis, key, old); else delete globalThis[key]; });
  }
  let lost = 0;
  const guard = watchAim(aim, fire, world, overlay, () => lost++);
  b.addChild(fire);
  assert.equal(lost, 0);
  b.removeChild(fire);
  for (const canvas of [world, overlay]) canvas.dispatchEvent(new Event('webglcontextlost'));
  document.hidden = true;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(lost, 4);
  guard.dispose();
  b.removeChild(aim);
  window.dispatchEvent(new Event('blur'));
  assert.equal(lost, 4);
  aim.dispose();
  fire.dispose();
});
