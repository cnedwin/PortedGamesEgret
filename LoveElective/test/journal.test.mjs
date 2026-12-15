import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.mjs';
import { QUESTS } from '../src/data/quests.mjs';

test('reading the journal reflects each kind of goal without changing the term', () => {
  const s = sim.newGame({seed: 9});
  s.day = 26;
  s.counters.work = 3;
  s.girls.bailu.aff = 32;
  s.girls.linxia.aff = 78;
  s.bag.cocoa = 2;
  s.visited = {gate: true, library: true};
  const before = sim.serialize(s);
  const checks = [
    [{count: ['work', 2]}, 3, 2],
    [{stat: ['charmTotal', 50]}, sim.charmTotal(s), 50],
    [{style: ['preppy', 6]}, sim.outfitStyles(s.hero.wear).preppy ?? 0, 6],
    [{aff: ['any', 75]}, 78, 75],
    [{aff: ['bailu', 35]}, 32, 35],
    [{own: ['cocoa', 1]}, 2, 1],
    [{places: 6}, 2, 6],
    [{clothes: 9}, Object.keys(s.hero.owned).length, 9],
  ];
  for (const [need, value, goal] of checks) {
    assert.deepEqual(sim.questProgress(s, need), {value, goal});
  }
  for (const q of QUESTS) {
    const {value, goal} = sim.questProgress(s, q.need);
    assert.ok(Number.isFinite(value) && value >= 0 && goal > 0, q.id);
    if (sim.questState(s, q) !== 'hidden') {
      assert.equal(sim.questState(s, q), value >= goal ? 'ready' : 'open', q.id);
    }
  }
  assert.equal(sim.serialize(s), before);
});

test('the tour unlocks on the sixth distinct stop and pays only once across reloads', () => {
  const s = sim.newGame({seed: 9});
  const tour = QUESTS.find(q => q.id === 'tour');
  for (const place of ['gate','classroom','dorm','library','artroom','dorm']) s.visited[place] = true;
  assert.deepEqual(sim.questProgress(s, tour.need), {value: 5, goal: 6});
  assert.equal(sim.claim(s, tour.id), null);
  s.visited.field = true;
  assert.equal(sim.questState(s, tour), 'ready');
  const startingMoney = s.money;
  assert.deepEqual(sim.claim(s, tour.id), tour.reward);
  const resumed = sim.deserialize(sim.serialize(s));
  assert.equal(sim.questState(resumed, tour), 'done');
  assert.equal(sim.claim(resumed, tour.id), null);
  assert.equal(resumed.money, startingMoney + tour.reward.money);
});
