import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { createScrollWorld } = await import('../src/world.mjs');
const observe = (scene, name) => {
  let object;
  scene.traverse((item) => { if (item.name === name) object = item; });
  assert.ok(object, name);
  return object;
};

test('each active district updates its own pedestrians and keeps the other districts hidden', () => {
  const world = createScrollWorld();
  const districts = {
    river: 'river resident', huizhou: 'paper courier', temple: 'night reader'
  };
  for (const [district, name] of Object.entries(districts)) {
    world.showDistrict(district);
    const resident = observe(world.scene, name);
    world.update(0, { x: 0, z: 6, angle: 0, moving: false });
    const before = [...resident.position];
    for (let i = 0; i < 10; i++) world.update(0.05, { x: 0, z: 6, angle: 0, moving: false });
    assert.notDeepEqual([...resident.position], before);
    for (const key of Object.keys(districts)) assert.equal(observe(world.scene, key).visible, key === district);
  }
  world.dispose();
});

test('deferred startup builds only the river district first, then warms Huizhou and Nankong incrementally', () => {
  const world = createScrollWorld({}, { deferInactive: true });
  try {
    const names = () => {
      const found = new Set();
      world.scene.traverse(item => {
        if (item.name === 'river' || item.name === 'huizhou' || item.name === 'temple') found.add(item.name);
      });
      return found;
    };
    assert.deepEqual([...names()], ['river']);
    assert.equal(world.warmNextDistrict(), true);
    assert.deepEqual([...names()].sort(), ['huizhou', 'river']);
    assert.equal(world.warmNextDistrict(), true);
    assert.deepEqual([...names()].sort(), ['huizhou', 'river', 'temple']);
    assert.equal(world.warmNextDistrict(), false);
  } finally {
    world.dispose();
  }
});
