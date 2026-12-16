import '../vendor/node-register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { Scene3D } = await import('@egret/engine/world3d');
const { createTroops } = await import('../src/view3d/troops.mjs');

test('each escort keeps both soles planted while turning or leaning at rest', () => {
  for (const quality of ['low', 'high']) {
    const scene = new Scene3D();
    const troops = createTroops(scene, { quality, capacity: 12 });
    const ground = 1.5;
    const pose = (lean, phase, gaze) => {
      troops.begin();
      // Hold height and heading constant to isolate individual builds and stances.
      for (const seed of [-6, -4, 4, 6]) troops.add('sword', 0, ground, seed, 1.18, [0.1, 0.4, 0.2], lean, 1.6, phase, 0, null, 0, gaze, seed);
      troops.end();
      const boots = scene.getObjectByName('troops-boot-plain');
      const bodies = scene.getObjectByName('troops-sword-plain');
      assert.equal(boots.count, 8);
      assert.equal(bodies.count, 4);
      const widths = new Set();
      const points = boots.geometry.getAttribute('position').data;
      for (let i = 0; i < boots.count; i++) {
        const m = boots.instanceMatrices,
          offset = i * 16;
        let bottom = Infinity;
        for (let j = 0; j < points.length; j += 3) {
          const h = m[offset + 1] * points[j] + m[offset + 5] * points[j + 1] + m[offset + 9] * points[j + 2] + m[offset + 13];
          bottom = Math.min(bottom, h);
        }
        assert.ok(Math.abs(bottom - ground) < 1e-6, quality + ' foot ' + i + ' at ' + bottom);
      }
      for (let i = 0; i < bodies.count; i++) {
        const m = bodies.instanceMatrices,
          offset = i * 16;
        widths.add(Math.hypot(m[offset], m[offset + 1], m[offset + 2]).toFixed(3));
      }
      assert.equal(widths.size, 4);
      return boots.instanceMatrices.slice(0, 16 * boots.count);
    };
    assert.deepEqual(pose(0.03, 0, 0.25), pose(0.19, 1.5, -0.35), 'no sliding during an idle animation');
  }
});
