import '../vendor/node-register.mjs';
import { originalMap } from './river-map-fixture.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const { loadGltf3D, computeObjectBounds3D, Mesh3D, mat4Compose, quatFromAxisAngle, vec3TransformMat4 } =
  await import('@egret/engine/world3d');
const { buildSceneryKit } = await import('../web/jyx2/scene/native-world-scenery.mjs');
const { mounts } = await import('../web/jyx2/scene/river-mounts.mjs');
const { dressRoads } = await import('../web/jyx2/scene/river-meadows.mjs');
const { createWorldTerrainData } = await import('../web/jyx2/scene/world-map-data.mjs');
const { chunkSize } = await import('../web/jyx2/scene/world-terrain-stream.mjs');
const { createWorldPlacements } = await import('../web/jyx2/scene/world-placement.mjs');
const { fringeMeadows } = await import('../web/jyx2/scene/dream-landscape.mjs');

test('all 22 original root nodes and generated meshes have exactly the same mounting boxes', async t => {
  const file = await readFile(new URL('../web/jyx2/scene/world-scenery-detail.glb', import.meta.url));
  const legacy = await loadGltf3D(file, {
    decodeImage: () => ({ width: 1, height: 1, data: new Uint8Array([255, 255, 255, 255]) }),
  });
  t.after(() => legacy.dispose());
  legacy.scene.updateWorldMatrices(true);
  const nodes = legacy.scene.children;
  const names = nodes.map(node => node.name).sort();
  assert.equal(nodes.length, 22);
  assert.equal(new Set(names).size, nodes.length);
  assert.deepEqual(Object.keys(mounts).sort(), names);

  const kit = buildSceneryKit();
  t.after(() => kit.dispose());
  assert.deepEqual([...kit.templates.keys()].sort(), names);
  assert.deepEqual([...kit.dimensions.keys()].sort(), names);
  for (const node of nodes) {
    const { name } = node;
    const box = Array.from(computeObjectBounds3D(node));
    assert.deepEqual(mounts[name], box, name + ' reference box');
    const [left, bottom, back, right, top, front] = box;
    assert.deepEqual(kit.dimensions.get(name), { x: right - left, y: top - bottom, z: front - back }, name + ' scale');
    const mesh = kit.templates.get(name);
    assert.ok(mesh instanceof Mesh3D);
    assert.equal(mesh.name, name);
    mesh.updateWorldMatrices(true);
    assert.deepEqual(Array.from(computeObjectBounds3D(mesh)), box, name + ' fitted box');
    assert.ok(mesh.geometry.vertexCount > 0 && mesh.geometry.drawCount > 0, name);
    for (const channel of ['position', 'normal', 'color']) {
      const attribute = mesh.geometry.getAttribute(channel);
      assert.equal(attribute.data.length, mesh.geometry.vertexCount * attribute.itemSize, name + ' ' + channel);
      assert.ok(attribute.data.every(Number.isFinite), name + ' ' + channel);
    }
  }
});

test('disposing a kit releases its geometry and materials once and leaves another kit live', t => {
  const first = buildSceneryKit();
  t.after(() => first.dispose());
  const second = buildSceneryKit();
  t.after(() => second.dispose());
  const resources = kit => new Set([...kit.templates.values()].flatMap(mesh => [mesh.geometry, mesh.material]));
  const retired = resources(first), live = resources(second);
  let releases = 0;
  for (const resource of retired) {
    assert.equal(resource.isDisposed, false);
    resource.onDispose(() => { releases++; });
  }
  first.dispose();
  first.dispose();
  assert.equal(first.templates.size, 0);
  assert.equal(releases, retired.size);
  for (const resource of retired) assert.equal(resource.isDisposed, true);
  for (const resource of live) assert.equal(resource.isDisposed, false);
  second.dispose();
  for (const resource of live) assert.equal(resource.isDisposed, true);
});

// buildx/buildy contain absolute owner coordinates, even on otherwise empty
// cells. Some anchors have no owner pointer, and some pointers lead nowhere.
function occupancy(world, data) {
  const { width, height, layers: { building, buildx, buildy } } = world;
  const at = (x, y) => y * width + x;
  const inn = at(358, 228), hall = at(359, 228);
  assert.deepEqual([building[inn], buildx[inn], buildy[inn], building[hall] >> 1], [0, 359, 228, 1392]);
  const mask = new Uint8Array(width * height);
  let secondary = 0, unlinked = 0;
  for (let i = 0; i < mask.length; i++) {
    const x = buildx[i], y = buildy[i];
    const owner = x >= 0 && x < width && y >= 0 && y < height && (building[at(x, y)] >> 1) > 0;
    if (owner && !building[i]) secondary++;
    if (!owner && building[i]) unlinked++;
    mask[i] = data.routes[i] ? 1 : data.biomes[4 * i] ? 2 : building[i] || owner ? 3 : 0;
  }
  assert.deepEqual([secondary, unlinked], [8151, 291]);
  return mask;
}

function meadowPoints(world, data, regions) {
  const points = [];
  for (const region of regions) {
    const placements = new Map();
    dressRoads(placements, world, data, ...region);
    for (const [key, instances] of placements) {
      for (const instance of instances) points.push({ key, ...instance });
    }
  }
  return points.sort((a, b) => a.y - b.y || a.x - b.x || a.angle - b.angle);
}

// Check the actual mesh vertices, including an upper bound for the wind offset.
// The shader adds a longitudinal wave (amplitude 1), transverse wave (.38)
// and flutter after the instance transform. A safe centre alone is insufficient.
function checkClearance(points, kit, mask, width, height) {
  const yaw = new Float32Array(4), scale = new Float32Array(3), matrix = new Float32Array(16);
  const local = new Float32Array(3), world = new Float32Array(3);
  const names = ['clear', 'road', 'water', 'building'];
  function check(x, z, point, reach = 0) {
    if (!(x - reach > -.5 && x + reach < width - .5 && z - reach > -.5 && z + reach < height - .5)) {
      assert.fail('Outside world at ' + [x, z]);
    }
    for (let row = Math.round(z - reach); row <= Math.round(z + reach); row++) {
      for (let col = Math.round(x - reach); col <= Math.round(x + reach); col++) {
        const obstacle = mask[row * width + col];
        if (!obstacle) continue;
        const dx = Math.max(0, Math.abs(x - col) - .5), dz = Math.max(0, Math.abs(z - row) - .5);
        if (Math.hypot(dx, dz) <= reach) {
          assert.fail(point.key + ' at ' + [point.x, point.y] + ' reaches ' + names[obstacle] + ' at ' + [col, row]);
        }
      }
    }
  }
  for (const point of points) {
    const { key, x, y, floor, size, angle, color } = point;
    assert.ok([x, y, floor, size, angle, color].every(Number.isFinite) && size > 0, key);
    check(x, y, point);
    quatFromAxisAngle(yaw, [0, 1, 0], angle);
    mat4Compose(matrix, [x, floor, y], yaw, scale.fill(size));
    const { geometry, material } = kit.templates.get(key);
    const vertices = geometry.getAttribute('position').data;
    const [, bend, flutter, , plantHeight] = material.shader.uniforms;
    const reach = plantHeight * (Math.hypot(1, .38) * bend + flutter);
    for (let i = 0; i < vertices.length; i += 3) {
      local[0] = vertices[i];
      local[1] = vertices[i + 1];
      local[2] = vertices[i + 2];
      vec3TransformMat4(world, local, matrix);
      check(world[0], world[2], point, reach);
    }
  }
}

test('the packaged map gets identical meadow points in reverse chunk order, with clear roads, water and plots', async t => {
  const world = await originalMap();
  const data = createWorldTerrainData(world);
  const { width, height } = world;
  const mask = occupancy(world, data);
  const before = structuredClone([world, data.biomes, data.routes]);
  const whole = meadowPoints(world, data, [[0, 0, width, height]]);
  assert.ok(whole.some(p => p.key === 'brush') && whole.some(p => p.key === 'flowers-yellow'));
  const chunks = [];
  for (let y = 0; y < height; y += chunkSize) {
    for (let x = 0; x < width; x += chunkSize) chunks.push([x, y, x + chunkSize, y + chunkSize]);
  }
  const streamed = meadowPoints(world, data, chunks.reverse());
  assert.equal(streamed.length, whole.length);
  for (let i = 0; i < whole.length; i++) assert.deepEqual(streamed[i], whole[i], 'meadow point ' + i);
  const kit = buildSceneryKit();
  t.after(() => kit.dispose());
  checkClearance(whole, kit, mask, width, height);

  // Legacy brush can overlap an occupied tile already. Only check newly
  // spawned or enlarged tufts, and preserve every original plant's root.
  const source = createWorldPlacements(world, data, kit.dimensions)(0, 0, width, height).get('brush');
  const fringe = structuredClone(source);
  fringeMeadows(new Map([['brush', fringe]]), data, world);
  assert.ok(fringe.length > source.length);
  const changed = fringe.filter((plant, i) => {
    if (i >= source.length) return true;
    assert.deepEqual({ ...plant, size: source[i].size }, source[i]);
    assert.ok(plant.size >= source[i].size);
    return plant.size > source[i].size;
  });
  checkClearance(changed.map(p => ({ key: 'brush', ...p })), kit, mask, width, height);
  assert.deepEqual([world, data.biomes, data.routes], before);
});
