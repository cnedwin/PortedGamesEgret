// Permanent training belongs to the account. The altar's choice, blessing,
// temporary protection and valor all belong to one expedition.
import {ORIGINS,TREES} from './classes.mjs';
export {ORIGINS};
export const MAX_XP=5900, ULT_DURATION=.75;
export const JOBS=[
  {name:'武卒',en:'Vanguard',desc:'三段连击，精准闪避',detail:'Combo and perfect dodge'},
  {name:'玄甲卫',en:'Iron Guard',desc:'受到伤害降低 18%',detail:'18% less damage taken'},
  {name:'破军侯',en:'Vanquisher',desc:'第三击增伤 18%',detail:'Third hit deals +18%'},
  {name:'镇岳神将',en:'Stone Marshal',desc:'雷震扩大 25%，震晕群敌',detail:'Surge +25% radius and stun',
    ultimate:'镇岳天崩',ultimateEn:'Earthfall',ultDesc:'震地，群敌昏迷 2 秒',ultDetail:'Slam and stun mobs for 2 s'},
  {name:'不动明王',en:'Immovable King',desc:'反击护身 0.48 秒',detail:'Counter guards for 0.48 s',
    ultimate:'金刚不坏',ultimateEn:'Diamond Ward',ultDesc:'震退近敌，护身 2 秒',ultDetail:'Repel and guard for 2 s'},
  {name:'血煞战神',en:'Bloodlord',desc:'雷震命中回复 8 气血',detail:'Surge restores 8 HP on hit',
    ultimate:'血海夺魄',ultimateEn:'Soul Harvest',ultDesc:'吸取气血，最多 36 点',ultDetail:'Drain up to 36 HP'},
  {name:'无双武圣',en:'Peerless Sage',desc:'反击减闪避冷却 0.25 秒',detail:'Counter cuts dash CD by 0.25 s',
    ultimate:'无双乱舞',ultimateEn:'Whirlwind',ultDesc:'近身连续横扫四次',ultDetail:'Strike nearby foes four times'},
].map(j=>({ultimate:'',ultimateEn:'',ultDesc:'',ultDetail:'',...j}));

export const jobsFor=(origin=0)=>TREES[origin]??JOBS;

export function levelOf(profile){
  const xp=profile?.xp;
  return 1+Math.floor((Number.isSafeInteger(xp)?Math.min(MAX_XP,Math.max(0,xp)):0)/100);
}
export function levelMilestone(e){
  return [60,45,35,15,10].find(n=>e.level>=n&&(e.fromLevel??e.level-1)<n)??0;
}
const branch=[0,1,2,1,1,2,2];
const requiredLevel=[1,15,15,35,35,35,35];
export function validProgress(profile){
  if(!profile||typeof profile!=='object'||Array.isArray(profile))return false;
  const {origin=0,xp=0,job=0,essence=0}=profile;
  return Number.isInteger(origin)&&origin>=0&&origin<ORIGINS.length&&
    Number.isSafeInteger(xp)&&xp>=0&&xp<=MAX_XP&&
    Number.isInteger(job)&&job>=0&&job<JOBS.length&&levelOf(profile)>=requiredLevel[job]&&
    Number.isSafeInteger(essence)&&essence>=0&&essence<=(profile.clears??0);
}
export const hasUltimate=p=>Number.isInteger(p?.job)&&p.job>=3&&p.job<=6&&levelOf(p)>=45;
export const ultimateReady=s=>hasUltimate(s.profile)&&s.player.valor===100&&!s.player.ultimate&&s.player.hp>0;

export function promotionInfo(profile,target){
  const current=profile?.job??0,level=levelOf(profile);
  const valid=validProgress(profile)&&Number.isInteger(target)&&target>0&&target<JOBS.length;
  const parent=valid&&target>2?branch[target]:0;
  const required=valid?requiredLevel[target]:0;
  const selected=valid&&(current===target||branch[current]===target);
  const reselect=parent?current>=3:current>0;
  const cost=valid&&!selected&&reselect?1:0;
  const reason=!valid?'invalid':selected?'selected':level<required?'level':
    parent&&parent!==branch[current]?'branch':cost>(profile.essence??0)?'essence':'';
  return {level,required,parent,selected,cost,reason,allowed:!reason};
}

// A change of the first branch removes its old specialization. A second
// branch can only be selected under the currently trained first branch.
export function promote(s,target,expectedJob){
  const p=s.profile;
  if((p.job??0)!==expectedJob||s.player.ultimate>0)return false;
  const offer=promotionInfo(p,target);
  if(!offer.allowed)return false;
  p.job=target;
  p.essence=(p.essence??0)-offer.cost;
  s.player.valor=0;
  delete s.player.link;
  return true;
}

// Emit one aggregate advancement per simulation step, including when an
// area attack defeats several enemies or a guardian grants multiple levels.
export function earnXp(s,amount){
  const profile=s.profile,fromLevel=levelOf(profile);
  profile.xp=Math.min(MAX_XP,(profile.xp??0)+amount);
  const level=levelOf(profile);
  if(level===fromLevel)return;
  const event=s.events.find(e=>e.type==='levelup');
  if(event)event.level=level;
  else{
    const {id,x,z,angle}=s.player;
    s.events.push({type:'levelup',id,x,z,angle,fromLevel,level});
  }
}
