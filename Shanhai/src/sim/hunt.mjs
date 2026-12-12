// A three-boss run with no account, equipment or campaign rewards. Every
// chapter occurs once in each position, including the four-phase finale.
import {createGame,step} from './game.mjs';
import {emit,random} from './chapter.mjs';
import {roomsFor} from './level.mjs';
import {laterKeys} from './realms.mjs';
import {validTrialPath} from './trial.mjs';

export const routes=[
  [2,3,5],[4,6,7],[8,9,10],[1,5,9],[3,8,6],
  [7,10,2],[5,4,8],[6,2,1],[9,7,3],[10,1,4],
];

export const silver=6,gold=12,recovery=24;

export const gifts=[
  {name:'回锋',en:'Reprise',desc:'反击命中回复 8 气血',detail:'Ripostes heal 8 HP'},
  {name:'震鼓',en:'War Drum',desc:'普攻第三击积攒 18 战意',detail:'Third normal hit: +18 Valor'},
  {name:'灵泉',en:'Wellspring',desc:'施放技能回复 7 气血',detail:'Skill casts heal 7 HP'},
  {name:'逐风',en:'Tailwind',desc:'精闪缩短闪避冷却 0.35 秒',detail:'Perfect dodge: −0.35s dodge CD'},
  {name:'复鸣',en:'Resonance',desc:'绝技重置技能冷却并回 50 神力',detail:'Ult resets skill, +50 energy'},
  {name:'破军',en:'Ravage',desc:'第三击伤害提高 60%',detail:'Third strike: +60% damage'},
];
const [reprise,drum,spring,wind,resonance,ravage]=gifts.keys();

// Shuffle once from the run seed and route, independently of combat RNG.
// Either pick can be reproduced without persisting any deck or RNG cursor.
function offer({seed,route,leg}){
  const rng={rng:(seed^Math.imul(route+1,0x9e3779b9))>>>0};
  const deck=gifts.map((_,i)=>i);
  for(let i=deck.length-1;i>0;i--){
    const j=Math.floor(random(rng)*(i+1));
    [deck[i],deck[j]]=[deck[j],deck[i]];
  }
  return deck.slice(leg*3,leg*3+3);
}

const access={clears:10,...Object.fromEntries(laterKeys.map(key=>[key,1]))};
const xp=4400;
function arena(job,origin,hunt,previous){
  const {route,leg,seed}=hunt,chapter=routes[route][leg];
  // Only the local factory needs the realm unlocks. Discard them immediately
  // so no pact, conquest or other profile bonus can influence combat.
  const s=createGame(seed,{...access,xp,origin,job,essence:0},chapter);
  s.profile.clears=0;
  for(const key of laterKeys)delete s.profile[key];
  const room=5,home=roomsFor(s)[room],final=leg===2;
  Object.assign(s,{hunt,chapter,trial:true,room,target:room,nextRoom:room,
    power:final?2:1,seal:!final,phase:1,checkpoint:3});
  if(hunt.gifts.includes(ravage))s.blessing=2;
  const p=s.player;
  Object.assign(p,{x:home.x,z:home.z+4.8,energy:100,valor:100,potions:2});
  if(previous){
    p.hp=Math.min(p.maxHp,previous.hp+recovery);
    p.potions=previous.potions;
    p.energy=Math.max(50,previous.energy);
    p.valor=Math.min(100,previous.valor+25);
  }
  s.seen=s.seen.map((_,id)=>id===room);
  for(const o of s.objects)o.active=false;
  const boss=s.enemies.find(e=>e.kind==='kui');
  s.enemies=[boss];
  // Flatten the campaign's gear curve while retaining each boss's moves,
  // timing, damage and health-triggered phase changes.
  boss.hp=boss.maxHp=Math.round(2200+leg*450+(boss.maxHp-3050)*.18);
  boss.cooldown=2.1-leg*.3;
  return s;
}

export function createHunt(job,origin=0,route=0,seed=722){
  if(!validTrialPath(job,origin))throw new RangeError('Select a final path');
  if(!Number.isInteger(route)||route<0||route>=routes.length)throw new RangeError('Select a hunt route');
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw new RangeError('Invalid hunt seed');
  return arena(job,origin,{route,seed,leg:0,gifts:[],offers:[],ticks:0,ripostes:0,perfect:0,hits:0});
}

export function advanceHunt(s,choice){
  const h=s.hunt;
  if(!h||s.mode!=='huntPick'||!Number.isInteger(choice)||choice<0||choice>=h.offers.length)return s;
  const next={...h,leg:h.leg+1,gifts:[...h.gifts,h.offers[choice]],offers:[]};
  return arena(s.profile.job,s.profile.origin??0,next,s.player);
}

function effects(s){
  const {hunt:h,player:p}=s;
  let heal=0;
  for(const e of s.events){
    if(e.type==='hurt')h.hits++;
    if(e.type==='perfect'){
      h.perfect++;
      if(h.gifts.includes(wind))p.dodgeCd=Math.max(0,p.dodgeCd-.35);
    }
    if(e.type==='impact'){
      if(e.riposte){
        h.ripostes++;
        if(h.gifts.includes(reprise))heal+=8;
      }else if(e.combo===3&&h.gifts.includes(drum))p.valor=Math.min(100,p.valor+18);
    }
    if(e.type==='skill'&&!e.echo&&h.gifts.includes(spring))heal+=7;
    if(e.type==='ultimate'&&h.gifts.includes(resonance)){
      p.skillCd=0;
      p.energy=Math.min(p.maxEnergy,p.energy+50);
    }
  }
  const amount=Math.min(heal,p.maxHp-p.hp);
  if(p.hp>0&&amount){
    p.hp+=amount;
    emit(s,'heal',p,{amount});
  }
}

export function stepHunt(s,input={}){
  if(!s.hunt||s.mode!=='play')return s;
  step(s,{...input,interact:false});
  const h=s.hunt;
  h.ticks++;
  effects(s);
  if(s.victory){
    s.events=s.events.filter(e=>e.type!=='notice'&&e.type!=='levelup'&&e.type!=='kill');
    s.profile.xp=xp;s.profile.gold=0;s.prompt=null;s.objects.length=0;
    if(h.leg===2){
      s.mode='huntWin';
      s.rank=h.ripostes>=gold?3:h.ripostes>=silver?2:1;
      emit(s,'win',s.player);
    }else{
      s.mode='huntPick';
      h.offers=offer(h);
    }
  }else if(s.mode==='dead')s.mode='huntLoss';
  return s;
}
