import test from 'node:test';
import assert from 'node:assert/strict';

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { createStandardMaterial3D, disposeSubtree3D } = await import('@egret/engine/world3d');
const { buildQuay } = await import('../src/view/sea-coasts.mjs');

test('four historical skylines fit the existing opaque + foliage submissions', () => {
  const materials = [createStandardMaterial3D({}), createStandardMaterial3D({})];
  const names = new Set();
  let total = 0;
  for (let i = 0; i < 4; i++) {
    const quay = buildQuay(i, ...materials);
    names.add(quay.name);
    assert.equal(quay.children.length, 1);
    for (const m of [quay, quay.children[0]]) {
      const g = m.geometry;
      for (const [key, data] of g.attributes) {
        assert.ok(data.data.every(Number.isFinite), quay.name + ' ' + key);
        assert.equal(data.count, g.vertexCount);
      }
      assert.ok(g.vertexCount < 65536);
      assert.equal(g.index.data.length % 3, 0);
      assert.ok(g.index.data.every((idx) => idx < g.vertexCount));
      total += g.index.data.length / 3;
    }
    const released = disposeSubtree3D(quay, { keep: materials });
    assert.equal(released.geometries.length, 2);
    assert.equal(released.materials.length, 0);
  }
  assert.equal(names.size, 4);
  // Before the four new silhouettes, quays and foliage used 123,123 triangles.
  assert.ok(total <= 123123, 'combined quay triangle budget');
});
