// The road: one regiment chosen, the other four met one at a time in four places, then two at once before the
// palace. Which foes, where, how hard, and the mark for the whole run.
import { REGIMENTS, loadout } from './regiments.mjs';

export const PLACES = ['county', 'peach', 'bamboo', 'snow', 'palace'];

// A fixed route per player regiment. Limits apply only to this stage's
// opponents. Replaying a stage never scales the stats in response to losses.
const duel = (id, level, health=1, power=1, skills) => ({
  foes:[id], level, health, units:[{...loadout(id,{skills}),power}]
});
const finalPair = (left, right, level, health) => ({foes:[left,right], level, health, double:true});

const routes = {
  yulin: () => [
    duel('tiger', 0.3),
    duel('vanguard', 0.38, 0.78, 0.69),
    duel('plume', 0.55),
    duel('archer', 0.64),
    finalPair('plume', 'archer', 0.4, 0.6),
  ],
  tiger: () => [
    duel('vanguard', 0.42),
    duel('archer', 0.49),
    duel('plume', 0.56),
    duel('yulin', 0.64),
    finalPair('plume', 'archer', 0.36, 0.58),
  ],
  vanguard: () => [
    duel('yulin', 0.26),
    duel('tiger', 0.42),
    duel('plume', 0.5, 0.93, 0.89),
    duel('archer', 0.6, 0.8, 0.66, ['gale', 'blast']),
    // Keep the pair's original health, kits and AI level. A small local
    // damage adjustment leaves room to recover after the first exchange.
    { ...finalPair('tiger', 'archer', 0.32, 0.5),
      units: ['tiger','archer'].map(id => ({...loadout(id),power:.9})) },
  ],
  plume: () => [
    duel('yulin', 0.26, 0.84, 0.8),
    duel('vanguard', 0.35, 0.67, 0.67),
    duel('archer', 0.47, 0.96, 0.92, ['fan', 'web']),
    duel('tiger', 0.6),
    finalPair('tiger', 'archer', 0.32, 0.48),
  ],
  archer: () => [
    duel('vanguard', 0.3),
    duel('plume', 0.42),
    duel('yulin', 0.48, 0.81, 0.78),
    duel('tiger', 0.58, 0.82, 0.76),
    finalPair('tiger', 'vanguard', 0.36, 0.6),
  ],
};

export function planRoad(regiment) {
  if (!Object.hasOwn(REGIMENTS, regiment)) throw Error('Unknown regiment ' + regiment);
  return routes[regiment]().map((stage,index)=>({...stage,index,place:PLACES[index]}));
}

/** Score one won stage: quicker, cleaner and more deflections are better. */
export function stageScore({ time, taken, deflects, broken, healthLeft }) {
  // Bouts run long with the game's health (a minute is usual), so time counts only past that.
  return Math.max(0, Math.round(1000 + healthLeft * 1200 + deflects * 120 + broken * 80 - taken * 20 - Math.max(0, time - 60) * 5));
}

/** The mark for a run from its stage scores. */
export function grade(scores) {
  const mean = scores.reduce((a, b) => a + b, 0) / Math.max(1, scores.length);
  return mean >= 2000 ? 'jia' : mean >= 1500 ? 'yi' : mean >= 1000 ? 'bing' : 'ding';
}
