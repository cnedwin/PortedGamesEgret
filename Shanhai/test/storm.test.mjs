import assert from 'node:assert/strict';
import test from 'node:test';
import {createGame,step} from '../src/sim/game.mjs';
import {linkTicks} from '../src/sim/combat.mjs';
import {createTrial,rankFor,stepTrial} from '../src/sim/trial.mjs';
import {save,load,KEY,promoteSaved} from '../src/saves.mjs';
import {medals,award,medalKey} from '../src/medals.mjs';
import {campaigns} from '../src/origins.mjs';
import {botInput} from './sim-bot.mjs';

function local(){
  const data=new Map();
  return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
}
function battle(job,origin=0){
  const s=createTrial(job,true,origin),phases=new Set(),links=[];
  assert.equal(s.profile.origin??0,origin);
  assert.equal(s.profile.job,job);
  const profile=structuredClone(s.profile);
  let returns=0,casts=0;
  for(let n=0;n<4200&&s.mode==='play';n++){
    phases.add(s.phase);
    stepTrial(s,{...botInput(s),potion:true});
    for(const e of s.events){
      if(e.type==='link')links.push(e.job);
      if(e.type==='thunder'&&e.relay)returns++;
      if(e.type==='ultimate')casts++;
    }
    assert.equal(s.player.potions,0);
  }
  assert.deepEqual([...phases],[1,2,3,4]);
  assert.equal(s.mode,'trialWin');
  assert.equal(s.rank,3);
  assert.equal(s.returns,returns);
  assert.ok(casts>0);
  assert.deepEqual(s.profile,profile);
  assert.ok(s.ripostes>=4&&s.returns>=1);
  if(origin)assert.equal(links.length,0);
  else assert.ok(links.length&&links.every(id=>id===job));
  return s;
}
test('all sixteen storm paths can earn gold independently and leave every campaign intact',()=>{
  const slot=local(),{slots}=campaigns(slot);
  const before=slots.map((store,origin)=>{
    assert.ok(save(store,createGame(94+origin,{origin}),{}));
    return store.getItem(KEY);
  });
  const records=[];
  for(const origin of [0,1,2,3]){
    const expected=[];
    assert.deepEqual(medals(slot,origin),[null,null,null,null]);
    for(const id of [3,4,5,6]){
      const s=battle(id,origin);
      assert.equal(award(slot,s),'earned');
      assert.equal(award(slot,s),'kept');
      assert.equal(award(slot,{...s,tick:s.tick-1,ripostes:0}),'kept');
      assert.equal(award(slot,{...s,tick:s.tick-1}),'earned');
      assert.equal(award(slot,{...s,mode:'trialLoss'}),'none');
      assert.equal(award(slot,{...s,challenge:false}),'none');
      assert.equal(save(slots[origin],s,{}),false);
      expected.push({rank:3,tick:s.tick-1});
    }
    records.push(expected);
  }
  for(const [origin,expected] of records.entries()){
    assert.deepEqual(medals(slot,origin),expected);
    assert.deepEqual(medals(slots[origin]),expected);
    assert.equal(slots[origin].getItem(KEY),before[origin]);
  }
});
test('legacy medals survive invalid paths, broken records and storage errors',()=>{
  const slot=local(),s=battle(5);
  slot.setItem('shanhai.medal.v1.3','{"rank":3,"tick":728}');
  assert.equal(medalKey(3,0),'shanhai.medal.v1.3');
  for(const origin of [null,-1,1.5,4,'2']){
    assert.equal(award(slot,{...s,profile:{job:3,origin},tick:7}),'none');
  }
  assert.deepEqual(medals(slot)[0],{rank:3,tick:728});
  slot.setItem(medalKey(4),'{"tick":7,"rank":4}');
  slot.setItem(medalKey(5),'broken');
  assert.deepEqual(medals(slot).map(m=>m?.rank),[3,undefined,undefined,undefined]);
  slot.setItem=()=>{throw Error('quota')};
  assert.equal(award(slot,s),'temporary');
  assert.equal(slot.getItem(KEY),null);
});
test('a gold medal certifies at least one actual return, regardless of clear time',()=>{
  const s=battle(3);
  for(const [ripostes,returns,rank] of [[1,1,1],[2,0,2],[4,0,2],[3,3,2],[4,1,3]]){
    assert.equal(rankFor({...s,ripostes,returns}),rank);
  }
  assert.equal(rankFor({...s,victory:false}),0);
  assert.equal(rankFor({...s,trial:false}),0);
  assert.equal(rankFor(createTrial(4)),0);
});
test('a follow-up freezes on impact, survives a checkpoint, expires and cannot cross paths',()=>{
  const slot=local(),s=createGame(22,{xp:4400,job:4,essence:1,clears:1});
  s.player.link=linkTicks;s.hitStop=2/60;
  step(s);step(s);
  assert.equal(s.player.link,linkTicks);
  assert.ok(save(slot,s,{}));
  const restored=load(slot).state;
  for(let i=0;i<linkTicks;i++)step(restored);
  assert.equal(restored.player.link,0);
  s.player.link=linkTicks+1;
  assert.equal(save(slot,s,{}),false);
  s.player.link=linkTicks;
  assert.ok(promoteSaved(slot,s,{},3,4));
  assert.equal(s.player.link,undefined);
  assert.equal(load(slot).state.player.link,undefined);
});
test('each linked action pays once, only on contact, with the correct effect',()=>{
  for(const id of [3,4,5,6]){
    const s=createTrial(id,true),p=s.player,k=s.enemies[0];
    p.z=k.z+3;p.hp=70;p.link=120;
    if(id===5)Object.assign(p,{combo:2,comboWindow:.5});
    const events=[];
    for(let i=0;i<18;i++){
      stepTrial(s,i?{}:id<5?{skill:true}:{attack:true});
      events.push(...s.events);
    }
    assert.equal(p.link,0);
    assert.equal(events.filter(e=>e.type==='link').length,1);
    assert.equal(k.maxHp-k.hp,[122,98,54,48][id-3]);
    assert.equal(p.hp,id===5?80:70);
    assert.equal(p.invuln>.7,id===4);
    const away=createTrial(id,true);
    away.player.z+=6;away.player.link=120;
    if(id===5)Object.assign(away.player,{combo:2,comboWindow:.5});
    for(let i=0;i<16;i++)stepTrial(away,i?{}:id<5?{skill:true}:{attack:true});
    assert.equal(away.player.link,104);
  }
});
