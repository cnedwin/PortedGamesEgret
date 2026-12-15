import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBrain, createBrains } from '../src/sim/brain.mjs';
import { createFight, step, TICK } from '../src/sim/fight.mjs';
import { ORDER } from '../src/sim/regiments.mjs';

function drill(a, b, gap, fullKit = false, seed = 17) {
  return createFight({ hero: { regiment: a, at: [0, gap / 2] },
    foes: [{ regiment: b, at: [0, -gap / 2] }], precision: true, sparring: true, fullKit, seed,
    place: { radius: 18, posts: [] } });
}

test('the basic drill never reserves an action for a disabled skill or art', () => {
  const g = drill('tiger', 'archer', 1.45);
  const archer = g.men[1];
  const brain = createBrain(archer, { level: .55, rng: () => .01 });
  const command = brain.think(g, TICK);
  assert.equal(command.swap, true);
  assert.equal(command.skill, -1);
  assert.ok(!command.art && !command.kick);
  step(g, { foe0: command });
  assert.equal(archer.knife, true);

  const full = drill('tiger', 'archer', 1.45, true);
  const answer = createBrain(full.men[1], { level: .55, rng: () => .01 }).think(full, TICK);
  assert.equal(answer.skill, 1);
  assert.ok(!answer.swap && !answer.attack);
});

test('ranged movement preserves distance, a switch waits until a free tick', () => {
  const g = drill('vanguard', 'archer', 5);
  const m = g.men[1], mind = createBrain(m, { level: .55, rng: () => .5 });
  const shot = mind.think(g, TICK);
  assert.ok(shot.attack && shot.move[1] < 0);
  m.act = { kind: 'recover', t: 0, time: .1 };
  g.hero.z = m.z + 1.2;
  assert.ok(!mind.think(g, TICK).swap);
  m.act = null;
  assert.ok(mind.think(g, TICK).swap);
});

test('on foot a rider can ask for a mount and walk to its actual position', () => {
  const g = createFight({ hero: { regiment: 'tiger' }, foes: [{ regiment: 'plume', mounted: false }], precision: true });
  const m = g.men[1];
  m.horse.x = m.x + 5;
  const command = createBrain(m, { level: .55, rng: () => .5 }).think(g, TICK);
  assert.ok(command.call);
  assert.deepEqual(command.move, [1, 0]);
});

test('foot rivals choose a gap for their own sampled paths', () => {
  for (const [role, dist] of [['vanguard', 2.19], ['plume', 2.48], ['archer', 1.24]]) {
    const g = createFight({ hero: { regiment: 'tiger', at: [0, dist] },
      foes: [{ regiment: role, mounted: false, at: [0, 0] }], precision: true, sparring: true });
    const rival = g.men[1];
    if (role === 'archer') rival.knife = true;
    const brain = createBrain(rival, { level: .55, rng: () => .01 });
    assert.ok(brain.think(g, TICK).attack, role + ' in reach');
    g.hero.z += .42;
    assert.ok(!brain.think(g, TICK).attack, role + ' out of reach');
  }
});

test('all five drill roles, including mirror opponents, resolve without invalid actions', () => {
  for (const a of ORDER) for (const b of ORDER) {
    const gap = [a,b].includes('plume') ? 11 : [a,b].includes('archer') ? 9 : 5.8;
    const g = drill(a,b,gap);
    const minds = createBrains(g, {hero: true, level: .55});
    const label = a + ' / ' + b;
    while (!g.over && g.time < 150) {
      const hero = minds.hero.think(g, TICK), foe0 = minds.foe0.think(g, TICK);
      for (const order of [hero, foe0]) {
        assert.ok(Number.isFinite(order.move[0] + order.move[1]), label);
        assert.ok(order.skill < 0 && !order.kick && !order.art && !order.offArt, label);
      }
      step(g, {hero, foe0});
    }
    assert.ok(g.over, label);
  }
});

test('between groups the auto player leaves the depot ramp and wakes the next sentry in person', async () => {
  await import('../vendor/node-register.mjs');
  const { describePlace } = await import('../src/view/stage.mjs');
  const { place } = describePlace('depot');
  const g = createFight({hero: {regiment: 'archer', at: [-11.875, 1.705]},
    foes: [{regiment: 'plume', at: [1.5, -5.6], rank: 'troop', wakeZ: -1}],
    precision: true, place, exit: place.exit});
  const mind = createBrain(g.hero, {level: .7, rng: g.rng});
  while (g.men[1].waiting && g.time < 15) {
    const order = mind.think(g, TICK);
    assert.ok(!order.attack && order.skill < 0);
    step(g, {hero: order});
  }
  assert.ok(!g.men[1].waiting && g.hero.z <= -1);
  assert.equal(g.men[1].hp, g.men[1].maxHp);
});

test('an automated player reaches each real extraction gate after the last exchange', async () => {
  await import('../vendor/node-register.mjs');
  const { describePlace } = await import('../src/view/stage.mjs');
  for (const name of ['pass', 'depot', 'citadel']) {
    const { place } = describePlace(name);
    for (const regiment of ORDER) {
      const g = createFight({hero: {regiment, at: [place.spawn.x, place.spawn.z]}, foes: [],
        precision: true, place, exit: place.exit});
      const mind = createBrain(g.hero, {level: .7, rng: g.rng});
      while (g.time < 15 && !g.over) step(g, {hero: mind.think(g, TICK)});
      assert.equal(g.over, 'won', name + ' ' + regiment);
    }
  }
});
