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

// A different beacon on an identical sea wall used to pass the icon test.
// Measure architecture and shoreline in world units, ignoring colour,
// vertex order, vegetation, and sub-metre ornamental changes.
test('no two cities repeat a waterline or skyline across the visible centre', async () => {
  const { count } = await import('../src/sim/overseas.mjs');
  const materials = [createStandardMaterial3D({}), createStandardMaterial3D({})];
  const profiles = [];
  for (let port = 0; port < count; port++) {
    const q = buildQuay(port, ...materials);
    const xyz = q.geometry.getAttribute('position').data;
    const water = Array(17).fill(32),
      sky = Array(17).fill(0);
    for (let i = 0; i < xyz.length; i += 3) {
      const col = Math.floor((xyz[i] + 12) / 2),
        y = xyz[i + 1],
        depth = -xyz[i + 2];
      if (col < 0 || col >= water.length || depth < 4) continue;
      if (y >= -1 && y < 1.7) water[col] = Math.min(water[col], Math.round(depth));
      if (depth < 52) sky[col] = Math.max(sky[col], Math.round(y));
    }
    for (const old of profiles) {
      const message = old.name + ' vs ' + q.name;
      for (const [a, b] of [
        [old.water, water],
        [old.sky, sky],
      ]) {
        const different = a.filter((h, i) => Math.abs(h - b[i]) >= 2).length;
        assert.ok(different >= 3, message + ' · ' + different + ' distinct spans');
      }
    }
    profiles.push({ water, sky, name: q.name });
    disposeSubtree3D(q, { keep: materials });
  }
  for (const material of materials) material.dispose();
});

test('all ports have inhabited upper streets inside the 90 m harbour visibility budget', async () => {
  const { count } = await import('../src/sim/overseas.mjs');
  const { quayRows } = await import('../src/view/sea-pigments.mjs');
  const materials = [createStandardMaterial3D({}), createStandardMaterial3D({})];
  for (let port = 0; port < count; port++) {
    const q = buildQuay(port, ...materials);
    assert.equal(q.children.length, 1, q.name);
    const streets = [new Set(), new Set(), new Set()];
    for (const mesh of [q, q.children[0]]) {
      const g = mesh.geometry;
      assert.ok(g.vertexCount < 65536, q.name);
      const xyz = g.getAttribute('position').data;
      const uv = g.getAttribute('uv').data;
      for (let i = 0; i < g.vertexCount; i++) {
        const x = xyz[i * 3], height = xyz[i * 3 + 1], depth = -xyz[i * 3 + 2];
        assert.ok(x * x + depth * depth <= 90 * 90, q.name);
        // Only count facade texels above the ground. Mountains, roofs,
        // trees and a single new landmark must not stand in for a city.
        if (mesh !== q || uv[2 * i + 1] <= 2 / quayRows || height < 2 || depth < 48) continue;
        streets[Math.min(2, Math.floor((depth - 48) / 10))].add(Math.floor(x / 5));
      }
    }
    for (const street of streets) assert.ok(street.size >= 10, q.name + ' · occupied blocks ' + street.size);
    disposeSubtree3D(q, { keep: materials });
  }
  for (const material of materials) material.dispose();
});
