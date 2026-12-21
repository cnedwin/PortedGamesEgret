// A local seasonal trial. Only an actual choice writes to the save. Preview
// and validation neither roll the campaign RNG nor advance a day.
import { SECTS, SECT_BY_ID } from '../data/sects.mjs';
import { grow, remember } from './disciples.mjs';

export const rites={
  wudang: ['太极听泉','Still waters','山泉忽紧忽缓。师兄领息，师弟调息。','One disciple leads the breath. The other follows the spring.','引气','Lead','归元','Return','inner','balance','herb'],
  emei: ['金顶问心','Lotus vigil','暮钟三响，听准钟音，合掌定心。','Follow the bell through three changes of pitch.','听钟','Listen','合掌','Pray','inner','echo','herb'],
  kunlun: ['雪岭引灯','Beacon pass','雪岭三座烽台，顺风点灯，逆风护焰。','Shield the light as the wind shifts over three ridges.','添薪','Kindle','护焰','Shield','blade','crossing','stone'],
  tangmen: ['千机连环','Gearworks','两枚铜轮共用一根轴，连动三次对齐刻线。','Turn the linked wheels to align their marks in three moves.','转外轮','Outer','转内轮','Inner','dart','gear','iron'],
  shaolin: ['晨钟传灯','Temple bells','新入门的弟子要领钟，听完一段，再合一段。','Help the novices answer three phrases of the temple bell.','叩钟','Strike','止音','Damp','fist','echo','wood'],
  huashan: ['绝壁栈道','Cliff path','岚气将合，选准歇脚的时机再登险峰。','Pace the ascent before fog covers the cliff path.','登阶','Climb','驻足','Rest','blade','crossing','stone'],
  gaibang: ['百家粥棚','Soup kitchen','柴火不多，三次调配，让最后一碗也有余温。','Balance fuel and water so the final bowl stays warm.','添柴','Stoke','注水','Pour','pole','balance','wood'],
  mingjiao: ['圣火流光','Sacred flame','风从火坛两侧交替吹来，调动火盆汇成一线。','Channel the shifting winds into a single line of fire.','左旋','Left','右旋','Right','fist','gear','gold'],
  caobang: ['夜渡连舟','Night crossing','暗礁前水势多变，船工须乘流、收桨。','Read each current and bring the cargo past the shoals.','扬帆','Sail','收桨','Drift','pole','crossing','wood'],
  yaowang: ['百草回春','Herbal remedy','炉温起落，在三次调火后留下恰好的药性。','Adjust the heat three times to preserve the herbs.','煨火','Heat','晾药','Cool','inner','balance','herb'],
  chongsheng: ['三塔梵音','Three echoes','三座塔依次回响，轮流接引梵音。','Take turns answering the echoes of the three pagodas.','引磬','Chime','诵经','Chant','inner','echo','gold'],
  quanzhen: ['北斗步罡','Seven stars','仰观七星，沿石刻星图三步归位。','Walk the carved constellation in three steps.','顺行','Forward','逆行','Reverse','inner','gear','stone']
};
const names=SECTS.map(s=>s.id);
const seasons=90;
const wrap=n=>(n%7+7)%7;
const apply=(kind,n,step,k)=>{
  if(kind==='echo')return n*2+k;
  if(kind==='gear')return wrap(n+(k?-1:1)*(step+1));
  if(kind==='crossing')return n+(k?1:step+2);
  return n+(k?-1:2);
};
const walk=(kind,start,steps)=>steps.reduce((n,k,i)=>apply(kind,n,i,k),start);
const signal=(day,id,seed)=>((Math.imul(seed|0,197)+names.indexOf(id)*37+day*13)>>>0);
const keys=n=>[n>>2&1,n>>1&1,n&1];
function puzzle(rite,season,seed,id){
  const mode=rite[9],n=signal(season,id,seed);
  const start=mode==='balance'?3:mode==='gear'?1+n%6:0;
  const code=keys(1+n%6);
  return {mode,start,code,target:walk(mode,start,code)};
}

// Visiting schools move from one capital to the next each season.
// Eliminated sects and abandoned seats cannot grant a pact.
function atHome(world,id){
  return id!==world.playerSect&&world.sects[id]?.alive&&world.places[SECT_BY_ID[id].seat]?.owner===id;
}
function visitor(world,season){
  const eligible=names.filter(id=>atHome(world,id));
  if(!eligible.length)return;
  return eligible[(signal(0,world.playerSect,world.seed)+season)%eligible.length];
}
function pupils(world){
  return Object.values(world.persons).filter(p=>p.school===world.playerSect&&p.rank<5&&(p.wounds??0)<=0&&world.places[p.place]?.owner===world.playerSect);
}
function pairKey(a,b){return Math.min(a,b)+'/'+Math.max(a,b);}
// Only opening the trial needs a sorted roster. The map and the court
// also read this small visit record when the simulation advances.
export function currentVisit(world){
  if(!world||world.outcome||!world.sects?.[world.playerSect]?.alive)return {};
  const season=Math.floor(world.day/seasons),r=world.rites;
  if(r?.season!==season)return {guest:visitor(world,season)};
  return {guest:atHome(world,r.guest)?r.guest:undefined,receipt:r.receipt};
}
export function riteView(world){
  if(!world||world.outcome||!world.sects[world.playerSect]?.alive)return null;
  const id=world.playerSect,rite=rites[id];
  if(!rite)return null;
  const season=Math.floor(world.day/seasons),state=world.rites;
  const active=season===state?.season;
  const {guest}=currentVisit(world);
  const next=seasons-world.day%seasons;
  const info={season,rite,guest,next,bonds:state?.bonds??[],record:state?.record??0,streak:state?.streak??0};
  if(active&&state.receipt){
    const author=guest??(state.receipt.reply?state.guest:undefined);
    return {...info,phase:'done',receipt:state.receipt,author,request:author?letter(world,season,author):null};
  }
  const list=pupils(world).sort((a,b)=>(b.apt[rite[8]]-a.apt[rite[8]])||a.id-b.id);
  const present=active&&state.pair.every(key=>list.some(p=>p.id===key));
  if(!present)return {...info,phase:'offer',list};
  const {mode,start,target,code}=puzzle(rite,season,world.seed,id);
  const {pair,steps}=state;
  const score=walk(mode,start,steps);
  const moves=[0,1].map(k=>apply(mode,score,steps.length,k));
  const tie=info.bonds.find(b=>b.key===pairKey(...pair));
  const [a,b]=pair.map(id=>world.persons[id]);
  const junior=(a.level-b.level||a.xp-b.xp||a.age-b.age||b.id-a.id)<0?0:1;
  const choice=state.choice;
  return {...info,tie,choice,junior,phase:'play',score,start,steps,mode,target,pair,code,moves};
}
const indexOf=v=>typeof v==='number'&&Number.isSafeInteger(v)||typeof v==='string'&&/^\d+$/.test(v)?Number(v):NaN;
export function beginRite(world,{season,lead,mate}){
  const v=riteView(world);
  const pair=[indexOf(lead),indexOf(mate)];
  if(v?.phase!=='offer'||v.season!==indexOf(season)||pair[0]===pair[1]||!pair.every(id=>v.list.some(p=>p.id===id)))return false;
  const last=world.rites;
  const keep=last?.season===v.season||(last?.season===v.season-1&&last.receipt?.won);
  world.rites={season:v.season,guest:v.guest,pair,bonds:v.bonds,steps:[],record:v.record,streak:keep?v.streak:0};
  return true;
}
// A promise belongs to this pairing and this season. Never infer it from
// the next bond, which is written only after both pupils finish the lesson.
export function conferRite(world,{season,lead,mate,choice}){
  const v=riteView(world);
  if(v?.phase!=='play'||v.choice||v.season!==indexOf(season)||
     v.pair[0]!==indexOf(lead)||v.pair[1]!==indexOf(mate))return false;
  if(choice==='revise'&&v.tie?.style==='friends'&&v.steps.length===2)v.steps[1]^=1;
  else if(choice!=='pledge'||v.tie?.style!=='rivals'||v.steps.length!==0)return false;
  world.rites.choice=choice;
  return true;
}
export function playRite(world,{season,step,move,lead,mate}){
  const v=riteView(world),k=indexOf(move);
  if(v?.phase!=='play'||v.season!==indexOf(season)||v.steps.length!==indexOf(step)||
    v.pair[0]!==indexOf(lead)||v.pair[1]!==indexOf(mate)||(k!==0&&k!==1))return false;
  const r=world.rites;
  r.steps.push(k);
  if(r.steps.length<3)return true;
  const score=v.moves[k],won=score===v.target;
  const [a,b]=r.pair.map(id=>world.persons[id]);
  const id=world.playerSect,books=world.sects[id];
  const bond=pairKey(a.id,b.id);
  const last=r.bonds.find(x=>x.key===bond);
  const depth=Math.min(3,(last?.depth??0)+1);
  const affinity=(a.apt[v.rite[8]]+b.apt[v.rite[8]])>=134;
  const style=won?'friends':'rivals';
  r.bonds=[{key:bond,depth,style},...r.bonds.filter(x=>x.key!==bond)].slice(0,10);
  r.streak=won?r.streak+1:0;
  r.record+=Number(won);
  const bonus=won&&r.streak%3===0;
  const xp=10+depth*3+(won?11:0)+(affinity?5:0);
  const amount=won?4+depth:1;
  const fame=Math.max(0,Math.min(1000-books.renown,(won?5:1)+(bonus?4:0)));
  const guest=v.guest,other=world.sects[guest];
  const pact=!!(won&&other?.alive&&world.places[SECT_BY_ID[guest].seat]?.owner===guest);
  if(pact){
    books.relations[guest]=Math.min(100,books.relations[guest]+6);
    other.relations[id]=Math.min(100,other.relations[id]+6);
  }
  const share=won&&r.choice==='pledge'?Math.floor(xp/3):0;
  const awards=[0,1].map(i=>xp+(i===v.junior?share:-share));
  for(const [i,p] of [a,b].entries()){
    grow(world,p,awards[i]);
    p.loyalty=Math.min(100,p.loyalty+(won?2:1));
    remember(world,p,won?'同门会课，结为知己':'同门会课，相约再比');
  }
  books.renown+=fame;
  books.res[v.rite[10]]+=amount;
  r.receipt={won,score,target:v.target,amount,xp,fame,pact,depth,bonus,names:[a.name,b.name]};
  if(share)r.receipt.awards=awards;
  return true;
}

// A visitor brings one seasonal request. Lending supplies helps a real
// neighbour recover. Going on the expedition instead exchanges resources.
const calls=['herb','wood','stone','iron'];
function letter(world,season,guest){
  const from=world.sects[world.playerSect],to=world.sects[guest];
  const index=season%calls.length,need=calls[index];
  const local=rites[guest][10],reward=local===need?'gold':local;
  return {index,need,reward,aid:from.res[need]>=5,
    explore:from.grain>=5&&to.res[reward]>=4};
}
function peace(from,to,until){
  const treaties=from.truce??={};
  treaties[to]=Math.max(treaties[to]??0,until);
}
export function answerRite(world,{season,guest,choice}){
  const v=riteView(world);
  if(!v?.request||v.receipt.reply||v.season!==indexOf(season)||v.guest!==guest||
     !['aid','explore'].includes(choice)||!v.request[choice])return false;
  const id=world.playerSect,a=world.sects[id],b=world.sects[guest];
  // Calculate the capped reward before adding it. Patrol renown is fractional,
  // so subtracting the new and old balances can overshoot the reward at 128.
  const gain=choice==='aid'?Math.min(12,100-a.relations[guest]):Math.min(3,1000-a.renown);
  if(choice==='aid'){
    const key=v.request.need;
    a.res[key]-=5;
    b.res[key]+=5;
    a.relations[guest]+=gain;
    b.relations[id]=Math.min(100,b.relations[id]+12);
    peace(a,guest,world.day+90);
    peace(b,id,world.day+90);
  }else{
    const key=v.request.reward;
    a.grain-=5;
    b.grain+=5;
    b.res[key]-=4;
    a.res[key]+=4;
    a.renown+=gain;
  }
  v.receipt.reply=choice;
  v.receipt.gain=gain;
  return true;
}

// Two *other* schools negotiate once at the turn of a season. Existing
// campaigns stay deterministic until the player joins the exchange.
export function seasonalNews(world){
  if(!world.rites||world.outcome||world.day%seasons!==0)return;
  const pool=names.filter(id=>atHome(world,id));
  if(pool.length<2)return;
  const ix=signal(world.day/seasons,world.playerSect,world.seed)%pool.length;
  const a=pool[ix],b=pool[(ix+1)%pool.length],s=world.sects[a],t=world.sects[b];
  const word=SECT_BY_ID[a].name+' · '+SECT_BY_ID[b].name+' · ';
  const pact=s.relations[b]>=0||(s.truce?.[b]??0)>world.day;
  const gain=pact?9:-5;
  s.relations[b]=Math.max(-100,Math.min(100,s.relations[b]+gain));
  t.relations[a]=Math.max(-100,Math.min(100,t.relations[a]+gain));
  if(pact){
    peace(s,b,world.day+90);
    peace(t,a,world.day+90);
  }else{
    const key=calls[world.day/seasons%4];
    const winner=s.renown>=t.renown?s:t;
    winner.res[key]+=3;
  }
  return word+(pact?'相约守望一季':'争夺山中物产');
}

export function validRites(r,day,player){
  if(r===undefined)return true;
  const nat=v=>Number.isSafeInteger(v)&&v>=0;
  const positive=v=>nat(v)&&v>0;
  const bounded=(v,max)=>Number.isFinite(v)&&v>=0&&v<=max;
  function validBond(b){
    if(typeof b?.key!=='string'||!['friends','rivals'].includes(b.style)||![1,2,3].includes(b.depth))return false;
    const [a,c]=b.key.split('/').map(indexOf);
    return positive(a)&&positive(c)&&a<c&&b.key===pairKey(a,c);
  }
  if(!r||!nat(r.season)||r.season>Math.floor(day/seasons)||!nat(r.streak)||!nat(r.record)||
    r.streak>r.record||r.record>r.season+1||r.guest!==undefined&&(!names.includes(r.guest)||r.guest===player)||
    !Array.isArray(r.pair)||r.pair.length!==2||!r.pair.every(positive)||r.pair[0]===r.pair[1]||
    !Array.isArray(r.bonds)||r.bonds.length>10||!r.bonds.every(validBond)||
    !Array.isArray(r.steps)||r.steps.length>3||!r.steps.every(x=>x===0||x===1))return false;
  if(r.record>r.season&&(!r.receipt?.won||r.steps.length<3))return false;
  if(r.choice!==undefined){
    const revise=r.choice==='revise';
    if(revise?r.steps.length<2:r.choice!=='pledge')return false;
    if(r.steps.length<3&&r.bonds.find(b=>b.key===pairKey(...r.pair))?.style!==(revise?'friends':'rivals'))return false;
  }
  if(r.steps.length<3)return r.receipt===undefined;
  const f=r.receipt;
  if(!f||![f.won,f.pact,f.bonus].every(x=>typeof x==='boolean')||
    ![1,2,3].includes(f.depth)||![f.amount,f.xp,f.target,f.score].every(nat)||!bounded(f.fame,9)||
    !Array.isArray(f.names)||f.names.length!==2||!f.names.every(s=>typeof s==='string'&&s.length<=128))return false;
  if(r.choice==='pledge'&&f.won){
    if(!Array.isArray(f.awards)||f.awards.length!==2||f.awards[0]+f.awards[1]!==2*f.xp||
       !f.awards.every(n=>nat(n)&&Math.abs(n-f.xp)===Math.floor(f.xp/3)))return false;
  }else if(f.awards!==undefined)return false;
  const site=f.discovery;
  if(site!==undefined&&(!site||f.reply!=='explore'||!['study','share'].includes(site.choice)||
     !(site.choice==='study'?site.value===8+f.depth*2:bounded(site.value,8))))return false;
  return f.reply===undefined?f.gain===undefined:
    !!r.guest&&['aid','explore'].includes(f.reply)&&bounded(f.gain,(f.reply==='aid'?12:3)+1e-12);
}

// The entrance is the visitor's actual seat, so a captured or abandoned
// stronghold shuts this path. Only the recorded two disciples may study.
export function retreatView(world,place){
  const v=currentVisit(world);
  if(!v?.guest||v.receipt?.reply!=='explore'||SECT_BY_ID[v.guest].seat!==place)return;
  const pair=world.rites.pair.map(id=>world.persons[id]);
  const eligible=pair.every(p=>p?.school===world.playerSect&&!(p.wounds>0));
  const history=v.receipt.discovery;
  const ties=world.sects[world.playerSect].relations[v.guest];
  const xp=8+v.receipt.depth*2;
  return {guest:v.guest,season:world.rites.season,eligible,xp,warmth:Math.min(8,100-ties),history};
}
export function visitRetreat(world,{season,guest,place,choice}){
  const v=retreatView(world,place);
  if(!v||v.history||v.guest!==guest||v.season!==indexOf(season)||!['share','study'].includes(choice))return false;
  const r=world.rites;
  if(choice==='study'){
    if(!v.eligible)return false;
    for(const id of r.pair){
      const p=world.persons[id];
      grow(world,p,v.xp);
      remember(world,p,'与同门入秘境，合拓残卷');
    }
    r.receipt.discovery={choice,value:v.xp};
  }else{
    const a=world.playerSect;
    world.sects[a].relations[guest]+=v.warmth;
    world.sects[guest].relations[a]=Math.min(100,world.sects[guest].relations[a]+8);
    r.receipt.discovery={choice,value:v.warmth};
  }
  return true;
}
