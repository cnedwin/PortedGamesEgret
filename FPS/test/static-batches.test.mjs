import assert from 'node:assert/strict';
import { register } from 'node:module';
import { test } from 'node:test';

register('../tools/egret-resolve.mjs', import.meta.url);
const { createBoxGeometry3D, createPerspectiveCamera3D, createStandardMaterial3D, InstancedMesh3D,
  RenderList3D, Scene3D } = await import('@egret/engine/world3d');
const { addModelShadow } = await import('../src/model-shadows.mjs');
const { cullStationBatches } = await import('../src/static-batches.mjs');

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
