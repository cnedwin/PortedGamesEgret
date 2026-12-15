// Five consecutive duels. All progression belongs to one run. Neither the
// shared character definitions nor a hero from a previous bout are reused.
import { createRandom } from './fight.mjs';
import { loadout } from './regiments.mjs';
import { PLACES, planRoad } from './road.mjs';

export const RING_PERKS = Object.freeze(['heal', 'spirit', 'tempo']);
const round = Symbol('active ring bout');

// Opponent decision level, health and damage by round. These are fixed
// before the run. A loss never affects the next draw. Later mirror fights
// have their own tuning because the five kits benefit differently from a
// carried stamina or opening-rage bonus.
const curves = {
  yulin:    [[.22,.65,.65], [.32,.75,.75], [.44,.87,.87], [.54,.98,.99], [.62,1,1]],
  tiger:    [[.23,.65,.65], [.34,.76,.76], [.47,.90,.90], [.60,1,1],     [.88,1,1]],
  vanguard: [[.22,.64,.64], [.30,.71,.71], [.37,.77,.76], [.45,.82,.82], [.53,.77,.72]],
  plume:    [[.22,.64,.64], [.30,.72,.72], [.38,.80,.80], [.47,.87,.88], [.55,.85,.84]],
  archer:   [[.22,.64,.64], [.32,.73,.73], [.42,.82,.82], [.52,.90,.92], [.60,.95,.95]]
};

function shuffle(list, random) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Keep the profession-specific matchup adjustments and kits from the
// campaign, but draw the four opponents and the four venues independently.
export function createRing(regiment, seed = 1) {
  seed = seed >>> 0;
  const random = createRandom(seed ^ 0x7481cb35);
  const opponents = shuffle(planRoad(regiment).slice(0, 4), random);
  const places = shuffle(PLACES.slice(0, 4), random);
  opponents.push({ units: [loadout(regiment)], health: 1 });
  places.push('palace');
  const stages = opponents.map(({health, units: [unit]}, index) => {
    const [level, hpScale, powerScale] = curves[regiment][index];
    return {
      index, place: places[index], foes: [unit.regiment], level,
      health: health * hpScale,
      units: [{ ...unit, power: (unit.power ?? 1) * powerScale }],
      seed: Math.floor(random() * 0x100000000) || 1
    };
  });
  return {
    regiment, seed, stages, wins: 0, score: 0, hp: 1, perks: [],
    choosing: false, finished: false, bonus: 0, lastScore: 0
  };
}

export function applyRing(ring, game) {
  if (!ring || ring.finished || ring.choosing || game.time !== 0 || game.over ||
      game[round] || game.exit || game.sparring || game.hero.regiment !== ring.regiment ||
      game.men.length !== 2 || game.men[1].regiment !== ring.stages[ring.wins].foes[0]) return false;
  // Re-entering a card invalidates any late result from the previous game.
  // The identity is private to this pair and never part of a saved score.
  game[round] = ring[round] = {};
  const { hero } = game;
  const layers = id => ring.perks.filter(p => p === id).length;
  hero.hp = Math.round(hero.maxHp * ring.hp);
  hero.rage = hero.rageMax * layers('spirit') * .25;
  hero.st = hero.maxSt = Math.round(hero.maxSt * (1 + layers('tempo') * .12));
  return true;
}

export function settleRing(ring, game, stageScore = 0) {
  if (!ring || !ring[round] || ring[round] !== game[round] ||
      (game.over !== 'won' && game.over !== 'lost')) return false;
  delete ring[round];
  const won = game.over === 'won';
  ring.bonus = won ? ring.wins * 100 : 0;
  ring.lastScore = won ? Math.max(0, Math.round(stageScore)) + ring.bonus : 0;
  if (won) {
    ring.wins++;
    ring.score += ring.lastScore;
    ring.hp = Math.min(1, Math.max(.5, game.hero.hp / game.hero.maxHp + .25));
  } else ring.hp = 0;
  ring.finished = !won || ring.wins === ring.stages.length;
  ring.choosing = !ring.finished;
  return true;
}

export function pickRing(ring, id) {
  if (!ring?.choosing || ring.finished || !RING_PERKS.includes(id)) return false;
  if (id === 'heal') ring.hp = Math.min(1, ring.hp + .40);
  ring.perks.push(id);
  ring.choosing = false;
  return true;
}
