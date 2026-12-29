import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createVoyage } from '../src/sim/naval.mjs';
await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { Scene3D, createPerspectiveCamera3D, disposeSubtree3D } = await import('@egret/engine/world3d');
const { createEncounter } = await import('../src/view/encounter.mjs');
const { seaLife } = await import('../src/view/sea-life.mjs');

const flat = { heightAt: () => 0 };

test('whale encounter flexes the flukes, shares the foam and returns the same pair without changing the voyage', () => {
  const scene = new Scene3D();
  const show = createEncounter(scene, flat);
  const camera = createPerspectiveCamera3D({ fov: 48, near: 0.22, far: 360 });
  camera.setPosition(0, 8, 25).lookAt(0, 0, 0);
  camera.updateViewMatrices();
  const v = createVoyage([{ kind: 'sloop' }], 7, 'trade');
  v.spotted = 1;
  const before = structuredClone(v);
  try {
    show(v, camera, 0);
    const group = scene.children[0],
      pod = group.children.find((m) => m.name === 'Lookout 1'),
      [leader, calf, first, second] = pod.children;
    const breath = leader.children[0];
    assert.ok(group.visible && pod.visible && breath.visible);
    assert.equal(first.geometry, second.geometry);
    assert.ok(calf.scale[0] < leader.scale[0]);
    const positions = leader.geometry.getAttribute('position').data;
    const rest = positions.slice();
    const box = leader.geometry.boundingBox;
    let best = 0;
    for (let i = 1; i <= 84; i++) {
      show(v, camera, i / 12);
      assert.equal(leader.geometry.getAttribute('position').data, positions);
      assert.ok(leader.geometry.getAttribute('normal').data.every(Number.isFinite));
      for (let j = 0; j < positions.length; j++) {
        const k = j % 3;
        if (positions[j] !== rest[j]) best = Math.max(best, Math.abs(positions[j] - rest[j]));
        assert.ok(positions[j] >= box[k] && positions[j] <= box[k + 3]);
      }
      if (i === 40) assert.equal(breath.visible, false);
    }
    assert.ok(best > 0.5);
    assert.deepEqual(v, before);
    show(null, camera, 8);
    assert.equal(group.visible, false);
    show(v, camera, 9);
    assert.ok(group.visible && pod.visible && pod.parent === group);
    assert.equal(group.children.filter((m) => m.name === 'Lookout 1').length, 1);
  } finally {
    disposeSubtree3D(scene);
  }
});

test('the dolphin pass holds its own heading and yields to islands, anchor, reduced motion and the harbour', () => {
  const scene = new Scene3D();
  const animate = seaLife(scene, flat);
  const v = createVoyage([{ kind: 'sloop' }], 7, 'trade');
  v.roam = { blocks: [] };
  const at = (time) => {
    v.t = time;
    animate(time, v, false, 0);
  };
  try {
    at(1.76);
    const pair = scene.children.filter((mesh) => mesh.name.startsWith('Dolphin'));
    assert.equal(pair.length, 2);
    const first = pair[0];
    assert.ok(first.position[1] < 0 && !pair[1].visible);
    at(2.62);
    const [previousX, , previousZ] = first.position;
    at(2.65);
    assert.ok(first.visible && first.position[1] > 1 && pair[1].visible);
    const [x, , z] = first.position;
    v.ships[0].yaw = Math.PI;
    at(2.68);
    assert.ok(Math.abs(first.position[0] - x - (x - previousX)) < 1e-5);
    assert.ok(Math.abs(first.position[2] - z - (z - previousZ)) < 1e-5);
    v.roam.blocks.push({ x, z, radius: 7 });
    at(2.7);
    assert.ok(pair.every((m) => !m.visible));
    v.roam.blocks.length = 0;
    at(2.72);
    assert.ok(first.visible);
    v.roam.anchored = true;
    at(2.74);
    assert.ok(!first.visible);
    v.roam.anchored = false;
    at(2.76);
    animate(0, v, false, 0);
    assert.ok(!first.visible);
    at(2.78);
    animate(2.79, v, true, 0);
    assert.ok(!first.visible);
    at(8);
    assert.ok(pair.every((m) => !m.visible));
    assert.equal(scene.children.filter((m) => m.name.startsWith('Dolphin')).length, 2);
  } finally {
    disposeSubtree3D(scene);
  }
});
