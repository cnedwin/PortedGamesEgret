// A hands-off browser run uses the same sampled controls as an ordinary player.
// Change banks or skip the detour for a letter to exercise different routes.
import { quiet } from '../src/rules/game.mjs';
import { PLACES } from '../src/rules/arena.mjs';
import { HERO } from '../src/rules/tune.mjs';
import { createBot } from './bot.mjs';

export function createJourneyBot({ eastFirst = false, letters = true } = {}) {
  const fight = createBot();
  return function play(game) {
    const { hero, journey: j } = game;
    if (game.over || hero.state === 'dead') return quiet();
    if (game.choice) return fight(game);
    const distance = at => Math.hypot(at.x - hero.x, at.z - hero.z);
    const walk = (at, stop) => {
      const input = quiet(), d = distance(at);
      if (d > stop) {
        input.mx = at.x - hero.x;
        input.mz = at.z - hero.z;
        input.glide = d > 5 && hero.stamina > 50;
      }
      return input;
    };
    const marker = id => j.markers.find(item => item.id === id);
    const detour = letters && !j.letter;
    if (detour && j.chapter === 4) return walk(marker('letter'), 1);
    if (j.objective === 'ferry') {
      const input = walk(marker('ferry'), 1);
      for (const foe of game.foes) {
        if (foe.state !== 'windup' || foe.move.name !== 'volley' || distance(foe.aim) > foe.move.range + 0.5) continue;
        if (foe.move.windup - foe.t < 0.12) {
          input.dodge = true;
          if (!input.mx && !input.mz) input.mx = 1;
        }
      }
      return input;
    }
    const active = game.foes.filter(foe => foe.state !== 'dead' && foe.state !== 'wait');
    if (active.length) {
      // Multiple blows can leave overlapping fires. Clear the burning patch
      // before trading another hit or stopping to drink.
      const fire = game.fires.find(f => f.harm === 'hero' && distance(f) < f.r && f.tick < 0.2);
      if ((game.stage === 'boss' || hero.hp < 80) && fire && hero.safe <= 0 && hero.state !== 'dodge') {
        const input = quiet();
        const center = j.chapter === 4 ? PLACES.court : PLACES.yard;
        const cornered = distance(center) > 6;
        input.mx = cornered ? -hero.x : hero.x - fire.x || 1;
        input.mz = cornered ? center.z - hero.z : hero.z - fire.z;
        input.dodge = hero.stamina >= HERO.dodge.cost;
        return input;
      }
      if (hero.hp <= HERO.hp / 2 && hero.gourd && active.every(foe => distance(foe) > 4 || ['recover', 'down', 'stagger'].includes(foe.state))) {
        const input = quiet();
        input.drink = true;
        return input;
      }
      // Raise the guard at contact, and keep it raised into the strike.
      const incoming = active.find(foe => foe.move && !foe.move.unblockable && foe.move.shape === 'arc'
        && distance(foe) < foe.move.range + 1.5
        && ((foe.state === 'windup' && foe.t > foe.move.windup - 0.3) || (foe.state === 'strike' && !foe.struck)));
      if (incoming) {
        const input = quiet();
        input.guard = incoming.state === 'strike' || incoming.t > incoming.move.windup - 0.12;
        input.ax = incoming.x - hero.x;
        input.az = incoming.z - hero.z;
        return input;
      }
      return fight(game);
    }

    const page = game.drops.find(drop => drop.kind === 'page' && drop.landed && distance(drop) < 8);
    if (page) return walk(page, 1);
    if (detour && (j.ambush >= 2 || j.order.length)) return walk(marker('letter'), 1);
    if (j.chapter === 2) return walk(marker('courier'), 1.5);
    const first = marker(eastFirst ? 'east' : 'west');
    return walk(first.complete ? marker(eastFirst ? 'west' : 'east') : first, 1);
  };
}
