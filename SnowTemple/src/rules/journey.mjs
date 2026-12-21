// The road beyond the temple. Encounters use the ordinary combatants and drops.
// The commander stays out of the actor list until the last formation breaks.
import { BARS } from './arena.mjs';
import { FOES } from './tune.mjs';

import { BOONS } from './boons.mjs';
import { grant, prepareGame, spawn } from './game.mjs';

// Keep the original one-chapter rules usable by the small offline runtime.
const encounter = Object.freeze({ stepJourney, commanderMove });
/** Each attempt carries only the lessons the player brought into this chapter. */
export function createJourneyGame(seed = 7, { chapter, boons = [], vow = 'guard', tier = 1, hunt = false } = {}) {
  const game = prepareGame(seed, tier, 'journey');
  for (const id of boons) if (Object.hasOwn(BOONS, id)) grant(game, id);
  game.encounter = encounter;
  startJourney(game, chapter, vow, hunt, spawn);
  return game;
}

const mark = (id, kind, x, z, r, active = true) => ({ id, kind, x, z, r, active, complete: false, progress: 0 });
const inside = (hero, target) => Math.hypot(hero.x - target.x, hero.z - target.z) <= target.r;
const advance = (value, increment) => value + increment >= 1 - 1e-9 ? 1 : value + increment;

function objective(game, next) {
  game.journey.objective = next;
  game.events.push({ type: 'journeyObjective', chapter: game.journey.chapter, objective: next });
}

function complete(game, target) {
  target.active = false;
  target.complete = true;
  target.progress = 1;
  const { chapter } = game.journey;
  if (target.kind === 'letter') {
    game.journey.letter = true;
    game.events.push({ type: 'journeyLetter', chapter, x: target.x, z: target.z });
  } else game.events.push({ type: 'journeyMarker', chapter, id: target.id, x: target.x, z: target.z });
}

function finish(game) {
  game.over = true;
  game.stage = 'done';
  game.journey.progress = 1;
  objective(game, 'done');
  game.events.push({ type: 'journeyWin', chapter: game.journey.chapter, letter: game.journey.letter });
}

export function startJourney(game, chapter, vow, hunt, spawn) {
  if (![2, 3, 4].includes(chapter)) throw new RangeError('Unknown journey chapter');
  if (vow !== 'guard' && vow !== 'pursuit') throw new RangeError('Unknown journey vow');
  game.stage = 'yard';
  const journey = { chapter, vow, hunt, progress: 0, markers: [], letter: false, order: [] };
  game.journey = journey;
  if (chapter === 2) {
    game.hero.z = 16;
    journey.objective = 'escort';
    journey.ambush = 0;
    journey.exposure = 0;
    journey.markers.push(mark('courier', 'escort', 0, 14, 3.5), mark('letter', 'letter', -8, 2, 1.8));
  } else if (chapter === 3) {
    game.hero.z = 14;
    journey.objective = 'beacons';
    journey.markers.push(mark('west', 'beacon', -8, 6, 2), mark('east', 'beacon', 8, 6, 2),
      mark('ferry', 'escort', 0, -5, 2.5, false), mark('letter', 'letter', 7, -1, 1.8));
    spawn(game, 'blade', -2, 9, hunt ? 'swift' : null);
    spawn(game, 'blade', 2, 9, hunt ? 'ember' : null);
  } else {
    game.hero.z = -22;
    game.bars.gate = false;
    game.bars.court = true;
    // This chapter has no approach road. Close the gaps beside the two stone lions.
    journey.courtBar = { ...BARS.court, ax: -11, bx: 11 };
    journey.objective = 'seals';
    journey.markers.push(mark('shield', 'seal', -6, -28, 2.8), mark('arrow', 'seal', 6, -28, 2.8, false),
      mark('letter', 'letter', -6, -34, 1.8));
    const { moves } = FOES.lu;
    game.boss.sheet = {
      ...FOES.lu, name: '韩朔', title: '追兵都头',
      // Commit to the charge, then turn for a broad cut. Parrying stops the chain.
      moves: { ...moves, lunge: { ...moves.lunge, next: 'sweep' } }
    };
    if (hunt) game.boss.sheet.moves.twinEnd = { ...moves.twinEnd, next: 'slam' };
    spawn(game, 'shield', -6, -28).formation = 'shield';
    spawn(game, 'blade', -4, -26, 'iron').formation = 'shield';
    spawn(game, 'blade', -8, -29).formation = 'shield';
    if (hunt) spawn(game, 'bow', -3, -32, 'swift').formation = 'shield';
  }
}

const roadblocks = [
  { z: 11, guards: [['blade', -4, 8], ['blade', 4, 8], ['bow', 0, 3]], hunt: 'swift' },
  { z: 6.5, guards: [['shield', 0, 1], ['blade', 6, 5], ['bow', -7, 3]], hunt: 'ember' },
  { z: 2, guards: [['bow', 1, -5], ['blade', -4, -1, 'ember'], ['blade', 5, 0]], hunt: 'swift' }
];

function escort(game, dt, spawn) {
  const j = game.journey, lamp = j.markers[0];
  // The last lookout can signal for help. Shelter the flame or catch the lookout
  // first. Losing the race adds one patrol, never a restart or a stranded lamp.
  if (j.objective === 'signal') {
    if (!game.foes.some(foe => foe.kind === 'bow' && foe.state !== 'dead')) objective(game, 'intercept');
    else if (!inside(game.hero, lamp)) {
      j.exposure = advance(j.exposure, dt / 5);
      if (j.exposure === 1) {
        spawn(game, 'blade', -6, 1, 'swift');
        spawn(game, 'shield', 1, -4);
        objective(game, 'intercept');
      }
    }
    return;
  }
  if (j.objective === 'intercept') {
    if (game.foes.every(foe => foe.state === 'dead')) objective(game, 'escort');
    return;
  }
  if (!inside(game.hero, lamp)) return;
  const stop = roadblocks[j.ambush];
  lamp.z = Math.max(stop?.z ?? 0, lamp.z - 1.55 * dt);
  j.progress = lamp.progress = 1 - lamp.z / 14;
  if (stop && lamp.z === stop.z) {
    for (const [index, [kind, x, z, elite]] of stop.guards.entries()) {
      const guard = spawn(game, kind, x, z, j.hunt && index === 0 ? stop.hunt : elite);
      if (j.ambush === 0) guard.party = 0;
    }
    j.ambush++;
    objective(game, j.ambush === roadblocks.length ? 'signal' : 'intercept');
  } else if (lamp.z === 0) {
    complete(game, lamp);
    finish(game);
  }
}

// The first light brings the patrol on that bank. The last reaches the force
// guarding the boat. The player may leave them on the shore and take the ferry.
function pursuit(game, spawn, bank, first) {
  const { hunt } = game.journey;
  if (first && bank === 'west') {
    spawn(game, 'bow', -6, -2, 'swift');
    spawn(game, 'bow', 1, 2);
    if (hunt) spawn(game, 'blade', -3, 8, 'ember');
  } else if (first) {
    spawn(game, 'shield', 3, 6, 'iron');
    spawn(game, 'blade', 7, 1, hunt ? 'ember' : null);
  } else {
    // Open with the bowman's ordinary third attack. Its tracking disc locks
    // before the volley lands, and leaves the same avoidable fire as a fire arrow.
    game.rule.fireArrows = true;
    const west = bank === 'west';
    const archer = spawn(game, 'bow', west ? -6 : 6, -2, hunt ? 'swift' : null);
    archer.count = 2;
    archer.pause = 0.45;
    if (west) {
      spawn(game, 'bow', 2, -2);
      spawn(game, 'blade', -2, 1, hunt ? 'ember' : null);
    } else {
      spawn(game, 'shield', 0, -3, hunt ? 'iron' : null);
      spawn(game, 'blade', -3, 1, 'swift');
    }
  }
}

function crossing(game, dt, spawn) {
  const j = game.journey, [west, east, ferry] = j.markers;
  if (ferry.active) {
    if (inside(game.hero, ferry)) {
      ferry.progress = advance(ferry.progress, dt);
      if (ferry.progress === 1) {
        complete(game, ferry);
        finish(game);
      }
    }
  } else {
    for (const lamp of [west, east]) {
      if (!lamp.active || !inside(game.hero, lamp)) continue;
      // Keep the spark if a hit or a dodge carries the player out of the circle.
      lamp.progress = advance(lamp.progress, dt / 1.5);
      if (lamp.progress < 1) continue;
      complete(game, lamp);
      j.order.push(lamp.id);
      pursuit(game, spawn, lamp.id, j.order.length === 1);
      if (j.order.length === 2) {
        ferry.active = true;
        objective(game, 'ferry');
      }
    }
  }
  j.progress = (west.progress + east.progress + ferry.progress) / 3;
}

export function commanderMove(foe, distance) {
  const burning = foe.phase === 2;
  const index = foe.count++;
  if (distance > 6.5) return burning && index % 2 === 0 ? 'fire' : 'lunge';
  const cycle = burning ? ['wheel', 'twin', 'fire', 'lunge'] : ['lunge', 'slam', 'twin', 'sweep'];
  return cycle[index % cycle.length];
}

function court(game, spawn) {
  const j = game.journey, [shield, arrow] = j.markers, boss = game.boss;
  if (game.stage === 'boss') {
    j.progress = 1 - 0.6 * boss.hp / boss.maxHp;
    if (boss.state === 'dead') return finish(game);
    if (boss.phase === 1 && boss.hp <= boss.maxHp / 2) {
      // No cutscene or invulnerability. Keep the current tell, stagger or posture break.
      boss.phase = 2;
      boss.count = 0;
      boss.elite = 'ember';
      objective(game, 'fury');
    }
    return;
  }

  const formation = shield.complete ? arrow : shield;
  let remaining = 0, total = 0;
  for (const foe of game.foes) {
    if (foe.formation !== formation.id) continue;
    remaining += foe.hp;
    total += foe.maxHp;
  }
  formation.progress = 1 - remaining / total;
  j.progress = 0.2 * (shield.progress + arrow.progress);
  if (remaining > 0) return;
  complete(game, formation);
  if (formation === shield) {
    arrow.active = true;
    spawn(game, 'bow', 5, -31).formation = 'arrow';
    spawn(game, 'bow', 8, -26).formation = 'arrow';
    spawn(game, 'blade', 4, -27, 'swift').formation = 'arrow';
    if (j.hunt) spawn(game, 'shield', 6, -25, 'ember').formation = 'arrow';
    objective(game, 'arrows');
    return;
  }
  // Six lessons account for at most twelve percent extra health.
  boss.hp = boss.maxHp = Math.round(boss.maxHp * (1 + 0.02 * Math.min(6, game.boons.length)));
  boss.state = 'roam';
  boss.pause = 1.15;
  game.foes.push(boss);
  game.stage = 'boss';
  objective(game, 'duel');
}

export function stepJourney(game, dt, spawn) {
  if (game.hero.state === 'dead' || game.choice) return;
  const j = game.journey;
  const letter = j.markers.find(marker => marker.kind === 'letter');
  if (letter.active && inside(game.hero, letter)) complete(game, letter);
  if (j.chapter === 2) escort(game, dt, spawn);
  else if (j.chapter === 3) crossing(game, dt, spawn);
  else court(game, spawn);
}
