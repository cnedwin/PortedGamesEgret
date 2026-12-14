import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { Object3D, RenderList3D, Scene3D, createPerspectiveCamera3D, vec3TransformMat4 } =
  await import('@egret/engine/world3d');
const { createRiverSkies } = await import('../web/jyx2/scene/river-skies.mjs');

function fixture(t) {
  const scene = new Scene3D();
  const sentinel = scene.addChild(new Object3D());
  const camera = createPerspectiveCamera3D({ fov: 39, aspect: 844 / 390, near: .15, far: 180 });
  const skies = createRiverSkies(scene, 0xaababb);
  const meshes = scene.children.slice(1);
  const list = new RenderList3D();
  t.after(() => {
    list.release();
    skies.dispose();
    skies.dispose();
    assert.deepEqual(scene.children, [sentinel]);
    for (const { geometry, material } of meshes) {
      assert.ok(geometry.isDisposed && material.isDisposed);
      if (material.map) assert.ok(material.map.isDisposed);
    }
  });
  function place(range = 1, aspect = 844 / 390, time = 0, expand = false, x = 357, height = .5, z = 235) {
    camera.aspect = aspect;
    camera.fov = expand && aspect < 1.6
      ? 360 / Math.PI * Math.atan(Math.tan(39 * Math.PI / 360) * (16 / 9) / aspect) : 39;
    camera.updateProjectionMatrix();
    camera.setPosition(x + 11.2 * range, height + 13.7 * range, z + 16.3 * range)
      .lookAt(x - 1.1 * range, height + .58, z - 1.35 * range);
    const position = camera.position.slice(), rotation = camera.quaternion.slice();
    skies.place(camera, x, height, z, range, time);
    assert.deepEqual(camera.position, position);
    assert.deepEqual(camera.quaternion, rotation);
    camera.updateViewMatrices();
    scene.updateWorldMatrices();
    list.build(scene, camera);
    assert.deepEqual(list.transparent.map(entry => entry.mesh.id), meshes.map(mesh => mesh.id));
    assert.equal(list.shadowCasters.length, 0);
  }
  return { meshes, camera, place };
}

function checkFaces({ geometry, name }) {
  const p = geometry.getAttribute('position').data, indices = geometry.index.data;
  assert.equal(indices.length % 3, 0);
  assert.ok(indices.every(i => i < geometry.vertexCount));
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3, b = indices[i + 1] * 3, c = indices[i + 2] * 3;
    const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2];
    const u = p[c] - p[a], v = p[c + 1] - p[a + 1], w = p[c + 2] - p[a + 2];
    assert.ok(Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) > 1e-7, name);
  }
}

test('river scenery uses bounded, depth-tested batches and releases only its own resources', t => {
  const { meshes, place } = fixture(t);
  place();
  assert.ok(meshes.length <= 8);
  const maps = new Set();
  let triangles = 0;
  for (const mesh of meshes) {
    const { geometry, material } = mesh;
    triangles += geometry.index.count / 3;
    assert.ok(!mesh.pickable && !mesh.castShadow && !mesh.receiveShadow);
    assert.equal(material.shading, 'unlit');
    assert.equal(material.alphaMode, 'blend');
    assert.ok(material.depthTest && !material.depthWrite && !material.fog && material.vertexColors);
    for (const attribute of geometry.attributes.values()) {
      assert.equal(attribute.count, geometry.vertexCount);
      assert.ok(attribute.data.every(Number.isFinite));
    }
    const colors = geometry.getAttribute('color');
    assert.equal(colors.itemSize, 4);
    assert.ok(colors.data.every(c => c >= 0 && c <= 1));
    if (material.map) maps.add(material.map);
    checkFaces(mesh);
  }
  assert.ok(triangles > 0 && triangles <= 8500);
  assert.equal(maps.size, 2);
  assert.ok([...maps].reduce((n, map) => n + map.source.data.byteLength, 0) < 1024 * 1024);
  const { width, height, data } = meshes[0].material.map.source;
  assert.equal(data.length, width * height * 4);
  assert.ok(data.some((c, i) => i % 4 === 0 && c > 230 && c - data[i + 2] > 45));
  assert.ok(data.some((c, i) => i % 4 === 0 && data[i + 2] - c > 30));
});

test('the top ray reaches sky across zoom, portrait and ultrawide while the landmark circle stays clear', t => {
  const { meshes, camera, place } = fixture(t);
  const v = new Float32Array(3);
  for (const [aspect, expand] of [[.46,false],[.28,true],[.4,true],[1,true],[1.56,true],[844/390,false],[4,false]]) {
    for (const scale of [.67, .82, 1, 1.22, 1.42]) {
      place(scale, aspect, 8, expand);
      for (const mesh of meshes) {
        const p = mesh.geometry.getAttribute('position').data;
        let top = Infinity, bottom = -Infinity;
        for (let i = 0; i < p.length; i += 3) {
          vec3TransformMat4(v, p.subarray(i, i + 3), mesh.matrixWorld);
          // The entire mesh is beyond a tangent plane to the active landmark circle.
          const forward = ((357 - v[0]) * 12.3 + (235 - v[2]) * 17.65) / Math.hypot(12.3, 17.65);
          assert.ok(forward > 20, mesh.name);
          vec3TransformMat4(v, v, camera.viewMatrix);
          assert.ok(-v[2] > camera.near && -v[2] < camera.far);
          const y = .5 + .5 * v[1] * camera.projectionMatrix[5] / v[2];
          if (mesh.material.map) {
            const x = -v[0] * camera.projectionMatrix[0] / v[2];
            assert.ok(i % 6 ? x > 1 : x < -1);
          }
          top = Math.min(top, y);
          bottom = Math.max(bottom, y);
        }
        if (mesh === meshes[0]) assert.ok(top < 0 && bottom > .08);
        else assert.ok(top < 1 && bottom > 0);
        assert.ok(bottom < (camera.fov === 39 ? .23 : .47), mesh.name);
      }
    }
  }
});

test('flight deforms wings in depth, reuses buffers and returns to a stable still pose', t => {
  const { meshes, place } = fixture(t);
  place();
  const buffers = meshes.map(m => m.geometry.getAttribute('position').data);
  const bird = meshes.at(-1), position = bird.geometry.getAttribute('position');
  const still = position.data.slice(), version = position.version;
  const bank = meshes[2].position.slice(), box = bird.geometry.boundingBox.slice();
  place();
  assert.equal(position.version, version);
  // The final vertex of each 16-vertex wing is its outer primary.
  const span = data => {
    const right = data.length - 3, left = right - 16 * 3;
    return Math.hypot(data[left] - data[right], data[left + 1] - data[right + 1], data[left + 2] - data[right + 2]);
  };
  let low = Infinity, high = -Infinity;
  for (const time of [.13, .24, .48, 1, 4, 15]) {
    place(1, 844 / 390, time);
    checkFaces(bird);
    assert.notDeepEqual(position.data, still);
    assert.notDeepEqual(bird.geometry.boundingBox, box);
    low = Math.min(low, span(position.data));
    high = Math.max(high, span(position.data));
    meshes.forEach((m, i) => assert.equal(m.geometry.getAttribute('position').data, buffers[i]));
  }
  assert.ok(high - low > .25);
  assert.notDeepEqual(meshes[2].position, bank);
  place();
  assert.deepEqual(position.data, still);
  assert.deepEqual(meshes[2].position, bank);
});
