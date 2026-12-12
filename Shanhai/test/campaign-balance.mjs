// node test/campaign-balance.mjs > /tmp/shanhai-balance.json
// A new profile follows either a single-guard route or all three branches.
// Branch from the earned altar save. Only the default route feeds the next
// chapter, so every policy starts a given fight with precisely the same kit.
import assert from 'node:assert/strict';
import {createGame,step} from '../src/sim/game.mjs';
import {levelOf,promote} from '../src/sim/progression.mjs';
import {forge,forgeOffer,itemById} from '../src/sim/forge.mjs';
import {depthLimit} from '../src/sim/depth.mjs';
import {contains} from '../src/sim/combat.mjs';
import {botInput} from './sim-bot.mjs';

const seeds=[1,3,7,11,25,42,97,123,237,333,722,2026];
const rows=[];
function train(s,job){
  const p=s.profile,level=levelOf(p),parent=job<5?1:2;
  if(!p.job&&level>=15)assert.ok(promote(s,parent,0));
  if(p.job===parent&&level>=35)assert.ok(promote(s,job,parent));
}
function upgrade(s){
  const f=s.profile.forge;
  if(!f)return;
  for(const g of f.items){
    const worn=itemById(f,f.wear[g.slot]);
    if(worn&&worn.tier>=g.tier)continue;
    assert.ok(forge(s,forgeOffer(s,'wear',g.id)));
  }
}
function duel(base,route,power,policy){
  const s=structuredClone(base),chapter=s.chapter??1;
  step(s,{choice:power,depth:depthLimit(s)});
  const start=s.tick,initial=s.player.potions,phases=new Set();
  let frames=0,damage=0,avoid=0;
  for(;frames<60*130&&s.mode==='play';frames++){
    const input=botInput(s,power,route),p=s.player;
    if(s.phase)phases.add(s.phase);
    if(input.dodge&&policy==='tank')input.dodge=false;
    if(input.dodge&&policy==='late'){
      // Decide per hazard, never retry a missed dodge on the next frame.
      const h=s.hazards.find(h=>!h.decoy&&h.t<.11&&contains(h,p));
      if(h&&((Number(h.id.slice(1))*7+s.seed)%10)<7)input.dodge=false;
    }
    if(policy==='late')input.potion=p.hp<39&&p.potions>0;
    if(policy==='dry')input.potion=false;
    step(s,input);
    for(const e of s.events){
      if(e.type==='hurt')damage+=e.amount;
      if(e.type==='perfect')avoid++;
    }
  }
  assert.ok(['dead','won'].includes(s.mode),JSON.stringify([s.seed,chapter,route,s.room,s.mode,s.phase]));
  if(s.mode==='won')assert.equal(phases.size,power===2?4:3);
  rows.push({chapter,route,power,policy,seed:s.seed,job:s.profile.job,level:levelOf(base.profile),
    depth:s.depth??0,result:s.mode,seconds:+((s.tick-start)/60).toFixed(2),damage,avoid,
    potions:initial-s.player.potions+(s.lastReward?.final?s.lastReward.potion:0),hp:s.player.hp});
  return s;
}
for(const [i,seed] of seeds.entries())for(const route of ['turtle','fish','wing','all']){
  let profile=null;
  for(let chapter=1;chapter<=10;chapter++){
    const s=createGame(seed,profile,chapter);
    for(let n=0;n<60*220&&s.mode!=='altar';n++){
      if(s.mode==='play'&&!(n%10))train(s,3+i%4);
      if(s.mode==='play'&&s.profile.forge&&!(n%60))upgrade(s);
      step(s,botInput(s,1,route));
    }
    assert.equal(s.mode,'altar',JSON.stringify([seed,chapter,route,s.room,s.mode,s.deaths]));
    assert.equal(s.deaths,0);
    for(const power of [0,1,2])for(const policy of ['tank','late','dry','timed']){
      const end=duel(s,route,power,policy);
      if(power===1&&policy==='timed'){
        assert.equal(end.mode,'won',JSON.stringify([seed,chapter,route]));
        profile=end.profile;
      }
    }
  }
}
const summary=[];
for(let chapter=1;chapter<=10;chapter++)for(const power of [0,1,2])for(const policy of ['tank','late','dry','timed']){
  const runs=rows.filter(r=>r.chapter===chapter&&r.power===power&&r.policy===policy);
  const cleared=runs.filter(r=>r.result==='won'),times=cleared.map(r=>r.seconds).sort((a,b)=>a-b);
  summary.push({chapter,power,policy,n:runs.length,first:cleared.length,
    full:cleared.filter(r=>r.route==='all').length,seconds:times[times.length>>1]??null});
}
console.log(JSON.stringify({summary,rows},null,2));
