import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBrains } from '../src/sim/brain.mjs';
import { createFight, step, TICK } from '../src/sim/fight.mjs';
import { drillCommand } from '../src/sim/sparring.mjs';

const roles = ['yulin', 'tiger'];
const seeds = Array.from({ length: 40 }, (_, i) => i + 1);

// Approach from the normal drill distance with a single uninterrupted press.
// Observe the rival's public commands and actual jump events, not its internal plan.
function approach(regiment, seed, ticks, directionAt) {
  const game = createFight({
    hero: { regiment, at: [0, 2.35], turn: 14 },
    foes: [{ regiment: regiment === 'tiger' ? 'yulin' : 'tiger', at: [0, -2.35] }],
    precision: true, sparring: true, seed
  });
  const [player, rival] = game.men;
  const brain = createBrains(game, { level: .55 }).foe0;
  const guards = [], jumps = [];
  for (let i = 0; i < ticks; i++) {
    const face = Math.atan2(rival.x - player.x, rival.z - player.z);
    const direction = directionAt(i), line = direction.at(-1);
    const hero = { face, move: [Math.sin(face), Math.cos(face)], line, direction,
      attack: true, meleeDown: i === 0, meleeRelease: true, meleeLine: line, meleeDirection: direction };
    const foe0 = drillCommand(brain.think(game, TICK));
    guards.push(foe0.guard ? foe0.guardDirection : null);
    const events = step(game, { hero, foe0 });
    if (!player.act?.awaitingRelease) break;
    if (events.some(e => e.who === rival.id && e.type === 'step')) jumps.push(i);
  }
  return { guards, jumps };
}

test('either stance can be recognised while the player holds at the preparation cap', () => {
  for (const role of roles) {
    const reads = seeds.filter(seed => approach(role, seed, 60, () => 'UR').guards.includes('UL'));
    assert.ok(reads.length > 0, role + ' never drew a matching diagonal response');
  }
});

test('one held action cannot drive a loop of successful evasions', () => {
  let jumps = 0;
  for (const role of roles) for (const seed of seeds) {
    const trial = approach(role, seed, 180, () => 'O');
    assert.ok(trial.jumps.length <= 1, [role, seed, trial.jumps].join(' '));
    jumps += trial.jumps.length;
  }
  assert.ok(jumps > 0, 'sample should include an evasive response');
});

test('a redirect one tick before a read cannot change that read immediately', () => {
  let pairs = 0;
  for (const role of roles) for (const seed of seeds) {
    const tick = approach(role, seed, 60, () => 'UR').guards.indexOf('UL');
    if (tick <= 0) continue;
    // Both histories are identical until one tick before a known response.
    const twin = approach(role, seed, tick + 1, i => i < tick - 1 ? 'UR' : 'DR');
    assert.equal(twin.guards[tick], 'UL', [role, seed, tick].join(' '));
    pairs++;
  }
  assert.ok(pairs > 0, 'sample should contain paired reads');
});
