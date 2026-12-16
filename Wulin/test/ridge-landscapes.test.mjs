import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';

register('../tools/egret-resolve.mjs', import.meta.url);
const { Object3D } = await import('@egret/engine/world3d');
const { SECTS } = await import('../src/data/sects.mjs');
const { mountainForest } = await import('../src/view/seat-garden.mjs');

test('each school has its own skyline at both tree densities within three batches', () => {
  const outlines = new Set();
  for (const { id } of SECTS) {
    let outline;
    for (const low of [false, true]) {
      const scene = new Object3D();
      mountainForest(scene, () => 0, low, id);
      assert.equal(scene.children.length, 3, id);
      const [mesh, ...trees] = scene.children;
      const { geometry } = mesh;
      const positions = geometry.getAttribute('position').data;
      for (const attr of ['position', 'normal', 'color', 'uv']) {
        assert.ok(geometry.getAttribute(attr).data.every(Number.isFinite), id + ' ' + attr);
      }
      assert.ok(geometry.index.data.every(i => i < positions.length / 3));
      for (let i = 0; i < positions.length; i += 3) {
        assert.ok(positions[i + 2] < -38 || Math.abs(positions[i]) > 40, id + ' north scenery outside the walls');
      }
      if (low) assert.deepEqual(positions, outline, id);
      else outline = positions;
      for (const batch of scene.children) {
        assert.equal(batch.pickable, false);
        assert.equal(batch.castShadow, false);
      }
      let triangles = geometry.index.data.length / 3;
      for (const batch of trees) {
        assert.ok(batch.instanceMatrices.every(Number.isFinite));
        triangles += batch.geometry.index.data.length / 3 * batch.count;
      }
      assert.ok(triangles <= (low ? 350 : 520) * 128, id + ' ' + triangles);
    }
    outlines.add(outline.join());
  }
  assert.equal(outlines.size, SECTS.length);
});
