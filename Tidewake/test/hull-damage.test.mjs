import assert from 'node:assert/strict';
import test from 'node:test';
import { makeShip } from '../src/sim/naval.mjs';
import { recordImpact, mendHull } from '../src/sim/damage.mjs';

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { disposeSubtree3D } = await import('@egret/engine/world3d');
const { createShip, mould } = await import('../src/view/ship.mjs');
const { createHullDamage } = await import('../src/view/hull-damage.mjs');

const hit = (id, x = 1, axial = 0) => ({ id, x, axial, z: 0, damage: 12, rig: 0 });
const positions = (mesh) => mesh.geometry.getAttribute('position').data;
function check(mesh) {
  const g = mesh.geometry;
  assert.ok(!mesh.pickable && !mesh.castShadow && !g.isDisposed);
  assert.equal(g.index.count % 3, 0);
  assert.ok(g.index.data.every((i) => i < g.vertexCount));
  for (const [key, a] of g.attributes) {
    assert.equal(a.count, g.vertexCount, key);
    assert.ok(a.data.every(Number.isFinite), key);
  }
}

function model(t, kind = 'brig') {
  const ship = makeShip({ kind }, 0);
  const { node } = createShip(kind);
  t.after(() => disposeSubtree3D(node, { keep: node.children.map((m) => m.material) }));
  const count = node.children.length;
  const update = createHullDamage(node, kind, false);
  const draw = (time = 0, near = true, wind = 0) => update(ship, time, wind, near);
  return { node, ship, count, draw, update };
}

test('all hulls take local damage on the struck side, including the crowned turtle deck', (t) => {
  for (const kind of ['sloop', 'brig', 'fluyt', 'galleon', 'spanish', 'turtle', 'treasure']) {
    const { node, ship, count, draw } = model(t, kind);
    const plan = mould(kind, false);
    draw();
    ship.hp -= 12;
    ship.impacts = [hit(1, 1, -0.75)];
    draw(1, false);
    assert.equal(node.children.length, count, 'no intact or distant resources');
    draw();
    assert.equal(node.children.length, count + 1);
    const wood = node.children[count];
    check(wood);
    assert.equal(wood.material, node.children.find((m) => m.name === 'Hull, spars and standing rigging').material);
    const [x, y, , , crest, z] = wood.geometry.boundingBox;
    assert.ok(x > 0 && z < 0, kind + ' starboard bow');
    assert.ok(y > 0 && y < plan.H && crest > plan.H + (plan.turtle ? 0.45 : 0), kind + ' hull and deck');
    ship.impacts = [hit(2, -1, 0.95)];
    draw();
    const [, , aft, port] = wood.geometry.boundingBox;
    assert.ok(port < 0 && aft > 0, kind + ' port stern');
    check(wood);
  }
});

test('each hit leaves a distinct persistent wound, even as a full history rolls over', (t) => {
  const { ship, node, count, draw } = model(t);
  ship.hp = 98;
  ship.impacts = [hit(1)];
  draw();
  const wood = node.children[count];
  const first = positions(wood).slice();
  const before = wood.geometry;
  ship.hp += 0.2;
  draw(0.1);
  assert.equal(wood.geometry, before, 'passive repairs within a stage keep geometry');
  for (let i = 2; i <= 12; i++) {
    ship.impacts.push(hit(i));
    draw(i);
    assert.equal(positions(wood).length, first.length * i);
    assert.deepEqual(positions(wood).slice(0, first.length), first);
    assert.notDeepEqual(positions(wood).slice(-first.length), first);
  }
  assert.ok(before.isDisposed);
  assert.equal(node.children.length, count + 1);
  const sequence = positions(wood).slice();
  ship.impacts.shift();
  ship.impacts.push(hit(13));
  draw(13);
  assert.deepEqual(positions(wood).slice(0, -first.length), sequence.slice(first.length));
  assert.notDeepEqual(positions(wood), sequence);
  assert.ok(wood.geometry.vertexCount < 1200);
  check(wood);
});

test('severe damage drifts downwind in one batch, freezes and clears on repair or pooling', (t) => {
  const { ship, node, count, draw, update } = model(t);
  ship.hp = 19;
  ship.impacts = [hit(1), hit(2)];
  draw(0, true, Math.PI / 2);
  assert.equal(node.children.length, count + 2);
  const [wood, smoke] = node.children.slice(count);
  check(smoke);
  assert.ok(smoke.visible && !smoke.material.depthWrite);
  const cloud = positions(smoke).slice();
  const p = smoke.geometry.getAttribute('position');
  const version = p.version;
  draw(0, true, Math.PI / 2);
  assert.equal(p.version, version);
  const meanX = () => positions(smoke).reduce((s, x, i) => (i % 3 ? s : s + x), 0);
  assert.ok(meanX() > 0);
  draw(0.5, true, -Math.PI / 2);
  assert.ok(meanX() < 0);
  assert.notDeepEqual(positions(smoke), cloud);
  assert.equal(smoke.geometry.getAttribute('position'), p);
  draw(1, false);
  assert.ok(!wood.visible && !smoke.visible);
  ship.hp = 88;
  ship.impacts.shift();
  draw(2);
  assert.ok(wood.visible && !smoke.visible);
  ship.hp = ship.maxHp;
  ship.impacts.length = 0;
  draw(3);
  assert.ok(!wood.visible && !smoke.visible);
  update({ ...ship, hp: 88, impacts: [hit(2, -1)] }, 4, 0);
  assert.ok(wood.visible && wood.geometry.boundingBox[3] < 0);
  assert.equal(node.children.length, count + 2);
});

test('unlogged losses from weather and older voyages still follow hull health', (t) => {
  const { ship, node, count, draw } = model(t);
  delete ship.impacts;
  ship.hp = ship.maxHp - 5;
  draw();
  const wood = node.children[count];
  const one = wood.geometry.vertexCount;
  ship.hp = 11;
  draw();
  assert.equal(wood.geometry.vertexCount, 4 * one);
  ship.hp = 0;
  draw();
  assert.ok(wood.visible && !node.children[count + 1].visible);
});

test('turning preserves the local bearing and a repair patches the oldest hole first', (t) => {
  const { ship, node, count, draw } = model(t);
  const shot = { x: 1, z: -3, yaw: -Math.PI / 2, ammo: 'solid' };
  recordImpact(ship, shot, 12, 1, 0);
  ship.hp -= 12;
  draw(1);
  const wood = node.children[count];
  const first = wood.geometry;
  assert.ok(first.boundingBox[0] > 0 && first.boundingBox[5] < 0);
  ship.yaw = Math.PI;
  draw(2);
  assert.equal(wood.geometry, first);
  recordImpact(ship, shot, 12, 3, 0);
  ship.hp -= 12;
  draw(3);
  assert.ok(wood.geometry.boundingBox[0] < 0 && wood.geometry.boundingBox[3] > 0);
  mendHull(ship, 12);
  draw(4);
  assert.ok(wood.geometry.boundingBox[3] < 0 && wood.geometry.boundingBox[2] > 0);
  mendHull(ship, 12);
  draw(5);
  assert.ok(!wood.visible);
});

test('a single broadside marks the small deck and fore-and-aft smoke clears the mast', (t) => {
  const { ship, node, count, draw } = model(t, 'sloop');
  ship.hp -= 18;
  ship.impacts = [{ ...hit(1), damage: 18 }];
  draw();
  const p = positions(node.children[count]);
  const xs = [], zs = [];
  const plan = mould(ship.kind, false);
  for (let i = 0; i < p.length; i += 3) {
    if (p[i + 1] < plan.H) continue;
    xs.push(p[i]);
    zs.push(p[i + 2]);
  }
  // At roughly 16 px/m in the fleet camera this leaves several pixels
  // of dark timber beside the rail even before the smoke starts.
  assert.ok(Math.max(...xs) - Math.min(...xs) > 0.42);
  assert.ok(Math.max(...zs) - Math.min(...zs) > 1.1);
  ship.hp = 26;
  draw(16);
  const smoke = node.children[count + 1];
  const { width, height, data } = smoke.material.map.source;
  assert.equal(data[3], 0, 'texture corners must stay transparent');
  assert.ok(data[4 * (Math.floor(height / 2) * width + Math.floor(width / 2)) + 3] > 120);
  const span = () => smoke.geometry.boundingBox;
  assert.ok(span()[4] > 3 && span()[3] > -span()[0]);
  ship.impacts = [hit(2, -1)];
  draw(16);
  assert.ok(span()[3] < -span()[0], 'even a frozen plume follows the impact side on reuse');
});
