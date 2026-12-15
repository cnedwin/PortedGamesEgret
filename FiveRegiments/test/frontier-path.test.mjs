import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planExpedition } from '../src/sim/expedition.mjs';
import { TICK } from '../src/sim/fight.mjs';
import { ORDER } from '../src/sim/regiments.mjs';
import { patrol } from './expedition-patrol.mjs';

function clearPass(stage, regiment, seed) {
  const { game, tick } = patrol(regiment, stage, seed);
  for (let i = 0; !game.over && i <= stage.mission.limit / TICK; i++) tick();
  assert.ok(game.over, 'a stalled encounter must end at the deadline');
  return game.over === 'won';
}

for (const veteran of [false, true]) {
  const seeds = veteran ? [1, 2, 3, 4, 5, 6] : [1, 2, 3];
  for (const stage of planExpedition({ campaign: 'frontier', veteran })) {
    test(`all five regiments can complete ${stage.place} on ${veteran ? 'Veteran' : 'March'}`, () => {
      const blocked = ORDER.filter(id => !seeds.some(seed => clearPass(stage, id, seed)));
      assert.deepEqual(blocked, []);
    });
  }
}
