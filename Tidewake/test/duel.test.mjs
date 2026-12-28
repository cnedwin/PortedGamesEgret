import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDuel, stepDuel } from '../src/sim/duel.mjs';

function play(d, controls, seconds = 12) {
  const events = [];
  for (let i = 0; i < seconds * 60 && d.status === 'fighting'; i++) {
    stepDuel(d, typeof controls === 'function' ? controls(d) : controls, 1 / 60);
    events.push(...d.events);
  }
  return events;
}

function nextTell() {
  const d = createDuel();
  for (let i = 0; i < 180; i++) {
    stepDuel(d);
    if (d.enemy.windup > 0 && d.enemy.windup < 0.17) return d;
  }
  assert.fail('a close opponent did not telegraph');
}

test('enemy closes and signals; standing still loses and the end is final', () => {
  const d = createDuel();
  const events = play(d, {});
  assert.equal(events[0].type, 'swing');
  assert.ok(events[0].enemy && events[1].type === 'hit');
  assert.ok(events.some((e) => e.damage === 28));
  assert.equal(d.status, 'lost');
  assert.equal(d.hp, 0);
  assert.equal(d.enemyHp, 100);
  const t = d.t;
  stepDuel(d, { attack: true });
  assert.equal(d.t, t);
  assert.deepEqual(d.events, []);
});

test('holding attack closes before swinging, boarding advantage shortens the encounter', () => {
  const d = createDuel();
  const start = d.player.x;
  stepDuel(d, { attack: true });
  assert.ok(d.player.x > start && d.player.windup === 0);
  const events = play(d, { attack: true });
  assert.equal(d.status, 'won');
  assert.ok(d.hp > 0 && d.hp < 100);
  assert.ok(events.some((e) => e.type === 'hit' && !e.enemy));
  const easy = createDuel(1);
  assert.equal(easy.enemyHp, 70);
  play(easy, { attack: true });
  assert.equal(easy.status, 'won');
  assert.ok(easy.t < d.t && easy.hp >= d.hp);
});

test('early guard absorbs part of a hit; late guard parries and opens one riposte', () => {
  const hold = createDuel();
  const blocks = play(hold, { guard: true }, 2);
  assert.ok(blocks.some((e) => e.type === 'block' && e.damage === 4));
  assert.equal(hold.hp, 96);
  const d = nextTell();
  const parries = play(d, { guard: true }, 0.2);
  assert.ok(parries.some((e) => e.type === 'parry'));
  assert.ok(d.riposte > 0 && d.enemy.stun > 0);
  assert.equal(d.hp, 100);
  const cuts = play(d, { attack: true }, 1.1).filter((e) => e.type === 'hit');
  assert.deepEqual(
    cuts.map((e) => e.damage),
    [32, 13],
  );
  assert.equal(d.riposte, 0);
});

test('sidestepping a committed swing moves along the commanded direction and prevents impact', () => {
  const d = nextTell(),
    before = d.player.z;
  const events = play(d, { dodge: true, z: 1 }, 0.34);
  assert.ok(events.some((e) => e.type === 'dodge'));
  assert.ok(events.some((e) => e.type === 'miss' && e.enemy));
  assert.ok(d.player.z > before + 1 && d.dodgeCd > 0 && !d.impact);
  assert.equal(d.hp, 100);
  assert.ok(!play(d, { dodge: true }, 0.53).some((e) => e.type === 'dodge'));
  assert.ok(play(d, { dodge: true }, 0.44).some((e) => e.type === 'dodge'));
});

test('a missed player cut cannot land behind the player or register a second attack immediately', () => {
  const d = createDuel();
  d.enemy.x = d.player.x + 1.4;
  d.enemy.z = d.player.z;
  stepDuel(d, { attack: true });
  assert.ok(d.player.windup > 0);
  d.enemy.x = d.player.x - 1.4;
  const events = play(d, { attack: true }, 0.4);
  assert.equal(events.filter((e) => e.type === 'miss' && !e.enemy).length, 1);
  assert.ok(!events.some((e) => e.type === 'swing' && !e.enemy));
  assert.equal(d.enemyHp, 100);
});

test('diagonal input is normalized; dashing cannot take either fighter off the deck', () => {
  const a = createDuel(),
    b = createDuel();
  stepDuel(a, { x: 1 });
  stepDuel(b, { x: 1, z: 1 });
  assert.ok(Math.abs(a.player.x + 1.55 - Math.hypot(b.player.x + 1.55, b.player.z - 0.45)) < 1e-10);
  for (let i = 0; i < 420; i++) {
    stepDuel(b, { x: -1, z: 1, dodge: true });
    for (const f of [b.player, b.enemy]) {
      assert.ok(Math.abs(f.x) <= 3.85 && Math.abs(f.z) <= 1.94);
    }
  }
});

test('a complete attack and parry replay is deterministic', () => {
  const a = createDuel(),
    b = createDuel();
  const respond = (d) => ({ attack: true, guard: d.enemy.windup > 0 && d.enemy.windup < 0.2 });
  assert.deepEqual(play(a, respond), play(b, respond));
  assert.equal(a.status, 'won');
  assert.deepEqual(a, b);
});

test('a landscape and portrait camera retain both actors with stable mesh identities', async () => {
  await import(new URL('../vendor/node-register.mjs', import.meta.url));
  const { createDuelView } = await import('../src/view/duel.mjs');
  const { Scene3D, createPerspectiveCamera3D } = await import('@egret/engine/world3d');
  const scene = new Scene3D(),
    camera = createPerspectiveCamera3D(),
    view = createDuelView(scene);
  const meshes = () => {
    const ids = [];
    scene.traverse((node) => {
      if (node.geometry) ids.push(node.id);
    });
    return ids;
  };
  const original = meshes();
  assert.ok(original.length > 0);
  for (const aspect of [16 / 9, 0.46]) {
    camera.aspect = aspect;
    const d = createDuel();
    for (let i = 0; i < 380; i++) {
      stepDuel(d, { attack: true });
      if (i % 3) continue;
      view.update(d, camera);
      for (const f of [d.player, d.enemy]) {
        for (const h of [0, 2.01]) {
          const point = camera.worldToScreenPoint(new Float32Array(3), [f.x, h, f.z]);
          assert.ok(Math.abs(point[0]) < 0.91 && Math.abs(point[1]) < 0.91 && Math.abs(point[2]) < 1);
        }
      }
    }
    assert.deepEqual(meshes(), original);
  }
});
