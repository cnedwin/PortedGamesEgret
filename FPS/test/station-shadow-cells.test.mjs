import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { InstancedMesh3D, Mesh3D, RenderList3D, Scene3D, createSphereGeometry3D,
  createBoxGeometry3D, createDirectionalLight3D, createPerspectiveCamera3D, createStandardMaterial3D,
  createSpotLight3D, vec3TransformMat4 } = await import('@egret/engine/world3d');
const { addModelShadow, deferModelShadows, prepareModelShadows } = await import('../src/model-shadows.mjs');
const { cullStationBatches } = await import('../src/static-batches.mjs');
const { cullStationShadows } = await import('../src/shadow-volumes.mjs');
const { createStationObjectCuller } = await import('../src/station-objects.mjs');

function setup() {
  const camera = createPerspectiveCamera3D({ aspect: 1, fov: 75, near: .1, far: 100 });
  const sun = createDirectionalLight3D({ castShadow: true });
  sun.setPosition(0, 10, .1).lookAt(0, 0, 0);
  const scene = new Scene3D(), list = new RenderList3D();
  scene.addChild(sun);
  function place(x, z, deferred = false) {
    const geo = createSphereGeometry3D({ widthSegments: 48, heightSegments: 24 });
    const mesh = new InstancedMesh3D(geo, createStandardMaterial3D(), 1);
    mesh.setTransformAt(0, [x, 1, z], [0, Math.sin(.46), 0, Math.cos(.46)], 1.25);
    scene.addChild(mesh);
    const proxy = deferred ? deferModelShadows(() => addModelShadow(mesh)) : addModelShadow(mesh);
    return { mesh, proxy };
  }
  const cast = () => {
    list.build(scene, camera);
    return list.shadowCasters;
  };
  return { scene, camera, sun, list, place, cast };
}

test('adjacent static proxies share one shadow draw without losing any transformed triangle', () => {
  const { scene, camera, sun, place, cast, list } = setup();
  const pair = [place(-2, -10), place(2, -10)];
  const isolated = place(0, 24);
  cullStationShadows(cullStationBatches(scene.children, []), camera, sun, []);
  const [cell] = cast();
  assert.equal(list.shadowCasters.length, 1);
  assert.equal(cell.name, 'Station depth cell');
  assert.equal(cell.layers, 0);
  assert.equal(cell.pickable, false);
  assert.equal(list.opaque.length, 2);
  let corner = 0;
  const vertex = new Float32Array(3);
  const combined = cell.geometry.getAttribute('position').data;
  for (const { proxy } of pair) {
    assert.ok(!proxy.castShadow);
    const local = proxy.geometry.getAttribute('position').data;
    for (const id of proxy.geometry.index.data) {
      vec3TransformMat4(vertex, local.subarray(id * 3, id * 3 + 3), proxy.instanceMatrices);
      const offset = cell.geometry.index.data[corner++] * 3;
      assert.deepEqual(combined.subarray(offset, offset + 3), vertex);
    }
  }
  assert.equal(corner, cell.geometry.drawCount);
  camera.setRotation(0, Math.PI, 0);
  assert.deepEqual(cast(), [isolated.proxy]);
  camera.setRotation(0, 0, 0);
  assert.deepEqual(cast(), [cell]);
  pair[0].mesh.geometry.dispose();
  assert.ok(cell.geometry.isDisposed);
});

test('deferred and heavily instanced silhouettes retain the original upload path', () => {
  const { scene, camera, sun, place, cast } = setup();
  const pending = [place(0, -10, true), place(2, -12, true)];
  const batch = new InstancedMesh3D(createBoxGeometry3D(), createStandardMaterial3D(), 5);
  for (let i = 0; i < 5; i++) batch.setTransformAt(i, [i, 1, -8]);
  const proxy = addModelShadow(batch);
  scene.addChild(batch);
  cullStationShadows(cullStationBatches(scene.children, []), camera, sun, []);
  assert.deepEqual(cast(), [proxy]);
  assert.equal(proxy.count, 5);
  prepareModelShadows(scene);
  assert.deepEqual(cast(), [...pending.map(x => x.proxy), proxy]);
});

test('offscreen moving casters survive only while a sun or tower projection can reach the view', () => {
  const { scene, camera, sun, cast, list } = setup();
  const tower = createSpotLight3D({ castShadow: true, range: 46, angle: .5 });
  tower.setPosition(15, 7, -5).lookAt(7, 1, -5);
  scene.addChild(tower);
  const mesh = new Mesh3D(createBoxGeometry3D()).setPosition(7, 1.5, -5);
  const proxy = addModelShadow(mesh);
  const register = createStationObjectCuller(camera, [], sun, [tower]);
  register(mesh);
  scene.addChild(mesh);
  assert.deepEqual(cast(), [proxy]);
  assert.equal(mesh.layers, 0);
  mesh.setPosition(40, 1, 20);
  assert.deepEqual(cast(), []);
  const other = createPerspectiveCamera3D({ aspect: 1, fov: 75, near: .1, far: 100 });
  list.build(scene, other);
  assert.deepEqual(list.shadowCasters, [proxy]);
  assert.deepEqual(cast(), []);
  mesh.setPosition(0, 1, -6);
  assert.deepEqual(cast(), [proxy]);
  assert.ok(mesh.layers);
});

test('one depth draw trims only unreachable ends, preserves holes and restores the full range', async () => {
  const { mountDepthCell } = await import('../src/station-depth-cells.mjs');
  const {scene, camera, place} = setup();
  const members = [-2,-1,0,1,2].map(x => ({proxy:place(x,-10).proxy,offset:0,box:x}));
  const step = members[0].proxy.geometry.drawCount;
  let visible = [-1,1];
  mountDepthCell(scene,members,camera,x=>visible.includes(x));
  const node = scene.children.find(n=>n.name==='Station depth cell');
  const read = active => {
    node.beforeRender(active);
    return node.geometry.groups.map(({start,count})=>[start,count]);
  };
  const index = node.geometry.index;
  assert.deepEqual(read(camera), [[step,3*step]]);
  assert.equal(node.materialAt(0), members[0].proxy.material);
  const groups = node.geometry.groups;
  read(camera);
  assert.equal(node.geometry.groups, groups);
  visible = [2];
  assert.deepEqual(read({}), [[step,3*step]]);
  assert.deepEqual(read(camera), [[4*step,step]]);
  visible = [];
  read(camera);
  assert.equal(node.castShadow,false);
  visible = [-2,2];
  assert.deepEqual(read(camera), [[0,5*step]]);
  assert.equal(node.castShadow,true);
  assert.equal(node.geometry.index,index);
});
