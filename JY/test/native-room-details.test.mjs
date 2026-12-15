import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { Scene3D, createPerspectiveCamera3D } = await import('@egret/engine/world3d');
const { createRoomDetails } = await import('../web/jyx2/scene/native-room-details.mjs');

test('only home and inn receive two static batches and one reusable seal', () => {
  const scene = new Scene3D();
  assert.equal(createRoomDetails(scene, 1), undefined);
  for (const id of [70, 61]) {
    const details = createRoomDetails(scene, id);
    const batches = [...scene.children];
    assert.equal(batches.length, 3);
    // Compare each static batch against its original mesh, so a cheaper
    // interior cannot hide a regression at the outdoor entrance.
    const triangleLimits = [id === 70 ? 620 : 850, 336, 8];
    let bytes = 0;
    for (const [i, mesh] of batches.entries()) {
      const { geometry } = mesh;
      assert.ok(geometry.index.data.length / 3 <= triangleLimits[i], mesh.name);
      bytes += geometry.index.data.byteLength;
      assert.ok(!mesh.material.map, 'the fittings use vertex colours only');
      assert.equal(mesh.castShadow, false);
      assert.equal(mesh.pickable, false);
      for (const key of ['position', 'normal', 'color']) {
        const { data } = geometry.getAttribute(key);
        bytes += data.byteLength;
        assert.ok(data.every(Number.isFinite));
      }
    }
    assert.ok(bytes <= 52 * 1024, `scene ${id} static buffers use ${bytes} bytes`);
    details.dispose();
    assert.equal(scene.children.length, 0);
    for (const mesh of batches) {
      assert.equal(mesh.geometry.isDisposed, true);
      assert.equal(mesh.material.isDisposed, true);
    }
  }
});

test('only the closest active event is indicated, and hidden or opened targets cannot retain hits', t => {
  const scene = new Scene3D();
  const details = createRoomDetails(scene, 70);
  t.after(() => details.dispose());
  const camera = createPerspectiveCamera3D({ aspect: 16/9, fov: 45 });
  camera.setPosition(0, 0, 10).lookAt(0, 0, 0);
  camera.updateViewMatrices();
  const marker = scene.children.find(m => m.name === 'Nearby interaction');
  const near = { x: 5, y: 4 }, farther = { x: 7, y: 5 };
  for (const active of [true, false, true]) {
    details.begin(5, 5, active);
    details.offer(farther, [2, 0, 0], 1);
    details.offer(near, [0, -1, 0], 1);
    details.offer(farther, [2, 0, 0], 1);
    details.align(camera);
    assert.equal(marker.visible, active);
    assert.deepEqual(details.pick(camera, 0, 0), active ? near : undefined);
    assert.equal(details.pick(camera, .4, .5), undefined);
  }
  details.begin(5, 5, true);
  details.offer({x: 12, y: 5}, [0, -1, 0], 1);
  details.align(camera);
  assert.equal(marker.visible, false);
  assert.equal(details.pick(camera, 0, 0), undefined);
});
