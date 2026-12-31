import assert from 'node:assert/strict';
import test from 'node:test';
import { createVoyage } from '../src/sim/naval.mjs';
import { createWakes } from '../src/view/wake.mjs';

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { createWake3D, Scene3D, Wake3D, disposeSubtree3D } = await import('@egret/engine/world3d');
const { seaLife } = await import('../src/view/sea-life.mjs');

test('the ocean attaches one front to the scene and clears it when the voyage ends', (t) => {
  const scene = new Scene3D();
  t.after(() => disposeSubtree3D(scene));
  const update = seaLife(scene, { heightAt: () => 0 });
  const v = createVoyage([{ kind: 'brig' }], 7, 'trade');
  update(0, v, false, 0);
  v.t = 0.1;
  v.ships[0].z -= 0.16;
  update(v.t, v, false, 0);
  const fronts = scene.children.filter((m) => m instanceof Wake3D);
  assert.equal(fronts.length, 1);
  assert.ok(fronts[0].visible && fronts[0].count);
  update(v.t, null, true, 0);
  assert.equal(fronts[0].count, 0);
  assert.equal(fronts[0].visible, false);
});

test('released foam keeps the local tide while airborne spray drifts downwind', () => {
  const v = createVoyage([{ kind: 'sloop' }], 7, 'trade');
  const ship = v.ships[0];
  const drops = [], still = [];
  const reference = createWakes({ heightAt: () => 0 }, (x) => still.push(x));
  const draw = createWakes({ heightAt: () => 0 }, (x, y, z, dx, dz, l, w, color, alpha, rise, tilt) => {
    if (color !== 3) drops.push({ x, tilt });
  });
  ship.speed = 4;
  ship.currentX = 0.4;
  v.weather = {};
  v.wind = Math.PI / 2;
  draw(v);
  reference({ ...v, weather: null });
  v.t = 0.125;
  ship.z = -0.5;
  drops.length = 0;
  draw(v);
  reference({ ...v, weather: null });
  const east = drops.filter(p => p.tilt);
  v.wind = -Math.PI / 2;
  drops.length = 0;
  draw(v);
  const west = drops.filter(p => p.tilt);
  assert.ok(east.length && east.every((p, i) => p.x >= west[i].x));
  assert.ok(east.some((p, i) => p.x - west[i].x > 0.1));
  ship.speed = 0;
  ship.currentX = -0.4;
  v.t += 0.5;
  drops.length = 0;
  draw(v);
  still.length = 0;
  reference({ ...v, weather: null });
  assert.ok(Math.abs(drops[0].x - still[0] - 0.2) < 1e-8);
});

function setup(t) {
  const scene = new Scene3D();
  t.after(() => disposeSubtree3D(scene));
  const water = { heightAt: (x, z) => 0.08 * Math.sin(x + z) };
  const voyage = createVoyage([{ kind: 'sloop' }, { kind: 'brig' }], 7, 'trade');
  const draw = createWakes(water, () => {}, scene, createWake3D);
  const ship = voyage.ships[0];
  ship.speed = 4;
  draw(voyage);
  voyage.t = 0.1;
  ship.z = -0.4;
  draw(voyage);
  const mesh = scene.children[0];
  assert.ok(mesh instanceof Wake3D);
  return { scene, water, draw, voyage, ship, mesh };
}

test('native foam follows the surface, freezes on pause, then drifts and fades without a hull', (t) => {
  const { mesh, water, ship, voyage, draw } = setup(t);
  const positions = mesh.geometry.getAttribute('position').data;
  const colors = mesh.geometry.getAttribute('color').data;
  const pointCount = mesh.geometry.vertexCount / mesh.capacity;
  const centerX = () => {
    let sum = 0;
    for (let i = 0; i < pointCount; i++) sum += positions[i * 3];
    return sum / pointCount;
  };
  const opacity = () => Math.max(...colors.slice(0, pointCount * 4).filter((_, i) => i % 4 === 3));
  assert.equal(mesh.count, 1);
  for (let i = 0; i < pointCount * 3; i += 3) {
    const clearance = positions[i + 1] - water.heightAt(positions[i], positions[i + 2]);
    assert.ok(clearance > 0 && clearance < 0.08);
    assert.ok(positions[i + 2] < ship.z, 'contact starts at the bow');
  }
  const paused = positions.slice(), opacityBefore = opacity(), x = centerX();
  draw(voyage);
  assert.deepEqual(positions, paused);
  ship.hp = 0;
  voyage.weather = {};
  ship.currentX = 0.4;
  voyage.t += 0.5;
  draw(voyage);
  assert.equal(mesh.count, 1);
  assert.ok(Math.abs(centerX() - x - 0.2) < 1e-5);
  assert.ok(opacity() > 0 && opacity() < opacityBefore);
  voyage.t += 1.1;
  draw(voyage);
  assert.equal(mesh.count, 0);
  assert.equal(mesh.visible, false);
});

test('one bounded mesh survives fleet transfers without bridging jumps or moorings', (t) => {
  const { scene, mesh, ship, voyage, draw } = setup(t);
  for (let i = 0; i < 70; i++) {
    voyage.t += 0.1;
    ship.z -= ship.speed * 0.1;
    draw(voyage);
  }
  assert.ok(mesh.count > 1 && mesh.count <= 7);
  assert.ok(mesh.geometry.vertexCount <= 273);
  for (const reset of [
    () => { voyage.active = 1; draw(voyage); },
    () => { voyage.ships[1].x += 30; draw(voyage); },
    () => { voyage.t = 0; draw(voyage); },
    () => draw(voyage, true),
    () => draw(null),
  ]) {
    reset();
    assert.equal(mesh.count, 0);
    assert.equal(mesh.visible, false);
    for (let i = 0; i < 2; i++) {
      voyage.t += 0.1;
      voyage.ships[1].z -= 0.16;
      draw(voyage);
    }
    assert.equal(scene.children.length, 1);
    assert.equal(scene.children[0], mesh);
    assert.ok(mesh.visible && mesh.count > 0);
  }
});
