import test from 'node:test';
import assert from 'node:assert/strict';
import { createVoyage, stepVoyage } from '../src/sim/naval.mjs';
import { sailPower } from '../src/sim/damage.mjs';
import {
  batteryFactor, dominantSystem, helmFactor, patchSystems, recordSystemHit, stepSystems, systemDamage, trimResponse,
} from '../src/sim/ship-systems.mjs';

const voyage = (mods = []) => createVoyage([{ kind: 'sloop', mods }], 17);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, a + ' vs ' + b);

// Place the impact in waterline coordinates, independently of the firing side.
function hit(v, ammo, across, aft, damage = 18, sail = 0, y = 1.3) {
  const s = v.ships[0], sin = Math.sin(s.yaw), cos = Math.cos(s.yaw);
  const x = s.x + (across * s.beam * cos - aft * s.length * sin) / 2;
  const z = s.z + (across * s.beam * sin + aft * s.length * cos) / 2;
  return recordSystemHit(v, s, { x, y, z, ammo, side: 1, yaw: s.yaw + Math.PI / 2 }, damage, sail);
}

test('unhit hulls and shots that do no damage leave no system state', () => {
  const v = voyage(), [s, other] = v.ships;
  const before = structuredClone(s);
  assert.equal(hit(v, 'chain', 1, 0, 0, 0.52), null);
  assert.equal(hit(v, 'heavy', 1, 0, 0), null);
  stepSystems(v, s, 1 / 60);
  patchSystems(s);
  assert.deepEqual(s, before);
  assert.equal(systemDamage(s), systemDamage(other));
  assert.equal(dominantSystem(s), null);
  assert.equal(helmFactor(s), 1);
  assert.equal(trimResponse(s), 1);
  assert.equal(batteryFactor(s, -1), 1);
  assert.equal(batteryFactor(s, 1), 1);
});

test('impact location on a turning ship selects the rudder, bow or just the struck battery', () => {
  for (const yaw of [0, Math.PI / 2, -2.8, 5.36]) {
    const v = voyage(), s = v.ships[0];
    Object.assign(s, { x: -20, z: 70, yaw });
    assert.equal(hit(v, 'solid', 0, 0.93), 'rudder');
    assert.ok(helmFactor(s) < 1);
    patchSystems(s);
    assert.equal(hit(v, 'solid', 0, -0.93), 'leak');
    assert.ok(helmFactor(s) < 1 && systemDamage(s).rudder === 0);
    for (const side of [-1, 1]) {
      patchSystems(s);
      const key = side < 0 ? 'left' : 'right';
      assert.equal(hit(v, 'solid', side, 0.14), key);
      assert.equal(dominantSystem(s), key);
      assert.ok(batteryFactor(s, side) < 1);
      assert.equal(batteryFactor(s, -side), 1);
      assert.equal(helmFactor(s), 1);
      assert.equal(dominantSystem(v.ships[1]), null);
    }
  }
});

test('chain follows actual cloth loss and slows trim without taking extra sail or hull', () => {
  const v = voyage(), s = v.ships[0];
  s.sailHp = 0;
  const hp = s.hp;
  assert.equal(hit(v, 'chain', -1, 0, 6, 0.26), 'rig');
  const guarded = systemDamage(s).rig;
  assert.ok(trimResponse(s) < 1);
  assert.equal(batteryFactor(s, -1), 1);
  patchSystems(s);
  assert.equal(hit(v, 'chain', -1, 0, 6, 0.52), 'rig');
  near(systemDamage(s).rig, 2 * guarded);
  assert.equal(s.hp, hp);
  assert.equal(sailPower(s.sailHp), 0.2);
});

test('grape pellets share the damage budget even if the shot pattern straddles two batteries', () => {
  const v = voyage(), s = v.ships[0];
  for (let i = 0; i < 5; i++) assert.equal(hit(v, 'grape', -1, 0, 0, 0.16), 'left');
  const full = systemDamage(s).left;
  assert.ok(full > 0 && full < 1);
  patchSystems(s);
  hit(v, 'grape', -1, 0, 0, 0.8);
  near(systemDamage(s).left, full);
  patchSystems(s);
  hit(v, 'grape', -1, 0, 0, 0.48);
  hit(v, 'grape', 1, 0, 0, 0.32);
  near(systemDamage(s).left + systemDamage(s).right, full);
  assert.equal(dominantSystem(s), 'left');
  assert.equal(hit(v, 'grape', 1, 0, 0, 0.12, 3), 'rig');
  near(systemDamage(s).rig, 0.12);
  assert.equal(hit(v, 'grape', -1, 0, 0, 0), null);
});

test('repeated hits stay bounded, keep control and recover even without a carpenter', () => {
  const v = voyage(), s = v.ships[0], clean = structuredClone(s);
  for (let i = 0; i < 12; i++) {
    assert.equal(hit(v, 'heavy', 1, 0), 'leak');
    hit(v, 'solid', 0, 0.86);
    hit(v, 'grape', -1, 0, 0, 0.16);
    hit(v, 'grape', 1, 0, 0, 0.16);
    hit(v, 'chain', 1, 0, 3, 0.52);
  }
  assert.deepEqual(systemDamage(s), { rudder: 1, left: 1, right: 1, rig: 1, leak: 1 });
  for (const rate of [helmFactor(s), batteryFactor(s, -1), batteryFactor(s, 1), trimResponse(s)])
    assert.ok(rate >= 0.5 && rate < 1);
  for (let i = 0; i < 12 * 60; i++) stepSystems(v, s, 1 / 60);
  assert.equal(dominantSystem(s), null);
  assert.deepEqual(s, clean);
});

test('pumps speed recovery, field repairs clear damage and a new passage starts clean', () => {
  const a = voyage(), b = voyage(['pump']);
  for (const v of [a, b]) {
    hit(v, 'heavy', 1, 0);
    stepSystems(v, v.ships[0], 1);
  }
  assert.ok(systemDamage(b.ships[0]).leak < systemDamage(a.ships[0]).leak);
  const s = a.ships[0];
  s.hp -= 18;
  s.sailHp = 0.33;
  patchSystems(s);
  assert.equal(helmFactor(s), 1);
  assert.equal(s.hp, s.maxHp - 18);
  assert.equal(s.sailHp, 0.33);
  assert.equal(dominantSystem(b.ships[0]), 'leak');
  assert.equal(dominantSystem(voyage().ships[0]), null);
});

test('the first passage softens temporary penalties and a finished voyage cannot advance repairs', () => {
  const v = voyage(), s = v.ships[0];
  v.roam = { day: 0 };
  assert.equal(hit(v, 'solid', -1, 0, 18, 0.1, 0.2), 'leak');
  const first = systemDamage(s).leak;
  v.status = 'won';
  stepSystems(v, s, 20);
  assert.equal(systemDamage(s).leak, first);
  patchSystems(s);
  v.status = 'sailing';
  v.roam.day++;
  hit(v, 'solid', -1, 0, 18, 0.1, 0.2);
  near(systemDamage(s).leak, 2 * first);
});

test('manual placement and projectile type carry through the live voyage to the correct part', () => {
  for (const [ammo, z, part] of [
    ['solid', 3.1, 'rudder'], ['solid', 0, 'left'], ['heavy', 0, 'leak'], ['chain', 0, 'rig'], ['grape', 0, 'left'],
  ]) {
    const v = voyage(['heavy']), [gunner, victim] = v.ships;
    Object.assign(gunner, { speed: 0, sail: 0 });
    Object.assign(victim, { x: 14, z: 0, speed: 0, sail: 0 });
    stepVoyage(v, { manualShot: { x: 14, z, ammo, shipIndex: 0 } });
    assert.equal(v.shots.length, ammo === 'grape' ? 5 : 1);
    const hits = [];
    for (let i = 0; i < 90 && v.shots.length; i++) {
      stepVoyage(v);
      hits.push(...v.events.filter(event => event.type === 'hit'));
    }
    assert.equal(hits.length, ammo === 'grape' ? 5 : 1);
    assert.ok(hits.every(event => event.system === part), ammo);
    assert.equal(dominantSystem(victim), part, ammo);
    if (ammo === 'grape') {
      assert.equal(victim.hp, victim.maxHp);
      near(victim.sailHp, 0.2);
      assert.ok(systemDamage(victim).left <= 0.8);
    }
    stepVoyage(v);
    if (part === 'left') assert.ok(victim.left > victim.right);
    else near(victim.left, victim.right);
  }
});

test('the braced gear, cloth and colours return to their exact rest pose on repair and pooling', async () => {
  await import(new URL('../vendor/node-register.mjs', import.meta.url));
  const { disposeSubtree3D } = await import('@egret/engine/world3d');
  const { createShip } = await import('../src/view/ship.mjs');
  const { hulls } = await import('../src/sim/career.mjs');
  const { yardTypes } = await import('../src/sim/overseas.mjs');
  const data = (mesh, key = 'position') => mesh.geometry.getAttribute(key).data;
  for (const [kind, id] of [...hulls.map(h => [h, -1]), ...yardTypes.map((i, id) => [hulls[i], id])]) {
    const { node, update } = createShip(kind, id % 2 === 1, id);
    const opts = { sailAngle: -0.3, mods: ['lookout'], rudder: 0.4 };
    update(0, opts);
    const [body, sail, flag, gear] = node.children;
    const count = node.children.length;
    const meshes = [body, sail, gear];
    const base = meshes.map(m => data(m).slice()), normals = meshes.map(m => data(m, 'normal').slice());
    const color = data(body, 'color').slice(), head = flag.position.slice();
    try {
      const systems = { rig: 0.78, right: 0.4, left: 0 };
      update(0, { ...opts, systems });
      assert.ok(flag.position[0] > 0.7 && flag.position[1] < head[1], kind);
      assert.ok(data(body, 'color').some((v, i) => v < color[i]));
      for (const [i, m] of meshes.entries()) {
        assert.notDeepEqual(data(m), base[i]);
        assert.ok(data(m).every(Number.isFinite));
      }
      const gearAtRest = data(gear).slice();
      const version = body.geometry.getAttribute('position').version;
      update(0, { ...opts, systems, sailAngle: 0.71, windAngle: -1 });
      update(0, { ...opts, systems });
      assert.deepEqual(data(gear), gearAtRest, 'no compounded tilt while trimming');
      assert.equal(body.geometry.getAttribute('position').version, version);
      update(0, opts);
      for (const [i, m] of meshes.entries()) {
        assert.deepEqual(data(m), base[i]);
        assert.deepEqual(data(m, 'normal'), normals[i]);
      }
      assert.deepEqual(flag.position, head);
      assert.deepEqual(data(body, 'color'), color);
      assert.equal(node.children.length, count);
      const port = { left: 1 };
      update(0, { ...opts, systems: port });
      const points = data(body);
      let lowered = 0;
      for (let i = 0; i < base[0].length; i += 3) {
        if (points[i + 1] === base[0][i + 1]) continue;
        assert.ok(base[0][i] < 0);
        if (points[i + 1] < base[0][i + 1] - 0.08) lowered++;
      }
      assert.ok(lowered > 10, kind);
      assert.deepEqual(data(gear), base[2]);
      update(0, opts);
      assert.deepEqual(data(body), base[0]);
    } finally {
      disposeSubtree3D(node, { keep: node.children.map(m => m.material) });
    }
  }
});
