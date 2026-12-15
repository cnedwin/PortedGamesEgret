// Only store the player's decisions. Rebuild every battlefield, opponent and
// private ring token from the rules shipped with the current game.
import { ORDER, REGIMENTS, playerLoadout } from './sim/regiments.mjs';
import { planRoad, PLACES } from './sim/road.mjs';
import { planExpedition, SUPPLIES } from './sim/expedition.mjs';
import { createRing, RING_PERKS } from './sim/ring.mjs';
import { planDuelSeries, seriesStanding } from './sim/duel-series.mjs';

const tours=['road','expedition','frontier','ring','series'];
const natural=(x,limit=100000000)=>Number.isSafeInteger(x)&&x>=0&&x<=limit;
const count=x=>natural(x)?x:0;
const dict=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const validKit=k=>ORDER.includes(k?.regiment)&&Array.isArray(k.skills)&&Array.isArray(k.talents);
export function readKit(d,id){
  const kit=d.kits?.[id];
  return validKit(kit)&&kit.regiment===id?playerLoadout(id,kit):undefined;
}
export function rememberKit(d,kit){
  if(validKit(kit)) d.kits={...dict(d.kits),[kit.regiment]:playerLoadout(kit.regiment,kit)};
}
export function startTour(type,loadout,{seed=1,veteran=false,place,foe}={}){
  const regiment=loadout.regiment, expedition=type==='expedition'||type==='frontier';
  const series=type==='series'?seriesStanding():null;
  const ring=type==='ring'?createRing(regiment,seed):null;
  const stages=ring?.stages??(series?planDuelSeries(place,foe):expedition?planExpedition({veteran,campaign:type}):planRoad(regiment));
  // A repeated opponent should not follow the same sequence on each field.
  if(series)for(const st of stages)st.seed=(seed+Math.imul(st.index,0x9e3779b9))>>>0;
  return {regiment,type,loadout:playerLoadout(regiment,loadout),veteran:expedition&&veteran,seed:seed>>>0,
    expedition,ring,series,free:!!series,stages,at:0,scores:[]};
}
export function slotOf(run){
  return [run.type,run.regiment,run.veteran?'hard':'normal'].join('/');
}
const slots=d=>Array.isArray(d.tours)?d.tours.slice(0,ORDER.length*7):[];
export function archive(d,run){d.tours=slots(d).filter(other=>other&&slotOf(other)!==slotOf(run));}
export function checkpoint(d,run,pending){
  if(!tours.includes(run.type))return;
  const {type,seed,veteran,at,scores,ring,regiment,loadout,stages,series}=run;
  const supply=stages[at]?.supplies;
  const record={version:1,type,seed,veteran,at,scores:[...scores],regiment,loadout:playerLoadout(regiment,loadout)};
  if(supply)record.supply=supply;
  if(series) Object.assign(record,{place:stages[0].place,foe:stages[0].foes[0],wins:series.wins,losses:series.losses});
  if(ring) record.ring={wins:ring.wins,score:ring.score,hp:ring.hp,perks:[...ring.perks],bonus:ring.bonus};
  if(pending)record.pending={stats:{...pending.stats},receipt:pending.receipt};
  archive(d,run);
  d.tours.unshift(record);
}
function restore(q){
  if(!q||q.version!==1||!tours.includes(q.type)||!natural(q.seed,0xffffffff)||!validKit(q.loadout)||
    q.loadout.regiment!==q.regiment||typeof q.veteran!=='boolean'||!Array.isArray(q.scores)||!q.scores.every(s=>natural(s)))return;
  if(q.type==='series'&&(!PLACES.includes(q.place)||!ORDER.includes(q.foe)||q.foe===q.regiment||
    !natural(q.wins,1)||!natural(q.losses,1)||q.wins+q.losses!==q.at))return;
  const run=startTour(q.type,q.loadout,q);
  if(!natural(q.at,run.stages.length-1)||run.veteran!==q.veteran)return;
  run.at=q.at;
  if(q.pending){
    const s=q.pending.stats;
    if((!run.expedition&&!run.ring)||q.at===run.stages.length-1||!s||!Number.isFinite(s.time)||s.time<0||
      ![s.score,s.deflects,s.broken,s.taken].every(x=>natural(x)))return;
    // The grant was already applied. A reload reopens the choice, never the payment.
    run.pending={stats:{time:s.time,score:s.score,deflects:s.deflects,broken:s.broken,taken:s.taken}};
    const r=q.pending.receipt;
    if(r&&natural(r.gain,150)&&Array.isArray(r.unlocked)){
      run.pending.receipt={gain:r.gain,unlocked:r.unlocked.filter(k=>MEDALS.includes(k)),trial:!!r.trial,rankUp:!!r.rankUp};
    }
  }
  if(run.expedition&&q.at>0){
    if(!SUPPLIES.includes(q.supply))return;
    run.stages[q.at].supplies=q.supply;
  }
  if(run.series)run.series=seriesStanding(q.wins,q.losses);
  if(run.ring){
    const r=q.ring;
    if(!r||r.wins!==run.at+Number(!!q.pending)||!natural(r.score)||!Number.isFinite(r.hp)||r.hp<.5||r.hp>1||
      !natural(r.bonus,400)||!Array.isArray(r.perks)||r.perks.length!==q.at||!r.perks.every(p=>RING_PERKS.includes(p)))return;
    Object.assign(run.ring,{hp:r.hp,perks:[...r.perks],score:r.score,wins:r.wins,bonus:r.bonus,choosing:!!q.pending});
  }
  if(q.scores.length!==((run.series||run.ring)?0:q.at+Number(!!q.pending)))return;
  run.scores=[...q.scores];
  return run;
}
// A tab can keep playing after another tab has advanced or replaced its
// slot. Compare just this slot so unrelated games and settings can coexist.
const expected = new WeakMap();
function snapshot(d,run){
  const key=slotOf(run);
  return JSON.stringify(slots(d).find(s=>s&&slotOf(s)===key)??null);
}
export function guardTour(d,run){
  expected.set(run,snapshot(d,run));
  return run;
}
export function commitTour(save,run,change){
  save.refresh();
  if(expected.get(run)!==snapshot(save.data,run))return false;
  save.update(change);
  guardTour(save.data,run);
  return true;
}
export function resumeList(d,id){
  return slots(d).filter(q=>!id||q?.regiment===id).map(restore).filter(Boolean).map(r=>guardTour(d,r));
}

export const RANKS=[0,40,120,260,500];
export const MEDALS=['signature','swift','untouched','road','ring','expedition','frontier','veteran','series'];
export function progress(d,id){
  const book=d.service?.[id],merit=count(book?.merit);
  const rank=RANKS.filter(threshold=>merit>=threshold).length-1;
  const medals=MEDALS.filter(key=>book?.medals?.[key]===true);
  const worn=medals.includes(book?.worn)?book.worn:'rank';
  return {rank,merit,medals,worn,wins:count(book?.wins),runs:count(book?.runs),
    best:dict(book?.best),next:RANKS[rank+1]??null};
}
export const totalMerit=d=>ORDER.reduce((sum,id)=>sum+progress(d,id).merit,0);
export function badge(d,id){
  const {rank,worn}=progress(d,id);
  return worn==='rank'?'rank'+rank:'title_'+(worn==='signature'?id:worn);
}
export function wear(d,id,key){
  if(!ORDER.includes(id)||!d.service?.[id]||!(key==='rank'||progress(d,id).medals.includes(key)))return false;
  d.service[id].worn=key;
  return true;
}

export function tallyForBout(){
  return {deflects:0,broken:0,blocks:0,riding:0,arrows:0,skills:0,chain:0,burst:0,last:-10};
}
export function observe(t,e,hero,time){
  if(e.type==='block'&&e.who===hero.id)t.blocks++;
  if(e.type!=='hit'||e.by!==hero.id||e.quiet||!e.damage)return;
  if(hero.mounted)t.riding++;
  if(e.arrow)t.arrows++;
  if(REGIMENTS.vanguard.skills.includes(e.skill))t.skills++;
  t.chain=time-t.last<=1.8?t.chain+1:1;
  t.burst=Math.max(t.burst,t.chain);
  t.last=time;
}
export function signature(id,t){
  return {yulin:t.blocks+t.deflects>=2,tiger:t.burst>=3,vanguard:t.skills>=1,
    archer:t.arrows>=3,plume:t.riding>=2}[id];
}
export function award(d,run,stats,t,won,last){
  const {regiment:id,type,veteran}=run;
  if(!won||!tours.includes(type))return null;
  const old=progress(d,id), medals=Object.fromEntries(old.medals.map(m=>[m,true])), unlocked=[];
  const unlock=(key,condition)=>{
    if(condition&&!medals[key]){medals[key]=true;unlocked.push(key);}
  };
  const trial=signature(id,t);
  unlock('signature',trial);
  unlock('swift',stats.time<=25);
  unlock('untouched',stats.taken===0);
  unlock(type,last);
  unlock('veteran',last&&veteran);
  // All rewards are honours. Rank never changes combat stats or matchmaking.
  const gain=10+(trial?5:0)+(last?20:0)+(veteran?5:0)+unlocked.length*10;
  const best={...old.best};
  if(last&&run.expedition){
    const key=type+(veteran?'Hard':'');
    best[key]=Math.max(count(best[key]),run.scores.reduce((a,b)=>a+b,0));
  }
  const book={merit:old.merit+gain,wins:old.wins+1,runs:old.runs+Number(last),medals,best,
    worn:unlocked.includes('signature')&&old.worn==='rank'?'signature':old.worn};
  d.service={...dict(d.service),[id]:book};
  d.lastRegiment=id;
  return {gain,unlocked,trial,rankUp:old.rank<progress(d,id).rank};
}
