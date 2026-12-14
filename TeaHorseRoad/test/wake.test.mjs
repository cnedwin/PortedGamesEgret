import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';

const { Scene3D } = await import('@egret/engine/world3d');
const { createWake } = await import('../src/play/wake.mjs');

test('the ford wake spreads from the wheels, dissipates, and never persists across recovery', () => {
  const scene = new Scene3D();
  const truck = {
    vehicle: {
      wheels: Array.from({ length: 6 }, (_, i) => ({ grounded: true, contact: [i % 2 ? 1 : -1, 3, i - i % 2] })),
      speed: 12
    },
    driveState: { depth: 0 },
    resets: 0
  };
  const wake = createWake(scene, [truck], { depthAt: () => truck.driveState.depth });
  const { mesh } = wake;
  const step = n => { for (let i = 0; i < n; i++) wake.update(1 / 60); };
  step(10);
  assert.equal(mesh.visible, false);
  truck.driveState.depth = 0.6;
  step(10);
  assert.equal(mesh.visible, true);
  const { data: points } = mesh.geometry.getAttribute('position');
  const x = i => (points[i] + points[i+3] + points[i+6] + points[i+9]) / 4;
  assert.ok(x(0) < -1 && x(12) > 1);
  const span = x(12) - x(0);
  step(10);
  assert.ok(x(12) - x(0) > span);
  truck.vehicle.speed = 0;
  step(90);
  assert.equal(mesh.visible, false);
  truck.vehicle.speed = -4;
  step(240);
  assert.ok(points.every(Number.isFinite));
  assert.equal(mesh.visible, true);
  assert.equal(scene.children.length, 1);
  assert.equal(mesh.geometry.drawCount, 4 * 24 * 6);
  truck.resets++;
  truck.driveState.depth = 0;
  step(1);
  assert.equal(mesh.visible, false);
});
