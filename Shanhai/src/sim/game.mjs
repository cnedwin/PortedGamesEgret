// Plain serializable local state. Only the adapter owns clocks, rendering and persistence.
import { ROOMS,roomAt } from './level.mjs';
import { populate, discover, interact, choose, updatePrompt, equip, notice } from './chapter.mjs';
import { bufferActions, control, advanceEnemies, resolveHazards, DT } from './combat.mjs';
import {unlocked,laterKeys} from './realms.mjs';
import {validForge,copyForge} from './forge.mjs';
import {validJade} from './jade.mjs';
import {hasUltimate,validProgress} from './progression.mjs';
export { objective,prompt,equip,AMULETS,BLESSINGS,POWERS } from './chapter.mjs';
export {dodgeCooldown,jadeInfo,refine} from './jade.mjs';

function hero(index){
  const point=ROOMS[index];
  return {id:'p1',kind:'hero',x:point.x,z:point.z,angle:Math.PI,moving:false,
    hp:140,maxHp:140,energy:50,maxEnergy:100,potions:3,valor:0,ultimate:0,
    combo:0,comboWindow:0,contact:0,counter:0,riposte:false,chain:0,chainWindow:0,
    attack:0,hit:0,invuln:0,skill:0,skillCd:0,dodge:0,dodgeCd:0,shake:0,buffer:{}};
}
export function createGame(seed=1,profile=null,chapter=1){
  if(!Number.isInteger(chapter)||chapter<1||chapter>unlocked(profile))
    throw new RangeError('Clear the preceding realm first');
  const state={
    version:1,seed:seed>>>0,rng:seed>>>0,next:1,time:0,tick:0,actionTick:0,mode:'play',hitStop:0,
    room:0,seen:ROOMS.map((_,i)=>i===0),checkpoint:0,target:2,nextRoom:1,
    player:hero(0),enemies:[],objects:[],events:[],hazards:[],
    power:-1,blessing:-1,phase:0,victory:false,drained:false,foresight:false,
    seal:false,keys:0,storm:3,suppressed:0,prompt:null,lastReward:null,kills:0,deaths:0,
    maxChain:0,ripostes:0,newBest:false,
    profile:{gold:profile?.gold??0,items:[...(profile?.items??[])],equipped:-1,clears:profile?.clears??0},
  };
  if(chapter!==1)state.chapter=chapter;
  for(const key of ['bestChain','bestRipostes',...laterKeys,'pearls','dust','codex','fragments','pact','conquest']){
    if(Number.isSafeInteger(profile?.[key])&&profile[key]>=0)state.profile[key]=profile[key];
  }
  if(profile?.forge&&validForge(profile.forge))state.profile.forge=copyForge(profile.forge);
  if(profile?.jade&&validJade(profile))state.profile.jade=profile.jade.slice();
  // Existing accounts retain their v1 profile shape until they earn XP.
  if(!profile||validProgress(profile)){
    if(profile?.origin)state.profile.origin=profile.origin;
    for(const key of ['xp','job','essence']){
      if(!profile||profile.origin||profile[key]!==undefined)state.profile[key]=profile?.[key]??0;
    }
  }
  equip(state,profile?.equipped??-1);
  state.player.hp=state.player.maxHp;
  // Three sunken reliquaries grant permanent travel supplies, once
  // per new expedition. Reviving never refills these bonuses.
  const mask=state.profile.pearls??0;
  if(mask&1)state.player.potions++;
  if(mask&2)state.player.energy+=20;
  if(mask&4)state.player.valor=hasUltimate(state.profile)?25:0;
  populate(state);
  return state;
}

function revive(s){
  s.mode='play';
  // A depleted coffer must not soft-lock a rematch behind the sealed
  // bridge. This is a floor, never a stackable reward or a new loot roll.
  const aid=s.checkpoint===3&&s.power>=0&&!s.player.potions;
  s.player={...hero(s.checkpoint),potions:aid?1:s.player.potions};
  equip(s,s.profile.equipped);
  s.player.hp=s.player.maxHp;
  s.player.invuln=2;
  s.player.energy=100;
  s.room=s.checkpoint;
  s.phase=0;
  s.suppressed=s.hitStop=0;
  s.storm=6;
  s.hazards=[];
  s.enemies=s.enemies.filter(e=>e.hp>0);
  for(const e of s.enemies){
    e.hp=e.maxHp;
    delete e.rush;
    delete e.broken;
    e.x=e.homeX;
    e.z=e.homeZ;
    e.windup=e.stun=e.hit=e.attack=e.moveNo=0;
    e.phase=e.cooldown=1;
  }
  updatePrompt(s);
  if(aid)notice(s,'祭坛休整 · 补给一瓶药','Altar rest · One potion restored');
  else notice(s,'已返回休整点','Checkpoint restored');
}

export function step(s,input={}){
  s.events.length=0;
  // Older v1 checkpoints did not distinguish real play time from action time.
  // Anchor their animation clock once, even on a frozen or paused first frame.
  s.actionTick??=s.tick;
  s.player.chain??=0;
  s.player.chainWindow??=0;
  s.player.valor??=0;
  s.player.ultimate??=0;
  s.maxChain??=0;
  s.ripostes??=0;
  s.newBest??=false;
  if(s.mode!=='play'){
    if(s.mode==='dead'){
      if(input.interact)revive(s);
    }else if(s.mode!=='won'){
      if(input.cancel)s.mode='play';
      else choose(s,input.choice,input.depth);
    }
    return s;
  }
  s.time=++s.tick*DT;
  if(s.hitStop>0){
    // Capture taps even during impact freeze. Existing buffered commands survive the pause.
    bufferActions(s.player,input,true);
    for(const key of ['interact','potion'])if(input[key])s.player.buffer[key]=8;
    s.hitStop=s.hitStop<=DT+1e-8?0:s.hitStop-DT;
    return s;
  }
  s.actionTick++;
  const b=s.player.buffer;
  if(b.interact||b.potion){
    input={...input,interact:input.interact||!!b.interact,potion:input.potion||!!b.potion};
    b.interact=b.potion=0;
  }
  control(s,input);
  const room=roomAt(s.player.x,s.player.z,s);
  if(room!==s.room){
    s.room=room;
    discover(s);
    updatePrompt(s);
  }
  advanceEnemies(s);
  resolveHazards(s);
  if(s.player.hp<=0){
    s.player.ultimate=0;
    s.mode='dead';
    s.deaths++;
    return s;
  }
  if(input.interact)interact(s);
  if(!input.interact&&s.mode==='play')updatePrompt(s);
  return s;
}
