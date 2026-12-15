import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../src/sim/game.mjs';
import {botInput} from './sim-bot.mjs';
import {load,save,KEY} from '../src/saves.mjs';

function slot(v=null){
  return {v,getItem(k){assert.equal(k,KEY);return this.v},setItem(k,v){assert.equal(k,KEY);this.v=v}};
}
const profile={items:[0,3],equipped:0,gold:88,clears:1};
const settings={en:true,muted:false};
function snapshot(){
  const state=createGame(722,profile);
  step(state,{attack:true,z:-1});
  return {version:1,state,profile,settings};
}

test('a real mid-swing save resumes exactly, without replaying effects',()=>{
  const storage=slot(),{state}=snapshot();
  assert.ok(save(storage,state,settings));
  const restored=load(storage);
  assert.deepEqual(restored,{state:{...state,events:[]},settings,profile});
  assert.equal(state.events[0].type,'attack');
  for(const s of [state,restored.state])for(let i=0;i<60;i++)step(s,{attack:true});
  assert.deepEqual(restored.state,state);
  // An absent or stale presentation queue must never break a resume.
  const record=JSON.parse(storage.v);
  delete record.state.events;
  storage.v=JSON.stringify(record);
  const fresh=load(storage).state;
  assert.deepEqual(fresh.events,[]);
  step(fresh);
});

test('an unusable run preserves its separately stored jade, money and settings',()=>{
  const cases={
    missingBuffer:s=>delete s.player.buffer,
    badCombo:s=>s.player.combo=0,
    invalidPlace:s=>s.player.z=800,
    missingRoom:s=>s.room=900,
    checkpoint:s=>s.checkpoint=-1,
    seen:s=>s.seen.pop(),
    objects:s=>s.objects=[null],
    missingChest:s=>s.objects.shift(),
    missingBoss:s=>s.enemies.shift(),
    unreachableBoss:s=>s.enemies[0].x=800,
    unnamedAltar:s=>delete s.objects.find(o=>o.id==='altar').name,
    impossibleGate:s=>s.objects.find(o=>o.id==='return').active=true,
    invalidReceipt:s=>s.lastReward={item:42},
    enemy:s=>s.enemies[0].room=-1,
    hazard:s=>s.hazards.push({kind:'circle'}),
    malformedProfile:s=>s.profile.items=[42],
    blockedGate:s=>s.objects.find(o=>o.id==='altar').used=true,
    brokenChoice:s=>s.mode='altar',
    corruptVictory:s=>s.mode='won',
  };
  for(const [why,damage] of Object.entries(cases)){
    const record=snapshot();
    damage(record.state);
    const storage=slot(JSON.stringify(record)),raw=storage.v;
    assert.deepEqual(load(storage),{state:null,profile,settings},why);
    assert.equal(storage.v,raw,'reading must not change storage');
    const restored=createGame(723,load(storage).profile);
    assert.ok(save(storage,restored,settings));
    assert.deepEqual(load(storage).state,restored);
  }
});

test('an intact run survives a damaged profile mirror and discards old effects',()=>{
  const record=snapshot();
  record.profile={items:{},gold:-1};
  const restored=load(slot(JSON.stringify(record)));
  assert.deepEqual(restored.profile,profile);
  assert.deepEqual(restored.state,{...record.state,events:[]});
});

test('bad profile-only records and invalid settings never enter the HUD',()=>{
  for(const bad of [{...profile,items:[0,0]},{...profile,items:'bad'}, {...profile,items:[6]},
    {...profile,equipped:1},{...profile,gold:-2},{...profile,clears:'oops'}]){
    const storage=slot(JSON.stringify({version:1,state:null,profile:bad,settings:{en:'yes',muted:false}}));
    assert.deepEqual(load(storage),{state:null,profile:null,settings:{muted:false}});
  }
  const broken=slot('bad data');
  assert.equal(load(broken).state,null);
  assert.ok(save(broken,createGame(),settings));
  assert.equal(load(broken).state.seed,1);
});

test('an unsupported record or rules version and a good save are never overwritten by mistake',()=>{
  const state=createGame(722);
  for(const newer of [{version:9},{version:1,state:{...state,version:2}}]){
    const raw=JSON.stringify(newer),storage=slot(raw);
    assert.equal(load(storage).state,null);
    assert.equal(save(storage,state,settings),false);
    assert.equal(storage.v,raw);
  }
  const storage=slot();
  assert.ok(save(storage,state,settings));
  const raw=storage.v;
  assert.equal(save(storage,{...state,objects:[]},settings),false);
  assert.equal(storage.v,raw);
  assert.equal(save({getItem:()=>null,setItem(){throw Error()}},state,settings),false);
  assert.equal(load({getItem(){throw Error()}}).state,null);
});

test('a stale title or suspended game cannot overwrite a more recent reward',()=>{
  let v=null;
  const open=()=>({getItem:()=>v,setItem:(k,next)=>{v=next}});
  const a=open(),b=open();
  load(a);load(b);
  assert.ok(save(a,null,{},profile));
  assert.equal(save(b,null,{},null),false);
  assert.deepEqual(load(b).profile,profile);
  assert.ok(save(b,null,{}, {...profile,gold:93}));
  assert.equal(save(a,null,{},profile),false);
  assert.equal(load(a).profile.gold,93);
});

test('real decisions, hazards, chests, death and victory survive checkpoint round trips',()=>{
  const storage=slot(),modes=new Set(),phases=new Set();
  const check=s=>{
    assert.ok(save(storage,s,settings),'tick '+s.tick);
    const restored=load(storage);
    assert.deepEqual(restored.state,{...s,events:[]});
    modes.add(s.mode);phases.add(s.phase);
    return restored.state;
  };
  const dead=createGame(722);
  for(let t=0;t<18000&&dead.mode==='play';t++)step(dead);
  assert.equal(dead.mode,'dead');
  const retry=check(dead);
  step(retry,{interact:true});
  check(retry);
  const s=createGame(722);
  for(let i=0;i<10800&&s.mode!=='won';i++){
    step(s,botInput(s,2,'all'));
    if(i%103===0||s.mode!=='play'||s.events.some(e=>['notice','win','chest','perfect'].includes(e.type)))check(s);
  }
  assert.deepEqual(modes,new Set(['play','dead','blessing','inscribe','altar','won']));
  assert.deepEqual(phases,new Set([0,1,2,3,4]));
  assert.equal(load(storage).profile.clears,1);
});
