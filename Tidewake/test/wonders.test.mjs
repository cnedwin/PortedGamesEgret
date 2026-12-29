import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { findModel, freshDiscoveries } from '../src/sim/discoveries.mjs';

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { Scene3D, createPerspectiveCamera3D, disposeSubtree3D } = await import('@egret/engine/world3d');
const { createEncounter } = await import('../src/view/encounter.mjs');
const { coastMaterials, quayRows } = await import('../src/view/sea-pigments.mjs');

test('sea finds reuse the original materials and the 28 landings have distinct textured silhouettes', () => {
  const scene = new Scene3D();
  const materials = coastMaterials(true);
  const show = createEncounter(scene, { materials, heightAt: () => 0 });
  const camera = createPerspectiveCamera3D({ fov: 46, near: 0.18, far: 455 });
  camera.setPosition(0, 8, 24).lookAt(0, 0, 0);
  camera.updateViewMatrices();
  const group = scene.children[0];
  const cache = new Map();
  const forms = new Set();
  const voyage = { ships: [] };
  try {
    for (const id of freshDiscoveries().found.keys()) {
      const model = findModel(id);
      if (model === 1) continue; // The animated pod has its own test.
      const key = model >= 12 ? id : model;
      voyage.spotted = id;
      show(voyage, camera, id);
      const visible = group.children.filter((m) => m.visible && m.name !== 'Breaking foam');
      assert.equal(visible.length, 1);
      const [mesh] = visible;
      assert.equal(mesh.name, 'Lookout ' + key);
      assert.ok(group.visible && !mesh.pickable && !mesh.castShadow);
      if (cache.has(key)) {
        assert.equal(mesh, cache.get(key));
        continue;
      }
      cache.set(key, mesh);
      const geometry = mesh.geometry;
      const positions = geometry.getAttribute('position').data;
      assert.ok(geometry.vertexCount <= 3000);
      assert.ok(geometry.index.data.every((v) => v < geometry.vertexCount));
      for (const [, attribute] of geometry.attributes) {
        assert.equal(attribute.count, geometry.vertexCount);
        assert.ok(attribute.data.every(Number.isFinite));
      }
      if (key >= 8) {
        assert.equal(mesh.material, materials.quay);
        const uv = geometry.getAttribute('uv').data;
        assert.ok(uv.every((u, i) => u > 0 && u < (i % 2 ? 2 / quayRows : 1)));
        assert.ok(positions.some((v, i) => i % 3 === 2 && v > 0.35));
        assert.ok(positions.some((v, i) => i % 3 === 2 && v < -0.35));
      }
      if (key >= 12) forms.add(createHash('sha256').update(positions).digest('hex'));
    }
    assert.equal(forms.size, 28);
    assert.equal(cache.size, 39);
    show(null, camera, 100);
    assert.equal(group.visible, false);
    voyage.spotted = 12;
    show(voyage, camera, 101);
    assert.ok(cache.get(12).visible);
    assert.equal(group.children.length, 40);
  } finally {
    disposeSubtree3D(scene);
    materials.shore.dispose();
    materials.leaf.dispose();
  }
});
