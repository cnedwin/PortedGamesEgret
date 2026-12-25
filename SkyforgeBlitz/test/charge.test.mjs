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
