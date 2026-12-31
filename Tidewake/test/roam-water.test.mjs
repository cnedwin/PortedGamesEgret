import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createVoyage } from '../src/sim/naval.mjs';
import { createWeather } from '../src/sim/weather.mjs';
await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { Scene3D, disposeSubtree3D } = await import('@egret/engine/world3d');
const { createSea } = await import('../src/view/sea.mjs');

test('wind turns only the short waves, while the swell and the hull stay in phase', () => {
  const scene = new Scene3D();
  const sea = createSea(scene);
  const v = createVoyage([{ kind: 'sloop' }], 7, 'trade');
  const water = scene.children.find((n) => n.heightAt);
  const { material } = water;
  const u = material.shader.uniforms;
  const at = time => sea.update(time, v, false, 1);
  try {
    v.wind = Math.PI - 0.2;
    at(8);
    const swell = u.slice(4, 6);
    const before = [u[9], u[13]];
    const height = sea.heightAt(2, -11);
    v.wind = -Math.PI + 0.2;
    at(8);
    assert.deepEqual([u[9], u[13]], before);
    assert.equal(sea.heightAt(2, -11), height);
    at(8.74);
    assert.ok(Math.abs(u[9]) < 0.001 && u[13] > 0.999);
    at(10);
    assert.ok(Math.abs(u[9] - Math.sin(v.wind)) < 0.001);
    assert.deepEqual(u.slice(4, 6), swell);
    assert.ok(material.reflectionMask && material.refractionDepthTest);
    v.wind = 0;
    at(0);
    assert.ok(u[13] < -0.999);
  } finally {
    disposeSubtree3D(scene);
  }
});

test('open water tracks both axes without shifting waves or retaining the harbour coast', () => {
  const scene = new Scene3D();
  const sea = createSea(scene);
  const v = createVoyage([{ kind: 'sloop' }], 7, 'trade');
  const hull = v.ships[0];
  const update = (harbor = false, port = 1) => sea.update(8, v, harbor, port);
  const coast = () => scene.children.find((n) => n.name.startsWith('Sailing lane'));
  const water = scene.children.find((n) => n.heightAt);
  const positions = water.geometry.getAttribute('position').data;
  const mirror = water.reflection.texture;
  try {
    update(true);
    const shore = coast();
    const dock = scene.children.find((n) => n.material === sea.materials.quay);
    const original = positions.slice();
    v.roam = true;
    Object.assign(v.goal, { x: 170, z: -1260 });
    Object.assign(hull, { x: 603.99, z: -500.01 });
    update();
    assert.equal(coast(), undefined);
    assert.ok(shore.geometry.isDisposed && !shore.material.isDisposed);
    assert.equal(dock.visible, false);
    assert.ok(scene.fog.far < 200);
    const height = sea.heightAt(604, -500);
    const oldCenter = water.position.slice();
    Object.assign(hull, { x: 604.01, z: -499.99 });
    update();
    assert.notEqual(oldCenter[0], water.position[0]);
    assert.notEqual(oldCenter[2], water.position[2]);
    assert.equal(sea.heightAt(604, -500), height);
    assert.equal(water.reflection.texture, mirror);
    assert.ok(positions[0] < -500 && positions[2] < -500 && positions.at(-3) > 500 && positions.at(-1) > 500);
    v.weather = createWeather(7, 'rain');
    v.weather.rain = 0.52;
    const fauna = scene.children.find((n) => n.name.startsWith('Terns')).geometry.getAttribute('position').data;
    const clouds = scene.children.find((n) => n.name === 'Low cloud ceiling');
    for (const [x, z] of [
      [-2950, -1400],
      [2934, 3810],
      [170, -1210],
    ]) {
      Object.assign(hull, { x, z });
      update();
      assert.ok(Math.hypot(water.position[0] - x, water.position[2] - z) <= 6);
      assert.ok(Math.hypot(fauna[0] - x, fauna[2] - z) < 85);
      assert.deepEqual([...clouds.position], [x, 0, z]);
    }
    assert.ok(dock.visible);
    assert.deepEqual([...dock.position], [170, 0, -1274]);
    update(true);
    assert.deepEqual(positions, original);
    assert.deepEqual([...water.position], [0, 0, -90]);
    assert.ok(coast() && dock.visible);
    v.roam = false;
    v.weather = null;
    update(false, 0);
    assert.ok(dock.geometry.isDisposed && !dock.material.isDisposed);
    assert.equal(scene.fog.far, 241);
  } finally {
    disposeSubtree3D(scene);
  }
});

test('roaming flocks stay ahead of the bow at every heading, away from the chase camera', async () => {
  const { seaLife } = await import('../src/view/sea-life.mjs');
  const scene = new Scene3D();
  const animate = seaLife(scene, { heightAt: () => 0 });
  const v = createVoyage([{ kind: 'sloop' }], 7, 'trade');
  v.roam = true;
  const ship = v.ships[0];
  const xyz = scene.children.find((n) => n.name.startsWith('Terns')).geometry.getAttribute('position').data;
  try {
    for (const [x, z] of [
      [0, 0],
      [32, -95],
      [-184, -812],
    ]) {
      Object.assign(ship, { x, z });
      let visible = 0;
      for (let step = 0; step < 64; step++) {
        const yaw = (step * Math.PI) / 32;
        ship.yaw = yaw;
        animate(step / 2, v, false, 1);
        for (let i = 0; i < xyz.length; i += 3) {
          if (xyz[i + 1] < 1) continue; // Fish and turtles stay close to the water.
          const ahead = (xyz[i] - x) * Math.sin(yaw) - (xyz[i + 2] - z) * Math.cos(yaw);
          assert.ok(ahead > 5, 'no gull between the helm and the camera');
          visible++;
        }
      }
      assert.ok(visible > 0, 'distant gulls remain visible');
    }
  } finally {
    disposeSubtree3D(scene);
  }
});
