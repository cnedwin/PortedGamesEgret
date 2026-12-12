// A parallel, disposable expedition. No profile or mutable chapter object
// crosses into the trial, including for a player who already has this job.
import {createGame,step} from './game.mjs';
import {ROOMS} from './level.mjs';
import {ORIGINS} from './classes.mjs';

export function validTrialPath(job,origin=0){
  return Number.isInteger(origin)&&origin>=0&&origin<ORIGINS.length&&
    Number.isInteger(job)&&job>=3&&job<=6;
}

export function createTrial(job,challenge=false,origin=0){
  if(!validTrialPath(job,origin))throw new RangeError('Select a final path');
  const s=createGame(722,{xp:4400,origin,job,essence:0});
  const room=5,home=ROOMS[room];
  Object.assign(s,{trial:true,room,target:room,nextRoom:room,power:1,seal:true,phase:1,checkpoint:3});
  Object.assign(s.player,{x:home.x,z:home.z+4.8,energy:100,valor:100});
  s.seen=s.seen.map((_,id)=>id===room);
  s.enemies=s.enemies.filter(e=>e.kind==='kui');
  s.enemies[0].cooldown=2.3;
  if(challenge){
    // Use the chapter's four-phase path with no supplies and no altar buff.
    s.power=2;s.seal=false;s.player.potions=0;
    s.challenge=true;s.returns=0;
    s.enemies[0].cooldown=1.45;
  }
  s.objects=s.objects.filter(o=>o.id==='kuiChest');
  return s;
}

export function stepTrial(s,input={}){
  if(!s.trial||s.mode!=='play')return s;
  // Suppress chapter interactions even if a pickup shares the final hit's tick.
  step(s,{...input,interact:false,potion:s.challenge?false:input.potion});
  if(s.challenge&&s.events.some(e=>e.type==='thunder'&&e.relay))s.returns++;
  if(s.victory){
    s.mode='trialWin';
    if(s.challenge)s.rank=rankFor(s);
    s.events=s.events.filter(e=>e.type!=='notice'&&e.type!=='levelup');
    s.events.push({type:'win',id:'p1',x:s.player.x,z:s.player.z});
    s.profile.xp=4400;s.profile.gold=0;s.prompt=null;
    s.objects.length=0;
  }else if(s.mode==='dead')s.mode='trialLoss';
  return s;
}

// A medal certifies a clear. Higher grades reward deliberate play rather than
// elapsed wall time or the use of a particular specialization.
export function rankFor(s){
  if(!s.trial||!s.challenge||s.mode!=='trialWin'||!s.victory)return 0;
  return s.ripostes>=4&&s.returns>=1?3:s.ripostes>=2?2:1;
}
