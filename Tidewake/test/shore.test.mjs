import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createShore, stepShore, groundHeight } from '../src/sim/shore.mjs';

function approach(s) {
  for (let step = 0; step < 420 && !s.near; step++) {
    const dx = s.target.x - s.player.x,
      dz = s.target.z - s.player.z;
    const mag = Math.hypot(dx, dz);
    const x = dx / mag,
      z = dz / mag;
    stepShore(s, { x, z });
  }
  assert.ok(s.near);
}
function chest() {
  const s = createShore(0, 0, 0);
  for (let i = 0; i < 2; i++) {
    approach(s);
    stepShore(s, { interact: true });
  }
  approach(s);
  for (let i = 0; i < 500 && s.wait < 2; i++) stepShore(s, {});
  assert.ok(!s.low && s.wait >= 2);
  return s;
}

test('all four walking routes can be finished with any companion at every initial tide', () => {
  for (let port = 0; port < 4; port++)
    for (let companion = 0; companion < 8; companion++)
      for (let day = 0; day < 8; day++) {
        const s = createShore(port, companion, day);
        for (let i = 0; i < 3; i++) {
          assert.equal(s.stage, i);
          approach(s);
          stepShore(s, { interact: true });
          if (i < 2) assert.equal(s.stage, i + 1);
        }
        for (let i = 0; i < 245 && !s.done; i++) stepShore(s, {});
        assert.equal(s.done, true);
        assert.equal(s.stage, 3);
        const before = structuredClone(s);
        stepShore(s, { interact: true, x: 1 });
        assert.deepEqual(s, before);
      }
});

test('a high tide hook is released if the player moves away, and can be set again', () => {
  const s = chest();
  stepShore(s, { interact: true });
  assert.ok(s.hooked);
  for (let i = 0; i < 55; i++) stepShore(s, { z: 1 });
  assert.ok(!s.hooked);
  for (let i = 0; i < 230; i++) stepShore(s, {});
  assert.ok(!s.done);
  approach(s);
  stepShore(s, { interact: true });
  for (let i = 0; i < 245 && !s.done; i++) stepShore(s, {});
  assert.ok(s.done);
});

test('only a fresh input in range can inspect a clue', () => {
  const s = createShore(1);
  stepShore(s, { interact: true });
  assert.equal(s.message, 'follow');
  for (let i = 0; i < 145; i++) {
    const dx = s.target.x - s.player.x,
      dz = s.target.z - s.player.z;
    stepShore(s, { x: dx, z: dz, interact: true });
  }
  assert.ok(s.near);
  assert.equal(s.stage, 0);
  stepShore(s, {});
  stepShore(s, { interact: true });
  assert.equal(s.stage, 1);
});
test('the walking boundary holds, and the chest is in shallow water', () => {
  for (let port = 0; port < 4; port++) {
    const s = createShore(port);
    for (let i = 0; i < 1500; i++) {
      stepShore(s, { x: Math.cos(i * 0.003), z: Math.sin(i * 0.003) });
      const { x, z } = s.player;
      assert.ok(Math.hypot(x / 9.4, z / 10.55) <= 1.000001);
      assert.ok(groundHeight(s, x, z) > 0);
    }
    const last = s.sites[2];
    assert.ok(groundHeight(s, last.x, last.z) < 0.15);
  }
});

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { Scene3D, createPerspectiveCamera3D } = await import('@egret/engine/world3d');
const { createShoreView } = await import('../src/view/shore.mjs');
test('every island has finite mesh data and reuses its meshes while walking', () => {
  for (let port = 0; port < 8; port++) {
    const s = createShore(port % 4, 0, 0, port);
    const scene = new Scene3D();
    const camera = scene.addChild(createPerspectiveCamera3D({ fov: 43, aspect: 1.55 }));
    const view = createShoreView(scene, s);
    try {
      const meshes = [];
      scene.traverse((node) => {
        if (!node.geometry) return;
        meshes.push(node.geometry);
        for (const key of ['position', 'normal', 'color', 'uv']) {
          const a = node.geometry.getAttribute(key);
          if (a)
            assert.equal(
              a.data.findIndex((n) => !Number.isFinite(n)),
              -1,
              key,
            );
        }
      });
      assert.ok(meshes.length > 0 && meshes.length < 30);
      for (let i = 0; i < 65; i++) {
        stepShore(s, { x: 1, z: -1 });
        view.update(s, camera, s.t);
      }
      let n = 0;
      scene.traverse((node) => {
        if (node.geometry) assert.equal(node.geometry, meshes[n++]);
      });
      assert.equal(n, meshes.length);
    } finally {
      view.dispose();
    }
  }
});
