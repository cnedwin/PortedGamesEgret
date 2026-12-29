import test from 'node:test';
import assert from 'node:assert/strict';
import { createVoyage, stepVoyage } from '../src/sim/naval.mjs';

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { Object3D, disposeSubtree3D } = await import('@egret/engine/world3d');
const { createSalvoFx } = await import('../src/view/salvo-fx.mjs');

function rig(t, kind = 'brig') {
  const root = new Object3D();
  t.after(() => disposeSubtree3D(root));
  const fx = createSalvoFx(root, { heightAt: () => 0.13 });
  const mesh = root.children[0];
  const v = createVoyage([{ kind }], 7, 'trade');
  const xyz = mesh.geometry.getAttribute('position');
  const rgba = mesh.geometry.getAttribute('color');
  const uv = mesh.geometry.getAttribute('uv');
  function draw(age, reduced = false) {
    v.t = age;
    fx.update(v, 1 / 60, false, reduced);
    const patches = [];
    for (let i = 0; mesh.visible && i < xyz.count; i += 4) {
      if (rgba.data[i * 4 + 3] <= 0) continue;
      const center = (j) => (xyz.data[i * 3 + j] + xyz.data[i * 3 + j + 6]) / 2;
      patches.push({ x: center(0), y: center(1), z: center(2), tile: Math.floor(uv.data[i * 2] * 4) });
    }
    if (patches.length) {
      assert.ok(Array.isArray(mesh.material));
      assert.deepEqual(mesh.geometry.groups.map(g => [g.start, g.count]), [[0, patches.length * 6]]);
    }
    return patches;
  }
  return { v, root, fx, draw, xyz, rgba, mesh };
}

test('the active battery follows the actual side, heading and gun spacing of all seven hulls', (t) => {
  for (const kind of ['sloop', 'brig', 'fluyt', 'galleon', 'spanish', 'turtle', 'treasure']) {
    for (const side of [-1, 1]) {
      const { v, fx, draw } = rig(t, kind);
      const s = v.ships[0];
      s.yaw = Math.PI / 2;
      stepVoyage(v, { fire: side });
      const state = structuredClone(v);
      fx.onEvents(v);
      const first = draw(v.t);
      assert.deepEqual(v, state);
      const later = draw(v.t + 0.09);
      const jets = later.filter((p) => p.tile === 1);
      assert.ok(jets.length > first.filter((p) => p.tile === 1).length, kind + ' stagger');
      assert.ok(jets.every((p) => side * p.z > s.beam * 0.4), kind + ' broadside');
      assert.ok(Math.max(...jets.map((p) => p.x)) - Math.min(...jets.map((p) => p.x)) > s.length * 0.15);
    }
  }
});

test('one volley per side, detached smoke, a frozen pause and no carry-over across ports or voyages', (t) => {
  const { v, fx, draw, xyz, mesh } = rig(t);
  v.wind = Math.PI / 2;
  stepVoyage(v, { fire: 1 });
  fx.onEvents(v);
  const start = draw(v.t);
  fx.onEvents(v);
  assert.deepEqual(draw(v.t), start);
  const cloud = draw(0.45);
  assert.ok(cloud.length && cloud.every((p) => p.tile === 0));
  const stamp = xyz.version;
  assert.deepEqual(draw(v.t), cloud);
  assert.equal(xyz.version, stamp);
  v.ships[0].x = -80;
  const drift = draw(0.85);
  assert.ok(drift.length && drift[0].x > cloud[0].x && drift[0].y > cloud[0].y);
  fx.update(v, 0, true, false);
  assert.deepEqual(draw(0.9), []);
  fx.onEvents(v);
  assert.ok(draw(1).length);
  fx.update(createVoyage([{ kind: 'sloop' }]), 0, false, false);
  assert.equal(mesh.visible, false);
  fx.onEvents(v);
  assert.ok(draw(1.1).length);
  assert.deepEqual(draw(0.2), []);
});

test('misses spread on the water and only damaging hits throw chips', (t) => {
  const { v, fx, draw } = rig(t);
  const e = { type: 'hit', shipIndex: 0, x: 4, z: -9, yaw: 0, side: -1, sourceIndex: 1, ammo: 'solid', damage: 0 };
  v.events.push(e);
  fx.onEvents(v);
  assert.deepEqual(draw(0.01), []);
  e.damage = 3;
  fx.onEvents(v);
  const once = draw(0.1);
  assert.ok(once.some((p) => p.tile === 3));
  v.events.push({ ...e, x: 5 });
  fx.onEvents(v);
  assert.deepEqual(draw(0.1), once);
  e.type = 'splash';
  v.events.length = 1;
  fx.onEvents(v);
  const radius = (time) => {
    const foam = draw(time).filter((p) => p.tile === 2);
    assert.ok(foam.length && foam.every((p) => p.y > 0.13 && p.y < 0.3));
    return Math.max(...foam.map((p) => Math.hypot(p.x - e.x, p.z - e.z)));
  };
  assert.ok(radius(0.4) < radius(0.95));
  assert.deepEqual(draw(4), []);
});

test('five real grapeshot contacts on one sail emit only one flutter of canvas', (t) => {
  const { v, fx, draw } = rig(t, 'sloop');
  const target = createVoyage([{ kind: 'sloop' }]).ships[1];
  Object.assign(v.ships[0], { speed: 0, sail: 0 });
  Object.assign(target, { speed: 0, sail: 0, x: 14, z: 0 });
  v.ships.push(target);
  stepVoyage(v, { manualShot: { x: 14, z: 0, ammo: 'grape', shipIndex: 0 } });
  fx.onEvents(v);
  let hits = 0;
  for (let i = 0; i < 120 && v.shots.length; i++) {
    stepVoyage(v);
    hits += v.events.filter((e) => e.type === 'hit').length;
    fx.onEvents(v);
  }
  assert.equal(hits, 5);
  assert.equal(target.hp, target.maxHp);
  const cloth = draw(v.t).filter((p) => p.tile === 3);
  assert.equal(cloth.length, 8);
  assert.ok(cloth.every((p) => p.y > 3.6));
});

test('the last hit finishes over the loss clock while wreckage owns the sinking spray', (t) => {
  const { v, fx, mesh, draw } = rig(t);
  const hit = { type: 'hit', x: 0, z: 0, yaw: 0, shipIndex: 0, damage: 12, ammo: 'solid' };
  v.events.push(hit, { ...hit, type: 'sink' });
  fx.onEvents(v);
  assert.ok(draw(0.01).every((p) => p.tile === 3));
  const loss = { ...v, t: 0.2, wrecks: [] };
  fx.update(loss, 0.1, false, false);
  assert.ok(mesh.visible);
  loss.t = 2;
  fx.update(loss, 0.1, false, false);
  assert.ok(!mesh.visible);
});

test('one fixed stream survives overlapping volleys with finite positions and reduced motion omits extra bursts', (t) => {
  const { v, root, fx, draw, xyz, rgba, mesh } = rig(t, 'spanish');
  const ship = v.ships[0];
  for (let i = 0; i < 6; i++) {
    v.ships[i] = { ...ship, index: i, x: 5 * i };
    for (const side of [-1, 1]) {
      const event = { shipIndex: i, side, x: i, z: -12, yaw: side * Math.PI / 2, ammo: 'heavy' };
      v.events.push({ ...event, type: 'fire' }, { ...event, type: 'hit', damage: 40 }, { ...event, type: 'splash' });
    }
  }
  fx.onEvents(v);
  const full = draw(0.12);
  assert.equal(full.filter((p) => p.tile === 1).length, 6 * 2 * 5 * 2, 'five lit ports on all twelve banks');
  assert.ok(full.length > 100 && full.length < xyz.count / 4);
  assert.ok(xyz.data.every(Number.isFinite));
  assert.ok(rgba.data.every((n, i) => Number.isFinite(n) && (i % 4 !== 3 || (n >= 0 && n <= 1))));
  assert.equal(root.children.length, 1);
  assert.ok(!mesh.castShadow && !mesh.pickable && !mesh.materialAt(0).depthWrite);
  assert.deepEqual(draw(v.t, true), []);
  assert.deepEqual(draw(10), []);
});

test('moving smoke does not upload unchanged atlas coordinates', (t) => {
  const { v, fx, draw, mesh } = rig(t, 'sloop');
  const uv = mesh.geometry.getAttribute('uv');
  stepVoyage(v, { fire: 1 });
  fx.onEvents(v);
  const smoke = draw(0.58);
  const rev = uv.version;
  const later = draw(0.6);
  assert.ok(later.length > 0);
  assert.deepEqual(smoke.map(p => p.tile), later.map(p => p.tile));
  assert.equal(uv.version, rev);
  assert.notEqual(later[0].y, smoke[0].y);
});
