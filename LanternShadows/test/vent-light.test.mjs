import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { VENT, ventState } from '../src/rules/act.mjs';

test('the offset grate heats in the warning window and goes dark after fire', async () => {
  const { ventHeat, ventShader } = await import('../src/vent-light.mjs');
  const { createShader2D } = await import('@egret/engine/shader2d');
  assert.equal((await createShader2D(ventShader).ready).state, 'ready');
  const vent = { offset: .9 };
  const ignite = VENT.period - VENT.on - vent.offset;
  function sample(t, reduce = false) {
    vent.state = ventState(vent, t);
    return ventHeat(vent, t, reduce);
  }
  assert.equal(sample(ignite - VENT.warn - .01), 0);
  assert.ok(sample(ignite - .01) > sample(ignite - VENT.warn + .01));
  assert.equal(sample(ignite - .01, true), sample(ignite - VENT.warn + .01, true));
  assert.equal(sample(ignite + .01), 1);
  assert.equal(sample(ignite + VENT.on + .01), 0);
});
