import '../vendor/node-register.mjs';
import { createBrain } from '../src/sim/brain.mjs';
import { createFight, step, TICK } from '../src/sim/fight.mjs';
import { paired } from '../src/sim/precision.mjs';
import { playerLoadout } from '../src/sim/regiments.mjs';
const { describePlace } = await import('../src/view/stage.mjs');

// Match the desktop game's order of commands and difficulty. Use the actual
// collision geometry and no supplies, with no changes to movement or damage.
export function patrol(regiment, stage, seed = 1) {
  const { place } = describePlace(stage.place);
  const precision = paired(regiment);
  const game = createFight({
    hero: { ...playerLoadout(regiment), turn: 14, at: [place.spawn.x, place.spawn.z] },
    foes: stage.units, place, exit: place.exit, mission: stage.mission, seed, precision, buffered: precision, buffer: .1
  });
  const minds = game.men.slice(1).concat(game.hero).map(man => {
    const level = man === game.hero ? .7 : man.rank === 'troop' ? Math.min(.42, stage.level) : stage.level + .14;
    return [man.id, createBrain(man, { level, rng: game.rng })];
  });
  function tick() {
    const input = {};
    for (const [id, mind] of minds) input[id] = mind.think(game, TICK);
    return step(game, input);
  }
  return { game, tick };
}
