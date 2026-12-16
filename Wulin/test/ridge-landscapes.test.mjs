import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';

register('../tools/egret-resolve.mjs', import.meta.url);
const { Object3D } = await import('@egret/engine/world3d');
const { SECTS } = await import('../src/data/sects.mjs');
const { mountainForest } = await import('../src/view/seat-garden.mjs');

test('each school has its own skyline at both tree densities with bounded atmosphere and moving sails', () => {
  const outlines = new Set();
  for (const { id } of SECTS) {
    let outline;
    for (const low of [false, true]) {
      const scene = new Object3D();
      const weather=mountainForest(scene, () => 0, low, id);
      weather(0,10);
      const ships=id==='caobang';
      assert.equal(scene.children.length,ships?5:4,id);
      const [mesh,...extras]=scene.children;
      const air=extras.at(-1);
      assert.equal(air.material.alphaMode,'blend');
      assert.equal(air.material.depthWrite,false);
      assert.equal(extras.filter(batch=>batch.material.alphaMode==='blend').length,1);
      assert.ok(air.count<=(low?100:150));
      const first=air.instanceMatrices.slice();
      const boat=ships&&extras[0].instanceMatrices.slice();
      weather(.75,10);
      assert.notDeepEqual(air.instanceMatrices,first);
      if(ships)assert.notDeepEqual(extras[0].instanceMatrices,boat);
      assert.ok(air.instanceColors.every(Number.isFinite));
      const frame=air.instanceVersion;
      weather(.75,10);
      assert.equal(frame,air.instanceVersion);
      const trees=extras.slice(ships?1:0,-1);
      assert.equal(trees.length,2);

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
      for (const batch of extras) {
        assert.ok(batch.instanceMatrices.every(Number.isFinite));
        triangles += batch.geometry.index.data.length / 3 * batch.count;
      }
      assert.ok(triangles <= (low ? 350 : 520) * 128, id + ' ' + triangles);
    }
    outlines.add(outline.join());
  }
  assert.equal(outlines.size, SECTS.length);
});
