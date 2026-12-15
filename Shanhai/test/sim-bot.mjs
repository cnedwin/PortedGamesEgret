// Instrumentation uses only the same movement and button intents as a human.
// No jump, damage multiplier, room unlocks, game writes or test-mode flags.
import {roomsFor,route} from '../src/sim/level.mjs';
import {contains} from '../src/sim/combat.mjs';
import {distance} from '../src/sim/chapter.mjs';

const paths={
  turtle:[9,8,'turtleChest','sluice',9,2],
  fish:[14,13,'fishChest',12,15,'vault',12,11,14,2],
  wing:[9,16,19,18,'wingChest',17,16,3,2],
};
// The two inland realms share encounter IDs but not their roads. Use only
// connected edges: a Qingqiu phantom bridge is never part of the graph.
const stops={
  turtle:['turtleChest','sluice'],
  fish:['fishChest','vault'],
  wing:['wingChest'],
  all:['well','turtleChest','sluice','wingChest','nest','fishChest','vault'],
};
function inlandWalk(s,branch,room=2){
  const walk=[];
  for(const id of [...stops[branch],'return']){
    const site=s.objects.find(o=>o.id===id);
    if(site.used)continue;
    if(room!==site.room){
      // A coffer appears where its guard fell. Rejoin the centreline
      // before entering the next narrow passage.
      walk.push(...route(room,site.room,s));
      room=site.room;
    }
    if(id!=='return')walk.push(id);
  }
  return walk;
}
const progress=new WeakMap();
export function botInput(s,choice=1,branch='turtle'){
  if(s.mode==='inscribe')return {choice:0};
  if(s.mode==='play'&&!s.prompt&&!s.victory&&s.runes?.total>s.runes?.picks.length)return {interact:true};
  if(s.mode==='blessing')return {choice:0};
  if(s.mode==='altar')return {choice};
  if(s.mode==='won')return {};
  if(s.mode==='dead'){progress.delete(s);return {interact:true};}
  let plan=progress.get(s);
  if(plan&&s.chapter>=4&&s.power<0&&plan.drained!==s.drained){
    // The fire beacon trades one road for another. Rebuild the remaining
    // itinerary from the gate itself, never from the old hub or map.
    plan=[...inlandWalk(s,branch,s.room),'return','altar',4,5,'kuiChest'];
    plan.drained=s.drained;
    progress.set(s,plan);
  }
  if(!plan){
    const walk=s.chapter>=2?inlandWalk(s,branch):branch==='all'?Object.values(paths).flat():paths[branch];
    plan=s.trial?[5,'kuiChest']:[...(s.power>=0?[]:[...(s.checkpoint?[2]:[1,2]),'prayer',...walk,'return','altar']),4,5,'kuiChest'];
    plan.drained=s.drained;
    progress.set(s,plan);
  }
  const p=s.player;
  const rooms=roomsFor(s);
  // If an attack or a dodge has carried the player off the causeway centreline,
  // return toward the current floor before trying to pass its lip again.
  if(plan.last&&distance(plan.last,p)<.04&&!s.hitStop)plan.stalled=(plan.stalled||0)+1;
  else {plan.stalled=0;plan.last={x:p.x,z:p.z};}
  if(plan.stalled>14&&plan[0]!==s.room&&distance(rooms[s.room],p)>2){
    plan.unshift(s.room);
    plan.stalled=0;
  }
  let goal,act=false;
  while(plan.length){
    const id=plan[0];
    if(typeof id==='number'){
      goal=rooms[id];
      if(distance(goal,p)<1.75)plan.shift();
      else break;
    }else{
      const o=s.objects.find(obj=>obj.id===id);
      if(o.used){plan.shift();continue;}
      if(o.active){
        goal=o;
        if(distance(goal,p)<2.6)act=true;
      }else goal=s.enemies.find(e=>e.id===o.boss&&e.hp>0)??o;
      break;
    }
  }
  if(!goal)return {};
  let best=Infinity;
  for(const e of s.enemies){
    if(!e.hp||e.kind==='kui'&&!s.phase)continue;
    best=Math.min(best,distance(p,e)-e.radius);
  }
  const danger=s.hazards.some(h=>!h.decoy&&h.t<.11&&contains(h,p));
  const dodge=danger&&!p.dodgeCd&&!p.invuln&&(goal.major||s.phase>0);
  let dx=goal.x-p.x, dz=goal.z-p.z;
  if(dodge){
    const old=dx;
    dx=-dz||1;
    dz=old||0;
  }
  const d=Math.hypot(dx,dz)||1;
  const closing=dodge||!goal.major||d>goal.radius+1.5;
  return {
    x:closing?dx/d:0,z:closing?dz/d:0,interact:act,dodge,
    ultimate:(!!s.trial||s.chapter>=2)&&best<2.4&&p.valor===100&&!dodge,
    attack:!act&&best<2.65,skill:!act&&best<4.7&&p.energy>=50&&!p.skillCd,
    potion:p.hp<68&&p.potions>0,
  };
}
