import test from 'node:test';
import assert from 'node:assert/strict';
import { createVoyage } from '../src/sim/naval.mjs';
import { muster, reefs } from '../src/sim/strait.mjs';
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
    // A single harbour slice may advance only one section. A redraw at
    // port must never claim the half-built hull for the player's fleet.
    let ready = ocean.prepareStraitFleet(0);
    assert.equal(ready, false);
    ocean.update(0, 0, createVoyage([{ kind: 'sloop' }], 7, 'trade'), true, 0, eye);
    assert.ok(raiders().every(ship => !ship.visible));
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

// Compare real vertex buffers, not just the number of visible meshes.
test('briefing keeps port geometry intact and a cancelled or partial passage reuses the correct coastline', t => {
  const scene = new Scene3D(), eye = createPerspectiveCamera3D(), ocean = createOcean(scene);
  t.after(() => disposeSubtree3D(scene));
  const v = createVoyage([{ kind: 'sloop' }], 7, 'escort');
  const port = () => ocean.update(0, 0, v, true, 0, eye);
  port();
  const origin = scene.children.find(n => n.name.startsWith('Quanzhou'));
  const lane = () => scene.children.filter(n => n.name.startsWith('Sailing lane'));
  const passage = lane()[0];
  assert.ok(origin && passage);
  let ready = false;
  for (let i = 0; !ready && i < 80; i++) ready = ocean.preparePassage(3, reefs);
  assert.equal(ready, true);
  port();
  assert.deepEqual(lane().map(m => m === passage), [true]);
  assert.ok(scene.children.includes(origin));
  assert.equal(scene.children.some(n => n.name.includes('Hội An')), false);
  const group = scene.children.find(n => n.name.includes('ships and signals')).children.find(n => n.name.includes('pilot lights'));
  assert.equal(group.visible, false);
  const rock = group.children[0].geometry;
  ocean.discardPassage();
  port();
  assert.ok(scene.children.includes(origin));
  assert.equal(ocean.preparePassage(3, reefs), false);
  muster(v);
  ocean.update(0, 0, v, false, 3, eye);
  assert.equal(v.t, 0);
  assert.equal(group.visible, true);
  assert.equal(group.children[0].geometry, rock);
  assert.equal(lane().length, 1);
  assert.equal(scene.children.filter(n => n.name.includes('Hội An')).length, 1);
  const reference = new Scene3D();
  t.after(() => disposeSubtree3D(reference));
  createOcean(reference).update(0, 0, v, false, 3, createPerspectiveCamera3D());
  const other = reference.children.find(n => n.name.startsWith('Sailing lane'));
  assert.deepEqual(lane()[0].geometry.index.data, other.geometry.index.data);
  assert.deepEqual(lane()[0].geometry.getAttribute('position').data, other.geometry.getAttribute('position').data);
});

test('changing daylight at the same port retains the quay and its uploaded geometry', t => {
  const scene = new Scene3D(), camera = createPerspectiveCamera3D(), ocean = createOcean(scene);
  t.after(() => disposeSubtree3D(scene));
  const port = createVoyage([{ kind: 'sloop' }], 7, 'trade');
  const dusk = createVoyage([{ kind: 'sloop' }], 7, 'escort');
  muster(dusk);
  const draw = (v, index) => ocean.update(0, 0, v, v === port, index, camera);
  const quays = () => scene.children.filter(n => n.name.includes('Hội An'));
  draw(port, 3);
  const [quay] = quays();
  const geometry = quay.children[0].geometry;
  const light = scene.background;
  for (let i = 0; i < 80 && !ocean.preparePassage(3, reefs); i++) {}
  draw(dusk, 3);
  assert.notEqual(scene.background, light);
  assert.equal(quays()[0] === quay, true);
  draw(port, 3);
  assert.equal(scene.background === light, true);
  assert.equal(quays().length, 1);
  assert.equal(quays()[0] === quay, true);
  assert.equal(quay.children[0].geometry === geometry, true);
  draw(port, 0);
  assert.equal(quays().length, 0);
  assert.equal(scene.children.filter(n => n.name.includes('Quanzhou')).length, 1);
});
