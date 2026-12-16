import assert from 'node:assert/strict';
import { register } from 'node:module';
import { test } from 'node:test';

register('../tools/egret-resolve.mjs', import.meta.url);
const { createMeshShape3D, createPhysicsWorld3D } = await import('@egret/engine/world3d');
const { createIslandGeometry, groundHeight, ISLAND } = await import('../src/island.mjs');
const { createIslandCollision } = await import('../src/island-collision.mjs');

function candidates(mesh, bounds) {
  const ids = [];
  mesh.query(...bounds, id => ids.push(id));
  return ids;
}

function touches(mesh, id, bounds) {
  const p = mesh.positions, indices = mesh.indices;
  for (let axis = 0; axis < 3; axis++) {
    const a = p[indices[id * 3] * 3 + axis], b = p[indices[id * 3 + 1] * 3 + axis], c = p[indices[id * 3 + 2] * 3 + axis];
    if (Math.min(a, b, c) > bounds[axis + 3] || Math.max(a, b, c) < bounds[axis]) return false;
  }
  return true;
}

test('a cubic island query keeps every overlapping native triangle in native order across grid seams', () => {
  const island = createIslandGeometry(), native = createMeshShape3D(island), grid = createIslandCollision(island);
  assert.deepEqual(grid.indices, native.indices);
  assert.deepEqual(grid.positions, native.positions);
  let before = 0, after = 0;
  const h = ISLAND.half;
  for (const x of [-h - .5, -h, -h + .5, -20, -1.5, -Number.EPSILON, 0, Number.EPSILON, .5, 23.7, h - .5, h, h + .5]) {
    for (const z of [-h, -9.5, -1, 0, 13.05, h]) {
      const y = groundHeight(x, z);
      for (const r of [0.03, 0.34, 0.5, 1, 2.4999]) {
        const bounds = [x - r, y - r, z - r, x + r, y + r, z + r];
        const all = candidates(native, bounds), filtered = candidates(grid, bounds);
        assert.deepEqual(filtered, all.filter(id => touches(native, id, bounds)));
        before += all.length;
        after += filtered.length;
      }
    }
  }
  assert.ok(after < before);
});

test('large, non-cubic and unusual bounds and custom meshes use standard mesh queries', () => {
  const island = createIslandGeometry(), native = createMeshShape3D(island), grid = createIslandCollision(island);
  for (const box of [
    [-3, -3, -3, 3, 3, 3], [-1, -3, -1, 1, 3, 1], [0, 0, 0, 0, 0, 0],
    [1, 0, 0, -1, 1, 1], [0, 0, 0, 1e-12, -1e-12, 1e-12], [NaN, 0, 0, 1, 1, 1],
    [0, -Infinity, 0, 1, Infinity, 1], [-57, -4, -57, -56, -3, -56],
  ]) assert.deepEqual(candidates(grid, box), candidates(native, box));
  const shifted = createIslandGeometry();
  shifted.getAttribute('position').data[0] += 0.25;
  assert.equal(createIslandCollision(shifted).constructor, native.constructor);
  const flipped = createIslandGeometry(), ids = flipped.index.data;
  [ids[1], ids[2]] = [ids[2], ids[1]];
  assert.equal(createIslandCollision(flipped).constructor, native.constructor);
});

test('rolling and landing on the grid preserve native rigid body state and ordered contact events', () => {
  const island = createIslandGeometry();
  function run(mesh) {
    const world = createPhysicsWorld3D({ gravity: [0, -24, 0] }), trace = [];
    world.createBody({ type: 'static', shape: { type: 'mesh', mesh }, friction: 0.9 });
    for (let i = 0; i < 18; i++) {
      const x = i % 6 - 2.5, z = Math.floor(i / 6) - 1;
      const ball = world.createBody({
        shape: { type: 'sphere', radius: i % 2 ? .5 : .6 }, position: [x, groundHeight(x, z) + 1, z],
        fixedRotation: true, restitution: .3, friction: .1,
      });
      ball.setLinearVelocity(i % 2 ? 2 : -2, 0, z);
    }
    world.onContact = c => trace.push([c.impulse, c.began, ...c.point, ...c.normal]);
    for (let i = 0; i < 80; i++) {
      world.step(1 / 30);
      for (const b of world.bodies) trace.push([...b.position, ...b.linearVelocity]);
    }
    return trace;
  }
  assert.deepEqual(run(createIslandCollision(island)), run(createMeshShape3D(island)));
});
