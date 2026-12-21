import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMatch, startHand, kindOf } from '../src/sim/game.mjs';
import { pickTrial, trialDiscards } from '../src/sim/trial.mjs';

test('the same hand sees one fewer copy after a public discard, including a claimed tile only once', () => {
  const match = createMatch({ seed: 1 });
  const { players } = startHand(match);
  const mine = [4, 5, 9, 10, 11, 12, 13, 14, 18, 19, 20, 26, 26, 26, 30, 30, 31];
  players[0].hand = mine.map((kind, i) => kind * 4 + i - mine.indexOf(kind));
  const plan = () => trialDiscards(match, [124])[0];
  const first = plan();
  assert.deepEqual(first.draws, [{ tile: 3, unseen: 4 }, { tile: 6, unseen: 4 }]);
  assert.equal(first.shanten, 0);
  assert.equal(first.reason, 'trialHonour');
  players[1].discards.push({ id: 12 });
  assert.equal(plan().total, 7);
  players[1].discards[0].taken = true;
  players[2].melds.push({ type: 'pong', how: 'open', tiles: [12, 13, 14] });
  assert.equal(plan().total, 5);
  players[3].discards.push({ id: 15 });
  assert.deepEqual(plan().draws, [{ tile: 6, unseen: 4 }]);
});

test('trial is pure and invariant under hidden hand, concealed kong and wall changes', () => {
  const match = createMatch({ seed: 12 });
  const { players, wall, front } = startHand(match);
  const original = structuredClone(match.hand);
  const choice = players[0].hand.slice(0, 2);
  const first = trialDiscards(match, choice);
  assert.deepEqual(match.hand, original);
  assert.deepEqual(first.map(p => p.reason), ['trialGap', 'trialPair']);
  [players[1].hand[0], wall[front]] = [wall[front], players[1].hand[0]];
  [players[2].hand, players[3].hand] = [players[3].hand, players[2].hand];
  players[2].melds.push({ how: 'closed', type: 'kong', tiles: [0, 1, 2, 3] });
  assert.deepEqual(trialDiscards(match, choice), first);
  for (const p of first) {
    assert.equal(p.total, p.draws.reduce((sum, d) => sum + d.unseen, 0));
    for (const d of p.draws) assert.equal(d.unseen, 4 - players[0].hand.filter(id => kindOf(id) === d.tile).length);
  }
});

test('tapping the same kind unpins it and a third kind replaces B only', () => {
  assert.deepEqual(pickTrial([1], 2), []);
  assert.deepEqual(pickTrial([1, 5], 9), [1, 9]);
  assert.deepEqual(pickTrial([1, 5], 3), [5]);
});
