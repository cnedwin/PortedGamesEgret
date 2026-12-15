import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pacePedal } from '../src/play/pace.mjs';

test('a slide holds the chosen pace while the driver steers, then lets go immediately', () => {
  const p = pacePedal();
  const gas = { throttle:1, brake:0, steer:.28, handbrake:false, holdSpeed:true };
  assert.equal(p.apply(gas,10).steer,gas.steer);
  assert.equal(p.target,36);
  assert.equal(p.apply(gas,8).throttle,1);
  assert.equal(p.apply(gas,12).throttle,0);
  assert.ok(p.apply(gas,12).brake>0);
  const off = { ...gas, throttle:0 };
  assert.equal(p.apply(off,14),off);
  assert.equal(p.target,0);
  p.apply(gas,0);
  assert.equal(p.target,16);
  for (const action of [{brake:.2},{holdSpeed:false},{handbrake:true}]) {
    p.apply(gas,12);
    const input = { ...gas, ...action };
    assert.equal(p.apply(input,12),input);
    assert.equal(p.target,0);
  }
});
