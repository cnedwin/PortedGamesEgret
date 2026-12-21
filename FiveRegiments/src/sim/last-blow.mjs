import { createReplay } from './sparring.mjs';
import { createRandom, TICK } from './fight.mjs';
import { incomingAttack } from './combat-tells.mjs';

// A two-man arena only. Hold one windup and the most recent released arrow.
// The visual replay retains the actual hit, including any random armour rolls.
export function recordLastBlow() {
  const frames = createReplay(4);
  let current, projectile, chosen;
  const limit = Math.round(4/TICK);
  return {
    capture(game, inputs, yaw, pitch, view, zoom) {
      const foe = game.men[1];
      frames.capture(game, yaw, pitch, view, zoom);
      for (const shot of new Set([current, projectile])) {
        if (shot && shot.commands.length < limit) shot.commands.push({...inputs[foe.id]});
      }
      const moves = game.events.filter(e=>e.who===foe.id);
      const start = moves.find(e=>['swing','draw','kick','skill'].includes(e.type));
      if (start || (!current && !game.over)) {
        // Save only game state. The stage and private ring ownership token never
        // enter this copy. structuredClone preserves Sets and hero identity.
        const { rng, place, ...state } = game;
        const threat = incomingAttack(game);
        current = {
          state: structuredClone(state), commands: [], yaw, pitch,
          line: foe.act?.direction ?? foe.act?.line ?? start?.line,
          guard: threat?.direction ?? threat?.line, kind: start?.type,
          distance: Math.hypot(foe.x-game.hero.x,foe.z-game.hero.z)
        };
      }
      if (moves.some(e=>e.type==='loose')) projectile = current;
      if (game.over === 'lost') {
        const hit = game.events.findLast(e=>e.type==='hit' && e.who==='hero');
        chosen = hit?.arrow && projectile ? projectile : current;
      }
    },
    get fatal() {
      if (!chosen) return null;
      const shot = chosen;
      const from = Math.max(0, frames.length - Math.min(shot.commands.length + 1,limit));
      return {
        distance: shot.distance, line: shot.line, guard: shot.guard, kind: shot.kind,
        yaw: shot.yaw, pitch: shot.pitch,
        replay: { length: frames.length-from, at:i=>frames.at(from+i) },
        attempt(place) {
          const state = structuredClone(shot.state);
          state.place = place;
          state.rng = createRandom(1);
          return {
            game: state,
            limit: shot.commands.length + Math.ceil(.35/TICK),
            command: i => ({...shot.commands[i]})
          };
        }
      };
    }
  };
}
