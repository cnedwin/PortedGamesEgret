import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { register } from 'node:module';
import test from 'node:test';
import { SECTS } from '../src/data/sects.mjs';
import { seatLayout, SEAT_PLOTS } from '../src/core/seat-layout.mjs';

register('../tools/egret-resolve.mjs', import.meta.url);
const { Object3D } = await import('@egret/engine/world3d');
const { sectPavilions } = await import('../src/view/sect-pavilions.mjs');

test('each school has its own rear landmark, two wings and bounded indexed geometry', () => {
  for (const low of [true, false]) {
    const gardens = new Set(), wings = new Set();
    for (const {id} of SECTS) {
      const node = new Object3D();
      sectPavilions(node, id, low);
      assert.equal(node.children.length, 3, id);
      const [garden, west, east] = node.children;
      assert.deepEqual([...garden.position], [24, 0, -29]);
      const shape = meshes => meshes.reduce((hash, mesh) =>
        hash.update(mesh.geometry.getAttribute('position').data), createHash('sha256')).digest('hex');
      gardens.add(shape([garden]));
      wings.add(shape([west, east]));
      let tris = 0;
      for (const {geometry, position, pickable} of node.children) {
        assert.equal(pickable, false);
        const p = geometry.getAttribute('position').data;
        for (const name of ['position', 'normal', 'uv']) {
          assert.ok(geometry.getAttribute(name).data.every(Number.isFinite), id);
        }
        assert.ok(geometry.index.data.every(i => i < p.length / 3), id);
        tris += geometry.index.data.length / 3;
        // Allow a shallow turn toward the front steps, keeping the avenue clear.
        for (let i = 0; i < p.length; i += 3) {
          assert.ok(Math.abs(position[0] + p[i]) - Math.abs(p[i + 2]) * .16 > 5, id);
        }
      }
      assert.ok(tris > 0 && tris < (low ? 12000 : 15000), id);
    }
    assert.equal(gardens.size, 12);
    assert.equal(wings.size, 12);
  }
});

test('construction and demolition affect only the ornament on that plot', () => {
  const node = new Object3D();
  const setLots = sectPavilions(node, 'tangmen', false);
  for (const [x, visible] of [[-9, [true, false, true]], [9, [true, true, false]]]) {
    const plot = SEAT_PLOTS.findIndex(at => at.x === x && at.z === -17);
    setLots(seatLayout([{kind:'dorm', plot}]));
    assert.deepEqual(node.children.map(mesh => mesh.visible), visible);
  }
  setLots(seatLayout([]));
  assert.ok(node.children.every(mesh => mesh.visible));
});
