import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BARS, settle } from '../src/rules/arena.mjs';
import { createJourneyGame } from '../src/rules/journey.mjs';
import { begin, createGame, quiet, spawn, step } from '../src/rules/game.mjs';
import { FOES, HERO } from '../src/rules/tune.mjs';
import { createJourneyBot } from './journey-bot.mjs';

const tick = 1 / 60;
const living = game => game.foes.filter(foe => foe.state !== 'dead' && foe.state !== 'wait');
const types = (events, type) => events.filter(event => event.type === type);

// No state edits or clock shortcuts on complete routes, including the failed attempt.
function play(game, bot, observe = () => {}) {
  const events = [], seen = new Set();
  begin(game);
  assert.equal(game.cine, 0);
  for (let frame = 0; frame < 120 * 60 && !game.over; frame++) {
    const before = game.journey.progress;
    const next = step(game, bot(game), tick);
    assert.ok(game.journey.progress >= before && game.journey.progress <= 1);
    assert.equal(game.cine, 0);
    for (const foe of game.foes) if (!seen.has(foe.id)) {
      seen.add(foe.id);
      const p = { x: foe.x, z: foe.z };
      const checked = settle({ ...p }, foe.sheet.radius, [game.journey.courtBar ?? BARS.gate]);
      assert.ok(Math.hypot(checked.x - p.x, checked.z - p.z) < 0.001, 'spawn clear of obstacles');
    }
    for (const e of next) {
      events.push(e);
      observe(e, game);
    }
  }
  assert.ok(game.over, game.journey.objective);
  assert.ok(!events.some(e => ['cine', 'stage', 'party', 'revive', 'over'].includes(e.type)));
  assert.equal(types(events, 'journeyWin').length + types(events, 'journeyFail').length, 1);
  const end = game.time;
  for (let i = 0; i < 5; i++) assert.deepEqual(step(game, quiet(), tick), []);
  assert.equal(game.time, end);
  return events;
}

function win(chapter, seed, options = {}, observe) {
  const game = createJourneyGame(seed, { chapter, ...options });
  const events = play(game, createJourneyBot(options), observe);
  assert.equal(game.stage, 'done');
  assert.equal(game.journey.progress, 1);
  assert.equal(types(events, 'journeyWin')[0].chapter, chapter);
  assert.equal(types(events, 'journeyLetter').length, Number(game.journey.letter));
  assert.ok(game.hero.hp > 0);
  return { game, events };
}

test('each journey begins with only the carried lessons, accessible markers and a dormant boss', () => {
  const boons = ['sharp', 'keen', 'sharp', 'missing', 'toString'];
  for (const chapter of [2, 3, 4]) {
    const game = createJourneyGame(1, { chapter, boons });
    assert.equal(game.mode, 'journey');
    assert.equal(game.stage, 'yard');
    assert.equal(game.journey.hunt, false);
    assert.equal(game.journey.vow, 'guard');
    assert.equal(game.boss.state, 'wait');
    assert.ok(!game.foes.includes(game.boss));
    assert.deepEqual(game.boons, ['sharp', 'keen']);
    assert.equal(game.hero.power, 1.2);
    assert.equal(game.hero.keen, 1.5);
    assert.equal(game.journey.markers.filter(marker => marker.kind === 'letter').length, 1);
    for (const { x, z } of [game.hero, ...game.journey.markers])
      assert.deepEqual(settle({ x, z }, HERO.radius, [game.journey.courtBar ?? BARS.gate]), { x, z });
  }
  assert.equal(boons.length, 5);
  assert.throws(() => createJourneyGame(1, { chapter: 1 }), RangeError);
  assert.throws(() => createJourneyGame(1, { chapter: 2, vow: 'missing' }), RangeError);
});

test('the courier waits outside reach and at roadblocks; the lookout calls at most one extra patrol', () => {
  const waiting = createJourneyGame(3, { chapter: 2 });
  const [lamp] = waiting.journey.markers;
  for (let i = 0; i < 120; i++) step(waiting, quiet(), tick);
  assert.ok(lamp.z < 14 && lamp.z > 11);
  const stopped = lamp.z;
  for (let i = 0; i < 120; i++) step(waiting, quiet(), tick);
  assert.equal(lamp.z, stopped);
  const { game, events } = win(2, 3, { letters: false });
  assert.deepEqual(types(events, 'journeyObjective').map(e => e.objective),
    ['intercept', 'escort', 'intercept', 'escort', 'signal', 'intercept', 'escort', 'done']);
  assert.equal(game.journey.markers[0].z, 0);
  assert.ok(game.journey.exposure < 1);
  assert.equal(types(events, 'death').length, 9);
  assert.ok(types(events, 'boon').length > 0);
  // With mobile cuts, seed 5 now reaches the lookout before the alarm.
  // Keep that route covered and play a second seed that summons reinforcements.
  const flank = win(2, 5, { letters: false });
  assert.ok(flank.game.journey.exposure < 1);
  assert.equal(types(flank.events, 'death').length, 9);
  const late = win(2, 7, { letters: false });
  assert.equal(late.game.journey.exposure, 1);
  assert.equal(types(late.events, 'death').length, 11);
});

test('the first bank determines the patrol; the last draws a telegraphed fire volley and permits escape', () => {
  for (const eastFirst of [false, true]) {
    let patrol, warned = false;
    const { game, events } = win(3, 7, { eastFirst }, (event, state) => {
      if (event.type === 'journeyMarker' && state.journey.order.length === 1) {
        patrol = living(state).map(foe => foe.kind);
        assert.ok(!state.journey.markers.find(m => m.id === 'ferry').active);
      }
      if (state.journey.objective === 'ferry' && event.type === 'windup' && event.move.name === 'volley') {
        assert.ok(event.time >= 1 && event.move.unblockable && state.rule.fireArrows);
        warned = true;
      }
    });
    assert.deepEqual(patrol, eastFirst ? ['shield', 'blade'] : ['bow', 'bow']);
    assert.deepEqual(game.journey.order, eastFirst ? ['east', 'west'] : ['west', 'east']);
    assert.deepEqual(types(events, 'journeyMarker').map(e => e.id), [...game.journey.order, 'ferry']);
    assert.ok(warned && types(events, 'slip').length && living(game).length);
  }
});

test('the court stays closed beside the lions even during a dodge', () => {
  const game = createJourneyGame(1, { chapter: 4 });
  for (let i = 0; i < 75; i++) step(game, { ...quiet(), mx: 1 }, tick);
  assert.ok(game.hero.x > 6);
  for (let i = 0; i < 60; i++) step(game, { ...quiet(), mz: 1, dodge: i === 0 }, tick);
  assert.ok(game.hero.z < BARS.court.az - BARS.court.r);
  assert.equal(BARS.court.bx, 3);
});

test('the two formations precede Han Shuo, with his own charge, fire phase and bounded health scaling', () => {
  const { game, events } = win(4, 7, { boons: ['sharp', 'keen', 'parryWine', 'ram', 'fiveStars', 'slipBreak', 'fireCut'] }, (e, state) => {
    if (e.type !== 'journeyObjective') return;
    if (e.objective === 'arrows') assert.equal(state.boss.state, 'wait');
    if (e.objective === 'duel') {
      assert.deepEqual(living(state), [state.boss]);
      assert.equal(state.stage, 'boss');
    }
    if (e.objective === 'fury') {
      assert.ok(state.boss.hp <= state.boss.maxHp / 2);
      assert.equal(state.boss.elite, 'ember');
    }
  });
  assert.deepEqual(types(events, 'journeyMarker').map(e => e.id), ['shield', 'arrow']);
  assert.deepEqual(types(events, 'journeyObjective').map(e => e.objective), ['arrows', 'duel', 'fury', 'done']);
  assert.equal(game.boss.sheet.name, '韩朔');
  assert.equal(game.boss.sheet.title, '追兵都头');
  assert.equal(game.boss.sheet.moves.lunge.next, 'sweep');
  assert.equal(game.boss.maxHp, Math.round(FOES.lu.hp * 1.12));
  assert.equal(game.boss.state, 'dead');
});

test('all chapters allow either a detour for the letter or a full win without it', () => {
  for (const chapter of [2, 3, 4]) for (const letters of [false, true]) {
    const { game, events } = win(chapter, 3, { letters });
    assert.equal(game.journey.letter, letters);
    assert.equal(types(events, 'journeyWin')[0].letter, letters);
  }
});

test('a fall ends the attempt once after the fall animation; retry starts with fresh enemies and no progress', () => {
  const options = { chapter: 3, vow: 'pursuit', boons: ['keen'] };
  const game = createJourneyGame(9, options);
  let fall = 0;
  const events = play(game, quiet, (event, state) => {
    if (event.type === 'fall') fall = state.time;
  });
  assert.ok(fall && game.time - fall > 3.3);
  assert.equal(game.hero.state, 'dead');
  assert.equal(types(events, 'journeyFail').length, 1);
  const retry = createJourneyGame(9, options);
  assert.equal(retry.hero.hp, HERO.hp);
  assert.equal(retry.journey.progress, 0);
  assert.deepEqual(retry.boons, ['keen']);
  assert.ok(retry.foes.every(foe => !game.foes.includes(foe) && foe.hp === foe.maxHp));
  assert.equal(types(play(retry, createJourneyBot()), 'journeyWin').length, 1);
});

// Focused contact fixtures isolate one real strike from a blade in the quiet opening.
function contact(vow, action, hunt = false, hp = 80, will = 0) {
  const game = createJourneyGame(1, { chapter: 2, vow, hunt });
  const blade = spawn(game, 'blade', 0, 14);
  blade.pause = 0;
  game.hero.hp = hp;
  game.hero.will = will;
  game.hero.starsWait = 5;
  if (action === 'death') blade.hp = 1;
  for (let i = 0; i < 120; i++) {
    const input = quiet();
    const close = blade.state === 'strike' || (blade.state === 'windup' && blade.move.windup - blade.t < 0.1);
    input.attack = action === 'death';
    input.guard = action === 'block' || (action === 'parry' && close);
    input.dodge = action === 'slip' && close;
    if (step(game, input, tick).some(event => event.type === action)) return game.hero;
  }
  assert.fail(action);
}

test('vows reward a perfect guard or a kill and never exceed a full bar', () => {
  assert.equal(contact('guard', 'parry').hp, 88);
  assert.equal(contact('guard', 'parry', false, 118).hp, HERO.hp);
  assert.equal(contact('guard', 'block').hp, 80);
  assert.equal(contact('pursuit', 'parry').hp, 80);
  assert.equal(contact('pursuit', 'death').will, contact('guard', 'death').will + 12);
  assert.equal(contact('pursuit', 'death', false, 80, 80).will, HERO.will);
});

test('the hunt changes patrols and combos, and a perfect dodge readies Stars only on a hunt', () => {
  assert.ok(contact('guard', 'slip').starsWait > 0);
  assert.equal(contact('guard', 'slip', true).starsWait, 0);
  for (const chapter of [2, 3, 4]) {
    const { game } = win(chapter, 4, { hunt: true, vow: 'pursuit' });
    assert.ok(game.foes.some(foe => foe.elite === 'swift'));
    if (chapter === 4) assert.equal(game.boss.sheet.moves.twinEnd.next, 'slam');
  }
  const classic = createGame(4), yard = createGame(4, { mode: 'yard' });
  begin(classic);
  assert.equal(classic.events[0].type, 'cine');
  assert.equal(classic.boss.sheet.name, '陆谦');
  assert.equal(classic.boss.sheet.moves.lunge.next, undefined);
  assert.equal(classic.boss.sheet.moves.twinEnd.next, undefined);
  assert.equal(classic.journey, undefined);
  assert.equal(yard.journey, undefined);
  assert.equal(yard.waveWait, 2.2);
});
