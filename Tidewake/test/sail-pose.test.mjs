import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hulls } from '../src/sim/career.mjs';
import { yardTypes } from '../src/sim/overseas.mjs';
import { createVoyage } from '../src/sim/naval.mjs';

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { Scene3D, createPerspectiveCamera3D, disposeSubtree3D } = await import('@egret/engine/world3d');
const { createShip } = await import('../src/view/ship.mjs');
const { createOcean } = await import('../src/view/ocean.mjs');
const data = (m, name = 'position') => m.geometry.getAttribute(name).data;
const retire = (node) => disposeSubtree3D(node, { keep: node.children.map((m) => m.material) });

test('the first square yard and its canvas share the requested angle while deck ends stay put', () => {
  const { node, update } = createShip('brig');
  const [hull, canvas, , gear] = node.children;
  const hullVersion = hull.geometry.getAttribute('position').version;
  const anchor = data(gear).slice(21 * 3, 22 * 3);
  const jib = data(canvas).slice(0, 209 * 3); // 19 × 11 vertices ahead of the first square course.
  try {
    for (const angle of [0, Math.PI / 3, -Math.PI / 3, 0.4]) {
      update(0, { sailAngle: angle });
      const p = data(gear), c = data(canvas);
      // The two ends of the first seven-sided spar are interleaved.
      let dx = 0, dz = 0;
      for (let j = 0; j < 14 * 3; j += 6) {
        dx += p[j + 3] - p[j];
        dz += p[j + 5] - p[j + 2];
      }
      assert.ok(Math.abs(Math.atan2(dz, dx) - angle) < 1e-5);
      const i = 209 * 3, j = i + 18 * 3;
      assert.ok(Math.abs(Math.atan2(c[j + 2] - c[i + 2], c[j] - c[i]) - angle) < 0.01);
      assert.deepEqual(p.slice(21 * 3, 22 * 3), anchor);
      assert.deepEqual(c.slice(0, 209 * 3), jib);
      assert.equal(hull.geometry.getAttribute('position').version, hullVersion);
      const version = gear.geometry.getAttribute('position').version;
      const spread = c.slice(i);
      update(1, { sailAngle: angle, sail: 0.4, sailHp: 0.3 });
      assert.equal(gear.geometry.getAttribute('position').version, version);
      assert.notDeepEqual(data(canvas).slice(i), spread);
    }
  } finally {
    retire(node);
  }
});

test('steering and bracing remain independent on the shared gear mesh', () => {
  const { node, update } = createShip('sloop');
  const [, canvas, , gear] = node.children;
  try {
    update(0, { sailAngle: 0, rudder: 0 });
    const start = data(gear).slice(), cloth = data(canvas).slice();
    update(0, { sailAngle: 0, rudder: 1 });
    const turned = data(gear).slice();
    assert.notDeepEqual(turned, start);
    assert.deepEqual(data(canvas), cloth);
    update(0, { sailAngle: 1, rudder: 1 });
    const braced = data(gear).slice();
    assert.notDeepEqual(braced, turned);
    update(0, { sailAngle: 1, rudder: 0 });
    const released = data(gear);
    for (let k = 0; k < start.length; k++) {
      if (start[k] === turned[k]) assert.equal(released[k], braced[k]);
      else {
        assert.equal(braced[k], turned[k]);
        assert.equal(released[k], start[k]);
      }
    }
  } finally {
    retire(node);
  }
});

test('all hulls and refits turn their own yards without changing the fabric, draw count, or resting pose', () => {
  for (const [kind, id] of [...hulls.map((h) => [h, -1]), ...yardTypes.map((i, id) => [hulls[i], id])]) {
    const { node, update } = createShip(kind, false, id);
    const [hull, cloth, , gear] = node.children;
    const count = node.children.length;
    const home = [hull, cloth, gear].map((m) => data(m).slice());
    const uv = data(cloth, 'uv').slice(), normals = data(cloth, 'normal').slice();
    const fabric = cloth.material;
    try {
      update(0, { sailAngle: 0.68 });
      assert.notDeepEqual(data(cloth), home[1], kind);
      assert.notDeepEqual(data(gear), home[2], kind);
      assert.notDeepEqual(data(cloth, 'normal'), normals);
      assert.deepEqual(data(cloth, 'uv'), uv);
      assert.equal(cloth.material, fabric);
      assert.equal(node.children.length, count);
      for (const m of [cloth, gear]) assert.ok(data(m).every(Number.isFinite));
      update(0);
      for (const [i, mesh] of [hull, cloth, gear].entries()) assert.deepEqual(data(mesh), home[i]);
      assert.deepEqual(data(cloth, 'normal'), normals);
    } finally {
      retire(node);
    }
  }
});

test('a pooled vessel follows the simulation at sea and returns to its original trim in port', () => {
  const scene = new Scene3D(), camera = createPerspectiveCamera3D(), ocean = createOcean(scene);
  const v = createVoyage([{ kind: 'sloop' }], 7, 'trade');
  v.ships[0].sail = 1;
  v.ships[0].speed = 0;
  const show = (inPort) => ocean.update(0, 0, v, inPort, 0, camera);
  show(true);
  const fleet = scene.children.find((m) => m.name === 'Tidewake | ships and signals');
  const ship = fleet.children.find((m) => m.name === 'Tidewake | sloop');
  const cloth = ship.children[1];
  const home = data(cloth).slice();
  try {
    Object.assign(v.ships[0], { sailAngle: -0.34, trimManual: true });
    show(false);
    assert.notDeepEqual(data(cloth), home);
    show(true);
    assert.deepEqual(data(cloth), home);
  } finally {
    disposeSubtree3D(scene, { keep: ship.children.map((m) => m.material) });
  }
});

test('portrait combat keeps both waterlines between the heading banner and the trim scale', () => {
  const scene = new Scene3D(), ocean = createOcean(scene);
  const camera = createPerspectiveCamera3D(), v = createVoyage([{ kind: 'sloop' }]);
  const [own, enemy] = v.ships;
  const project = (s, station, y = 0) => {
    const x = s.x - station * Math.sin(s.yaw);
    const z = s.z + station * Math.cos(s.yaw);
    return (1 - camera.worldToScreenPoint(new Float32Array(3), [x, y, z])[1]) / 2;
  };
  try {
    for (const [width, height] of [[411, 757], [393, 852]]) {
      const gunneryFrame = { top: 172 / height, bottom: 1 - 227 / height };
      camera.aspect = width / height;
      for (const [x, z] of [[22, -17], [22, -9], [20, 1], [6, -3]]) {
        Object.assign(enemy, { x, z });
        ocean.update(0, 1 / 60, v, false, 2, camera, null, { reduced: true, gunneryFrame });
        for (const end of [-1, 1]) {
          assert.ok(project(own, end * own.length / 2) < gunneryFrame.bottom, 'keel clears dial');
          assert.ok(project(enemy, end * enemy.length / 2) > gunneryFrame.top, 'foe clears banner');
        }
      }
    }
    camera.aspect = 16 / 9;
    ocean.update(0, 1 / 60, v, false, 2, camera, null, { reduced: true });
    const y = project(own, 0);
    ocean.update(0, 1 / 60, v, false, 2, camera, null,
      { reduced: true, gunneryFrame: { top: 0.2, bottom: 0.5 } });
    assert.equal(project(own, 0), y);
  } finally {
    disposeSubtree3D(scene);
  }
});
