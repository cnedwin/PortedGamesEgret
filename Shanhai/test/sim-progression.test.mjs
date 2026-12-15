import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../src/sim/game.mjs';
import {JOBS,levelOf,levelMilestone,promotionInfo,promote,hasUltimate,ultimateReady} from '../src/sim/progression.mjs';
import {load,save,promoteSaved} from '../src/saves.mjs';
import {botInput} from './sim-bot.mjs';

function slot(raw=null){
  return {raw,writes:0,getItem(){return this.raw},setItem(_,v){this.writes++;this.raw=v}};
}
const settings={muted:true,en:false};
const trained=(job=0,xp=4400)=>createGame(722,{xp,job,essence:2,clears:2,gold:700,items:[0,2],jade:[1,0,2],equipped:0});
const run=(s,n,input={})=>{for(let i=0;i<n;i++)step(s,input)};

test('legacy saves keep jade and equipment and begin at level one',()=>{
  const s=trained(0,0);
  for(const key of ['job','xp','essence'])delete s.profile[key];
  for(const key of ['valor','ultimate'])delete s.player[key];
  const storage=slot();
  assert.ok(save(storage,s,settings));
  const restored=load(storage).state;
  assert.deepEqual(restored.profile,s.profile);
  assert.equal(levelOf(restored.profile),1);
  assert.equal(restored.player.maxHp,180);
  assert.ok(!hasUltimate(restored.profile));
  step(restored,{ultimate:true});
  assert.equal(restored.player.valor,0);
  assert.equal(restored.player.ultimate,0);
  assert.equal(restored.player.hp,180);
});

test('promotion offers enforce both forks, level gates and the irreversible cost of changing branches',()=>{
  assert.equal(JOBS.length,7);
  for(const job of JOBS.slice(3))for(const key of ['ultimate','ultimateEn','ultDesc','ultDetail'])assert.ok(job[key]);
  for(const id of [1,2]){
    const s=trained(0,1399);
    assert.equal(promotionInfo(s.profile,id).reason,'level');
    assert.equal(promote(s,id,0),false);
    s.profile.xp=1400;
    const before=structuredClone(s.player);
    assert.ok(promote(s,id,0));
    assert.deepEqual(s.player,before);
    assert.equal(s.profile.essence,2);
    assert.equal(promote(s,id,0),false);
    const child=2*id+1,opposite=3-id;
    s.profile.xp=3399;
    assert.equal(promote(s,child,id),false);
    s.profile.xp=3400;
    assert.equal(promote(s,opposite*2+1,id),false);
    assert.ok(promote(s,child,id));
    assert.equal(promote(s,id,child),false);
    assert.equal(promotionInfo(s.profile,id).selected,true);
    assert.equal(promotionInfo(s.profile,child+1).cost,1);
    assert.equal(promote(s,child+1,id),false);
    assert.ok(promote(s,child+1,child));
    assert.equal(s.profile.essence,1);
    assert.equal(promote(s,opposite*2+1,child+1),false);
    assert.ok(promote(s,opposite,child+1));
    assert.equal(s.profile.job,opposite);
    assert.equal(s.profile.essence,0);
    assert.ok(promote(s,opposite*2+2,opposite));
    assert.equal(promotionInfo(s.profile,id).reason,'essence');
    assert.equal(promote(s,id,opposite*2+2),false);
    s.profile.xp=4399;assert.equal(hasUltimate(s.profile),false);
    s.profile.xp=4400;assert.equal(hasUltimate(s.profile),true);
  }
});

test('a failed, stale, duplicate or replayed title purchase changes neither live nor stored data',()=>{
  for(const saveRun of [false,true]){
    const s=trained(3),storage=slot();
    assert.ok(save(storage,saveRun?s:null,settings,s.profile));
    const stale=structuredClone(s);
    const tab={getItem:()=>storage.raw,setItem:(_,v)=>{storage.raw=v}};
    load(tab);
    assert.ok(promoteSaved(storage,s,settings,4,3,saveRun));
    assert.equal(s.profile.job,4);
    assert.equal(s.profile.essence,1);
    assert.equal(promoteSaved(storage,s,settings,4,3,saveRun),false);
    assert.equal(promoteSaved(tab,stale,settings,4,3,saveRun),false);
    assert.equal(promoteSaved(storage,stale,settings,4,3,saveRun),false);
    assert.equal(storage.writes,2);
    const restored=load(storage);
    assert.deepEqual(restored.profile,s.profile);
    assert.deepEqual(restored.state,saveRun?s:null);
    assert.deepEqual(createGame(19,restored.profile).profile,s.profile);
    const before=structuredClone(s);
    for(const store of [slot('{"version":2}'),{getItem(){return null},setItem(){throw Error('full')}}]){
      assert.equal(promoteSaved(store,s,settings,3,4,saveRun),false);
      assert.deepEqual(s,before);
    }
    for(const bad of [0,-1,'1',null,undefined,7,1.4])assert.equal(promoteSaved(storage,s,settings,bad,4,saveRun),false);
  }
});

test('bad progression cannot grant a job, valor or an unearned ultimate',()=>{
  const s=trained(1,1400);
  for(const bad of [{xp:-1},{xp:null},{xp:5901},{xp:4.1},{job:'2'},{job:7},{job:3},{essence:-1},{essence:1.5},{essence:null},{essence:3}]){
    const profile={...s.profile,...bad};
    assert.equal(save(slot(),null,settings,profile),false);
    const storage=slot(JSON.stringify({version:1,state:{...s,profile},profile:s.profile,settings}));
    assert.deepEqual(load(storage),{state:null,profile:s.profile,settings});
  }
  for(const bad of [{valor:101},{valor:-1},{valor:.5},{ultimate:1},{ultimate:.6},{valor:100}]){
    const player={...s.player,...bad};
    assert.equal(save(slot(),{...s,player},settings),false);
  }
});

test('an earlier job quote cannot replenish essence after the job changes back',()=>{
  const s=trained(3),storage=slot();
  const original=structuredClone(s);
  assert.ok(save(storage,s,settings));
  assert.ok(promoteSaved(storage,s,settings,4,3));
  assert.ok(promoteSaved(storage,s,settings,3,4));
  assert.equal(s.profile.essence,0);
  assert.equal(promoteSaved(storage,original,settings,4,3),false);
  assert.equal(load(storage).profile.essence,0);
  assert.equal(storage.writes,3);
});

test('a cast cannot survive a class change or grant excess valor to a new path',()=>{
  const s=trained(5),storage=slot();
  s.player.valor=100;
  assert.ok(save(storage,s,settings));
  step(s,{ultimate:true});
  assert.equal(promoteSaved(storage,s,settings,6,5),false);
  assert.equal(s.profile.essence,2);
  run(s,55);
  s.player.valor=77;
  const peer=structuredClone(s);
  assert.ok(promote(peer,6,5));
  assert.ok(promoteSaved(storage,s,settings,6,5));
  assert.deepEqual(peer,s);
  assert.equal(s.player.valor,0);
  assert.equal(load(storage).state.player.valor,0);
});

test('the highest crossed milestone survives a jump across several levels in a single tick',()=>{
  for(const [fromLevel,level,expected] of [[1,11,10],[8,16,15],[15,16,0],[30,37,35],[42,46,45],[59,60,60]]){
    assert.equal(levelMilestone({fromLevel,level}),expected);
  }
  const s=trained(0,895);
  s.enemies.filter(e=>!e.major).forEach(e=>Object.assign(e,{hp:1,x:0,z:53}));
  step(s,{skill:true});
  const gains=s.events.filter(e=>e.type==='levelup');
  assert.equal(gains.length,1);
  assert.equal(gains[0].fromLevel,9);
  assert.equal(gains[0].level,levelOf(s.profile));
  assert.equal(levelMilestone(gains[0]),15);
});

function duel(job,xp){
  const s=trained(job,xp);
  const foe=s.enemies.find(e=>e.room===0);
  Object.assign(foe,{x:0,z:54,hp:500,maxHp:500,cooldown:10});
  s.enemies=s.enemies.filter(e=>e===foe||e.major);
  return {s,p:s.player,foe};
}

test('the permanent seal is independent of the altar, and each final job keeps its parent passive',()=>{
  for(const [job,xp] of [[0,899],[0,900],[1,1400],[2,1400],[3,3400],[4,3400],[5,3400],[6,3400]]){
    const {s,p,foe}=duel(job,xp);
    Object.assign(p,{combo:2,comboWindow:.6,energy:0});
    step(s,{attack:true});
    run(s,9);
    assert.equal(foe.hp,500-([2,5,6].includes(job)?54:46));
    assert.equal(p.energy,xp>=900?15:12);
    assert.equal(p.valor,0);
    assert.equal(s.seal,false);
    run(s,5);
    s.hazards.push({kind:'circle',x:p.x,z:p.z,t:.01,duration:.7,r:3,damage:50,source:foe.id});
    step(s);
    const damage=[1,3,4].includes(job)?41:50;
    assert.equal(p.hp,p.maxHp-damage);
    assert.equal(s.events.find(e=>e.type==='hurt').amount,damage);
  }
});

test('specializations distinguish crowd control and one heal per connecting Surge',()=>{
  for(const job of [3,4,5,6]){
    const {s,p,foe}=duel(job);
    p.hp=47;
    const other={...foe,id:'mob800',kind:'brute',windup:.2,windupMax:.2,x:6.9,z:p.z};
    s.enemies.push(other,{...foe,id:'mob801',x:1});
    s.hazards.push({kind:'circle',x:p.x,z:p.z,t:.2,duration:.2,r:2,damage:15,source:other.id});
    step(s,{skill:true});
    assert.equal(p.hp,job===5?55:47);
    assert.equal(p.valor,5);
    assert.equal(other.hp,job===3?402:500);
    assert.equal(s.hazards.length,job===3?0:1);
    assert.equal(other.stun>.6,job===3);
    assert.equal(s.events.find(e=>e.type==='skill').r,job===3?7.25:5.8);
    const miss=duel(job);
    miss.p.hp=47;
    miss.s.enemies=miss.s.enemies.filter(e=>e.major);
    step(miss.s,{skill:true});
    assert.equal(miss.p.hp,47);
    assert.equal(miss.p.valor,0);
  }
});

test('a perfect dodge and connecting counter award valor once, with a guard or dash refund by path',()=>{
  for(const job of [3,4,5,6]){
    const {s,p,foe}=duel(job);
    s.hazards.push({kind:'circle',x:p.x,z:p.z,t:.01,duration:.7,r:3,damage:50,source:foe.id});
    step(s,{dodge:true,z:-1});
    assert.equal(p.valor,6);
    step(s,{attack:true});
    run(s,6);
    assert.equal(p.valor,14);
    assert.equal(p.invuln>.47,job===4);
    assert.equal(p.dodgeCd<.5,job===6);
    assert.equal(foe.hp,job>=5?415:428);
  }
});

test('experience is awarded per defeat, capped, and never repeated by a corpse or an open coffer',()=>{
  const s=trained(0,5890);
  const pack=s.enemies.filter(e=>e.room===0);
  pack.forEach((e,i)=>Object.assign(e,{x:i-1,z:54}));
  step(s,{skill:true});
  assert.equal(levelOf(s.profile),60);
  assert.equal(s.profile.xp,5900);
  assert.equal(s.events.filter(e=>e.type==='levelup').length,1);
  assert.equal(s.events.find(e=>e.type==='levelup').level,60);
  run(s,60);
  assert.equal(s.profile.xp,5900);
  const runState=createGame(722);
  let firstFork=0;
  for(let i=0;i<60*160&&runState.mode!=='won';i++){
    step(runState,botInput(runState,1,'all'));
    if(!firstFork&&levelOf(runState.profile)>=15)firstFork=runState.keys;
  }
  assert.ok(firstFork>0&&firstFork<=2);
  assert.equal(runState.mode,'won');
  assert.equal(runState.profile.essence,1);
  assert.equal(runState.lastReward.essence,1);
  const profile=structuredClone(runState.profile);
  run(runState,10,{interact:true});
  assert.deepEqual(runState.profile,profile);
});

test('ultimate requires training, charge and one press; its action time resumes exactly mid-strike',()=>{
  for(const job of [3,4,5,6]){
    const {s,foe}=duel(job);
    Object.assign(s.player,{hp:50,valor:99});
    step(s,{ultimate:true});
    assert.equal(s.player.ultimate,0);
    run(s,10);
    s.player.valor=100;
    assert.ok(ultimateReady(s));
    step(s,{ultimate:true});
    assert.equal(s.player.valor,0);
    assert.equal(s.player.ultimate,.75);
    const cast=s.events.find(e=>e.type==='ultimate');
    assert.equal(cast.job,job);
    assert.ok(cast.r>5);
    assert.equal(s.events.filter(e=>e.type==='hit'&&e.ultimate===job).length,1);
    assert.equal(promote(s,job%2?job+1:job-1,job),false);
    if(job===3)assert.ok(foe.stun>1.9);
    if(job===4)assert.ok(s.player.invuln>=2);
    if(job===5)assert.equal(s.player.hp,62);
    const storage=slot();
    run(s,7);
    assert.ok(save(storage,s,settings));
    const resumed=load(storage).state;
    let extra=0;
    for(let t=0;t<60;t++){
      step(s,{ultimate:true});step(resumed,{ultimate:true});
      extra+=s.events.filter(e=>e.type==='hit'&&e.ultimate===job).length;
      assert.ok(!s.events.some(e=>e.type==='ultimate'));
    }
    assert.equal(extra,job===6?3:0);
    assert.deepEqual(s,resumed);
    assert.equal(s.player.ultimate,0);
    assert.equal(s.player.valor,0);
  }
});
