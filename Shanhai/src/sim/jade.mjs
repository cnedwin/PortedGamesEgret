// These three permanent upgrades belong to the three guardian routes. Jade
// slots are indexed by amulet id, not by the order in which chests opened.
const prices=[120,260];
const health=[30,40,50],recovery=[5,6,7],dash=[.60,.55,.50];
const effects=[
  health.map(n=>({desc:'气血上限 +'+n,detail:'+'+n+' max health'})),
  recovery.map(n=>({desc:'第三击命中回复 '+n+' 气血',detail:'Third hit restores '+n+' HP'})),
  dash.map(n=>({desc:'闪避冷却 '+n.toFixed(2)+' 秒',detail:'Dash cooldown '+n.toFixed(2)+' s'})),
];
export const AMULETS=[
  {name:'龟甲璧',en:'Carapace',...effects[0][0]},
  {name:'赤潮环',en:'Tide Band',...effects[1][0]},
  {name:'风羽佩',en:'Sky Plume',...effects[2][0]},
  {name:'夔心',en:'Heart of Kui',desc:'精准闪避震开近敌',detail:'Perfect dodge emits a shockwave'},
  {name:'玄雷玦',en:'Storm Jade',desc:'雷震伤害提高三成',detail:'30% more skill damage'},
  {name:'沉音珏',en:'Echo Jade',desc:'反击命中减雷震冷却 1.2 秒',detail:'Counter hit · Surge −1.2 s'},
  {name:'镜心佩',en:'Mirrorheart',desc:'首击命中减闪避冷却 0.12 秒',detail:'First hit · Dash −0.12 s'},
];

export function validJade(profile){
  const levels=profile?.jade;
  if(levels===undefined)return true; // v1, before the first refinement
  return Array.isArray(profile.items)&&Array.isArray(levels)&&levels.length===effects.length&&effects.every((_,i)=>
    Number.isInteger(levels[i])&&levels[i]>=0&&levels[i]<=prices.length&&
    (!levels[i]||profile.items.includes(i)));
}

const rank=(profile,id)=>profile.jade?.[id]??0;
export const maxHealth=profile=>140+(profile.equipped===0?health[rank(profile,0)]:0);
export const thirdHeal=profile=>profile.equipped===1?recovery[rank(profile,1)]:0;
export const dodgeCooldown=profile=>profile.equipped===2?dash[rank(profile,2)]:.8;

export function jadeInfo(profile,id){
  if(!Number.isInteger(id)||!AMULETS[id])return null;
  const owned=profile.items.includes(id);
  const refinable=id<effects.length;
  const level=refinable?rank(profile,id):0;
  const current=effects[id]?.[level]??AMULETS[id];
  const next=effects[id]?.[level+1];
  const cost=next?prices[level]:0;
  return {level,owned,refinable,cost,capped:refinable&&!next,
    affordable:owned&&cost>0&&profile.gold>=cost,
    desc:current.desc,detail:current.detail,nextDesc:next?.desc??'',nextDetail:next?.detail??''};
}

export function equip(s,index){
  if(index!==-1&&(!Number.isInteger(index)||!AMULETS[index]||!s.profile.items.includes(index)))return false;
  s.profile.equipped=index;
  s.player.maxHp=maxHealth(s.profile);
  s.player.hp=Math.min(s.player.hp,s.player.maxHp);
  return true;
}

// The same command can run on an authoritative session or a local copy.
// Derive price and ownership here. Levels only increase, so a repeated
// {id, expectedLevel} can never purchase a second tier on retry.
export function refine(s,id,expectedLevel){
  const p=s.profile;
  if(s.mode!=='play'||s.player.hp<=0||!Number.isSafeInteger(p.gold)||!validJade(p))return false;
  const offer=jadeInfo(p,id);
  if(!offer?.affordable||offer.level!==expectedLevel)return false;
  const next=p.jade?.slice()??effects.map(()=>0);
  next[id]++;
  p.gold-=offer.cost;
  p.jade=next;
  // Extra capacity is not free healing. A running dodge keeps its timer.
  s.player.maxHp=maxHealth(p);
  return true;
}
