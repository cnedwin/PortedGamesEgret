import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';

const { Scene3D, Mesh3D, RenderList3D, InstancedMesh3D, PlanarReflection3D, createBoxGeometry3D,
  createPerspectiveCamera3D, createStandardMaterial3D, createSphereGeometry3D } = await import('@egret/engine/world3d');
const { cullStationBatches, createStationOcclusion, stationColourBatch } = await import('../src/static-batches.mjs');
const { createStationObjectCuller } = await import('../src/station-objects.mjs');
const { createMirrorDetail } = await import('../src/mirror-detail.mjs');
const { addModelShadow } = await import('../src/model-shadows.mjs');
const { stationLayoutHash } = await import('../src/asset-models.mjs');
const { installStationDetail } = await import('../src/station-detail.mjs');

const lens = () => createPerspectiveCamera3D({aspect:1, fov:90, near:.1, far:100});
const wall = {kind:'office', x:0, y:2, z:-4, w:5, h:4, d:.4};

test('the ground mirror rejects whole objects behind an intact wall, never clipped walls or edges', () => {
  const camera = lens().setPosition(0,1.6,0), mirror = new PlanarReflection3D();
  const covered = createStationOcclusion([wall]);
  const box = [-.5,3.5,-8.5,.5,4.5,-7.5];
  assert.ok(mirror.update(camera, [0,1,0,0]));
  assert.ok(covered(mirror.camera, box));
  assert.ok(!covered(mirror.camera, [-.5,0,-8.5,.5,1,-7.5]), 'visible under the wall');
  assert.ok(!covered(mirror.camera, [4,3.5,-8.5,5,4.5,-7.5]), 'grazing a vertical edge');

  const scene = new Scene3D(), list = new RenderList3D();
  const body = new Mesh3D(createBoxGeometry3D()).setPosition(0,4,-8);
  const proxy = addModelShadow(body);
  scene.addChild(body);
  createStationObjectCuller(camera, [wall])(body);
  list.build(scene, mirror.camera);
  assert.equal(list.opaque.length, 0);
  assert.deepEqual(list.shadowCasters, [proxy]);
  mirror.clipBias = -.1;
  assert.ok(mirror.update(camera, [0,1,0,0]));
  assert.ok(!covered(mirror.camera, box));
  list.build(scene, mirror.camera);
  assert.deepEqual(list.opaque.map(item => item.mesh), [body]);
  list.build(scene, camera);
  assert.equal(list.opaque.length, 0);
  mirror.dispose();
});

function cargo(zs, geometry, material = createStandardMaterial3D()) {
  const scene = new Scene3D(), camera = lens(), list = new RenderList3D(), cells = [], proxies = [];
  for (const z of zs) {
    const cell = new InstancedMesh3D(geometry, material, 1);
    cell.name = 'container';
    cell.setTransformAt(0, [0,0,z]);
    proxies.push(addModelShadow(cell));
    cells.push(cell);
    scene.addChild(cell);
  }
  return { scene, camera, list, cells, proxies };
}

test('opaque cargo shares visible streams only, preserving small depth cells, LOD and mirror indices', () => {
  const geometry = createSphereGeometry3D({widthSegments:96, heightSegments:64});
  const { scene, camera, list, cells, proxies } = cargo([-4,-6,-25,4], geometry);
  const source = proxies.map(proxy => proxy.instanceMatrices.slice());
  assert.deepEqual(cullStationBatches(scene.children, [wall]), cells);
  const colour = stationColourBatch(cells[0]);
  assert.ok(cells.every(cell => stationColourBatch(cell) === colour));
  assert.equal(colour.capacity, 4);
  // Move clear of the wall for this test. Every cell has independent camera visibility.
  camera.setPosition(0,0,5);
  list.build(scene, camera);
  assert.deepEqual(list.shadowCasters, proxies);
  assert.equal(list.opaque.length, 1);
  assert.equal(list.opaque[0].mesh, colour);
  const row = {names:['container'], vertices:geometry.vertexCount, original:geometry.drawCount,
    hash:stationLayoutHash(geometry), error:.2, decode:() => geometry.index.data.slice(0,3)};
  const detail = installStationDetail(cells, [row], {height:120});
  assert.equal(detail.matched, 4);
  list.build(scene, camera);
  assert.equal(list.opaque.length, 2);
  const far = list.opaque.find(item => item.count === 3).mesh;
  assert.equal(far.count, 1);
  assert.equal(far.instanceMatrices[14], -25);
  assert.equal(colour.count, 3);

  const restore = createMirrorDetail(scene)();
  try {
    list.build(scene, camera);
    assert.equal(list.opaque.length, 2);
    assert.ok(list.opaque.every(item => item.geometry === list.opaque[0].geometry));
    assert.ok(list.opaque[0].count < geometry.drawCount);
  } finally { restore(); }
  camera.setPosition(0,0,0).setRotation(0, Math.PI, 0);
  list.build(scene, camera);
  assert.equal(list.opaque.length, 1);
  assert.equal(colour.count, 1);
  assert.equal(colour.instanceMatrices[14], 4);
  assert.deepEqual(list.shadowCasters, proxies);
  proxies.forEach((proxy, i) => assert.deepEqual(proxy.instanceMatrices, source[i]));
  detail.dispose();
  assert.ok(far.geometry.isDisposed);
  assert.ok(!geometry.isDisposed);
  assert.equal(far.parent, undefined);
  geometry.dispose();
});

test('transparent, independently transformed and distinct-material batches stay independent', () => {
  for (const setting of ['blend', 'transform', 'material']) {
    const material = createStandardMaterial3D({alphaMode:setting === 'blend' ? 'blend' : 'opaque'});
    const {cells} = cargo([-2,-6], createBoxGeometry3D(), material);
    if (setting === 'transform') cells[1].setPosition(0,1,0);
    if (setting === 'material') cells[1].material = material.clone();
    cullStationBatches(cells, []);
    for (const cell of cells) assert.equal(stationColourBatch(cell), cell);
  }
});
