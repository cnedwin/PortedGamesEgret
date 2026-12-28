import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applySailing,
  buySail,
  canBuySail,
  cargoWeights,
  equipSail,
  freshRig,
  sails,
  sailUnlocked,
  speedReport,
  validRig,
} from '../src/sim/sailing.mjs';
import {
  assign,
  capacity,
  commission,
  drydock,
  hulls,
  manifests,
  newLog,
  offer,
  refit,
  settle,
  validLog,
} from '../src/sim/career.mjs';
import { createVoyage, hullStats, stepVoyage } from '../src/sim/naval.mjs';
import { commandFleet } from '../src/sim/legacy.mjs';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' vs. ' + b);
function fleet(c) {
  const v = createVoyage(manifests(c, hulls));
  commission(c, v.ships);
  return v;
}

test('plans unlock through actual voyages, charge once and stay with the fleet', () => {
  const c = newLog();
  assert.deepEqual(c.rig, freshRig());
  for (const s of sails)
    for (const pair of [s.name, s.detail, s.unlock]) {
      assert.equal(pair.length, 2);
      assert.ok(pair.every((t) => t.trim()));
    }
  for (const id of [0, 2, 3, '1', -1, 0.1, NaN, 4]) {
    const before = structuredClone(c);
    assert.equal(buySail(c, id), false);
    assert.deepEqual(c, before);
  }
  assert.ok(!equipSail(c, 0, 1));
  assert.ok(!equipSail(c, 1, 0));
  const start = c.gold;
  assert.ok(canBuySail(c, 1) && buySail(c, 1));
  assert.ok(equipSail(c, 0, 1));
  assert.ok(!buySail(c, 1));
  assert.equal(c.gold, start - sails[1].price);
  for (const port of [1, 2]) {
    assert.ok(settle(c, { ...offer(c, port, 1), discovery: true }, 0));
    assert.ok(sailUnlocked(c, 2));
    assert.equal(sailUnlocked(c, 3), port === 2);
    assert.ok(buySail(c, port + 1));
  }
  assert.ok(equipSail(c, 0, 3));
  assert.ok(validLog(JSON.parse(JSON.stringify(c))));
  const poor = newLog();
  poor.gold = sails[1].price - 1;
  assert.ok(!buySail(poor, 1));
  assert.deepEqual(poor.rig, freshRig());
});

test('rig validation rejects missing plans, sparse data, locked cloth and unowned hulls', () => {
  for (const damage of [
    (r) => r.fitted.pop(),
    (r) => r.plans.push(true),
    (r) => delete r.plans[2],
    (r) => delete r.fitted[0],
    (r) => (r.plans[0] = false),
    (r) => (r.plans[1] = 1),
    (r) => (r.plans[2] = true),
    (r) => (r.plans[3] = true),
    (r) => (r.fitted[0] = '0'),
    (r) => (r.fitted[0] = 1),
    (r) => (r.fitted[0] = -1),
    (r) => (r.fitted[0] = 4),
    (r) => {
      r.plans[1] = true;
      r.fitted[2] = 1;
    },
  ]) {
    const c = newLog();
    damage(c.rig);
    assert.equal(validRig(c), false, String(damage));
    assert.equal(validLog(c), false, String(damage));
  }
  assert.ok(!validRig({}));
});

test('a pre-rig log migrates to plain canvas, then keeps its purchased pattern after reload', async () => {
  await import(new URL('../vendor/node-register.mjs', import.meta.url));
  const { createMemorySaveStorage } = await import('@egret/engine/kit');
  const { openSave } = await import('../src/saves.mjs');
  const data = newLog();
  delete data.rig;
  delete data.world;
  delete data.discoveries;
  const storage = createMemorySaveStorage({ 'tidewake-logbook': JSON.stringify({ version: 4, data }) });
  const saved = openSave(storage);
  assert.equal(saved.loadedVersion, 4);
  assert.deepEqual(saved.data.rig, freshRig());
  assert.ok(buySail(saved.data, 1));
  assert.ok(equipSail(saved.data, 0, 1));
  assert.ok(saved.save());
  const restored = openSave(storage);
  assert.deepEqual(restored.data.rig, saved.data.rig);
  assert.equal(restored.data.gold, data.gold - sails[1].price);
  assert.equal(speedReport(restored.data, 0).sailId, 1);
});

test('the stock sloop and commissioned canvas retain their bonuses exactly once', () => {
  const c = newLog();
  near(speedReport(c, 0).topSpeed, 4.25 * 1.12);
  assert.equal(speedReport(c, 0).draft, 0);
  assert.ok(assign(c, 0, 0, 0));
  assert.ok(refit(c, 0, 0));
  const v = fleet(c),
    speed = v.ships[0].topSpeed;
  near(speed, 4.25 * 1.12 * 1.07);
  applySailing(c, v.ships);
  near(v.ships[0].topSpeed, speed);
  const speeds = new Set();
  c.learned.fill(true);
  c.gold = 1000;
  for (const m of [4, 5, 6, 7, 1, 2, 3]) {
    if (m !== 4) assert.ok(refit(c, 0, m));
    speeds.add(speedReport(c, 0).topSpeed);
  }
  assert.equal(speeds.size, 7);
});

test('lot number and commodity mass affect immersion and speed at every keel', () => {
  for (let i = 0; i < hulls.length; i++) {
    const c = newLog();
    c.line = [i];
    c.owned = [i];
    const empty = speedReport(c, i);
    assert.equal(empty.base, hullStats(hulls[i]).speed);
    const speeds = new Set();
    for (let g = 0; g < 4; g++) {
      c.cargo.fill(0);
      c.cargo[g] = 1;
      const one = speedReport(c, i);
      speeds.add(one.topSpeed);
      near(one.weight, cargoWeights[g]);
      c.cargo[g]++;
      const two = speedReport(c, i);
      assert.ok(two.topSpeed < one.topSpeed && one.topSpeed < empty.topSpeed);
      assert.ok(two.draft > one.draft && one.draft > empty.draft);
    }
    assert.equal(speeds.size, 4);
    c.cargo = [0, 0, capacity(c), 0];
    const full = speedReport(c, i);
    near(full.load, 1);
    near(full.weight, full.loadLine);
    assert.ok(speedReport(c, i, 2).change > 0 && speedReport(c, i, 1).change < 0);
    assert.ok(refit(c, i, 4));
    assert.ok(speedReport(c, i).topSpeed > full.topSpeed);
  }
});

test('fleet shares follow hold capacity and moored hulls carry nothing', () => {
  const c = newLog();
  c.line = [2, 0, 1];
  c.owned = [...c.line];
  c.cargo = [2, 2, 4, 0];
  const reports = c.line.map((i) => speedReport(c, i));
  near(
    reports.reduce((sum, r) => sum + r.units, 0),
    8,
  );
  near(
    reports.reduce((sum, r) => sum + r.weight, 0),
    4.7,
  );
  near(reports[0].weight / reports[1].weight, 13 / 6);
  near(reports[0].load, reports[1].load);
  assert.ok(drydock(c, 2));
  assert.equal(speedReport(c, 2).weight, 0);
  assert.ok(speedReport(c, 0).draft > reports[1].draft);
  assert.ok(speedReport(c, 0).topSpeed < reports[1].topSpeed);
});

test('sail preview agrees with loaded ships, preserves escorts and stacks with captain orders', () => {
  const c = newLog();
  c.line = [3, 1, 0];
  c.owned = [...c.line];
  c.cargo = [0, 3, 1, 1];
  c.day = 2;
  c.found = [true, true, false, false];
  c.gold = 1000;
  c.xp[1] = 0;
  c.legacy.captain = 1;
  assert.ok(assign(c, 3, 0, 1));
  const prev = c.line.map((i) => speedReport(c, i));
  const preview = c.line.map((i, k) => speedReport(c, i, k + 1));
  for (let k = 0; k < 3; k++) {
    assert.ok(buySail(c, k + 1));
    assert.ok(equipSail(c, c.line[k], k + 1));
  }
  const v = fleet(c),
    before = structuredClone(v.ships);
  applySailing(c, v.ships);
  applySailing(c, v.ships);
  for (const [k, r] of preview.entries()) {
    const s = v.ships[k];
    near(s.topSpeed, r.topSpeed);
    near(s.topSpeed, prev[k].topSpeed + r.change);
    near(s.topSpeed, r.base + r.delta);
    near(r.empty, r.base + r.fit + r.sail);
    assert.equal(s.draft, r.draft);
    assert.equal(s.sailId, k + 1);
    near(s.helm, before[k].helm * (1 + r.helm));
  }
  commandFleet(c, v);
  near(v.ships[0].helm, before[0].helm * (1 + preview[0].helm) * 1.14);
  assert.deepEqual(v.ships.slice(3), before.slice(3));
});

test('the heavier cargo loses ground in the live navigation step', () => {
  function distance(g) {
    const c = newLog();
    c.cargo[g] = 6;
    const v = createVoyage(manifests(c, hulls), 7, 'trade');
    commission(c, v.ships);
    applySailing(c, v.ships);
    for (let n = 0; n < 600; n++) stepVoyage(v, { sail: 1 });
    return -v.ships[0].z;
  }
  assert.ok(distance(1) > distance(2));
});

test('changing woven fabric retains the canvas mesh and reuses each material', async () => {
  await import(new URL('../vendor/node-register.mjs', import.meta.url));
  const { createShip } = await import('../src/view/ship.mjs');
  const s = createShip('sloop'),
    cloth = s.node.children.find((m) => m.name === 'Running canvas');
  const geometry = cloth.geometry,
    materials = new Set();
  for (const mods of [[], ['canvas']])
    for (const sailId of [0, 1, 2, 3, 0]) {
      s.update(1, { mods, sailId });
      assert.equal(cloth.geometry, geometry);
      materials.add(cloth.material);
    }
  assert.equal(materials.size, 8);
  const pixels = [...materials].map((m) => m.map.source.data);
  for (let i = 0; i < pixels.length; i++)
    for (let j = 0; j < i; j++) assert.ok(pixels[i].some((value, k) => value !== pixels[j][k]));
});
