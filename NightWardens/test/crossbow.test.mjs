import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
import { createWorld, turretStats } from '../src/sim/world.mjs';

test('the next chain shot uses the hasted interval and keeps a static cue in reduced motion', async () => {
  const { bowCharge, chargeShader } = await import('../src/view/crossbow.mjs');
  const { createShader2D } = await import('@egret/engine/shader2d');
  const world = createWorld({ wards: { haste: 1, chain: 1 } });
  world.turret.shots = 3;
  world.turret.cooldown = turretStats(world).interval / 2;
  assert.deepEqual(bowCharge(world, false), [.5, 1]);
  assert.deepEqual(bowCharge(world, true), [0, 1]);
  world.turret.shots++;
  world.turret.cooldown = 0;
  assert.deepEqual(bowCharge(world, false), [1, 0]);
  assert.equal((await createShader2D(chargeShader).ready).state, 'ready');
});
