// node test/sim-learning.mjs [path/to/learning.json]
// Fixed 60 Hz button simulations. Navigation comes from the route harness.
// These are repeatable input policies, not measurements from human players.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {botInput} from './sim-bot.mjs';
import {createGame,step} from '../src/sim/game.mjs';
import {contains} from '../src/sim/combat.mjs';
import {levelOf,promote,ultimateReady,JOBS} from '../src/sim/progression.mjs';
import {forgeOffer,forge} from '../src/sim/forge.mjs';
import {depthLimit} from '../src/sim/depth.mjs';

const seeds=[0,1,2,8,25,34,58,99,722,1212,2026,20261212];
const routes=['turtle','fish','wing','all'];
const policies={
  learner:{miss:45,drinkBelow:35,delay:18,hold:48,pause:41,skillDelay:12},
  practiced:{miss:0,drinkBelow:68,delay:0,hold:1,pause:0,skillDelay:0},
  struggling:{miss:70,drinkBelow:25,delay:27,hold:39,pause:55,skillDelay:21}
};
const sec=t=>+(t/60).toFixed(2);
function pilot(s,route,power,depth,policy){
  // The same missed cue stays missed across every frame on which it is
  // visible. A fresh decision each frame would make misses almost vanish.
  const missed=new WeakMap();
  let cue=0,drink=0,skill=0,attacking=0,dx=0,dz=0;
  return part=>{
    const input=botInput(s,power,route),p=s.player;
    if(s.mode==='altar'&&power===2)input.depth=depth;
    if(s.mode!=='play'){
      if(s.mode==='dead')drink=skill=attacking=dx=dz=0;
      return input;
    }
    if(input.dodge){
      const h=s.hazards.find(o=>o.t<.11&&contains(o,p));
      assert.ok(h);
      if(!missed.has(h)){
        missed.set(h,((s.seed%100)*37+cue*61)%100<policy.miss);
        cue++;part.cues++;
        if(missed.get(h))part.missed++;
      }
      if(missed.get(h)){
        input.dodge=false;input.x=dx;input.z=dz;
      }
    }else{dx=input.x??0;dz=input.z??0}
    if(p.hp>=policy.drinkBelow||!p.potions)drink=0;
    else drink++;
    input.potion=drink>policy.delay;
    // Hesitations advance only during an encounter. The player need not
    // be attacking while walking to a chest or looking at a rune choice.
    if(input.attack){
      input.attack=(attacking+s.seed%policy.hold)%(policy.hold+policy.pause)<policy.hold;
      attacking++;
    }
    skill=input.skill?skill+1:0;
    input.skill=skill>policy.skillDelay;
    if(input.attack&&!input.dodge&&ultimateReady(s)&&!p.buffer.ultimate){
      input.ultimate=true;input.skill=false;
    }
    return input;
  };
}

function phase(){
  return {damage:0,hits:0,drinks:0,cues:0,missed:0,perfect:0,dashes:0,finishes:0,skills:0,ults:0,erosion:0,
    lowestHP:Infinity,deaths:0,sources:{}};
}
function snapshot(s){
  const {profile:p,player:h}=s;
  return {time:sec(s.tick),hp:h.hp,maxHp:h.maxHp,potions:h.potions,level:levelOf(p),xp:p.xp,
    gold:p.gold,kills:s.kills,keys:s.keys,gear:p.forge?.items.length??0,runes:s.runes?.picks.length??0};
}

function play(seed,profile,route,power,depth,policy){
  const s=createGame(seed,profile),read=pilot(s,route,power,depth,policy);
  const row={seed,pre:phase(),post:phase(),start:snapshot(s),deaths:[]};
  if(power===2)assert.ok(depth>=1&&depth<=depthLimit(s));
  for(let i=0;i<60*240&&s.mode!=='won'&&s.deaths<3;i++){
    const part=s.power<0?row.pre:row.post;
    const input=read(part),before=s.mode,potions=s.player.potions;
    assert.ok(Math.hypot(input.x??0,input.z??0)<=1+1e-8);
    const fighting=s.phase>0&&!s.victory&&before==='play';
    if(before==='altar'&&!row.altar)row.altar=snapshot(s);
    step(s,input);
    if(before==='altar'){
      assert.equal(s.power,power);
      if(power===2)assert.equal(s.depth,depth);
    }
    part.lowestHP=Math.min(part.lowestHP,s.player.hp);
    part.drinks+=Math.max(0,potions-s.player.potions);
    if(fighting)row.kuiTicks++;
    if(!row.kill&&s.victory)row.kill=snapshot(s);
    if(!row.kui&&s.phase){row.kui=snapshot(s);row.kuiTicks=0;}
    if(!row.firstSeal&&s.keys)row.firstSeal=snapshot(s);
    if(!profile&&!row.level15&&levelOf(s.profile)>=15)row.level15=snapshot(s);
    for(const e of s.events){
      if(e.type==='hurt'){
        part.damage+=e.amount;part.hits++;
        part.erosion=Math.max(part.erosion,e.erosion??0);
        const source=e.source?.startsWith('mob')?'mob':e.source??'other';
        part.sources[source]=(part.sources[source]??0)+e.amount;
      }
      if(e.type==='perfect')part.perfect++;
      if(e.type==='dodge')part.dashes++;
      if(e.type==='impact'&&e.combo===3&&!e.riposte)part.finishes++;
      if(e.type==='skill'&&!e.echo)part.skills++;
      if(e.type==='ultimate')part.ults++;
    }
    if(s.mode==='dead'&&before!=='dead'){
      part.deaths++;
      row.deaths.push({room:s.room,phase:s.phase,source:s.events.find(e=>e.type==='hurt')?.source,
        potions:s.player.potions,kuiHp:s.enemies.find(e=>e.id==='kui')?.hp,at:sec(s.tick)});
    }
  }
  row.result=s.mode==='won'?'won':s.mode==='dead'?'limit':'timeout';
  row.end=snapshot(s);
  if(!row.altar)row.post=null;
  if(row.result==='won'){
    assert.ok(row.altar&&row.kui&&row.kill&&row.kuiTicks>0);
    assert.equal(s.keys,route==='all'?3:1);
    assert.equal(s.profile.clears,(profile?.clears??0)+1);
  }
  return {row,profile:s.profile};
}

function group(profile,route,power,depth,policy){
  const runs=seeds.map(seed=>play(seed,profile,route,power,depth,policies[policy]).row);
  const after=runs.filter(r=>r.altar),won=after.filter(r=>r.result==='won');
  const mean=(rows,fn)=>rows.length?+(rows.reduce((n,r)=>n+fn(r),0)/rows.length).toFixed(2):null;
  const avg=get=>mean(after,get);
  const summary={account:profile?'trained':'new',route,power,depth,policy,n:runs.length,
    reached:after.length,cleanPre:after.filter(r=>!r.pre.deaths).length,cleanPost:won.filter(r=>!r.post.deaths).length,
    firstTry:won.filter(r=>!r.deaths.length).length,cleared:won.length,
    preDamage:avg(r=>r.pre.damage),preLowest:avg(r=>r.pre.lowestHP),altarTime:avg(r=>r.altar.time),
    altarGold:avg(r=>r.altar.gold-r.start.gold),altarGear:avg(r=>r.altar.gear-r.start.gear),
    altarRunes:avg(r=>r.altar.runes),altarHP:avg(r=>r.altar.hp),altarLevel:avg(r=>r.altar.level),
    altarPotions:avg(r=>r.altar.potions),postDamage:avg(r=>r.post.damage),postDrinks:avg(r=>r.post.drinks),
    postLowest:avg(r=>r.post.lowestHP),postErosion:avg(r=>r.post.erosion),
    kuiSec:mean(won,r=>r.kuiTicks/60),endLevel:mean(won,r=>r.end.level),
    earned:mean(won,r=>r.end.gold-r.start.gold),seconds:mean(won,r=>r.end.time)};
  return {summary,runs};
}

// Accumulate a permanent kit through regular clears. These are only
// menu operations, performed before spawning the measured expeditions.
function career(){
  let profile;
  const growth=[];
  for(const seed of [722,1212,2026]){
    const result=play(seed,profile,'all',1,0,policies.practiced);
    assert.equal(result.row.result,'won');
    const s=createGame(seed,result.profile);
    assert.equal(depthLimit(s),Math.min(3,1+s.profile.clears));
    if(!s.profile.job&&levelOf(s.profile)>=15)assert.ok(promote(s,2,0));
    if(s.profile.job===2&&levelOf(s.profile)>=35)assert.ok(promote(s,6,2));
    const f=s.profile.forge;
    for(let slot=0;slot<3;slot++){
      const g=f.items.filter(i=>i.slot===slot).sort((a,b)=>b.tier-a.tier||b.plus-a.plus)[0];
      if(!g)continue;
      if(f.wear[slot]!==g.id)assert.ok(forge(s,forgeOffer(s,'wear',g.id)));
      for(let q=forgeOffer(s,'raise',g.id);q.allowed;q=forgeOffer(s,'raise',g.id))
        assert.ok(forge(s,q));
    }
    growth.push({seed,level:levelOf(s.profile),job:JOBS[s.profile.job].name,clears:s.profile.clears});
    profile=s.profile;
  }
  assert.ok(levelOf(profile)>=45&&profile.job===6);
  return {growth,profile};
}

const cases=[],trained=career();
for(const profile of [null,trained.profile]){
  const limit=depthLimit(createGame(0,profile));
  for(const policy of Object.keys(policies))for(const route of routes){
    const baseline=group(profile,route,0,0,policy);
    cases.push(baseline);
    for(const depth of [0,...Array.from({length:limit},(_,i)=>i+1)]){
      const match=group(profile,route,depth?2:1,depth,policy);
      // Changing an altar decision must not affect the route up to the altar.
      for(const [i,r] of match.runs.entries()){
        assert.deepEqual(r.altar,baseline.runs[i].altar);
        assert.deepEqual(r.pre,baseline.runs[i].pre);
      }
      cases.push(match);
    }
  }
}
const rows=cases.map(c=>c.summary);
console.table(rows.map(({account,route,power,depth,policy,firstTry,cleared,altarLevel,
  preDamage,postDamage,kuiSec,endLevel,seconds})=>({account,route,power,depth,policy,
  firstTry,cleared,altarLevel,preDamage,postDamage,kuiSec,endLevel,seconds})));
const total=key=>rows.reduce((n,r)=>n+r[key],0);
const totals={runs:total('n'),firstTry:total('firstTry'),cleared:total('cleared')};
console.log(totals);
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify({
  seeds,policies,career:trained,limit:{seconds:240,deaths:3},totals,
  method:{
    controls:'Same route navigation, Vitality blessing, first offered rune and gear auto-equip. Measured runs use button inputs only.',
    policy:'Miss is a target percentage per distinct dodge cue. Delay, skillDelay, hold and pause are 60 Hz input ticks.',
    growth:'Fresh profiles stay Vanguard. The trained account equipped its highest-tier gear and paid for upgrades between clears.',
    stages:'Pre ends before the altar refill. Identical pre samples across altar decisions are paired, not independent observations.',
    timing:'kuiSec counts only active attempts against Kui, including hit stop. seconds includes travel, chest pickup and retries. Both average successful runs.',
    outcomes:'cleanPre counts arrivals without a death, cleanPost counts clears without a post-altar death. Damage includes retries and overkill.'
  },cases
})+'\n');
