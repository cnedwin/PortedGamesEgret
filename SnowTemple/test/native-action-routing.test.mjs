import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
const { createInput, DEFAULT_KEYS } = await import('../src/input.mjs');

test('Egret input actions consume native contacts, key bindings and touch controls without browser globals', () => {
  const input = createInput({ ...DEFAULT_KEYS });
  const mouse = { pointerId: 1, pointerType: 'mouse' };
  const contact = (kind, session, buttons) => input.contact({ kind, contact: { session, buttons, globalX: .7, globalY: .3 } });
  const read = () => input.sample({ x: 0, z: 0 }, null);
  input.keyboard.press('Key:KeyW');
  contact('begin', mouse, 2);
  contact('move', mouse, 3);
  assert.equal(read().guard, true);
  assert.equal(read().charge, true);
  assert.equal(read().mz, -1);
  contact('move', mouse, 1);
  assert.equal(read().guard, false);
  assert.deepEqual(input.pointer, { x: .7, y: .3, seen: true });
  contact('cancel', mouse, 1);
  assert.equal(read().charge, false);
  assert.equal(read().mz, -1);
  input.keyboard.releaseAll();
  assert.equal(read().mz, 0);
});

test('the Egret bindings capture keys and mouse from the settings without charging an attack', () => {
  const input = createInput({ ...DEFAULT_KEYS });
  input.setEnabled(false);
  let assigned, cancelled;
  input.ask(code => { assigned = code; }, code => { cancelled = code; });
  input.keyboard.press('Key:Tab');
  assert.equal(cancelled, 'Tab');
  input.ask(code => { assigned = code; });
  input.rebindPointer({ kind: 'begin', contact: { session: { pointerId: 1, pointerType: 'mouse' }, buttons: 2 } });
  assert.equal(assigned, 'Mouse2');
  input.setEnabled(true);
  assert.equal(input.sample({ x: 0, z: 0 }, null).attack, false);
});
