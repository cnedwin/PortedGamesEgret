import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createVoyage } from '../src/sim/naval.mjs';
import { SINK_SECONDS, recoverWreck, sinkShip } from '../src/sim/wrecks.mjs';

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { Scene3D, createPerspectiveCamera3D, disposeSubtree3D } = await import('@egret/engine/world3d');
const { createOcean } = await import('../src/view/ocean.mjs');
const { createWreckage } = await import('../src/view/wreckage.mjs');

function battle(t) {
  const scene = new Scene3D(), camera = createPerspectiveCamera3D(), ocean = createOcean(scene);
  const root = scene.children.find((m) => m.name === 'Tidewake | ships and signals');
  const v = createVoyage([{ kind: 'brig' }]);
  const draw = (clock = v.t, options) => ocean.update(clock, 1 / 60, v, false, 0, camera, null, options);
  const find = (name) => root.children.find((m) => m.name === name && m.visible);
  t.after(() => disposeSubtree3D(scene));
  return { camera, v, enemy: v.ships[1], find, draw };
}

function pose(m) {
  return [...m.position, ...m.quaternion, ...m.scale];
}

test('a hit floods the struck side, with smoke and spray frozen on the voyage clock', (t) => {
  const { v, enemy, find, draw } = battle(t);
  draw();
  const ship = find('Tidewake | sloop raider');
  assert.ok(ship && !find('Wreck • foam'));
  enemy.impacts.push({ id: 1, time: 0, damage: enemy.hp, x: 1, z: 0, axial: -0.73 });
  enemy.hp = 0;
  sinkShip(v, enemy);
  v.t = 0.8;
  draw();
  const spray = find('Wreck • spray');
  const plume = ship.children.find((m) => m.name === 'Drifting soot and embers');
  assert.ok(ship.visible && plume.visible && spray);
  assert.ok(!find('Broadside aim') && !find('Salvage • trade coin'));
  const frozen = [ship, plume, spray].map(pose);
  const before = structuredClone(v);
  for (let i = 1; i <= 10; i++) draw(v.t + i);
  assert.deepEqual([ship, plume, spray].map(pose), frozen);
  assert.deepEqual(v, before);
  v.t = 2;
  draw();
  assert.ok(ship.position[1] < -1 && ship.quaternion[2] < -0.2 && ship.quaternion[0] < -0.1);
  assert.ok(!plume.visible && ship.children.find((m) => m.name === 'Splintered planks and shot holes').visible);
  v.t = SINK_SECONDS - 1 / 60;
  draw();
  assert.ok(ship.visible && ship.position[1] < -6 && !find('Salvage • strongbox'));
  v.t += 1 / 60;
  draw();
  assert.ok(!ship.visible && !find('Wreck • spray') && find('Salvage • strongbox'));
  const box = find('Salvage • strongbox');
  const ready = pose(box);
  draw(123);
  assert.deepEqual(pose(box), ready);
  v.t += 0.8;
  draw();
  assert.ok(box.position[1] > ready[1]);
  draw(124, { surveyHull: { index: 0, side: 1 } });
  assert.ok(!box.visible && !find('Salvage • trade coin'));
  draw(125);
  assert.ok(box.visible);
  Object.assign(v.ships[0], { x: enemy.x - 9, z: enemy.z });
  assert.ok(recoverWreck(v, { kills: 1, salvaged: 0 }, v.wrecks[0]));
  draw();
  assert.ok(!box.visible && !find('Salvage • trade coin') && !find('Wreck • foam'));
});

test('captures disappear immediately, the last sinking and its marker stay in frame on both screens', (t) => {
  const { v, enemy, camera, find, draw } = battle(t);
  draw();
  enemy.hp = 0;
  draw();
  assert.ok(!find('Tidewake | sloop raider') && !find('Wreck • foam') && !find('Salvage • trade coin'));
  sinkShip(v, enemy);
  for (const aspect of [873 / 269, 390 / 844]) {
    camera.aspect = aspect;
    for (const age of [1.7, SINK_SECONDS + 0.72]) {
      v.t = age;
      draw(age, { reduced: true });
      const point = age < SINK_SECONDS ? [enemy.x, 0, enemy.z] : find('Salvage • trade coin').position;
      const [x, y, z] = camera.worldToScreenPoint(new Float32Array(3), point);
      assert.ok(Math.abs(x) < 0.91 && Math.abs(y) < 0.91 && Math.abs(z) < 1, [x, y, z]);
    }
  }
});

test('simultaneous cargo shares meshes, keeps a distant signal and vanishes at the exact expiry tick', (t) => {
  const root = new Scene3D(), camera = createPerspectiveCamera3D();
  t.after(() => disposeSubtree3D(root));
  const show = createWreckage(root, { heightAt: () => 0 });
  const v = createVoyage([{ kind: 'brig' }, { kind: 'sloop' }]);
  for (const s of v.ships.slice(1)) {
    s.hp = 0;
    sinkShip(v, s);
  }
  assert.equal(v.wrecks.length, 2, 'the escort has no prize');
  camera.setPosition(0, 11, 8);
  const visible = () => root.children.filter((m) => m.visible);
  v.t = SINK_SECONDS - 1e-9;
  show(v, camera, false);
  assert.equal(visible().length, 8);
  const first = visible().slice(0, 4);
  for (const mesh of first) {
    const peer = visible().find((m) => m !== mesh && m.name === mesh.name);
    assert.equal(peer.geometry, mesh.geometry);
    assert.equal(peer.material, mesh.material);
    const g = mesh.geometry;
    assert.ok(g.vertexCount < 600 && !mesh.pickable && !mesh.castShadow);
    assert.ok(g.index.data.every((i) => i < g.vertexCount));
    for (const attribute of g.attributes.values()) assert.ok(attribute.data.every(Number.isFinite));
  }
  const count = root.children.length;
  camera.setPosition(0, 11, 90);
  show(v, camera, false);
  assert.ok(visible().length === 2 && visible().every((m) => m.name === 'Salvage • trade coin'));
  show(null, camera, false);
  assert.equal(visible().length, 0);
  camera.setPosition(0, 11, 8);
  v.t = v.wrecks[0].expiresAt - 1 / 60;
  show(v, camera, false);
  assert.equal(visible().length, 8);
  assert.equal(root.children.length, count);
  v.t += 1 / 60;
  show(v, camera, false);
  assert.equal(visible().length, 0);
});

test('defeat lets the last friendly hull sink without advancing the stopped voyage', (t) => {
  const { v, draw, find } = battle(t);
  draw();
  const hull = find('Tidewake | brig');
  v.ships[0].hp = 0;
  sinkShip(v, v.ships[0]);
  v.status = 'lost';
  const frozen = structuredClone(v);
  draw(100);
  draw(102);
  assert.ok(hull.visible && hull.position[1] < -1);
  assert.ok(!find('Broadside aim'));
  draw(104);
  assert.ok(!hull.visible && !find('Salvage • trade coin'));
  assert.deepEqual(v, frozen);
});
