// node test/sim-training.mjs
// A fixed 60 Hz input simulation, not a frame rate measurement. Level a new
// profile through three clears, then compare the four jobs on the same seeds.
import assert from 'node:assert/strict';
import {createGame,step} from '../src/sim/game.mjs';
import {JOBS,levelOf,promote,ultimateReady} from '../src/sim/progression.mjs';
import {load,save,promoteSaved} from '../src/saves.mjs';
import {botInput} from './sim-bot.mjs';

const routes=['turtle','fish','wing','all'];
const powers=[0,1,2];
const seeds=[0,1,2,8,25,99,722,1212,20261212];
const store=()=>({raw:null,getItem(){return this.raw},setItem(_,v){this.raw=v}});
let checkpoints=0;
function play(s,route,power,slot,train=0){
  const label=[s.seed,route,power,s.profile.job].join('/');
  let first=0,start=0,end=0,casts=0,damage=0;
  for(let tick=0;tick<60*170&&s.mode!=='won';tick++){
    const input=botInput(s,power,route);
    if(input.attack&&!input.dodge&&ultimateReady(s)&&!s.player.buffer.ultimate){
      input.ultimate=true;
      input.skill=false;
    }
    step(s,input);
    if(!first&&levelOf(s.profile)>=15)first=s.keys;
    if(!start&&s.phase)start=s.tick;
    if(!end&&s.victory)end=s.tick;
    for(const e of s.events){
      if(e.type==='hurt')damage+=e.amount;
      if(e.type==='ultimate'){
        casts++;
        assert.equal(e.job,s.profile.job);
        assert.equal(s.player.valor,0);
      }
    }
    if(train){
      const lv=levelOf(s.profile),job=s.profile.job;
      const to=job===0&&lv>=15?(train<=4?1:2):job>0&&job<=2&&lv>=35?train:0;
      if(to)assert.ok(promoteSaved(slot,s,{},to,job),label+' promote '+to);
    }
    if(s.mode==='won'||s.events.some(e=>e.type==='ultimate'||e.type==='levelup')){
      assert.ok(save(slot,s,{}),label+' save');
      const resumed=load(slot).state;
      assert.deepEqual(resumed.profile,s.profile);
      assert.deepEqual(resumed.player,s.player);
      checkpoints++;
    }
  }
  assert.equal(s.mode,'won',label);
  assert.equal(s.keys,route==='all'?3:1,label);
  assert.equal(s.power,power,label);
  assert.ok(start&&end>start,label+' Kui');
  assert.equal(s.lastReward.essence,1);
  return {first,casts,damage,seconds:s.time,boss:(end-start)/60,deaths:s.deaths};
}

const progression=[];
for(const [index,route] of routes.entries())for(const power of powers){
  const levels=[],slot=store(),job=index+3;
  for(let round=1;round<=3;round++){
    const s=createGame(722+round+power,load(slot).profile);
    const {first}=play(s,route,power,slot,job);
    if(route==='all'&&round===1)assert.ok(first===1||first===2);
    assert.equal(s.profile.clears,round);
    assert.equal(s.profile.essence,round);
    levels.push(levelOf(s.profile));
    if(round===1)assert.ok(s.profile.job===1||s.profile.job===2);
    else assert.equal(s.profile.job,job);
  }
  assert.ok(levels[2]>=45);
  progression.push({route,power,levels:levels.join(' → ')});
}
console.table(progression);

const mean=(rows,key)=>Number((rows.reduce((n,r)=>n+r[key],0)/rows.length).toFixed(2));
const summary=[];
for(const job of [3,4,5,6]){
  const rows=[];
  for(const seed of seeds)for(const route of routes)for(const power of powers){
    const s=createGame(seed,{xp:4400});
    const parent=job<=4?1:2;
    assert.ok(promote(s,parent,0));
    assert.ok(promote(s,job,parent));
    const result=play(s,route,power,store());
    assert.ok(result.casts>0,[seed,route,power,job].join('/'));
    rows.push(result);
  }
  rows.sort((a,b)=>a.seconds-b.seconds);
  summary.push({job:JOBS[job].name,clears:rows.length,
    deaths:rows.reduce((n,r)=>n+r.deaths,0),casts:mean(rows,'casts'),damageTaken:mean(rows,'damage'),
    meanSeconds:mean(rows,'seconds'),p95Seconds:Number(rows[Math.ceil(rows.length*.95)-1].seconds.toFixed(2)),
    kuiSeconds:mean(rows,'boss')});
}
console.table(summary);
console.log({checkpoints});
const durations=summary.map(r=>r.meanSeconds);
assert.ok(Math.max(...durations)<1.15*Math.min(...durations),'mean clear time spread exceeds 15%');
