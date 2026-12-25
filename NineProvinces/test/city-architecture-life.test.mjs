import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { FOOTPRINTS, landAt } from '../src/sim/land.mjs';
import { HEX_H } from '../src/sim/hexgrid.mjs';
const { Scene3D } = await import('@egret/engine/world3d');
const { createPlaces } = await import('../src/view3d/cities.mjs');

const cities = Object.values(FOOTPRINTS).filter((f) => f.kind === 'city');
const town = FOOTPRINTS.luoyang;
const street = (f, frame = 3, light = 0) => ({ kind: 'tour', id: f.id, frame, light, motion: true });
const parts = (scene) => scene.children.filter((m) => m.userData?.landscape === 'gate-market');
const part = (scene, name) => parts(scene).find((m) => m.userData.part === name);
const view = (quality) => {
  const scene = new Scene3D();
  const places = createPlaces(scene, { quality, colourOf: () => 0x286871 });
  const focus = (f) => places.update(f.x, f.z, 0, 180, false, f.id);
  return { scene, places, focus };
};

test('wall standards keep the cloth on each instance, with the painted low preset still available', () => {
  for (const quality of ['low', 'high']) {
    const { scene, places, focus } = view(quality);
    const flags = scene.children.find(c => c.isInstanced);
    try {
      focus(town);
      assert.ok(flags.visible && flags.count > 0);
      assert.equal(flags.material.vertexColors, true);
      assert.equal(!!flags.material.shader?.objectSpace, quality === 'high');
      assert.equal(flags.pickable, false);
    } finally {
      places.dispose();
    }
    assert.ok(flags.geometry.isDisposed && flags.material.isDisposed);
  }
});

test('only the admitted, visited city has a market and the shared pigment tile outlives each visit', () => {
  const { scene, places, focus } = view('low');
  const s = { day: 30 };
  try {
    places.visit(street(town), s, 0.1, false);
    assert.equal(parts(scene).length, 0);
    focus(town);
    const mats = places.meshes.get(town.id).map((m) => m.material);
    const tile = mats[0].occlusionMap;
    assert(mats.every((m) => m.occlusionMap === tile));
    for (const frame of [0, 1, 3]) {
      places.visit(street(town, frame, 2), s, 0.1, false);
      const shown = parts(scene);
      assert.equal(shown.length, 8);
      assert(shown.every((m) => m.userData.city === town.id && !m.pickable));
      const smoke = part(scene, 'air').material.map;
      assert(mats[2].shader.uniforms[0] > 0.5);
      places.visit(street(town, 2), s, 0.1, false);
      assert.equal(parts(scene).length, 0);
      assert.equal(places.stats.market, null);
      assert.equal(mats[2].shader.uniforms[0], 0);
      assert(shown.every((m) => m.geometry.isDisposed));
      assert(shown.every((m) => m.userData.part === 'paving' || m.material.isDisposed));
      assert(smoke.isDisposed && !tile.isDisposed);
    }
    places.visit({ ...street(town), kind: 'title' }, s, 0.1, false);
    assert.equal(parts(scene).length, 0);
    places.visit(street(town), s, 0.1, true);
    places.dispose();
    assert.equal(scene.children.length, 0);
    assert(tile.isDisposed);
  } finally {
    places.dispose();
  }
});

test('south gate activity stays bounded across both budgets and all 76 footprints', () => {
  for (const quality of ['low', 'high']) {
    const { scene, places, focus } = view(quality);
    try {
      for (const f of cities) {
        focus(f);
        places.visit(street(f), { day: 30 + f.kr }, 0.05, false);
        const m = places.stats.market;
        assert.equal(m.city, f.id);
        assert(m.triangles < (quality === 'low' ? 6000 : 9400), f.id + ' / ' + m.triangles);
        assert.equal(m.batches, 8);
        assert.equal(m.stalls, quality === 'low' || f.a === 2 ? 2 : 4);
        assert(m.fires >= 0 && m.fires <= 4);
        assert.equal(parts(scene).length, 8);
        const paving = part(scene, 'paving');
        const [x0, y0, z0, x1, , z1] = paving.geometry.boundingBox;
        assert(z0 > f.z + f.b * HEX_H + 1.6 && z1 < f.z + f.b * HEX_H + 3.4);
        for (const x of [x0, f.x, x1])
          for (const z of [z0, z1]) {
            const g = landAt(x, z, {});
            assert(!g.water && y0 < g.height, f.id);
          }
        for (const mesh of parts(scene)) {
          assert(mesh.geometry.boundingSphere.every(Number.isFinite));
          if (mesh.isInstanced) {
            assert(mesh.instanceMatrices.every(Number.isFinite));
            assert(mesh.count <= mesh.instanceMatrices.length / 16);
          }
        }
      }
    } finally {
      places.dispose();
    }
    assert.equal(scene.children.length, 0);
  }
});

test('walking, wheel rotation, smoke and light follow only the visit clock and respect reduced motion', () => {
  const { scene, places, focus } = view('high');
  const s = { day: 46, nodes: { luoyang: { owner: 'han' } }, armies: {} };
  const snapshot = structuredClone(s);
  try {
    focus(town);
    const run = (reduced = false) => places.visit(street(town), s, 0.08, reduced);
    run();
    const moving = ['villagers', 'feet', 'wheels', 'handcart', 'air'].map((k) => part(scene, k));
    const matrices = () => moving.map((m) => Array.from(m.instanceMatrices));
    const before = matrices();
    for (let i = 0; i < 10; i++) run(true);
    assert.deepEqual(matrices(), before);
    run();
    for (const [i, m] of matrices().entries()) assert.notDeepEqual(m, before[i]);
    const wheels = part(scene, 'wheels');
    const cart = part(scene, 'handcart');
    for (let i = 0; i < 410; i++) {
      run();
      for (let k = 0; k < 3; k++)
        assert(Math.abs(cart.instanceMatrices[k] - wheels.instanceMatrices[k]) < 0.0001, 'axle remains attached during turns');
    }
    assert.deepEqual(s, snapshot);
  } finally {
    places.dispose();
  }
});

test('an active caravan owns its bay, while a siege shuts the gates and empties the street', () => {
  const { scene, places, focus } = view('low');
  const s = {
    day: 1,
    player: 'han',
    factions: { han: { alive: true } },
    nodes: { luoyang: { owner: 'han' } },
    fair: { owner: 'han', records: [{ place: 'luoyang' }] }
  };
  try {
    focus(town);
    const visit = () => places.visit(street(town), s, 0.1, false);
    visit();
    assert(places.stats.market.fair);
    assert.equal(places.stats.market.walkers, 0);
    assert(!part(scene, 'handcart'));
    places.visit(null, s, 0, true);
    s.fair.records[0].outcome = 'paid';
    s.armies = { attacker: { besieging: town.id, troops: 100 } };
    visit();
    assert(places.stats.market.siege);
    assert.equal(places.stats.market.fires, 0);
    assert.equal(places.stats.market.stalls, 0);
    assert(!part(scene, 'villagers'));
    places.visit(null, s, 0, true);
    s.armies.attacker.troops = 0;
    visit();
    assert(places.stats.market.walkers > 0);
  } finally {
    places.dispose();
  }
});
