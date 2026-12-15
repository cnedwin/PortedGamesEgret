// Trusted room-side simulation only. Never import this in the offline client.
import {createGame,step} from './game.mjs';
import {interact} from './chapter.mjs';
import {earnXp} from './progression.mjs';
import {recorded} from './realms.mjs';
import {dropGear} from './forge.mjs';

const bosses=['turtle','fish','wing','kui'];
const roles=['damage','heal','block','objective','rescue','counter'];
const grace=15*60;

export function difficulty(size){
  if(!Number.isInteger(size)||size<1||size>4)throw new RangeError('Expected 1 to 4 seats');
  const extra=size-1;
  // Integer percentages of base HP and post-attack rest. Never scale damage.
  return {mob:100+40*extra,guard:100+58*extra,boss:100+70*extra,rest:100-4*extra};
}

function scale(world,rule){
  for(const e of world.enemies){
    if(e.partyScaled)continue;
    const percent=e.kind==='kui'?rule.boss:e.major?rule.guard:rule.mob;
    e.hp=e.maxHp=Math.round(e.maxHp*percent/100);
    e.partyScaled=true;
  }
}

// Stable account stream, independent of damage, seat index, claim order and reconnects.
// The room owner supplies a fresh match seed. This hash is not an authentication token.
function personalSeed(seed,id){
  let value=seed^0x811c9dc5;
  for(let i=0;i<id.length;i++)value=Math.imul(value^id.charCodeAt(i),0x01000193);
  return value>>>0;
}
const validId=id=>typeof id==='string'&&id.length>0&&id.length<=128&&id.trim()===id;

export function createParty({matchId,seed,chapter=1,members}){
  if(!validId(matchId)||!Number.isInteger(seed)||seed<0||seed>0xffffffff||!Array.isArray(members))
    throw new RangeError('Invalid room configuration');
  const rule=difficulty(members.length);
  if(members.some(m=>!validId(m?.id))||new Set(members.map(m=>m.id)).size!==members.length)
    throw new RangeError('Expected distinct accounts');
  const world=createGame(seed,members[0].profile,chapter);
  if(members.length>1)scale(world,rule);
  const seats=members.map(({id,profile},i)=>{
    const run=createGame(personalSeed(seed,id),profile,chapter);
    return {id,seat:'p'+(i+1),online:true,profile:run.profile,potions:run.player.potions,
      receipts:{},keys:0,kills:0,counters:0,lastActive:-grace-1};
  });
  return {matchId,world,rule,members:seats,encounters:{}};
}

// Only resolved, effective results from the authoritative combat service qualify.
// Repeating an action in the same half second cannot create extra pulses.
function credit(state,seat,source,kind,amount){
  const member=state.members.find(m=>m.seat===seat),tick=state.world.tick;
  if(!member?.online||!roles.includes(kind)||!Number.isFinite(amount)||amount<=0)return;
  const fight=state.encounters[source];
  if(fight?.closed)return;
  if(!fight&&!state.world.enemies.some(e=>e.id===source&&!e.major&&(e.hp||e.death===.5)))return;
  member.lastActive=tick;
  if(kind==='counter'&&member.lastCounter!==tick){
    member.counters++;
    member.lastCounter=tick;
  }
  if(!fight)return;
  if(tick-(fight.activity[seat]?.last??tick)>grace)delete fight.activity[seat];
  const row=fight.activity[seat]??={pulses:0,next:tick};
  row.last=tick;
  if(tick>=row.next){row.pulses++;row.next=tick+30}
}

function observe(state,events){
  const s=state.world;
  for(const ev of events){
    if(ev.type==='windup'){
      // A multi-beat cast finishes on the last impact, not its first animation cue.
      const enemy=s.enemies.find(e=>e.id===ev.id);
      let last=ev.duration;
      for(const h of s.hazards)if(h.source===ev.id)last=Math.max(last,h.duration);
      if(enemy&&enemy.cooldown>last)enemy.cooldown=last+(enemy.cooldown-last)*state.rule.rest/100;
    }
    if((ev.type==='windup'||ev.type==='hit')&&bosses.includes(ev.id)){
      state.encounters[ev.id]??={source:ev.id,started:s.tick,activity:{},closed:false};
    }
    if(ev.type==='hit')credit(state,'p1',ev.id,'damage',ev.amount);
    if(ev.type==='perfect')credit(state,'p1',ev.source,'block',1);
  }
}

function defeat(state,{id,amount}){
  const fight=state.encounters[id],s=state.world;
  if(fight?.closed)return;
  if(fight){
    fight.closed=true;
    fight.eligible=[];
  }
  // Freeze eligibility at the killing blow, even if the coffer is opened much later.
  for(const m of state.members){
    const row=fight?.activity[m.seat];
    if(fight?(!row||row.pulses<2||s.tick-row.last>grace):s.tick-m.lastActive>grace)continue;
    const reward={profile:m.profile,player:{id:m.seat},events:[],chapter:s.chapter,seed:personalSeed(s.seed,m.id)};
    m.profile.gold+=amount;
    m.kills++;
    if(m.kills===3||m.kills===6)dropGear(reward,m.kills===3?0:1);
    if(fight){
      fight.eligible.push(m.seat);
      const page=((s.chapter??1)-1)*4+bosses.indexOf(id);
      if(!recorded(m.profile,page))m.profile.codex=(m.profile.codex??0)+2**page;
      earnXp(reward,id==='kui'?500:m.keys?340:830);
      if(id!=='kui')m.keys++;
    }else earnXp(reward,s.enemies.find(e=>e.id===id)?.elite?26:14);
  }
}

function pay(state,ev){
  const s=state.world,site=s.objects.find(o=>o.id===ev.id);
  if(site.kind==='vault')state.members[0].lastActive=s.tick;
  const eligible=state.encounters[site.boss]?.eligible;
  for(const m of state.members){
    if(m.receipts[ev.id])continue;
    if(site.kind==='chest'?!eligible?.includes(m.seat):s.tick-m.lastActive>grace)continue;
    // Run the real chapter interaction on a private projection. Only this
    // coffer is exposed. Neither the leader's gear nor their profile is copied.
    const run=createGame(personalSeed(s.seed,m.id),m.profile,s.chapter??1);
    const chest=run.objects.find(o=>o.id===site.id);
    chest.active=true;
    run.objects=[chest];
    run.power=s.power;
    run.depth=s.depth;
    run.keys=m.keys;
    run.deaths=s.deaths;
    run.ripostes=m.seat==='p1'?s.ripostes:m.counters;
    Object.assign(run.player,{x:chest.x,z:chest.z,potions:m.potions});
    interact(run);
    const {gear,converted}=run.events.find(e=>e.type==='gear');
    m.profile=run.profile;
    m.potions=run.player.potions;
    m.receipts[ev.id]={...run.lastReward,gear,converted,
      key:JSON.stringify([state.matchId,s.chapter??1,ev.id,m.id])};
  }
}

// The reference encounter driver owns the world, movement and enemy clock.
// Extra contribution events are trusted server facts, never client commands.
export function stepParty(state,intent={},effects=[]){
  const s=state.world;
  if(s.mode==='won'||!state.members[0].online)return state;
  const next=s.next;
  step(s,intent);
  if(state.members.length===1){
    state.members[0].profile=s.profile;
    return state;
  }
  if(next!==s.next)scale(s,state.rule); // includes the post-guardian ambush
  observe(state,s.events);
  for(const e of effects)if(e&&typeof e.source==='string'&&(bosses.includes(e.source)||/^mob\d+$/.test(e.source)))
    credit(state,e.seat,e.source,e.kind,e.amount);
  for(const ev of s.events){
    if(ev.type==='kill')defeat(state,ev);
    if(ev.type==='chest')pay(state,ev);
  }
  if(s.mode==='dead')for(const fight of Object.values(state.encounters)){
    if(!fight.closed)delete state.encounters[fight.source];
  }
  return state;
}
