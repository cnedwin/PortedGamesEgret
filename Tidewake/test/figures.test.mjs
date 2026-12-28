import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDuel, stepDuel } from '../src/sim/duel.mjs';

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { Scene3D, createPerspectiveCamera3D } = await import('@egret/engine/world3d');
const { createDuelView } = await import('../src/view/duel.mjs');

function figures() {
  const scene = new Scene3D(),
    camera = createPerspectiveCamera3D();
  const view = createDuelView(scene);
  const rigs = ['Captain', 'Corsair'].map((name) => {
    const root = view.node.children.find((node) => node.name === name);
    assert.ok(root, 'Missing ' + name);
    return root;
  });
  return { scene, camera, view, rigs };
}

function finite(data, label) {
  const bad = data.findIndex((value) => !Number.isFinite(value));
  if (bad >= 0) assert.fail(label + ' has a non-finite value at ' + bad);
}

test('both boarding figures have finite mesh attributes including the hair tips and atlas coordinates', () => {
  const { rigs } = figures();
  for (const root of rigs) {
    let head = false,
      body = false;
    root.traverse((node) => {
      const g = node.geometry;
      if (!g) return;
      const label = root.name + ' ' + (node.name || node.id);
      const count = g.getAttribute('position').count;
      assert.ok(count > 0 && g.getAttribute('uv'), label);
      for (const [key, attribute] of g.attributes) {
        assert.equal(attribute.count, count, label + ' ' + key);
        finite(attribute.data, label + ' ' + key);
      }
      if (g.index) {
        assert.equal(g.index.data.length % 3, 0, label + ' partial triangle');
        assert.ok(
          g.index.data.every((index) => index < count),
          label,
        );
      }
      if (node.name === 'Head') head = true;
      else body = true;
    });
    assert.ok(head && body, root.name + ' needs a visible head and body');
  }
});

test('both figures have finite joint transforms through parries, sidesteps and both endings', () => {
  const { scene, camera, view, rigs } = figures();
  const events = new Set();
  for (const mode of ['idle', 'dodge', 'counter']) {
    const d = createDuel();
    camera.aspect = mode === 'dodge' ? 390 / 844 : 16 / 9;
    for (let i = 0; i < 720 && d.status === 'fighting'; i++) {
      const input =
        mode === 'idle'
          ? {}
          : mode === 'dodge'
            ? { x: Math.sin(i * 0.038), z: Math.cos(i * 0.034), dodge: i % 84 === 2 }
            : { attack: true, guard: d.enemy.windup > 0 && d.enemy.windup < 0.2 };
      stepDuel(d, input);
      for (const event of d.events) events.add(event.type);
      view.update(d, camera);
      scene.updateWorldMatrices();
      for (const rig of rigs)
        rig.traverse((node) => {
          finite(node.matrixWorld, rig.name + ' ' + (node.name || node.id) + ' frame ' + i);
        });
    }
    events.add(d.status);
  }
  for (const event of ['swing', 'hit', 'parry', 'dodge', 'lost', 'won']) assert.ok(events.has(event), event);
});

test('close-up keeps the combat silhouette, and blinking can only move the lids', async () => {
  const { loft } = await import('../src/view/ship.mjs');
  const { setPortrait, sculpt } = await import('../src/view/sculpt.mjs');
  const { tailor } = await import('../src/view/tailor.mjs');
  setPortrait(new Uint8Array(1774 * 887 * 4), 1774, 887);
  for (const foe of [true, false]) {
    const build = (close) => {
      const b = loft(false, true);
      sculpt(b, foe, close);
      return tailor(b);
    };
    const near = build(true),
      far = build(false);
    const pos = near.geometry.getAttribute('position').data;
    const original = pos.slice();
    assert.ok(near.geometry.vertexCount > far.geometry.vertexCount);
    for (let j = 0; j < 6; j++) assert.ok(Math.abs(near.geometry.boundingBox[j] - far.geometry.boundingBox[j]) < 0.006);
    for (const a of [near, far]) {
      for (const [name, attr] of a.geometry.attributes) finite(attr.data, name);
      assert.equal(a.geometry.index.data.length % 3, 0);
    }
    for (const f of [0.38, 0.92, 1, 0.15, 0]) {
      near.blink(f);
      finite(pos, 'blink');
      let count = 0;
      for (let i = 0; i < pos.length; i += 3) {
        if (pos[i] === original[i] && pos[i + 1] === original[i + 1] && pos[i + 2] === original[i + 2]) continue;
        count++;
        assert.ok(
          Math.abs(original[i]) <= 0.048 &&
            Math.abs(original[i]) >= 0.015 &&
            Math.abs(original[i + 1]) < 0.012 &&
            original[i + 2] > 0.057,
          'only the eyelids should move',
        );
      }
      if (f) assert.ok(count > 0);
      else assert.deepEqual(pos, original);
    }
  }
});

test('all eight captains keep one mapped face; changing sitter releases only owned geometry', async () => {
  const { createStudy } = await import('../src/view/duel.mjs');
  const { setPortrait, setCompanions } = await import('../src/view/sculpt.mjs');
  const size = 1774 * 887 * 4;
  setPortrait(new Uint8Array(size), 1774, 887);
  setCompanions(new Uint8Array(size), 1774, 887);
  const deck = new Scene3D(),
    camera = deck.addChild(createPerspectiveCamera3D());
  const tiles = new Set();
  const checkHead = (root, id) => {
    const heads = [];
    root.traverse((m) => {
      if (m.name === 'Head') heads.push(m);
    });
    assert.equal(heads.length, 1);
    const h = heads[0],
      uv = h.geometry.getAttribute('uv').data;
    for (const [k, a] of h.geometry.attributes) finite(a.data, 'captain ' + id + ' ' + k);
    assert.ok(h.geometry.index.data.every((i) => i < h.geometry.vertexCount));
    assert.equal(h.geometry.index.data.length % 3, 0);
    assert.ok(h.material.map);
    if (id) {
      // The reserved white corner belongs to hair and headwear. All
      // painted features must lie inside the sitter's own atlas cell.
      for (let i = 0; i < uv.length; i += 2) {
        const u = uv[i],
          v = uv[i + 1];
        if (u < 0.06 && v < 0.08) continue;
        const cell = Math.floor(4 * u) + 4 * Math.floor(2 * v);
        assert.equal(cell, id, 'unexpected atlas bleed');
        tiles.add(cell);
      }
    }
    return h;
  };
  for (let id = 0; id < 8; id++) {
    const study = new Scene3D();
    const pose = createStudy(study, createDuel().player, id);
    for (const ratio of [390 / 844, 1440 / 810]) {
      camera.aspect = ratio;
      pose(camera, 1.15);
      study.updateWorldMatrices();
      study.traverse((m) => finite(m.matrixWorld, 'pose ' + id));
    }
    const close = checkHead(study, id);
    for (const amount of [0.95, 1, 0]) close.blink(amount);
    const duel = createDuelView(deck, id);
    const ship = duel.node.children.find((n) => n.name === 'Captain');
    const distant = checkHead(ship, id);
    assert.equal(distant.material, close.material);
    assert.ok(distant.geometry.vertexCount < close.geometry.vertexCount);
    const out = pose.dispose();
    assert.ok(out.geometries.includes(close.geometry));
    assert.equal(out.materials.length, 0);
    assert.equal(out.textures.length, 0);
    const d = createDuel();
    for (let j = 0; j < 18; j++) {
      stepDuel(d, { attack: true });
      duel.update(d, camera);
      deck.updateWorldMatrices();
      ship.traverse((m) => finite(m.matrixWorld, 'action ' + id));
    }
    const released = duel.dispose();
    assert.ok(released.geometries.includes(distant.geometry));
    assert.ok(!released.materials.includes(close.material));
    assert.ok(!released.textures.includes(close.material.map));
    assert.equal(deck.children.length, 1);
    assert.equal(deck.children[0], camera);
  }
  assert.equal(tiles.size, 7);
});
