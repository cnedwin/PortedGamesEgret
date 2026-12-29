import assert from 'node:assert/strict';
import { test } from 'node:test';
import { count } from '../src/sim/overseas.mjs';

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { createStandardMaterial3D, disposeSubtree3D } = await import('@egret/engine/world3d');
const { buildIslet } = await import('../src/view/sea-coasts.mjs');

test('offshore landmarks fit their exclusion radius and share the two coast materials at every port', () => {
  const materials = [createStandardMaterial3D({}), createStandardMaterial3D({})];
  for (let port = 0; port < count; port++) {
    const names = new Set();
    for (let kind = 0; kind < 4; kind++) {
      const island = buildIslet(kind, port, ...materials);
      const label = port + ' · ' + island.name;
      names.add(island.name);
      assert.ok(island.children.length <= 1, label);
      let vertices = 0,
        radius = 0,
        top = -Infinity,
        base = Infinity;
      for (const [i, mesh] of [island, ...island.children].entries()) {
        assert.equal(mesh.material, materials[i], label);
        assert.equal(mesh.pickable, false, label);
        const g = mesh.geometry;
        vertices += g.vertexCount;
        assert.equal(g.index.data.length % 3, 0);
        assert.ok(
          g.index.data.every((idx) => idx < g.vertexCount),
          label,
        );
        for (const [, attribute] of g.attributes) {
          assert.equal(attribute.count, g.vertexCount, label);
          assert.ok(attribute.data.every(Number.isFinite), label);
        }
        const xyz = g.getAttribute('position').data;
        for (let j = 0; j < xyz.length; j += 3) {
          radius = Math.max(radius, Math.hypot(xyz[j], xyz[j + 2]));
          top = Math.max(top, xyz[j + 1]);
          base = Math.min(base, xyz[j + 1]);
        }
      }
      assert.ok(vertices < 8000, label + ' vertices ' + vertices);
      assert.ok(radius <= 11.5, label + ' radius ' + radius);
      assert.ok(base < 0 && top >= 7 && top <= 15, label + ' height ' + top);
      const released = disposeSubtree3D(island, { keep: materials });
      assert.equal(released.materials.length, 0);
      assert.equal(released.geometries.length, 1 + island.children.length);
    }
    assert.equal(names.size, 4);
  }
  for (const material of materials) material.dispose();
});
