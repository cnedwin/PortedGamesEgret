// One atomic record. The profile and settings remain usable if a run is damaged.
import {createGame,AMULETS,BLESSINGS,POWERS} from './sim/game.mjs';
import {realms,unlocked,validCampaign,clearKeys,cleared} from './sim/realms.mjs';
import {marks,earned,bonus} from './sim/conquest.mjs';
import {validRunes,validForge,copyForge,forge} from './sim/forge.mjs';
import {depthLimit} from './sim/depth.mjs';
import {linkTicks,erosionTicks} from './sim/combat.mjs';
import {ROOMS,canEnter,roomsFor} from './sim/level.mjs';
import {maxHealth,refine,validJade} from './sim/jade.mjs';
import {hasUltimate,promote,ULT_DURATION,validProgress} from './sim/progression.mjs';

const SAVE_KEY='shanhai.local.ch1.v1';
export {SAVE_KEY as KEY};
const observed=new WeakMap();
const empty=()=>({state:null,settings:{},profile:null});
const {version:rules,objects:sites}=createGame();
const layouts=[null,sites];
function sitesFor(n=1){
  if(!layouts[n]){
    const profile={clears:n-1};
    for(const key of clearKeys.slice(1,n-1))profile[key]=1;
    layouts[n]=createGame(1,profile,n).objects;
  }
  return layouts[n];
}
const bosses=sites.filter(o=>o.kind==='chest');
const int=(v,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const timer=v=>Number.isFinite(v)&&v>=0;
const bool=v=>typeof v==='boolean';
const room=i=>int(i,0,ROOMS.length-1);
const point=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
const item=i=>int(i,0,AMULETS.length-1);
const named=o=>typeof o.name==='string'&&o.name.length>0&&typeof o.en==='string'&&o.en.length>0;
const settingsOf=s=>Object.fromEntries(['en','muted'].filter(k=>bool(s?.[k])).map(k=>[k,s[k]]));
const incompatible=r=>r?.version!=null&&r.version!==1||r?.state?.version!=null&&r.state.version!==rules;

function validProfile(p){
  return int(p?.gold)&&int(p.bestChain??0)&&int(p.bestRipostes??0)&&int(p.clears??0)&&Array.isArray(p.items)&&p.items.every(item)&&
    validCampaign(p)&&int(p.pearls??0,0,7)&&int(p.dust??0)&&
    new Set(p.items).size===p.items.length&&validJade(p)&&validProgress(p)&&validForge(p.forge)&&
    (p.equipped==null||p.equipped===-1||p.items.includes(p.equipped));
}

// Each new clear credits exactly one essence. Compare the balance *spent*
// since the last write to accept an unsaved victory but reject an old quote
// even after reselecting the same job. Old pre-training clears cancel out.
const spent=p=>(p.clears??0)-(p.essence??0);

function validPlayer(p,s){
  const {valor=0,ultimate=0}=p??{};
  return int(p?.link??0,0,linkTicks)&&(!p?.link||s.profile.job>=3)&&
    point(p)&&p.kind==='hero'&&p.id==='p1'&&canEnter(s,p.x,p.z)&&Number.isFinite(p.angle)&&
    (p.erosion===undefined&&p.erosionTicks===undefined||
      s.power===2&&s.phase>0&&!s.victory&&p.hp>0&&
      int(p.erosion,1,s.depth??1)&&int(p.erosionTicks,1,erosionTicks))&&
    (p.relay===undefined||point(p.relay)&&Number.isFinite(p.relay.r)&&p.relay.r>=2&&p.relay.r<=5&&
      s.phase>0&&!s.victory&&p.counterSource==='kui'&&(p.counter>0||p.riposte&&p.contact>0))&&
    bool(p.attackHeld??false)&&bool(p.aimAdjusted??false)&&Number.isFinite(p.launchAim??0)&&
    int(valor,0,100)&&timer(ultimate)&&ultimate<=ULT_DURATION&&
    (!(valor||ultimate)||hasUltimate(s.profile))&&
    !(ultimate&&(valor||p.attack||p.contact||p.dodge||p.skill))&&
    int(p.chain??0)&&timer(p.chainWindow??0)&&bool(p.moving)&&bool(p.riposte)&&p.maxHp===maxHealth(s.profile)&&
    int(p.hp,0,p.maxHp)&&(p.hp===0)===(s.mode==='dead')&&p.maxEnergy===100&&
    int(p.energy,0,p.maxEnergy)&&int(p.potions,0,6)&&int(p.combo,p.attack||p.contact?1:0,3)&&
    [p.attack,p.contact,p.comboWindow,p.hit,p.counter,p.invuln,p.skill,p.skillCd,p.dodge,p.dodgeCd,p.shake].every(timer)&&
    (!p.dodge||point(p.departure))&&p.buffer&&typeof p.buffer==='object'&&!Array.isArray(p.buffer)&&
    Object.entries(p.buffer).every(([k,v])=>['attack','dodge','skill','ultimate','interact','potion'].includes(k)&&int(v,0,8));
}

function validReward(s){
  const loot=s.lastReward;
  if(loot===null)return s.mode!=='won';
  if(loot.conquest!==undefined){
    const mask=loot.conquest;
    const base=s.chapter===3?3:s.chapter>=4&&loot.duplicate?1:0;
    if(!loot.final||!int(mask,1,7)||(mask&earned(s)&marks(s.profile,s.chapter))!==mask||
        loot.dust!==base+bonus(mask)||(s.profile.dust??0)<loot.dust)return false;
  }
  const prize=loot.pact!==undefined?s.chapter>=4&&loot.pact===s.chapter&&loot.final&&cleared(s.profile,s.chapter)>0:
    loot.fragment!==undefined?s.chapter>=4&&!loot.final&&[1,2,4].some(n=>loot.fragment===n*8**(s.chapter-4))&&
      (loot.fragment&s.profile.fragments)!==0:item(loot.item)&&s.profile.items.includes(loot.item);
  return point(loot)&&prize&&int(loot.amount,1)&&
    bool(loot.duplicate)&&int(loot.potion,0,1)&&loot.final===(s.mode==='won')&&
    (loot.essence===undefined||loot.essence===(loot.final?1:0));
}

function validEnemy(e,s){
  if(e?.chapter!==s.chapter)return false;
  if(!point(e)||!room(e.room)||!named(e)||typeof e.id!=='string'||!bool(e.major)||!bool(e.elite)||!bool(e.moving)||
    ![e.angle,e.homeX,e.homeZ].every(Number.isFinite)||!int(e.maxHp,1)||!int(e.hp,0,e.maxHp)||
    !int(e.moveNo)||!int(e.phase,1,4)||![e.radius,e.speed,e.death,e.hit,e.attack,e.dodge,e.skill,
      e.stun,e.cooldown,e.windup,e.windupMax].every(timer)||!e.radius||!e.speed)return false;
  if(e.rush!==undefined){
    const r=e.rush;
    if(r?.cover!==undefined&&(s.chapter!==7||!int(r.cover,0,2)))return false;
    if(e.kind!=='kui'||![4,7].includes(s.chapter)||!point(r)||!int(r.t,1,13)||
      ![r.dx,r.dz].every(Number.isFinite)||Math.hypot(r.dx,r.dz)>28)return false;
  }
  if(e.broken!==undefined&&(e.kind!=='kui'||s.chapter!==7||!int(e.broken,0,7)))return false;
  if(e.major){
    const r=roomsFor(s)[e.room];
    return bosses.some(b=>b.room===e.room&&b.boss===e.kind&&e.id===e.kind)&&
      e.homeX===r.x&&e.homeZ===r.z&&Math.hypot(e.x-r.x,e.z-r.z)<=r.r-e.radius;
  }
  return /^mob\d+$/.test(e.id)&&['grunt','archer','brute'].includes(e.kind);
}

function validHazard(h,actors){
  return point(h)&&typeof h.id==='string'&&(actors.has(h.source)||h.source==='storm')&&
    ['circle','line','ring'].includes(h.kind)&&Number.isFinite(h.angle)&&
    [h.t,h.duration,h.r,h.length,h.damage].every(timer)&&h.t>0&&h.t<=h.duration&&h.r>0;
}

// A missing guardian, altar or chest could strand an otherwise well-formed run.
// Validate durable flags against the map and each other, including the interval
// after a kill when the coffer is unlocked but the body is still fading.
function validSites(s){
  const expected=sitesFor(s.chapter);
  if(s.objects.length!==expected.length||!s.objects.every(point))return false;
  const objects=new Map(s.objects.map(o=>[o.id,o]));
  for(const site of expected){
    const o=objects.get(site.id);
    if(!o||!named(o)||o.kind!==site.kind||o.room!==site.room||o.boss!==site.boss||
      !bool(o.used)||!bool(o.active)||o.used&&o.active)return false;
    if(site.kind!=='chest'&&(o.x!==site.x||o.z!==site.z))return false;
    if(site.kind==='chest'){
      const alive=s.enemies.some(e=>e.id===site.boss&&e.hp>0);
      if(alive===(o.active||o.used))return false;
      const r=roomsFor(s)[o.room];
      if(Math.hypot(o.x-r.x,o.z-r.z)>r.r)return false;
    }
  }
  if(s.trail!==undefined){
    const goal=objects.get(s.trail);
    if(!goal||goal.kind!=='vault'||goal.used||s.power>=0)return false;
  }
  const unlocked=id=>objects.get(id).active||objects.get(id).used;
  if(s.chapter===9){
    const sequence=String(s.slayerOrder??'');
    if(sequence.length!==s.keys||new Set(sequence).size!==s.keys||
      [...sequence].some(n=>!['1','2','3'].includes(n)||!unlocked(['','turtleChest','fishChest','wingChest'][n])))return false;
  }else if(s.slayerOrder!==undefined)return false;
  const chosen=s.power>=0,won=s.mode==='won';
  return s.keys===bosses.filter(b=>b.boss!=='kui'&&unlocked(b.id)).length&&
    s.victory===unlocked('kuiChest')&&won===objects.get('kuiChest').used&&
    s.foresight===unlocked('wingChest')&&s.drained===objects.get('sluice').used&&
    unlocked('sluice')===unlocked('turtleChest')&&unlocked('vault')===unlocked('fishChest')&&
    unlocked('prayer')&&(won||objects.get('prayer').used===(s.blessing>=0))&&
    unlocked('return')===(s.keys>0)&&(!chosen||objects.get('return').used)&&
    s.seal===(!won&&(chosen?s.power===1:s.keys>0))&&
    unlocked('altar')===(s.keys>0)&&objects.get('altar').used===chosen&&chosen===(s.checkpoint===3)&&
    (s.mode!=='altar'||objects.get('altar').active)&&(s.mode!=='blessing'||objects.get('prayer').active)&&
    (!s.phase||chosen)&&(!s.victory||s.phase>0)&&(s.phase!==4||s.power===2);
}

const temporary=s=>s?.trial||s?.challenge||s?.hunt||
  ['trialWin','trialLoss','huntPick','huntWin','huntLoss'].includes(s?.mode);
// A v1 save mirrors its profile at the top level. Never recover a discarded
// practice profile from either location, even after a JSON key reorder.
// A different backup belongs to the campaign and can still be recovered.
function sameData(a,b){
  if(a===b)return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  const keys=Object.keys(a);
  return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&sameData(a[k],b[k]));
}
function validRun(s){
  if(temporary(s)||s?.version!==rules||!['play','blessing','altar','inscribe','dead','won'].includes(s.mode)||
    !int(s.seed,0,0xffffffff)||!int(s.rng,0,0xffffffff)||!int(s.next,1)||
    !int(s.actionTick??s.tick,0,s.tick)||!int(s.maxChain??0)||!int(s.ripostes??0)||!bool(s.newBest??false)||
    ![s.tick,s.kills,s.deaths].every(n=>int(n))||![s.time,s.hitStop,s.storm,s.suppressed].every(timer)||
    !int(s.power,-1,POWERS.length-1)||!int(s.blessing,-1,BLESSINGS.length-1)||!int(s.phase,0,4)||
    ![s.room,s.nextRoom,s.target].every(room)||![0,2,3].includes(s.checkpoint)||
    ![s.seen,s.objects,s.hazards,s.enemies].every(Array.isArray)||
    s.seen.length!==ROOMS.length||!s.seen.every(bool)||!validProfile(s.profile)||
    (s.chapter!==undefined&&!int(s.chapter,2,Math.min(realms.length,unlocked(s.profile))))||
    !int(s.profile.clears)||!Number.isInteger(s.profile.equipped)||!validReward(s)||
    (s.depth!==undefined&&(s.power!==2||!int(s.depth,1,depthLimit(s))))||
    !validPlayer(s.player,s)||!s.enemies.every(e=>validEnemy(e,s)))return false;
  const actors=new Set(s.enemies.map(e=>e.id));
  return actors.size===s.enemies.length&&s.hazards.every(h=>validHazard(h,actors))&&validSites(s)&&validRunes(s);
}

export function load(storage){
  try{
    const raw=storage.getItem(SAVE_KEY);
    observed.set(storage,raw);
    const record=JSON.parse(raw);
    if(record?.version!==1||incompatible(record))return empty();
    const state=validRun(record.state)?record.state:null;
    if(state)state.events=[]; // presentation cues are not part of a checkpoint
    const backup=record.profile,embedded=record.state?.profile;
    let profile=state?.profile;
    if(!profile&&temporary(record.state)){
      if(validProfile(backup)&&!sameData(backup,embedded))profile=backup;
    }else profile??=[backup,embedded].find(validProfile);
    return {state,profile:profile??null,settings:settingsOf(record.settings)};
  }catch{return empty()}
}

export function save(storage,state,settings,profile=state?.profile){
  return write(storage,state,settings,profile);
}

// Validate and persist a private candidate before publishing any economic
// change. A stale tab or failed storage write leaves the running game intact.
export function refineSaved(storage,state,settings,id,expectedLevel){
  if(!validRun(state))return false;
  const candidate={...state,player:{...state.player},profile:{...state.profile}};
  if(!refine(candidate,id,expectedLevel))return false;
  if(!write(storage,candidate,settings,candidate.profile,state.profile))return false;
  state.profile.gold=candidate.profile.gold;
  state.profile.jade=candidate.profile.jade;
  state.player.maxHp=candidate.player.maxHp;
  return true;
}

export function forgeSaved(storage,s,settings,quote){
  if(!validRun(s)||!s.profile.forge)return false;
  const candidate={...s,profile:{...s.profile,forge:copyForge(s.profile.forge)}};
  if(!forge(candidate,quote)||!write(storage,candidate,settings,candidate.profile,s.profile))return false;
  s.profile.forge=candidate.profile.forge;
  if(quote.op==='etch')s.profile.dust=candidate.profile.dust;
  s.profile.gold=candidate.profile.gold;
  return true;
}

// The title may own a profile without an active expedition. Do not create
// a resume point when training there. A failed write spends no essence.
export function promoteSaved(storage,s,settings,targetId,expectedJob,saveRun=true){
  if(!validRun(s)||!bool(saveRun))return false;
  const candidate={...s,profile:{...s.profile},player:{...s.player}};
  if(!promote(candidate,targetId,expectedJob))return false;
  if(!write(storage,saveRun?candidate:null,settings,candidate.profile,s.profile))return false;
  s.profile.job=candidate.profile.job;
  s.profile.essence=candidate.profile.essence;
  s.player.valor=candidate.player.valor;
  delete s.player.link;
  return true;
}

function write(storage,state,settings,profile,quote){
  try{
    const prev=storage.getItem(SAVE_KEY);
    // Compare with this tab's last read or write. A stale tab cannot roll back another run.
    if(observed.has(storage)&&observed.get(storage)!==prev)return false;
    if(prev){
      let record;
      try{record=JSON.parse(prev)}catch{/* a new game can replace a damaged string */}
      if(incompatible(record))return false;
      // Also reject a stale state object in the same tab, where observed
      // already points at the latest write but the client retried old data.
      // A pre-chest checkpoint cannot erase marks. Only trust a valid copy.
      const nextMarks=(state?.profile??profile)?.conquest??0;
      const missing=(record?.state?.profile?.conquest|record?.profile?.conquest)&~nextMarks;
      if(quote||missing){
        const stored=validRun(record?.state)?record.state.profile:record?.profile;
        if(validProfile(stored)){
          if(stored.conquest&missing)return false;
          if(quote&&(stored.jade?.some((rank,i)=>rank!==(quote.jade?.[i]??0))||
            (stored.job??0)!==(quote.job??0)||spent(stored)!==spent(quote)||
            (stored.forge?.rev??0)>(quote.forge?.rev??0)||
            (stored.clears??0)>(quote.clears??0)||
            (stored.xp??0)>(quote.xp??0)))return false;
        }
      }
    }
    if(state!=null&&!validRun(state)||profile!=null&&!validProfile(profile))return false;
    const raw=JSON.stringify({version:1,state:state?{...state,events:[]}:null,
      settings:settingsOf(settings),profile:state?.profile??profile});
    if(raw!==prev)storage.setItem(SAVE_KEY,raw);
    observed.set(storage,raw);
    return true;
  }catch{return false}
}
