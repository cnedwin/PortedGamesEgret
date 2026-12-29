import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { hulls } from '../src/sim/career.mjs';
import { count, yardTypes } from '../src/sim/overseas.mjs';
import { createVoyage } from '../src/sim/naval.mjs';
import { harbours, foreignWaters } from '../src/view/world-harbours.mjs';

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { Scene3D, createStandardMaterial3D, createPerspectiveCamera3D, disposeSubtree3D } = await import(
  '@egret/engine/world3d'
);
const { buildHarbourIcon, buildCoasts, buildQuay } = await import('../src/view/sea-coasts.mjs');
const { createShip } = await import('../src/view/ship.mjs');
const { createOcean } = await import('../src/view/ocean.mjs');

function check(mesh) {
  const g = mesh.geometry;
  assert.equal(g.isDisposed, false);
  for (const [key, attribute] of g.attributes) {
    assert.equal(attribute.count, g.vertexCount);
    assert.ok(attribute.data.every(Number.isFinite), mesh.name + ' ' + key);
  }
  assert.equal(g.index.data.length % 3, 0);
  assert.ok(g.index.data.every((i) => i < g.vertexCount));
}
const digest = (mesh, key) => createHash('sha256').update(mesh.geometry.getAttribute(key).data).digest('hex');

test('overseas ports have individual silhouettes, water profiles and bounded shore geometry', () => {
  const materials = [createStandardMaterial3D({}), createStandardMaterial3D({})];
  const names = new Set(),
    forms = new Set(),
    waters = new Set();
  for (let port = 4; port < count; port++) {
    const q = buildQuay(port, ...materials),
      c = buildCoasts(port, ...materials),
      icon = buildHarbourIcon(port, materials[0]);
    names.add(q.name);
    forms.add(digest(icon, 'position'));
    waters.add(foreignWaters[port - 4].join('/'));
    assert.equal(q.name, harbours[port - 4][0]);
    assert.equal(icon.name, q.name);
    assert.equal(icon.children.length, 0);
    assert.ok(icon.geometry.vertexCount < 4000);
    assert.equal(icon.geometry.getAttribute('uv').count, icon.geometry.vertexCount);
    assert.equal(q.children.length, 1);
    assert.equal(c.children.length, 1);
    assert.ok(q.geometry.vertexCount < 65536);
    assert.ok(c.geometry.vertexCount < 137018);
    for (const n of [q, c, icon]) {
      for (const m of [n, ...n.children]) check(m);
      const released = disposeSubtree3D(n, { keep: materials });
      assert.equal(released.geometries.length, n === icon ? 1 : 2);
      assert.equal(released.materials.length, 0);
    }
  }
  for (const set of [names, forms, waters]) assert.equal(set.size, count - 4);
  for (const material of materials) material.dispose();
});

test('twelve refits and raiders keep their four original submissions, unique cuts and shared cloth', () => {
  for (const enemy of [false, true]) {
    const hullsSeen = new Set(),
      canvasSeen = new Set(),
      cloth = new Set();
    for (const [id, index] of yardTypes.entries()) {
      const ship = createShip(hulls[index], enemy, id);
      const [hull, sail] = ship.node.children;
      assert.equal(ship.node.children.length, 4);
      hullsSeen.add(digest(hull, 'position'));
      canvasSeen.add(digest(sail, 'color'));
      cloth.add(sail.material);
      assert.ok(sail.geometry.vertexCount < 2800);
      for (const m of ship.node.children) check(m);
      const spread = digest(sail, 'position');
      ship.update(3, { sail: 0, sailHp: 0.55, windAngle: 1.6, speed: 5, mods: ['canvas'], sailId: 2 });
      assert.notEqual(digest(sail, 'position'), spread);
      check(sail);
      ship.update(0);
      assert.equal(digest(sail, 'position'), spread);
      const released = disposeSubtree3D(ship.node, { keep: ship.node.children.map((m) => m.material) });
      assert.equal(released.geometries.length, 4);
      assert.equal(released.materials.length, 0);
      assert.equal(released.textures.length, 0);
    }
    assert.equal(hullsSeen.size, 12);
    assert.equal(canvasSeen.size, 12);
    assert.equal(cloth.size, 1);
  }
});

test('changing a brig refit retires geometry, preserves cached materials and never grows the fleet pool', () => {
  const scene = new Scene3D(),
    ocean = createOcean(scene),
    camera = createPerspectiveCamera3D({ fov: 42, near: 0.22, far: 360 });
  const voyage = createVoyage([{ kind: 'brig' }], 7, 'trade');
  const group = scene.children.find((n) => n.name === 'Tidewake | ships and signals');
  const render = (port) => ocean.update(0, 1 / 60, voyage, true, port, camera);
  let prev, lastQuay, size;
  for (const id of [-1, 0, 1, 2, 5, 8, 9, 0, -1]) {
    const port = id < 0 ? 0 : id * 2 + 4;
    voyage.ships[0].livery = id;
    render(port);
    const matches = group.children.filter((n) => n.name === 'Tidewake | brig');
    assert.equal(matches.length, 1);
    const node = matches[0];
    size ??= scene.children.length;
    assert.equal(scene.children.length, size);
    if (prev) {
      assert.ok(prev.children.every((m) => m.geometry.isDisposed && !m.material.isDisposed && !m.material.map?.isDisposed));
      assert.ok(lastQuay.geometry.isDisposed);
      assert.equal(lastQuay.material.isDisposed, false);
    }
    lastQuay = scene.children.find((n) => n.name === (id < 0 ? 'Quanzhou • twin towers' : harbours[port - 4][0]));
    assert.ok(lastQuay);
    render(port);
    assert.ok(group.children.includes(node));
    assert.ok(scene.children.includes(lastQuay));
    prev = node;
  }
  disposeSubtree3D(scene, { keep: prev.children.map((m) => m.material) });
});

test('docked cameras frame every starter mast and clear the menu in both orientations', async () => {
  const { berths, berthShift } = await import('../src/view/berths.mjs');
  assert.equal(berths.length, count);
  const scene = new Scene3D(),
    ocean = createOcean(scene),
    camera = createPerspectiveCamera3D();
  const v = createVoyage([{ kind: 'sloop' }], 7, 'trade');
  const options = { preview: true, reduced: true };
  const project = (x, y, z) => camera.worldToScreenPoint(new Float32Array(3), [x, y, z]);
  for (let i = 0; i < count; i++) {
    const { right, back, quay } = berths[i];
    for (const aspect of [16 / 9, 390 / 844]) {
      camera.aspect = aspect;
      ocean.update(0, 1 / 60, v, true, i, camera, null, options);
      const wide = aspect > 1;
      for (const height of [0, 7.3]) {
        const [x, y, z] = project(0, height, 0);
        assert.ok(Math.abs(z) < 1 && Math.abs(y) < 0.93 && Math.abs(x) < 0.9, 'ship visible ' + i);
        assert.ok(wide ? x > 0 : y > -0.14, 'mast clears menu ' + i);
      }
      const shift = berthShift(aspect);
      const [x, y, z] = project(
        8 * Math.cos(quay) - 21 * Math.sin(quay) + shift * right,
        7,
        -8 * Math.sin(quay) - 21 * Math.cos(quay) - shift * back,
      );
      assert.ok(
        Math.abs(z) < 1 && x > 0 && x < 0.94 && Math.abs(y) < 0.87,
        'quay visible ' + i + ' ' + aspect + ' ' + [x, y, z],
      );
      ocean.update(0, 1 / 60, v, true, i, camera, null, { lookout: 0, reduced: true });
      const [u, , d] = project(
        8 * Math.cos(quay) - 21 * Math.sin(quay) + shift * right,
        7,
        -8 * Math.sin(quay) - 21 * Math.cos(quay) - shift * back,
      );
      assert.ok(Math.abs(d) < 1 && Math.abs(u) < 0.1, 'lookout centred ' + i);
      for (const lookout of [-1, 0, 1]) {
        ocean.update(0, 1 / 60, v, true, i, camera, null, { lookout, panorama: true, reduced: true });
        const side = 4 + 12 * lookout;
        const [a, b, depth] = project(
          side * Math.cos(quay) - 49 * Math.sin(quay) + shift * right,
          10,
          -side * Math.sin(quay) - 49 * Math.cos(quay) - shift * back,
        );
        assert.ok(Math.abs(a) < 0.88 && Math.abs(b) < 0.84 && Math.abs(depth) < 1, 'inland district visible ' + i);
      }
    }
  }
  disposeSubtree3D(scene);
});
