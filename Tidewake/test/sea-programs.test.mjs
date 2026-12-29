import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createVoyage } from '../src/sim/naval.mjs';
await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { Scene3D, Water3D, createPerspectiveCamera3D, disposeSubtree3D } = await import('@egret/engine/world3d');
const { createSea, prepareSailingPrograms, prepareWaterProgram } = await import('../src/view/sea.mjs');
const { createOcean } = await import('../src/view/ocean.mjs');

test('a failed early link releases the temporary water and its reflection target', async () => {
  let water;
  const failure = new Error('link failed');
  const renderer = {
    preparePrograms([draw]) {
      water = draw.mesh;
      throw failure;
    },
  };
  await assert.rejects(prepareWaterProgram(renderer), failure);
  assert.ok(water.geometry.isDisposed && water.material.isDisposed && water.reflection.target.isDisposed);
});

test('harbour preparation covers water, its mirror, and the first open-sea markers and sails without advancing play', async () => {
  const scene = new Scene3D();
  const camera = scene.addChild(createPerspectiveCamera3D());
  const ocean = createOcean(scene);
  const voyage = createVoyage([{ kind: 'sloop' }], 7, 'trade');
  ocean.update(0, 0, voyage, true, 0, camera, undefined, { preview: true });
  const water = scene.children.find((m) => m instanceof Water3D);
  const children = scene.children.slice();
  let draws;
  const renderer = {
    isContextLost: true,
    canvas: new EventTarget(),
    async preparePrograms(requests) {
      if (this.isContextLost) {
        setTimeout(() => {
          this.isContextLost = false;
          this.canvas.dispatchEvent(new Event('webglcontextrestored'));
        }, 0);
        throw Object.assign(new Error('device lost'), { code: 'WORLD3D_CONTEXT_LOST' });
      }
      draws = requests;
    },
  };
  try {
    await prepareSailingPrograms(renderer, scene, camera);
    const surface = draws.find((d) => d.mesh === water);
    assert.equal(surface.material.reflectionMap, water.reflection.texture);
    assert.ok(surface.transmission && surface.softDepth && surface.receiveShadows && surface.fog && surface.environment);
    const reflected = draws.filter((d) => d.reflection);
    assert.ok(reflected.every((d) => d.mesh !== water && d.reflection.target === water.reflection.target && !d.reflection.shadows));
    const distant = draws.filter((d) => d.material.shading === 'standard' && !d.material.map && d.mesh !== water);
    assert.ok(distant.some((d) => !d.pass && !d.reflection && d.receiveShadows));
    assert.ok(distant.some((d) => d.reflection));
    assert.ok(distant.every((d) => d.material.isDisposed && d.mesh.geometry.isDisposed));
    for (const alphaMode of ['opaque', 'blend']) {
      assert.ok(draws.some((d) => !d.mesh.visible && d.material.shading === 'unlit' && !d.material.fog &&
        d.material.vertexColors && d.material.alphaMode === alphaMode));
    }
    assert.equal(voyage.t, 0);
    assert.deepEqual(scene.children, children);
  } finally {
    disposeSubtree3D(scene);
  }
});

test('a distant port is ready before approach and survives a return to the harbour', () => {
  const scene = new Scene3D();
  const sea = createSea(scene);
  const v = createVoyage([{ kind: 'sloop' }], 7, 'trade');
  const dock = () => scene.children.find((m) => m.material === sea.materials.quay);
  try {
    sea.update(0, v, true, 0);
    const previous = dock();
    v.roam = true;
    Object.assign(v.goal, { x: 10, z: -800 });
    sea.update(1, v, false, 1);
    assert.ok(previous.geometry.isDisposed && !previous.material.isDisposed);
    const next = dock();
    assert.equal(next.visible, false);
    Object.assign(v.ships[v.active], { x: 10, z: -400 });
    sea.update(2, v, false, 1);
    assert.equal(dock(), next);
    assert.ok(next.visible);
    assert.deepEqual([...next.position], [10, 0, -814]);
    sea.update(3, v, true, 1);
    assert.equal(dock(), next);
    assert.ok(next.visible);
  } finally {
    disposeSubtree3D(scene);
  }
});
