// Two actors, including mounted and ranged presentations. A lesson never spends saved items or changes rankings.
import { TICK } from './fight.mjs';

export function drillCommand(command) {
  command.skill = -1;
  command.kick = command.art = command.offArt = command.heal = false;
  return command;
}

const outcomes = new Set(['whiff','block','deflect','hit','break','feint']);
export function describeExchange(events,hero) {
  // A partial block also generates a hit. Present only the final, informative outcome.
  const event = events.find(e=>e.type==='break') ?? events.find(e=>e.type==='block') ??
    events.find(e=>outcomes.has(e.type));
  if (!event) return null;
  const ours = event.who === hero.id;
  const words = {
    whiff: ours ? 'drill_missed' : 'drill_theyMissed',
    block: ours ? 'drill_guarded' : 'drill_theyGuarded',
    deflect: ours ? 'drill_perfectGuard' : 'drill_theyDeflected',
    hit: ours ? 'drill_hitTaken' : 'drill_landed',
    break: ours ? 'drill_lostBalance' : 'drill_theyLostBalance',
    feint: ours ? 'drill_withdrew' : 'drill_theyFeinted'
  };
  return words[event.type];
}

// Reuse ring slots. Copy fields the render layer can observe changing, including the current action.
// No GPU readback or gameplay replay. Authoritative actors, RNG, input queues and scores are untouched.
export function createReplay(seconds=3) {
  const capacity = Math.round(seconds/TICK);
  const frames = new Array(capacity);
  let cursor = 0, count = 0;
  return {
    get length(){return count},
    capture(game,yaw,pitch,view='third',zoom=1) {
      const frame = frames[cursor] ??= { men:[{},{}] };
      frame.view = view;
      frame.zoom = zoom;
      frame.yaw = yaw;
      frame.pitch = pitch;
      frame.time = game.time;
      frame.note = describeExchange(game.events,game.hero);
      frame.shots = game.shots.map(shot => ({ ...shot, hit:[...(shot.hit ?? [])] }));
      frame.clouds = game.clouds.map(cloud => ({ ...cloud }));
      for(let i=0;i<2;i++) {
        const m=game.men[i], dest=frame.men[i];
        Object.assign(dest,m);
        dest.act=m.act ? {...m.act} : null;
        if (m.draw) dest.draw={...m.draw};
        if (m.horse) dest.horse={...m.horse};
        if(m.act?.contacts)dest.act.contacts=[...m.act.contacts];
        if(m.origin)dest.origin={...m.origin};
        dest.knock=[...m.knock];
        dest.prev={...m.prev};
      }
      cursor=(cursor+1)%capacity;
      count=Math.min(capacity,count+1);
    },
    at(i) {
      if(i<0 || i>=count)return null;
      return frames[(cursor-count+i+capacity)%capacity];
    }
  };
}
