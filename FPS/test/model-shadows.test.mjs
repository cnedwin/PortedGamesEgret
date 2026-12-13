import assert from 'node:assert/strict';
import { register } from 'node:module';
import { test } from 'node:test';

register('../tools/egret-resolve.mjs', import.meta.url);
const { Attribute3D, Geometry3D, createBoxGeometry3D, createSphereGeometry3D, createPerspectiveCamera3D, createStandardMaterial3D, InstancedMesh3D,
  Mesh3D, Object3D, RenderList3D, Scene3D } = await import('@egret/engine/world3d');
const { addModelShadow, deferModelShadows, prepareModelShadows } = await import('../src/model-shadows.mjs');

test('depth proxies follow the same animated pivot and stay out of camera and mirror lists', () => {
  const scene = new Scene3D(), pivot = new Object3D().setPosition(0, 0, -4);
  const geometry = createBoxGeometry3D(), material = createStandardMaterial3D();
  const mesh = new Mesh3D(geometry, material).setPosition(0, 1, 0);
  pivot.addChild(mesh); scene.addChild(pivot);
  const proxy = addModelShadow(mesh), list = new RenderList3D();
  const camera = createPerspectiveCamera3D({ aspect: 1, near: .1, far: 100 });
  assert.equal(mesh.geometry, geometry);
  assert.equal(mesh.material, material);
  assert.equal(mesh.castShadow, false);
  assert.equal(proxy.castShadow, true);
  for (const layerMask of [1, 0xffffffff]) {
    list.build(scene, camera, { layerMask });
    assert.equal(list.opaque.length, 1);
    assert.equal(list.opaque[0].mesh, mesh);
    assert.deepEqual(list.shadowCasters, [proxy]);
  }
  pivot.setPosition(3, 2, -5).setRotation(.2, .7, -.1);
  scene.updateWorldMatrices();
  assert.deepEqual(proxy.matrixWorld, mesh.matrixWorld);
  geometry.dispose();
  assert.equal(proxy.geometry.isDisposed, true);
  assert.equal(proxy.material.isDisposed, true);
});

test('instanced proxies share placements and track subsequent matrix and count changes', () => {
  const mesh = new InstancedMesh3D(createBoxGeometry3D(), createStandardMaterial3D(), 2);
  mesh.setTransformAt(0, [1, 2, 3]); mesh.setTransformAt(1, [4, 5, 6]);
  const proxy = addModelShadow(mesh);
  assert.equal(proxy.instanceMatrices, mesh.instanceMatrices);
  mesh.setTransformAt(1, [7, 8, 9]); mesh.count = 1;
  proxy.beforeRender();
  assert.equal(proxy.count, 1);
  assert.equal(proxy.instanceVersion, mesh.instanceVersion);
  assert.deepEqual(Array.from(proxy.instanceMatrices.slice(28, 31)), [7, 8, 9]);
  assert.deepEqual(proxy.matrix, mesh.matrix);
});

test('shadow opt-out and full diagnostic mode do not add a proxy', () => {
  for (const [mode, casts] of [[false, false], ['full', true]]) {
    const mesh = new Mesh3D(createBoxGeometry3D(), createStandardMaterial3D());
    assert.equal(addModelShadow(mesh, mode), null);
    assert.equal(mesh.castShadow, casts);
    assert.equal(mesh.children.length, 0);
  }
  const mesh = new Mesh3D(createBoxGeometry3D(), createStandardMaterial3D());
  mesh.skeleton = {};
  assert.equal(addModelShadow(mesh), null);
  assert.equal(mesh.castShadow, true);
});

test('low settings skip reduction, then re-enable all casters once, including hidden branches', () => {
  const scene = new Scene3D(), root = new Object3D();
  scene.addChild(root);
  const source = createSphereGeometry3D({ widthSegments: 64, heightSegments: 32 });
  const body = new Mesh3D(source, createStandardMaterial3D()).setPosition(0, 0, -4);
  root.addChild(body);
  const list = new RenderList3D(), camera = createPerspectiveCamera3D({ aspect: 1, near: .1, far: 100 });
  const proxy = deferModelShadows(() => addModelShadow(body));
  assert.equal(proxy.geometry, source);
  assert.equal(proxy.visible, false);
  list.build(scene, camera);
  assert.deepEqual(list.shadowCasters, []);
  assert.equal(list.opaque[0].mesh, body);
  let visits = 0;
  const traverse = scene.traverse.bind(scene);
  scene.traverse = cb => { visits++; traverse(cb); };
  root.visible = false;
  prepareModelShadows(scene);
  const reduced = proxy.geometry;
  assert.ok(reduced.drawCount < source.drawCount);
  assert.equal(proxy.visible, true);
  prepareModelShadows(scene);
  assert.equal(visits, 1);
  assert.equal(proxy.geometry, reduced);
  root.visible = true;
  list.build(scene, camera);
  assert.deepEqual(list.shadowCasters, [proxy]);
  assert.equal(body.geometry, source);
  assert.equal(addModelShadow(new Mesh3D(source, body.material)).geometry, reduced);
  source.dispose();
  assert.equal(reduced.isDisposed, true);
  assert.equal(proxy.material.isDisposed, true);
});

test('generator steps can defer separately and a failed build never leaks into ordinary mounts', () => {
  const material = createStandardMaterial3D(), scene = new Scene3D();
  const mount = () => {
    const body = new Mesh3D(createBoxGeometry3D(), material);
    scene.addChild(body);
    return addModelShadow(body);
  };
  const a = deferModelShadows(() => deferModelShadows(mount));
  const b = deferModelShadows(mount);
  assert.throws(() => deferModelShadows(() => { throw new Error('interrupted'); }), /interrupted/);
  assert.equal(mount().visible, true);
  assert.equal(a.visible || b.visible, false);
  prepareModelShadows(scene);
  assert.equal(a.visible && b.visible, true);
  const c = deferModelShadows(mount);
  prepareModelShadows(scene);
  assert.equal(c.visible, true);
  const d = deferModelShadows(mount);
  d.geometry.dispose();
  assert.equal(d.material.isDisposed, true);
  prepareModelShadows(scene);
  assert.equal(d.visible, false);
});

test('deferred depth keeps original contact planes and winding despite a visible detail swap', () => {
  const scene = new Scene3D();
  const source = new Geometry3D().setAttribute('position', new Attribute3D(new Float32Array([
    0, 0, 0,   32, 0, 0,   0, 32, 0,   .25, .25, 0,   0, 0, 32,
  ]), 3)).setIndex([2, 1, 0,  1, 2, 3,  3, 0, 1,  1, 4, 2]);
  const body = new Mesh3D(source, createStandardMaterial3D());
  scene.addChild(body);
  const proxy = deferModelShadows(() => addModelShadow(body));
  const distant = createBoxGeometry3D();
  body.geometry = distant;
  prepareModelShadows(scene);
  assert.equal(body.geometry, distant);
  assert.deepEqual([...proxy.geometry.getAttribute('position').data], [0,0,0, 32,0,0, 0,32,0, 0,0,32]);
  assert.deepEqual([...proxy.geometry.index.data], [2,1,0, 1,3,2]);
});
