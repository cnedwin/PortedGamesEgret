import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOMB, RAINBOW, ROW, WILD } from '../src/core/board.mjs';
import { canPlay, createBattle, ENERGY_CAP, forecastSwap, movesFrom, nextForecast,
  previewSwap, previewUnlocks, swapAndSettle } from '../src/core/battle.mjs';
import { forecastWords } from '../src/ui/forecast.mjs';

function state(battle) {
  return JSON.stringify({ ...battle, rng: battle.rng.snapshot() });
}

function check(make, from, to) {
  const source = make(), actual = make();
  const before = state(source);
  assert.equal(before, state(actual));
  const move = forecastSwap(source, from, to);
  const events = swapAndSettle(actual, from, to);
  assert.equal(state(source), before);
  assert.ok(move);
  const waves = events.filter(e => e.type === 'clearStep');
  assert.deepEqual(move.first, waves[0].cleared.map(c => c.index));
  assert.equal(move.total, waves.reduce((n, wave) => n + wave.cleared.length, 0));
  assert.equal(move.chain, waves.length);
  for (const [key, value] of Object.entries(source.energy)) {
    assert.equal(move.gains[key], actual.energy[key] - value);
  }
  assert.deepEqual(move.unlocks, actual.hand.filter(c => !canPlay(source,c.uid) && canPlay(actual,c.uid)).map(c => c.uid));
  assert.deepEqual(previewUnlocks(source, from, to), move.unlocks);
  assert.deepEqual(previewSwap(source, from, to), move.first);
  assert.equal(state(source), before);
  swapAndSettle(source, from, to);
  assert.equal(state(source), state(actual), 'forecast must not change the random stream, hand, turn or board');
  return move;
}

test('scan cycles through the legal edges exactly once and never wraps a row', () => {
  const battle = createBattle({ seed:7 }), before = state(battle);
  const expected = [];
  for (let from = 0; from < 49; from++) {
    for (const to of [from + 1, from + 7]) {
      if (to >= 49 || (to === from + 1 && from % 7 === 6)) continue;
      const independently = createBattle({seed:7});
      if (swapAndSettle(independently, from, to)) expected.push([from,to]);
    }
  }
  assert.ok(expected.length >= 2);
  let previous;
  for (const pair of [...expected,expected[0]]) {
    previous = nextForecast(battle, previous);
    assert.deepEqual([previous.from,previous.to],pair);
    assert.ok(movesFrom(battle, pair[0]).includes(pair[1]));
    assert.ok(movesFrom(battle, pair[1]).includes(pair[0]));
  }
  assert.equal(state(battle), before);
  assert.deepEqual(movesFrom(battle,-1),[]);
  assert.deepEqual(movesFrom(battle,49),[]);
  assert.equal(forecastSwap(battle,6,7),null);
  battle.steps = 0;
  assert.equal(nextForecast(battle),null);
  assert.equal(forecastSwap(battle,4,5),null);
  assert.deepEqual(movesFrom(battle,4),[]);
});

test('forecast agrees with real cascades in either direction across twenty opening boards', () => {
  let longest = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const make = () => createBattle({seed});
    const move = nextForecast(make());
    for (const pair of [[move.from,move.to],[move.to,move.from]]) {
      longest = Math.max(longest, check(make, ...pair).chain);
    }
  }
  assert.ok(longest > 1);
});

test('full energy, simultaneous specials, flood and star discounts never leak from a forecast', () => {
  const capped = check(() => {
    const battle = createBattle({seed:7});
    battle.energy.fire = ENERGY_CAP;
    return battle;
  }, 4, 5);
  assert.equal(capped.gains.fire,0);
  assert.deepEqual(capped.unlocks,[]);
  const combo = check(() => {
    const battle = createBattle({seed:7});
    battle.board.special[4] = BOMB;
    battle.board.special[5] = ROW;
    return battle;
  },4,5);
  assert.equal(combo.first.length,49);
  const special = check(() => {
    const battle = createBattle({seed:7});
    battle.bonds = ['starlane'];
    battle.hand[0].cost = 2;
    battle.energy.fire = 1;
    battle.board.special[4] = RAINBOW;
    battle.board.kind[4] = WILD;
    battle.floodKind = 3;
    return battle;
  },4,5);
  assert.ok(special.unlocks.length >= 1);
});

test('both labels identify source coordinates, direction, actual gains and unlocked count', () => {
  const battle = createBattle({seed:7});
  const move = nextForecast(battle);
  const chinese = forecastWords(false).detail(move, battle.board);
  const english = forecastWords(true).detail(move, battle.board);
  assert.match(chinese.label, /第1行第5列向右.*火\+1.*1张/);
  assert.match(english.label, /row 1 column 5 right.*Fire\+1.*unlock 1/);
  assert.match(forecastWords(true).detail(forecastSwap(battle,5,4),battle.board).label, /row 1 column 6 left/);
});
