// CPU-level tests of real game meshes and joints. These do not open a renderer.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { HERO_ORDER } from '../src/sim/catalog.mjs';
import { FIXED_DT } from '../src/sim/rng.mjs';
import { createWorld, stepWorld } from '../src/sim/world.mjs';

// Resolve the same public entries as the page, only while importing the view.
async function loadRig() {
  const base = new URL('../', import.meta.url);
  const { imports } = JSON.parse(await readFile(new URL('vendor/importmap.json', base), 'utf8'));
  const hook = registerHooks({
    resolve(name, context, next) {
      return next(Object.hasOwn(imports, name) ? new URL(imports[name], base).href : name, context);
    }
  });
  try {
    return await import('../src/view/tank-models.mjs');
  } finally {
    hook.deregister();
  }
}
const { createTankActor3D, createTankGeometryLibrary } = await loadRig();

test('overdrive follows the armour and reduced motion freezes both phase and glow', () => {
  const library = createTankGeometryLibrary();
  const { hero } = createWorld({ chassis: 'bulldog', seed: 41 });
  const actor = createTankActor3D(library, hero);
  try {
    const { shader } = actor.armorMat;
    assert.equal(shader.objectSpace, true);
    const boosted = { ...hero, overclockTimer: 1 };
    actor.sync(boosted, 0.5);
    assert.ok(shader.uniforms[3] > 0);
    actor.sync(boosted, 0.5, true);
    const glow = shader.uniforms[1];
    actor.sync(boosted, 0.8, true);
    assert.equal(shader.uniforms[1], glow);
    assert.equal(shader.uniforms[3], 0);
    actor.sync({ ...hero, empTimer: 1 }, 0.9);
    assert.equal(shader.uniforms[1], 0.5);
    assert.equal(shader.uniforms[3], 0);
  } finally {
    actor.dispose();
    library.dispose();
  }
});

test('all four chassis reuse their own battle meshes and keep the heavier showroom detail separate', () => {
  const library = createTankGeometryLibrary();
  const battleGuns = new Set();
  try {
    for (const chassis of HERO_ORDER) {
      const { hero } = createWorld({ chassis });
      const battle = library.model(hero);
      const other = library.model({ ...hero, id: 'p2' });
      const close = library.model({ ...hero, id: 'hangar-preview' });
      battleGuns.add(battle.gun);
      assert.equal(other.hull, battle.hull);
      assert.equal(other.turret, battle.turret);
      assert.equal(other.gun, battle.gun);
      assert.ok(close.hull.drawCount > battle.hull.drawCount);
      assert.ok(close.shoe.drawCount > battle.shoe.drawCount);
      for (const geometry of [...Object.values(close), ...Object.values(battle)]) {
        assert.ok(geometry.drawCount > 0 && geometry.drawCount % 3 === 0);
        for (const name of ['position', 'normal', 'color', 'uv']) {
          const attribute = geometry.getAttribute(name);
          assert.equal(attribute.count, geometry.vertexCount);
          assert.ok(attribute.data.every(Number.isFinite), chassis + ' ' + name);
        }
      }
    }
    assert.equal(battleGuns.size, HERO_ORDER.length);
  } finally {
    library.dispose();
  }
  for (const gun of battleGuns) assert.ok(gun.isDisposed);
});

test('drive and reverse move one instanced chain assembly in opposite directions, and firing recoils then settles', () => {
  const library = createTankGeometryLibrary();
  try {
    for (const direction of [-1, 1]) {
      const world = createWorld({ chassis: 'bulldog', seed: 41 });
      const actor = createTankActor3D(library, world.hero);
      try {
        actor.sync(world.hero, world.time);
        const belts = actor.suspension.children.filter(node => node.isInstanced);
        assert.equal(belts.length, 1);
        const [belt] = belts;
        assert.equal(belt.count, 76);
        const matrices = belt.instanceMatrices;
        const rest = actor.barrelPivot.position[0];
        const upper = 5 * 16 + 12;
        const before = matrices[upper];
        const events = stepWorld(world, FIXED_DT, [{ slot: 'p1', moveZ: direction, fireMain: true }]);
        assert.ok(events.some(ev => ev.kind === 'fire' && ev.team === 'ally'));
        actor.sync(world.hero, world.time);
        assert.ok(actor.barrelPivot.position[0] < rest);
        // The starting hull faces -Z. Moving north draws the upper run toward +X in the rig.
        assert.ok((before - matrices[upper]) * direction > 0);
        for (let i = 0; i < 21; i++) {
          stepWorld(world, FIXED_DT);
          actor.sync(world.hero, world.time);
        }
        assert.equal(actor.barrelPivot.position[0], rest);
        assert.equal(belt.instanceMatrices, matrices);
        assert.ok(matrices.every(Number.isFinite));
      } finally {
        actor.dispose();
      }
    }
  } finally {
    library.dispose();
  }
});

test('Anvil tracks each side gun, reactive plates and furnace exposure independently', () => {
  const library = createTankGeometryLibrary();
  const boss = createWorld({ mode: 'boss' }).tanks.find(tank => tank.isBoss);
  const actor = createTankActor3D(library, boss);
  try {
    actor.sync(boss, 0);
    const closed = actor.furnaceCore.scale[0];
    assert.equal(actor.plateNodes.filter(node => node.visible).length, 4);
    actor.sync({ ...boss, sponsonL: { alive: false }, ventOpen: true, plates: 2 }, 0.5);
    assert.equal(actor.sponsonLNode.visible, false);
    assert.equal(actor.sponsonRNode.visible, true);
    assert.equal(actor.plateNodes.filter(node => node.visible).length, 2);
    assert.ok(actor.furnaceCore.scale[0] > closed);
    actor.sync(boss, 1);
    assert.ok(actor.sponsonLNode.visible);
    assert.equal(actor.furnaceCore.scale[0], closed);
  } finally {
    actor.dispose();
    library.dispose();
  }
});
