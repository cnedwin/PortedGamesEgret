import assert from 'node:assert/strict';
import { test } from 'node:test';

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { Object3D, disposeSubtree3D } = await import('@egret/engine/world3d');
const { createQuayLife } = await import('../src/view/quay-life.mjs');

test('each port owns a single reusable crowd mesh that sleeps at sea', () => {
  const update = createQuayLife();
  for (let port = 0; port < 28; port++) {
    const quay = new Object3D();
    try {
      update(quay, port, 0, false);
      assert.equal(quay.children.length, 0);
      update(quay, port, 0, true);
      assert.equal(quay.children.length, 1, 'port ' + port);
      const [mesh] = quay.children;
      const g = mesh.geometry;
      const position = g.getAttribute('position');
      const normal = g.getAttribute('normal');
      const vertices = position.data;
      const reference = vertices.slice();
      assert.ok(mesh.castShadow && mesh.receiveShadow && !mesh.pickable);
      assert.ok(g.vertexCount < 1800 && position.dynamic && normal.dynamic);
      update(quay, port, 0.01, true);
      assert.deepEqual(vertices, reference);
      update(quay, port, 1, true);
      assert.notDeepEqual(vertices, reference);
      const previous = position.version;
      update(quay, port, 11, false);
      assert.equal(mesh.visible, false);
      assert.equal(position.version, previous);
      for (const t of [1.9, 3.7, 10.5, 21]) {
        update(quay, port, t, true);
        assert.equal(mesh.visible, true);
        assert.ok(vertices.every(Number.isFinite));
        assert.ok(normal.data.every(Number.isFinite));
      }
      // Reduced motion always returns to the exact original pose.
      update(quay, port, 0, true);
      assert.equal(quay.children.length, 1);
      assert.equal(quay.children[0].geometry.getAttribute('position').data, vertices);
      assert.deepEqual(vertices, reference);
    } finally {
      disposeSubtree3D(quay);
    }
  }
});

test('Quanzhou porter advances while the planted shoe stays on the paving', (t) => {
  const quay = new Object3D();
  t.after(() => disposeSubtree3D(quay));
  const update = createQuayLife();
  function sample(time) {
    update(quay, 0, time, true);
    const xyz = quay.children[0].geometry.getAttribute('position').data;
    const sole = [];
    let chest = 0,
      count = 0;
    // Isolate the central, shore-parallel portage lane, away from the jetty.
    for (let i = 0; i < xyz.length; i += 3) {
      const x = xyz[i],
        y = xyz[i + 1],
        z = xyz[i + 2];
      if (x < -1 || x > 3 || z > -17 || z < -18.2) continue;
      if (y < 1.51) sole.push(x, y, z);
      if (y > 2.2) {
        chest += x;
        count++;
      }
    }
    assert.ok(sole.length >= 6);
    return { sole, centre: chest / count };
  }
  const first = sample(0.15),
    next = sample(0.32);
  assert.deepEqual(next.sole, first.sole);
  assert.ok(next.centre - first.centre > 0.08);
});
