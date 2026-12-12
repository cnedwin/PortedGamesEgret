import {expanse} from './expanse.mjs';
import {marks} from './conquest.mjs';
export const realms=[
  {name:'流波雷渊',en:'Tidal Thunder',boss:'夔',foe:'Kui',loot:3,
    tip:'开水闸削弱雷池，精闪后反击',hint:'Drain the pools and counter after a perfect dodge'},
  {name:'鹿吴沉窟',en:'Sunken Caves',boss:'蛊雕',foe:'Gudiao',loot:5,
    tip:'看涟漪避开水下伏击，搜集三颗灵珠',hint:'Read ripples, evade the ambush and collect three pearls'},
  {name:'青丘幻宫',en:'Palace of Mirrors',boss:'九尾狐',foe:'Nine-Tailed Fox',loot:6,
    tip:'倒影辨真伪，收集镜砂洗炼蓝品以上武备',hint:'Follow reflections and collect glass to reroll gear'},
  ...expanse,
];
export const clearKeys=['','caveClears','mirrorClears','gorgeClears','cityClears','fallsClears',
  'prisonClears','palaceClears','marshClears','nightClears'];
export const laterKeys=clearKeys.slice(1);
export const numerals=['I','II','III','IV','V','VI','VII','VIII','IX','X'];
export const ordinals='一二三四五六七八九十';
export function unlocked(p){
  if(!p?.clears)return 1;
  let n=2;
  while(n<realms.length&&p[clearKeys[n-1]]>0)n++;
  return n;
}
export function cleared(p,n){
  return n===1?(p.clears??0)-laterKeys.reduce((total,k)=>total+(p[k]??0),0):p[clearKeys[n-1]]??0;
}
export const realm=s=>realms[(s.chapter??1)-1];
export const realmTitle=(n,en)=>en?'CHAPTER '+numerals[n-1]+'   ·   '+realms[n-1].en:
  '第'+ordinals[n-1]+'章  ·  '+realms[n-1].name;
export const bits=n=>Number(!!(n&1))+Number(!!(n&2))+Number(!!(n&4));
// Numbers store the original first twelve bits unchanged. JS bitwise operators
// truncate to 32 bits and must not be used on the ninth and tenth volumes.
export const recorded=(p,i)=>Math.floor((p?.codex??0)/2**i)%2===1;
export const sealCount=p=>realms.reduce((sum,_,i)=>{
  const n=Math.floor((p?.codex??0)/16**i)%16;
  return sum+bits(n)+Number(n>=8);
},0);
export const shards=(p,n)=>(p.fragments??0)>>((n-4)*3)&7;
export function pact(p,n){
  const [name,en,stat,desc,detail,base,per]=realms[n-1].sign;
  const count=bits(shards(p,n)),bonus=base+count*per;
  return {name,en,stat,desc,detail,bonus,count,open:cleared(p,n)>0,active:p.pact===n};
}
export function bindPact(s,n){
  if(s.trial||s.mode!=='play'||!Number.isInteger(n)||n<4||n>realms.length||!cleared(s.profile,n))return false;
  if(s.profile.pact===n)delete s.profile.pact;
  else s.profile.pact=n;
  return true;
}
export function validCampaign(p){
  const whole=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  if(!whole(p.clears??0,Number.MAX_SAFE_INTEGER)||laterKeys.some(k=>!whole(p[k]??0,p.clears??0)))return false;
  if(p.conquest!==undefined){
    if(!whole(p.conquest,2**30-1)||p.conquest&&!p.nightClears)return false;
    for(let n=1;n<=realms.length;n++){
      const mask=marks(p,n);
      // The third mark always implies a depth III clear in this same realm.
      if(mask&&(cleared(p,n)<2||(mask&4)&&!(mask&2)))return false;
    }
  }
  const cap=unlocked(p);
  return (!p.clears||cleared(p,1)>=1)&&!clearKeys.slice(cap).some(k=>p[k])&&
    whole(p.codex??0,16**cap-1)&&whole(p.fragments??0,8**Math.max(0,cap-3)-1)&&
    (p.pact===undefined||(whole(p.pact,cap)&&p.pact>=4&&cleared(p,p.pact)>0))&&
    (!p.pearls||cap>=2)&&(!p.dust||cap>=3)&&(!p.items.includes(5)||p.caveClears>0)&&(!p.items.includes(6)||p.mirrorClears>0);
}
