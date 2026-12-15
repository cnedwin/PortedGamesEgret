import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { InstancedMesh3D, Mesh3D, Scene3D, createBoxGeometry3D, createPerspectiveCamera3D, createStandardMaterial3D } =
  await import('@egret/engine/world3d');
const { bowstringDraws } = await import('../src/view/figures.mjs');
const { createView } = await import('../src/view/view.mjs');

test('visible title draws and future combat FX use native program preparation', async () => {
  const scene = new Scene3D(),
    camera = createPerspectiveCamera3D({}),
    stock = createBoxGeometry3D({}),
    models = new Proxy({}, { get: () => stock });
  scene.addChild(camera);
  const view = createView(scene, camera, models, { detail: 'low', density: 0.01, particles: 0.2 });
  const openingMaterial = createStandardMaterial3D({ color: 0xdfd7c8 });
  const openingMesh = new Mesh3D(stock, openingMaterial);
  openingMesh.castShadow = true;
  scene.addChild(openingMesh);
  camera.setPosition(0, 3, 7);
  camera.lookAt(0, 0, 0);
  const [cord] = bowstringDraws();
  const futureEffects = new Set(view.fx.programs().map(({ mesh }) => mesh));
  let calls = 0;
  try {
    await view.preparePrograms({
      shadowsEnabled: true,
      async preparePrograms(requests, options) {
        calls++;
        assert.equal(options?.includeAutoInstancing, true, 'delegate companion-variant preparation to the engine');
        assert.ok(requests.some(({ mesh, pass }) => mesh === openingMesh && !pass), 'link a visible title material before drawing');
        assert.ok(requests.some(({ mesh, pass }) => mesh === openingMesh && pass === 'shadow'), 'prepare its shadow program');
        const strings = requests.filter(({ mesh, material }) => mesh.geometry === cord.geometry && material === cord.material);
        assert.equal(strings.length, 1, 'only one representative bowstring is needed');
        const coins = requests.filter(({ material }) => material.vertexColors && material.metallic === 0.3 && material.emissiveIntensity === 0.25);
        assert.equal(coins.length, 1, 'prepare a representative ordinary coin draw');
        for (const descriptor of [...strings, ...coins]) {
          assert.ok(descriptor.mesh instanceof Mesh3D);
          assert.ok(!(descriptor.mesh instanceof InstancedMesh3D), 'do not synthesize an instance solely to warm a program');
          assert.equal(descriptor.mesh.canInstance, true);
          assert.equal(descriptor.fog, true);
          assert.equal(descriptor.receiveShadows, true);
        }
        const authoredEffects = requests.filter(({ mesh }) => futureEffects.has(mesh) && mesh instanceof InstancedMesh3D && mesh.instanceColorSize === 4);
        assert.ok(authoredEffects.length >= 2, 'footprints and falling spears still prepare their real RGBA instance variants');
        assert.ok(authoredEffects.every(({ mesh }) => mesh.instanceColors && mesh.capacity > 1));
      }
    });
    assert.equal(calls, 1);
  } finally {
    view.disposeCharacters();
  }
});
