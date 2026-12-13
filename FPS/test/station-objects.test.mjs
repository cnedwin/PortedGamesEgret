import assert from 'node:assert/strict';
import { register } from 'node:module';
import { test } from 'node:test';

register('../tools/egret-resolve.mjs', import.meta.url);
const { Attribute3D, Bone3D, Mesh3D, Object3D, RenderList3D, Scene3D, Skeleton3D,
  createBoxGeometry3D, createPerspectiveCamera3D, mat4Identity } = await import('@egret/engine/world3d');
const { addModelShadow } = await import('../src/model-shadows.mjs');
const { stationLayoutHash } = await import('../src/asset-models.mjs');
const { installStationDetail } = await import('../src/station-detail.mjs');
const { createStationObjectCuller } = await import('../src/station-objects.mjs');

function fixture() {
  const lens = () => createPerspectiveCamera3D({aspect:1, fov:90, near:.1, far:80});
  const camera = lens(), scene = new Scene3D(), list = new RenderList3D();
  const registerObject = createStationObjectCuller(camera,
    [{kind:'plant', x:0, y:0, z:-4, w:3, h:4, d:.5}]);
  function draw(view = camera) {
    list.build(scene, view, {layerMask:0xffffffff});
    return list.opaque.map(item => item.mesh);
  }
  return {camera, mirror:lens(), scene, list, registerObject, draw};
}

test('wall coverage follows a moving pivot without removing its shadow, mirror image or LOD hook', () => {
  const {camera, mirror, scene, list, registerObject, draw} = fixture();
  const geometry = createBoxGeometry3D();
  geometry.clearGroups();
  const pivot = new Object3D().setPosition(0,0,-9), mesh = new Mesh3D(geometry);
  const proxy = addModelShadow(mesh);
  pivot.addChild(mesh); scene.addChild(pivot);
  registerObject(pivot);
  assert.deepEqual(draw(), []);
  assert.deepEqual(list.shadowCasters, [proxy]);
  assert.equal(mesh.visible, true);
  const row = {names:['supply-crate'], vertices:geometry.vertexCount, original:geometry.drawCount,
    hash:stationLayoutHash(geometry), error:.002, decode:()=>new Uint16Array([0,1,2])};
  const objects = {terminals:[], crates:[pivot]};
  const detail = installStationDetail([], [row], {height:600}, objects);
  assert.equal(detail.objectCount, 1, 'a hidden mesh can still receive a streamed LOD');
  assert.deepEqual(draw(mirror), [mesh]);
  assert.equal(mesh.geometry.drawCount, 3);
  assert.deepEqual(draw(), []);
  objects.refresh();
  assert.equal(detail.objectCount, 1);
  mesh.setPosition(3,0,0);
  assert.deepEqual(draw(), [mesh], 'a partly exposed edge must survive');
  mesh.setPosition(0,0,0);
  assert.deepEqual(draw(), []);
  camera.near = 3.8;
  assert.deepEqual(draw(), [mesh], 'a clipped wall cannot occlude');
  camera.near = .1;
  camera.customProjection = camera.projectionMatrix.slice();
  assert.deepEqual(draw(), [mesh]);
  camera.customProjection = undefined;
  detail.dispose();
  assert.equal(mesh.geometry, geometry);
  assert.deepEqual(draw(), []);
  pivot.setPosition(0,0,-2);
  assert.deepEqual(draw(), [mesh]);
  assert.equal(proxy.layers, 0);
});

test('skinned bounds follow the live palette and retain every positive influence and shadow caster', () => {
  const {scene, list, registerObject, draw, mirror} = fixture();
  const geo = createBoxGeometry3D(), count = geo.vertexCount;
  const joints = new Uint32Array(count*4), weights = new Float32Array(count*4);
  for (let i = 0; i < count; i++) {
    weights[i*4] = .7; weights[i*4+3] = .3;
    joints[i*4+3] = 1;
  }
  geo.setAttribute('joints', new Attribute3D(joints,4));
  geo.setAttribute('weights', new Attribute3D(weights,4));
  const body = new Bone3D(), arm = new Bone3D().setPosition(2,0,0);
  body.addChild(arm);
  const skeleton = new Skeleton3D([body,arm]);
  const bind = mat4Identity(new Float32Array(16));
  bind[12] = .75;
  const mesh = new Mesh3D(geo).bind(skeleton,bind);
  body.setPosition(0,0,-9);
  scene.addChild(body); scene.addChild(mesh); registerObject(mesh);
  assert.deepEqual(draw(), []);
  assert.deepEqual(list.shadowCasters, [mesh]);
  assert.deepEqual(draw(mirror), [mesh]);
  arm.setPosition(5,0,0);
  assert.deepEqual(draw(), [mesh], 'a secondary influence extends past the wall');
  arm.setPosition(2,0,0);
  assert.deepEqual(draw(), []);
  body.setPosition(3,0,-9);
  assert.deepEqual(draw(), [mesh]);
});
