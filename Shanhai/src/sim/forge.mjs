// Combat rolls, chapter chests and inscriptions have independent random
// streams. No render time, frame rate or inventory browsing affects a roll.
import {stormRule} from './depth.mjs';
import {pact} from './realms.mjs';
// Up to 88 pieces on a complete first journey, plus room for a detour.
export const capacity=96;
const integer=(n,max=Number.MAX_SAFE_INTEGER,min=0)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const prices=[60,120,180];
const values=[12,24,48,85,150,260];
function mix(x){
  x=Math.imul(x^(x>>>16),0x7feb352d);
  x=Math.imul(x^(x>>>15),0x846ca68b);
  return (x^(x>>>16))>>>0;
}
const rollOther=(roll,trait)=>(trait+1+mix(roll)%5)%6;
export function gearRoll(seed,source){
  const roll=mix(seed^Math.imul(source+23,0x9e3779b9));
  const n=roll%100,final=source===5;
  const slot=source<2?0:source===8?1:source===13?0:source===18?2:mix(roll+3)%3;
  const tier=source<2?0:final?(n<4?5:n<28?4:n<70?3:2):(n<5?4:n<23?3:n<60?2:1);
  const trait=mix(roll+9)%6;
  return {slot,tier,trait,extra:tier>=2?rollOther(roll+5,trait):-1,plus:0};
}
export function validForge(f){
  if(f===undefined)return true;
  if(!integer(f?.rev)||!integer(f.next,Number.MAX_SAFE_INTEGER,1)||!Array.isArray(f.items)||
    f.items.length>capacity||!Array.isArray(f.wear)||f.wear.length!==3)return false;
  const seen=new Set();
  for(const g of f.items){
    if(!integer(g?.id,f.next-1,1)||seen.has(g.id)||!integer(g.slot,2)||!integer(g.tier,5)||
       !integer(g.trait,5)||!integer(g.plus,3)||
       (g.tier<2?g.extra!==-1:!integer(g.extra,5)||g.trait===g.extra))return false;
    seen.add(g.id);
  }
  return f.wear.every((id,k)=>id===0||f.items.some(g=>g.id===id&&g.slot===k));
}
export const copyForge=f=>({...f,wear:f.wear.slice(),items:f.items.map(g=>({...g}))});
export const itemById=(f,id)=>f?.items.find(g=>g.id===id);
export function dropGear(s,source){
  if(s.trial)return;
  const p=s.profile,f=p.forge??={next:1,rev:0,items:[],wear:[0,0,0]};
  const gear={...gearRoll(s.chapter>=4?s.seed^Math.imul(0x62fb162d,s.chapter):s.chapter===3?s.seed^0xa135cdc9:s.chapter===2?s.seed^0x44f5b826:s.seed,source),id:f.next++};
  if(source===5&&s.chapter>=2)gear.tier=Math.max(Math.min(4,s.chapter+1),gear.tier);
  if(source===5&&s.power===2)gear.tier=Math.max(gear.tier,stormRule(s).tier);
  f.rev++;
  const converted=f.items.length>=capacity?values[gear.tier]:0;
  if(converted)p.gold+=converted;
  else{
    f.items.push(gear);
    // Never replace a player's choice with a higher roll of a different build.
    if(!f.wear[gear.slot])f.wear[gear.slot]=gear.id;
  }
  s.events.push({type:'gear',gear:{...gear},converted,worn:f.wear[gear.slot]===gear.id});
  return gear;
}

export function forgeOffer(s,op,id,feed=0){
  const f=s.profile.forge,g=itemById(f,id),spare=itemById(f,feed);
  const q={op,id,feed,rev:f?.rev,cost:0,allowed:false};
  if(!g||s.trial||s.mode!=='play'||s.player.hp<=0||op!=='fuse'&&feed!==0)return q;
  const worn=f.wear[g.slot]===id;
  switch(op){
    case 'wear':q.allowed=!worn;break;
    case 'scrap':
      q.cost=-values[g.tier];q.allowed=!worn;break;
    case 'recycle':{
      const loose=f.items.filter(item=>item.tier<2&&item.plus===0&&!f.wear.includes(item.id));
      q.ids=loose.map(item=>item.id);
      q.white=loose.filter(item=>item.tier===0).length;
      q.cost=-loose.reduce((total,item)=>total+values[item.tier],0);
      q.allowed=loose.length>0;
      break;
    }
    case 'etch':{
      if(g.extra<0||!worn||!s.profile.dust)break;
      // Preview the result deterministically. Cancelling and reloading never
      // burns a material, and a paid reroll always changes the secondary.
      const options=[0,1,2,3,4,5].filter(n=>n!==g.trait&&n!==g.extra);
      q.next=options[mix(Math.imul(id,0x73495f2b)^Math.imul(g.extra+1,0x35bcc2ad)^g.trait^g.tier)%4];
      q.dust=1;q.allowed=true;break;
    }
    case 'raise':
      q.cost=prices[g.plus]??0;q.allowed=q.cost>0&&s.profile.gold>=q.cost;break;
    case 'fuse':
      // Preserve the core's level and primary trait. The secondary trait is
      // hidden until fusion. Once acquired it rerolls on each later fusion.
      q.allowed=!!spare&&id!==feed&&g.tier<5&&g.tier===spare.tier&&!f.wear.includes(feed);
      break;
  }
  return q;
}
export function forge(s,quote){
  if(!quote)return false;
  const {op,id,feed}=quote,q=forgeOffer(s,op,id,feed);
  if(!q.allowed||q.rev!==quote.rev||q.cost!==quote.cost||!quote.allowed)return false;
  const f=s.profile.forge,g=itemById(f,id);
  if(op==='wear')f.wear[g.slot]=id;
  if(op==='etch'){
    if(q.next!==quote.next||q.dust!==quote.dust)return false;
    g.extra=q.next;s.profile.dust-=q.dust;
  }
  if(op==='recycle'){
    if(!Array.isArray(quote.ids)||quote.ids.length!==q.ids.length||q.white!==quote.white||
      q.ids.some((id,i)=>quote.ids[i]!==id))return false;
    const remove=new Set(q.ids);
    f.items=f.items.filter(item=>!remove.has(item.id));
  }
  if(op==='raise')g.plus++;
  if(op==='scrap'||op==='fuse'){
    const remove=op==='fuse'?feed:id;
    f.items=f.items.filter(item=>item.id!==remove);
  }
  if(op==='fuse'){
    g.tier++;
    if(g.tier>=2)g.extra=rollOther(Math.imul(id,0x85ebca6b)^Math.imul(feed,0xc2b2ae35)^g.tier,g.trait);
  }
  s.profile.gold-=q.cost;
  f.rev++;
  return true;
}

// Derive stats only at gameplay events. A medal trial always uses its own kit.
export const basePower=g=>3+g.tier+g.plus;
export const traitPower=(k,tier)=>[2,3,4,4,2,1][k]+Math.floor(tier/2);
const blank={third:0,guard:0,perfect:0,counter:0,surge:0,potion:0,jab:0,mask:0};
const bySlot=['third','guard','perfect'];
const byTrait=['third','counter','surge','potion','perfect','jab'];
export function stats(s){
  const f=s.profile.forge;
  if(s.trial||!f&&!s.profile.pact)return blank;
  const out={...blank};
  if(s.profile.pact){
    const mark=pact(s.profile,s.profile.pact);
    if(mark.open)out[mark.stat]+=mark.bonus;
  }
  if(!f)return out;
  for(const id of f.wear){
    if(!id)continue;
    const g=itemById(f,id);
    out[bySlot[g.slot]]+=basePower(g);
    for(const k of [g.trait,g.extra])if(k>=0){
      out[byTrait[k]]+=traitPower(k,g.tier);out.mask|=1<<k;
    }
  }
  return out;
}

// Guardian inscriptions last for one expedition. A save needs only the
// number of unlocked picks and the history, never a cached list of offers.
export const pending=s=>(s.runes?.total??0)-(s.runes?.picks.length??0);
function draft(seed,picks){
  const pool=[0,1,2,3,4,5].filter(k=>!picks.includes(k));
  let roll=mix(seed^Math.imul(1+picks.length,0x517cc1b7));
  const result=[];
  while(result.length<3){
    result.push(pool.splice(roll%pool.length,1)[0]);roll=mix(roll+1);
  }
  return result;
}
export function choices(s){
  return pending(s)>0?draft(s.seed,s.runes.picks):[];
}
export function validRunes(s){
  if(s.runes===undefined)return s.mode!=='inscribe';
  const {total,picks}=s.runes??{};
  if(!integer(total,3,1)||!Array.isArray(picks)||picks.length>total||
      total>s.objects.filter(o=>o?.used&&o.kind==='chest'&&o.boss!=='kui').length)return false;
  if(!picks.every((k,i)=>draft(s.seed,picks.slice(0,i)).includes(k)))return false;
  return s.mode!=='inscribe'||pending(s)>0;
}
export const powers=[[12,22],[24,40],[10,18],[3,6],[.7,1.2],[.4,.8]];
export function runeValue(s,id,bonus){
  if(s.trial||!s.runes?.picks.includes(id))return 0;
  return powers[id][((bonus??stats(s)).mask>>id)&1];
}
