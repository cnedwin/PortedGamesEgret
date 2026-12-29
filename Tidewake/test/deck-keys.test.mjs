import assert from 'node:assert/strict';
import test from 'node:test';
import { deckKeys } from '../src/deck-keys.mjs';
await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { createInputActions } = await import('@egret/engine/kit');

function controls() {
  const actions = createInputActions({
    port: { bindings: ['Key:KeyQ', 'Pad:leftShoulder'] },
    starboard: { bindings: ['Key:KeyE', 'Key:Space', 'Pad:rightShoulder'] },
    interact: { bindings: ['Key:KeyF', 'Pad:a'] },
  });
  const taps = new Set();
  return { taps, actions, keys: deckKeys(actions, taps) };
}

test('finishing a duel never fires the same held shoulder or cut key at sea', () => {
  for (const binding of ['Key:KeyE', 'Key:Space', 'Pad:rightShoulder']) {
    const { actions, taps, keys } = controls();
    actions.press(binding);
    keys.latch(true, false);
    assert.ok(taps.has('starboard'));
    keys.cross();
    keys.latch(false, false);
    assert.equal(taps.size, 0);
    assert.ok(!keys.pressed('starboard'));
    actions.press('Key:KeyQ');
    assert.ok(keys.pressed('port'));
    actions.release(binding);
    actions.press(binding);
    assert.ok(keys.pressed('starboard'));
    keys.dispose();
  }
});

test('a quick guard, shot or dodge is held until the fixed step, a grapple is not a dodge', () => {
  const { actions, taps, keys } = controls();
  actions.press('Key:KeyF');
  keys.cross();
  keys.latch(true, true);
  assert.equal(taps.size, 0);
  actions.release('Key:KeyF');
  actions.endFrame();
  for (const key of ['Key:KeyQ','Key:KeyE','Key:KeyF']) {
    actions.press(key);
    actions.release(key);
  }
  keys.latch(true, false);
  actions.endFrame();
  assert.deepEqual([...taps], ['port','starboard','interact']);
  taps.clear();
  keys.latch(false, false);
  assert.equal(taps.size, 0);
  keys.dispose();
});
