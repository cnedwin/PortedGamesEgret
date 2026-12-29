import { test } from 'node:test';
import assert from 'node:assert/strict';

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { Object3D, createStandardMaterial3D } = await import('@egret/engine/world3d');
const { createOpenSea } = await import('../src/view/open-sea.mjs');

test('open sea streams nearby landmarks and vessels, retaining only the shared coast materials on return', () => {
  const root = new Object3D();
  const quay = createStandardMaterial3D({}),
    leaf = createStandardMaterial3D({});
  const update = createOpenSea(root, { materials: { quay, leaf }, heightAt: (x) => x / 100 });
  const ship = { x: 0, z: 0 };
  const blocks = [
    { x: 48, z: -64 },
    { x: -48, z: -64 },
    { x: 750, z: 100 },
  ];
  const sites = blocks.map(({ x, z }, i) => ({ kind: i < 2 ? 0 : 1, x: x - Math.sign(x) * 24, z }));
  const contacts = [true, true, false].map((merchant, i) => ({ kind: 'brig', merchant, x: 25, z: i * 35, yaw: 0 }));
  const v = { active: 0, ships: [ship], roam: { blocks, sites, contacts } };
  try {
    update(v, 0, 0);
    const group = root.children[0];
    const [left, right, first, second, pirate] = group.children;
    assert.equal(group.children.length, 5);
    assert.equal(left.geometry, right.geometry);
    assert.equal(left.children[0].geometry, right.children[0].geometry);
    assert.equal(left.material, quay);
    assert.equal(left.children[0].material, leaf);
    assert.deepEqual([...left.position], [48, 0, -64]);
    assert.ok(left.quaternion[1] < 0 && right.quaternion[1] > 0);
    assert.equal(first.geometry, second.geometry);
    assert.notEqual(first.geometry, pirate.geometry);
    assert.equal(first.material, pirate.material);
    assert.equal(first.position[1], 0.25);
    contacts[0].x = 50;
    contacts[2].taken = true;
    sites[0].taken = true;
    update(v, 0, 1);
    assert.equal(first.position[1], 0.5);
    assert.ok(left.visible && !pirate.visible);
    ship.x = 750;
    update(v, 0, 2);
    assert.equal(group.children.length, 6);
    assert.equal(group.children.filter((node) => node.visible).length, 1);
    ship.x = 0;
    update(v, 0, 3);
    assert.equal(group.children.length, 6);
    assert.ok(left.visible && first.visible);
    update(v, 1, 4);
    assert.ok(left.geometry.isDisposed && first.material.isDisposed && first.geometry.isDisposed);
    const replacement = root.children[0].children[0];
    assert.ok(!replacement.geometry.isDisposed);
    update(null, 1, 5);
    assert.equal(root.children.length, 0);
    assert.ok(replacement.geometry.isDisposed);
    assert.ok(!quay.isDisposed && !leaf.isDisposed);
  } finally {
    update(null, 1, 6);
    quay.dispose();
    leaf.dispose();
  }
});
