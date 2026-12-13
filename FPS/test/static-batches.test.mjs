import assert from 'node:assert/strict';
import { register } from 'node:module';
import { test } from 'node:test';

register('../tools/egret-resolve.mjs', import.meta.url);
const { createBoxGeometry3D, createGeometry3D, createDirectionalLight3D, createPerspectiveCamera3D,
  createSpotLight3D, createStandardMaterial3D, InstancedMesh3D,
  RenderList3D, Scene3D } = await import('@egret/engine/world3d');
const { addModelShadow } = await import('../src/model-shadows.mjs');
const { cullStationShadows } = await import('../src/shadow-volumes.mjs');
const { cullStationBatches, splitStationInstances } = await import('../src/static-batches.mjs');

function fixture(boxes, sites) {
  const scene = new Scene3D(), list = new RenderList3D();
  const camera = createPerspectiveCamera3D({ aspect: 1, fov: 90, near: .1, far: 100 });
  const mesh = new InstancedMesh3D(createBoxGeometry3D(), createStandardMaterial3D(), sites.length);
  sites.forEach((at, i) => mesh.setTransformAt(i, at));
  scene.addChild(mesh);
  const proxy = addModelShadow(mesh);
  const full = mesh.instanceMatrices.slice();
  assert.deepEqual(cullStationBatches(scene.children, boxes), [mesh]);
  const visible = (other = camera) => {
    list.build(scene, other);
    assert.deepEqual(list.shadowCasters, [proxy]);
    assert.equal(proxy.count, sites.length);
    assert.deepEqual(proxy.instanceMatrices, full);
    const indices = [];
    if (list.opaque.length) for (let i = 0; i < mesh.count; i++) {
      const [x, y, z] = mesh.instanceMatrices.subarray(16 * i + 12, 16 * i + 15);
      indices.push(sites.findIndex(([a, b, c]) => a === x && b === y && c === z));
    }
    return indices;
  };
  return { camera, mesh, visible };
}

test('static scenery keeps grazing instances, repacks only on change and preserves every depth caster', () => {
  const { camera, mesh, visible } = fixture([], [[0,0,4], [5,0,-5], [0,0,-5], [20,0,-5]]);
  assert.deepEqual(visible(), [1, 2]);
  const version = mesh.instanceVersion;
  assert.deepEqual(visible(), [1, 2]);
  assert.equal(mesh.instanceVersion, version);
  camera.setRotation(0,Math.PI,0);
  assert.deepEqual(visible(), [0]);
  camera.setPosition(45,0,0);
  assert.deepEqual(visible(), []);
  camera.setPosition(0,0,0).setRotation(0,0,0);
  assert.deepEqual(visible(), [1, 2]);
});

test('occlusion needs a whole box behind solid wall, preserving open doorways, near clips and other views', () => {
  const walls = [-3,3].map(x=>({ kind:'office', x, y:0, z:-4, w:4, h:4, d:.4 }));
  const { camera, visible } = fixture(walls, [[-5,0,-8], [0,0,-8], [2,0,-8], [3,0,-4], [4,0,-8]]);
  assert.deepEqual(visible(), [1,2,3]);
  camera.near=4;
  assert.deepEqual(visible(), [0,1,2,3,4]);
  camera.near=.1;
  const mirror=createPerspectiveCamera3D({ aspect: 1, fov: 90, near: .1, far: 100 });
  mirror.setPosition(0,5,0);
  assert.deepEqual(visible(mirror), [0,1,2,3,4]);
  assert.deepEqual(visible(), [1,2,3]);
});

test('the view from the far side, a roof and a mirror use independent visibility', () => {
  const walls = [{ kind:'plant', x:0, y:0, z:4, w:5, h:5, d:.4 },
    { kind:'roof', x:0, y:4, z:0, w:6, h:.4, d:6 },
    { kind:'crate', x:4, y:0, z:0, w:.4, h:4, d:5 }];
  const { camera, visible } = fixture(walls, [[0,0,8], [0,8,0], [8,0,0], [0,0,-8]]);
  camera.setRotation(0,Math.PI,0);
  assert.deepEqual(visible(), []);
  camera.customProjection = camera.projectionMatrix.slice();
  assert.deepEqual(visible(), [0], 'custom projection keeps the frustum but skips wall tests');
  camera.customProjection = undefined;
  camera.setRotation(Math.PI/2,0,0);
  assert.deepEqual(visible(), []);
  camera.setRotation(0,-Math.PI/2,0);
  assert.deepEqual(visible(), [2], 'a prop is never treated as a solid wall');
  camera.setRotation(0,0,0);
  assert.deepEqual(visible(), [3]);
});

test('the original full-depth and coloured streams are left intact', () => {
  const scene = new Scene3D(), material = createStandardMaterial3D();
  const full = new InstancedMesh3D(createBoxGeometry3D(), material, 2);
  const tinted = new InstancedMesh3D(full.geometry, material, 2);
  full.castShadow = true;
  tinted.setColorAt(0,1,.5,.2);
  scene.addChild(full);scene.addChild(tinted);
  assert.deepEqual(cullStationBatches(scene.children, []), []);
  assert.equal(full.beforeRender, undefined);
  assert.equal(tinted.beforeRender, undefined);
});

test('a hidden caster is skipped only when the complete sun and tower projections are occluded', () => {
  const scene = new Scene3D(), list = new RenderList3D();
  const camera = createPerspectiveCamera3D({ aspect: 1, fov: 90, near: .1, far: 100 });
  const wall = { kind: 'plant', x: 0, y: 2, z: -4, w: 8, h: 6, d: .4 };
  const mesh = new InstancedMesh3D(createBoxGeometry3D(), createStandardMaterial3D(), 1);
  mesh.setTransformAt(0, [0, 1.5, -10]);
  const proxy = addModelShadow(mesh), sun = createDirectionalLight3D({ castShadow: true });
  scene.addChild(mesh);
  scene.addChild(sun);
  const batches = cullStationBatches([mesh], [wall]);
  sun.setPosition(0, 10, .1).lookAt(0, 0, 0);
  cullStationShadows(batches, camera, sun, []);
  list.build(scene, camera);
  assert.equal(mesh.count, 0);
  assert.equal(proxy.count, 0);
  assert.deepEqual(list.shadowCasters, []);
  sun.setPosition(0, 1, -10).lookAt(0, 0, 0);
  list.build(scene, camera);
  assert.equal(mesh.count, 0);
  assert.deepEqual(list.shadowCasters, [proxy], 'a grazing projection extends beyond the wall');
  sun.setPosition(0, 10, .1).lookAt(0, 0, 0);
  const tower = createSpotLight3D({ castShadow: true, angle: .5, range: 40 });
  tower.setPosition(0, 9, -18).lookAt(0, 1.5, -10);
  scene.addChild(tower);
  const second = new InstancedMesh3D(mesh.geometry, mesh.material, 1);
  second.setTransformAt(0, [0, 1.5, -10]);
  const other = addModelShadow(second);
  scene.addChild(second);
  cullStationShadows(cullStationBatches([second], [wall]), camera, sun, [tower]);
  list.build(scene, camera);
  assert.equal(second.count, 0);
  assert.deepEqual(list.shadowCasters, [other], 'the tower reaches past an otherwise occluded silhouette');
});

test('facade draws keep complete visible index ranges, including a short tail and independent LOD and mirror views', () => {
  const scene = new Scene3D(), list = new RenderList3D();
  const camera = createPerspectiveCamera3D({ aspect: 1, fov: 90, near: .1, far: 100 });
  const wall = { kind: 'office', x: -2.5, y: 0, z: -4, w: 2, h: 4, d: .4 };
  const positions = [0, -5, 15, 1].flatMap(x => [x, 0, -8, x + .1, 0, -8, x, .1, -8]);
  const run = 2048 * 3, indices = new Uint16Array(3 * run + 3);
  for (let i = 0; i < indices.length; i++) indices[i] = Math.floor(i / run) * 3 + (i % 3);
  const full = createGeometry3D({ positions, indices });
  const far = createGeometry3D({ positions, indices: [3, 4, 5] });
  const material = createStandardMaterial3D(), mesh = new InstancedMesh3D(full, material, 1);
  mesh.name = 'office';
  mesh.castShadow = false;
  mesh.setTransformAt(0, [0, 0, 0]);
  scene.addChild(mesh);
  cullStationBatches([mesh], [wall]);
  const original = mesh.beforeRender, layers = mesh.layers;
  const ranges = () => {
    list.build(scene, camera);
    return list.opaque.map(item => [item.start, item.count]);
  };
  // A late detail pack can arrive while the building is entirely offscreen.
  camera.setRotation(0, Math.PI, 0);
  assert.deepEqual(ranges(), []);
  let distant = false, sourceCount;
  const detach = splitStationInstances(mesh, far, () => {}, (_, index, count) => {
    assert.equal(index, 0);
    sourceCount = count;
    return distant;
  });
  assert.deepEqual(ranges(), []);
  assert.equal(sourceCount, 0, 'the original offscreen result still resets detail hysteresis');
  camera.setRotation(0, 0, 0);
  assert.deepEqual(ranges(), [[0, run], [3 * run, 3]]);
  assert.equal(sourceCount, 1);
  const groups = full.groups;
  assert.deepEqual(ranges(), [[0, run], [3 * run, 3]]);
  assert.equal(full.groups, groups);
  distant = true;
  assert.deepEqual(ranges(), []);
  assert.equal(mesh.geometry, far);
  camera.customProjection = camera.projectionMatrix.slice();
  assert.deepEqual(ranges(), [[0, 3]]);
  distant = false;
  assert.deepEqual(ranges(), [[0, indices.length]]);
  camera.customProjection = undefined;
  assert.deepEqual(ranges(), [[0, run], [3 * run, 3]]);
  detach();
  assert.equal(mesh.beforeRender, original);
  assert.equal(mesh.material, material);
  assert.equal(mesh.layers, layers);
  assert.deepEqual(full.groups, []);
  assert.deepEqual(far.groups, []);
  assert.deepEqual(ranges(), [[0, indices.length]]);
});
