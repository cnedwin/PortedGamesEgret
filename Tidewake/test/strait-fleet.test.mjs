import test from 'node:test';
import assert from 'node:assert/strict';
import { createVoyage } from '../src/sim/naval.mjs';
import { muster } from '../src/sim/strait.mjs';
await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { Scene3D, createPerspectiveCamera3D, disposeSubtree3D } = await import('@egret/engine/world3d');
const { createOcean } = await import('../src/view/ocean.mjs');

for (const departEarly of [false, true]) {
  test('Strait hulls are invisible until departure and reused on ' + (departEarly ? 'immediate' : 'prepared') + ' launch', t => {
    const scene = new Scene3D(), eye = createPerspectiveCamera3D(), ocean = createOcean(scene);
    t.after(() => disposeSubtree3D(scene));
    const root = scene.children.find(node => node.name === 'Tidewake | ships and signals');
    const raiders = () => root.children.filter(node => node.name?.endsWith(' raider'));
    const v = createVoyage([{ kind: 'sloop' }], 7, 'escort');
    muster(v);
    let ready = ocean.prepareStraitFleet();
    if (!departEarly) {
      for (let i = 0; !ready && i < 120; i++) ready = ocean.prepareStraitFleet();
      assert.ok(ready);
      assert.equal(raiders().length, 3);
    }
    const before = raiders();
    assert.ok(before.every(ship => !ship.visible));
    const draw = () => ocean.update(0, 0, v, false, 0, eye);
    draw();
    const after = raiders();
    assert.equal(after.length, 3);
    assert.ok(after.every(ship => ship.visible));
    assert.ok(before.every(ship => after.includes(ship)));
    assert.equal(ocean.prepareStraitFleet(), true);
    draw();
    assert.equal(raiders().length, 3);
    assert.ok(raiders().every(ship => after.includes(ship)));
    assert.equal(v.t, 0);
  });
}
