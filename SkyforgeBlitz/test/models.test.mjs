import assert from 'node:assert/strict';
import test from 'node:test';
import '../vendor/node-register.mjs';
import { HERO_ORDER } from '../src/sim/heroes.mjs';
import { createMatch } from '../src/sim/match.mjs';
import { carveCrater, computeTerrainDigest } from '../src/sim/terrain-sdf.mjs';

const { createHeroActor3D, createMechaDrakeBoss3D } = await import('../src/view/heroes3d.mjs');
const { createTerrainView3D } = await import('../src/view/terrain-mesh3d.mjs');

function meshesIn(root) {
  const meshes = [];
  root.traverse(node => {
    if (node.geometry) meshes.push(node);
  });
  return meshes;
}

function part(root, name) {
  let found;
  root.traverse(node => {
    if (node.name === name) found = node;
  });
  assert.ok(found, name);
  return found;
}

test('each articulated pilot keeps its aim, recoils on firing and retires its meshes', () => {
  const source = createMatch({ seed: 1 }).actors[0];
  for (const heroId of HERO_ORDER) {
    const actor = Object.freeze({ ...source, heroId });
    const view = createHeroActor3D(actor);
    view.sync(actor, 1/60, 0, true);
    const barrel = part(view.root, 'Barrel');
    const aim = [...barrel.parent.quaternion];
    assert.equal(Math.abs(barrel.position[0]), 0);
    view.kickRecoil(0.38);
    view.sync(actor, 1/60, 0.02, true);
    assert.ok(barrel.position[0] < -0.3);
    assert.deepEqual([...barrel.parent.quaternion], aim);
    view.sync({ ...actor, x: actor.x + 0.17, facing: -actor.facing }, 0.45, 0.47, true);
    assert.equal(Math.abs(barrel.position[0]), 0);
    assert.notDeepEqual([...barrel.parent.quaternion], aim);
    const meshes = meshesIn(view.root);
    for (const mesh of meshes) {
      const position = mesh.geometry.getAttribute('position');
      assert.ok(position.data.every(Number.isFinite));
    }
    view.sync({ ...actor, alive: false }, 1/60, 0.48, false);
    assert.equal(view.root.visible, false);
    view.dispose();
    assert.ok(meshes.every(mesh => mesh.geometry.isDisposed && mesh.material.isDisposed));
  }
});

test('the drake hides its destroyed battery and opens the exposed furnace', () => {
  const { boss } = createMatch({ mode: 'boss', seed: 1 });
  const view = createMechaDrakeBoss3D(boss);
  const battery = part(view.root, 'DorsalBattery');
  const furnace = part(view.root, 'Furnace');
  view.sync(boss, 0);
  assert.ok(battery.visible);
  const initialSize = furnace.scale[0];
  view.sync({ ...boss, coreExposed: true, parts: {
    ...boss.parts, dorsal_turrets: { ...boss.parts.dorsal_turrets, broken: true }
  } }, 0);
  assert.equal(battery.visible, false);
  assert.ok(furnace.scale[0] > initialSize);
  view.dispose();
});

test('a blast rebuilds the damaged island and retires its attached relief without changing the terrain digest', () => {
  const { terrain, theme } = createMatch({ seed: 1 });
  const view = createTerrainView3D(terrain, theme);
  const before = meshesIn(view.root).filter(mesh => !view.chunkMeshes.includes(mesh));
  carveCrater(terrain, { x: -14.2, y: 1.5, rx: 3.2 });
  const digest = computeTerrainDigest(terrain);
  view.sync(1);
  assert.equal(computeTerrainDigest(terrain), digest);
  assert.ok(before.some(mesh => mesh.geometry.isDisposed));
  assert.ok(before.some(mesh => !mesh.geometry.isDisposed));
  view.dispose();
  assert.ok(before.every(mesh => mesh.geometry.isDisposed));
});

test('phase shield follows protection, pauses its wave and reuses its prepared material', () => {
  const actor = createMatch({ seed: 7 }).actors[0];
  const view = createHeroActor3D(actor);
  const shield = part(view.root, 'PhaseShield');
  const shader = shield.material.shader;
  assert.equal(shader.objectSpace, true);
  assert.equal(shield.material.depthWrite, false);
  view.sync(actor, 0, 0, true);
  assert.equal(shield.visible, false);
  const guarded = { ...actor, shieldTurns: 1 };
  view.sync(guarded, 1/60, 1.5, false);
  assert.equal(shield.visible, true);
  assert.equal(shader.uniforms[0], 4.5);
  view.sync({ ...guarded, x: actor.x + 1 }, 1/60, 2, false, true);
  assert.equal(shield.parent, view.root);
  assert.equal(shield.material.shader, shader);
  assert.equal(shader.uniforms[0], 0);
  assert.equal(shield.visible, true);
  view.sync(actor, 1/60, 3, true);
  assert.equal(shield.visible, false);
  view.dispose();
});

test('shield badge stays legible at both HUD sizes and restores the shared pen', async () => {
  const { Sprite } = await import('@egret/engine');
  const { shieldBadge } = await import('../src/ui/emblems.mjs');
  const badge = new Sprite();
  for (const radius of [9, 11]) {
    badge.graphics.clear();
    badge.graphics.smoothing = 0;
    shieldBadge(badge.graphics, 42, 15, radius, 0x60f1ff, 0x0a101d);
    assert.equal(badge.graphics.smoothing, 0);
    const { x, y, width, height } = badge.getBounds();
    // The circle's half-pixel smoothing fringe extends on both sides.
    assert.equal(Math.round(width), radius * 2 + 1);
    assert.equal(Math.round(height), radius * 2 + 1);
    assert.equal(Math.round(x + width / 2), 42);
    assert.equal(Math.round(y + height / 2), 15);
  }
  badge.dispose();
});
