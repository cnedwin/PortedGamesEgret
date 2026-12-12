// Run from Shanhai with node test/sim-balance.mjs. The bot earns the three
// keys and inscriptions, then branches at the altar. No HP, RNG, attack
// timer, hazard or enemy position is patched. Account tiers are fixtures.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createGame,step} from '../src/sim/game.mjs';
import {DT,contains} from '../src/sim/combat.mjs';
import {gearRoll,forge,forgeOffer,validForge,validRunes,choices} from '../src/sim/forge.mjs';
import {JOBS,MAX_XP,validProgress,levelOf} from '../src/sim/progression.mjs';
import {botInput} from './sim-bot.mjs';

const seeds=[1,3,7,11,42,97,722,2026];
const jobs=[3,4,5,6];

// Find attainable red equipment in actual final-chest rolls. Use the public
// upgrade operation for each +3. Only this synthetic veteran has prior loot.
function veteran(){
  const items=[];
  for(const [slot,extra] of [1,2,1].entries()){
    for(let seed=1;seed<100000;seed++){
      const g=gearRoll(seed,5);
      if(g.slot===slot&&g.tier===5&&g.trait===0&&g.extra===extra){
        items.push({...g,id:slot+1});break;
      }
    }
  }
  const s=createGame(1,{gold:1080,forge:{items,next:4,wear:[1,2,3],rev:3}});
  for(const id of [1,2,3])for(let i=0;i<3;i++)assert.ok(forge(s,forgeOffer(s,'raise',id)));
  assert.ok(validForge(s.profile.forge));
  return s.profile.forge;
}
const gear=veteran();

function checkpoint(seed,job,tier){
  const profile=job?{job,xp:MAX_XP,clears:3,...(tier.startsWith('red')?{forge:gear}:{})}:null;
  const s=createGame(seed,profile);
  // A fourth arm leaves all three inscriptions unclaimed. Only the
  // input policy ignores the optional prompt, the actual game still
  // earns each pick and keeps it pending in its legal inventory.
  const defer=tier==='redDeferred';
  const route=defer?Object.create(s,{runes:{value:undefined}}):s;
  for(let n=0;n<60*170&&s.mode!=='altar';n++){
    const input=botInput(route,1,'all');
    if(s.mode==='inscribe'){
      const offered=choices(s);
      input.choice=offered.indexOf(Math.min(...offered));
    }
    step(s,input);
  }
  assert.equal(s.mode,'altar');
  assert.equal(s.keys,3);
  assert.equal(s.runes.total,3);
  assert.equal(s.runes.picks.length,defer?0:3);
  assert.ok(validRunes(s)&&validProgress(s.profile)&&validForge(s.profile.forge));
  return s;
}

function duel(base,power,dodge,meds){
  const s=structuredClone(base);
  step(s,{choice:power,depth:base.profile.clears>=2?3:1});
  assert.equal(s.power,power);
  const p=s.player,k=s.enemies.find(e=>e.kind==='kui');
  const potions=p.potions,ripostes=s.ripostes,levels=power===2?4:3;
  let start=0,hurt=0,landed=0,damage=0,perfect=0;
  const phases=new Set(),releases=Array(levels).fill(0);
  for(let n=0;n<90*60&&s.mode==='play'&&!s.victory;n++){
    const dx=k.x-p.x,dz=k.z-p.z,d=Math.hypot(dx,dz)||1,gap=d-k.radius;
    const evade=dodge&&!p.invuln&&!p.dodgeCd&&s.hazards.some(h=>h.t<=.101&&contains(h,p));
    const speed=gap>1.5?1/d:0;
    step(s,{x:dx*speed,z:dz*speed,dodge:evade,dodgeX:evade?-dz/d:0,dodgeZ:evade?dx/d:0,
      attack:gap<2.65||p.counter>0,skill:gap<4.7&&p.energy>=50&&!p.skillCd,
      ultimate:gap<2.4&&p.valor===100&&!evade,potion:meds&&p.hp<68&&p.potions>0});
    if(!s.phase)continue;
    if(!start)start=s.tick;
    phases.add(s.phase);
    for(const e of s.events){
      if(e.type==='release'&&e.id==='kui')releases[s.phase-1]++;
      if(e.type==='hurt'){hurt+=e.amount;landed++}
      if(e.type==='hit'&&e.id==='kui')damage+=e.amount;
      if(e.type==='perfect')perfect++;
    }
  }
  assert.ok(start&&(s.mode==='dead'||s.victory),'expected a resolved duel');
  const seconds=(s.tick-start+1)*DT;
  return {seed:s.seed,level:levelOf(base.profile),job:s.profile.job,power,depth:s.depth,dodge,meds,
    won:s.victory,seconds,phases:phases.size,skipped:s.victory&&phases.size<levels,
    missedRelease:s.victory&&releases.includes(0),releases,
    casts:releases.reduce((a,b)=>a+b,0),landed,hurt,damage,perfect,
    dps:(k.maxHp-k.hp)/seconds,ripostes:s.ripostes-ripostes,potions:potions-p.potions,hp:p.hp};
}

const rows=[],checkpoints=[];
for(const seed of seeds)for(const tier of ['fresh','trained','red','redDeferred']){
  for(const job of tier==='fresh'?[0]:jobs){
    const base=checkpoint(seed,job,tier);
    checkpoints.push({seed,job,tier,level:levelOf(base.profile),runes:base.runes.picks,
      pots:base.player.potions,valor:base.player.valor,equipped:base.profile.equipped,deaths:base.deaths});
    for(const power of [0,1,2])for(const dodge of [false,true])for(const meds of [false,true]){
      rows.push({tier,...duel(base,power,dodge,meds)});
    }
  }
}
function summarize(group){
  const sum=key=>group.reduce((n,row)=>n+Number(row[key]),0);
  const avg=key=>+(sum(key)/group.length).toFixed(2);
  const times=group.filter(r=>r.won).map(r=>r.seconds).sort((a,b)=>a-b);
  const median=times.length?+((times[times.length>>1]+times[(times.length-1)>>1])/2).toFixed(2):null;
  const zeroRelease=group[0].releases.map((_,i)=>group.filter(r=>r.won&&!r.releases[i]).length);
  return {n:group.length,wins:sum('won'),median,casts:avg('casts'),landed:avg('landed'),hurt:avg('hurt'),
    damage:avg('damage'),dps:avg('dps'),potions:avg('potions'),hp:avg('hp'),perfect:avg('perfect'),
    ripostes:avg('ripostes'),skipped:sum('skipped'),missedRelease:sum('missedRelease'),zeroRelease};
}
function groups(byJob){
  const buckets=new Map();
  for(const r of rows){
    const key=[r.tier,byJob?JOBS[r.job].name:'all',r.power,r.dodge?'dodge':'tank',r.meds?'meds':'dry'].join('/');
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(r);
  }
  return Object.fromEntries([...buckets].map(([k,g])=>[k,summarize(g)]));
}
const hash=createHash('sha256');
for(const file of ['sim-balance.mjs','sim-bot.mjs','../src/sim/combat.mjs','../src/sim/depth.mjs','../src/sim/forge.mjs',
  '../src/sim/game.mjs','../src/sim/chapter.mjs','../src/sim/progression.mjs','../src/sim/jade.mjs']){
  hash.update(readFileSync(new URL(file,import.meta.url)));
}
const report={
  version:hash.digest('hex'),seeds,runs:rows.length,gear:gear.items,
  method:{
    stages:'Return I for a new profile, III for veterans. All three routes, offensive inscriptions (lowest offered index), first shrine choice, default jade. Real altar checkpoint, power 0 / 1 / 2. No retries in the temple.',
    tiers:'fresh = new game; trained = each final job at max XP with expedition drops; red = trained plus three prior +3 red rolls; redDeferred = red without claiming any inscriptions.',
    policy:'Identical gap, attack, skill and ultimate policy. Optional dodge within six ticks of a live warning. Optional potion below 68 HP. Uses game intents, not measured player skill.',
    units:'median = win seconds from phase 1 to victory. casts, landed, hurt, damage, DPS, potions and HP are per-attempt means. Damage includes overkill, DPS excludes it.',
    phases:'skipped counts wins missing a phase. missedRelease counts wins with at least one phase without a release. zeroRelease breaks this down per phase.'
  },
  overall:groups(false),byJob:groups(true)
};
if(process.argv.includes('--rows'))Object.assign(report,{checkpoints,rows});
console.log(JSON.stringify(report,null,2));
