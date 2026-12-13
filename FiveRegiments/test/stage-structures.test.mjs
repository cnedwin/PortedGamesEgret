import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { Object3D, RenderList3D, Scene3D, createOrthographicCamera3D, createStandardMaterial3D } =
  await import('@egret/engine/world3d');
const { buildPlaceStructures, describePlace } = await import('../src/view/stage.mjs');

function assemble(name) {
  const { route, place } = describePlace(name);
  const root = new Object3D(), owned = [];
  const pair = () => [createStandardMaterial3D(), createStandardMaterial3D()];
  const palace = ['palace', 'citadel'].includes(name) ? pair() : null;
  const platforms = route ? pair() : null;
  const stone = route ? createStandardMaterial3D() : null;
  const toggle = buildPlaceStructures(root, name, { route, place, palace, platforms, stone }, owned);
  const geometries = new Set(root.children.map(mesh => mesh.geometry));
  return { root, owned, geometries, toggle, cached: [palace, platforms, stone].flat().filter(Boolean) };
}

function uvExtent(mesh) {
  const uv = mesh.geometry.getAttribute('uv').data;
  return [0, 1].map(channel => Math.max(...uv.filter((_, i) => i % 2 === channel)));
}

test('palace walls and caps preserve metre UVs and batch in the real Egret render lists', () => {
  const { root, geometries } = assemble('palace');
  assert.equal(root.children.length, 26);
  assert.equal(geometries.size, 2);
  const length = Math.fround(54 * Math.tan(Math.PI / 16) + .2);
  root.children.forEach((mesh, i) => {
    assert.equal(mesh.geometry, root.children[i % 2].geometry);
    assert.deepEqual(uvExtent(mesh), i % 2 ? [1, 1] : [length, 6.5]);
    assert.ok(mesh.castShadow && mesh.receiveShadow);
  });
  const scene = new Scene3D(), list = new RenderList3D();
  scene.addChild(root);
  const camera = createOrthographicCamera3D({ height: 90 });
  camera.setPosition(0, 60, 60);
  camera.lookAt(0, 0, 0);
  list.build(scene, camera);
  assert.equal(list.stats.culled, 0);
  assert.equal(list.instancing.meshes, 26);
  assert.equal(list.opaque.length, 2);
  assert.equal(list.shadowCasters.length, 2);
});

test('each place owns each surface once, independently of cached materials and other scenes', () => {
  for (const [name, count, casters] of [['palace', 2, 26], ['citadel', 15, 11], ['pass', 13, 7], ['depot', 13, 7]]) {
    const a = assemble(name), b = assemble(name);
    assert.equal(a.geometries.size, count, name);
    assert.equal(a.root.children.filter(mesh => mesh.castShadow).length, casters);
    assert.equal(new Set(a.owned).size, a.owned.length);
    for (const geometry of a.geometries) assert.ok(a.owned.includes(geometry));
    if (a.toggle) {
      const markers = a.root.children.slice(-8);
      const brass = markers[0].material;
      a.toggle(true);
      const lit = markers[0].material;
      assert.notEqual(lit, brass);
      assert.ok(markers.every(m => m.material === lit && !m.castShadow));
      a.toggle(false);
      assert.ok(markers.every(m => m.material === brass));
      assert.ok(a.owned.includes(lit) && a.owned.includes(brass));
    }
    for (const resource of a.owned.splice(0)) resource.dispose();
    assert.ok([...a.geometries].every(g => g.isDisposed));
    assert.ok([...a.cached, ...b.geometries].every(resource => !resource.isDisposed));
    for (const resource of b.owned) resource.dispose();
  }
});
