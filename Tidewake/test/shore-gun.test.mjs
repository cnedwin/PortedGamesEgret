import test from 'node:test';
import assert from 'node:assert/strict';
import { createVoyage, stepVoyage } from '../src/sim/naval.mjs';
import { muster } from '../src/sim/strait.mjs';
import { obscured } from '../src/sim/seamanship.mjs';
import { stepShoreGun, SHORE_WARNING, SHORE_RELOAD, MUZZLE_OVERHANG } from '../src/sim/shore-gun.mjs';

const dt = 1 / 60;
function strait(style = 2) {
  const v = createVoyage([{ kind: 'sloop' }]);
  muster(v, 'en', style);
  // The fort remains a hazard after the last escort has gone down.
  for (const s of v.ships) if (s.enemy) s.hp = 0;
  Object.assign(v.ships[0], { x: -12, z: -113, sail: 0, speed: 0 });
  return v;
}

test('the shore battery stays out of normal voyages, other straits and distant waters', () => {
  for (const v of [createVoyage([{ kind: 'sloop' }]), strait(0), strait(1)]) {
    const before = structuredClone(v);
    stepShoreGun(v, dt);
    assert.deepEqual(v, before);
  }
  const v = strait();
  v.ships[0].z = 0;
  for (let i = 0; i < 600; i++) stepShoreGun(v, dt);
  assert.equal(v.strait.gun.warning, 0);
  assert.equal(v.shots.length, 0);
});

test('a stationary target gets the full warning and the normal hull and system damage exactly once', () => {
  const v = strait(), ship = v.ships[0], rock = v.reefs[3];
  const line = v.ships.find(s => s.role === 'line');
  stepVoyage(v);
  const gun = v.strait.gun, start = v.t;
  assert.ok(gun.warning >= 2);
  assert.equal(gun.warning, SHORE_WARNING);
  assert.ok(Math.abs(Math.hypot(gun.x - rock.x, gun.z - rock.z) - rock.r - MUZZLE_OVERHANG) < 1e-8);
  assert.equal(obscured(v, gun.x, gun.z, gun.targetX, gun.targetZ), false);
  const events = [];
  for (let i = 0; i < 300; i++) {
    stepVoyage(v);
    events.push(...v.events);
    if (v.events.some(e => e.type === 'fire')) {
      assert.ok(v.t - start >= SHORE_WARNING - 1e-8);
      assert.equal(gun.warning, 0);
      assert.equal(gun.reload, SHORE_RELOAD);
      assert.equal(v.shots[0].shipIndex, line.index);
      assert.ok(v.shots[0].shore && v.shots[0].enemy && !v.shots[0].manual);
    }
  }
  const fire = events.filter(e => e.type === 'fire'), hits = events.filter(e => e.type === 'hit');
  assert.equal(fire.length, 1);
  assert.ok(fire[0].shore && fire[0].x === gun.x && fire[0].z === gun.z);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].sourceIndex, line.index);
  assert.equal(hits[0].damage, 13);
  assert.ok(ship.systems[hits[0].system] > 0);
  assert.equal(ship.maxHp - ship.hp, 13);
  assert.equal(v.strait.salvos + v.strait.hits + v.strait.rakes, 0);
});

test('the shot lands at the advertised point after the ship sails clear, with no tracking or early reload', () => {
  const v = strait(), ship = v.ships[0];
  stepVoyage(v);
  const { targetX, targetZ, yaw } = v.strait.gun;
  let splash;
  for (let i = 0; i < 260; i++) {
    stepVoyage(v, { sail: 1 });
    assert.equal(v.strait.gun.yaw, yaw);
    splash ??= v.events.find(e => e.type === 'splash');
  }
  assert.ok(Math.abs(ship.z - targetZ) > ship.length / 2);
  assert.equal(ship.hp, ship.maxHp);
  assert.ok(splash && !splash.rock);
  assert.ok(Math.hypot(splash.x - targetX, splash.z - targetZ) < 1e-7);
  assert.ok(v.strait.gun.reload > 0);
});

test('other reefs block acquisition, release and an already travelling shot', () => {
  const v = strait(), wall = { x: -4, z: -113, r: 1.4 };
  v.reefs = [...v.reefs, wall];
  stepShoreGun(v, dt);
  assert.equal(v.strait.gun.warning, 0);
  v.reefs.pop();
  stepShoreGun(v, dt);
  v.reefs.push(wall);
  stepShoreGun(v, SHORE_WARNING);
  assert.equal(v.shots.length, 0);
  v.reefs.pop();
  stepShoreGun(v, SHORE_RELOAD);
  stepShoreGun(v, SHORE_WARNING);
  assert.equal(v.shots.length, 1);
  v.reefs.push(wall);
  let stopped = false;
  for (let i = 0; i < 60; i++) {
    stepVoyage(v);
    if (v.events.some(e => e.type === 'splash' && e.rock)) stopped = true;
  }
  assert.ok(stopped);
  assert.equal(v.ships[0].hp, v.ships[0].maxHp);
});

test('the gun, lane and countdown ring align with the locked point and reuse their meshes', async () => {
  await import(new URL('../vendor/node-register.mjs', import.meta.url));
  const { Object3D, disposeSubtree3D } = await import('@egret/engine/world3d');
  const { createShoreGun } = await import('../src/view/shore-gun.mjs');
  const root = new Object3D(), draw = createShoreGun(root, { heightAt: () => 0.1 });
  try {
    draw(null, 0);
    draw(strait(0), 0);
    assert.equal(root.children.length, 0);
    const v = strait();
    stepShoreGun(v, dt);
    draw(v, 0);
    const group = root.children[0], [gun, lane, ring] = group.children;
    assert.ok(gun.visible && lane.visible && ring.visible);
    assert.ok(Math.abs(lane.position[0] - v.strait.gun.x) < 1e-5);
    assert.ok(Math.abs(lane.scale[2] - Math.abs(lane.position[0] - ring.position[0])) < 1e-5);
    assert.equal(ring.position[2], v.strait.gun.targetZ);
    const size = ring.scale[0];
    stepShoreGun(v, SHORE_WARNING / 2);
    draw(v, 0);
    assert.ok(ring.scale[0] < size);
    stepShoreGun(v, SHORE_WARNING / 2);
    draw(v, 0);
    assert.ok(gun.visible && !lane.visible && !ring.visible);
    draw(null, 0);
    assert.equal(group.visible, false);
    draw(strait(), 0);
    assert.ok(group.visible && !lane.visible && !ring.visible);
    assert.equal(root.children.length, 1);
    assert.equal(group.children.length, 3);
    assert.equal(group.children[0], gun);
    for (const m of group.children) assert.ok(m.geometry.getAttribute('position').data.every(Number.isFinite));
  } finally {
    disposeSubtree3D(root);
  }
});
