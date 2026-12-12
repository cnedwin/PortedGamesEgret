import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../src/sim/game.mjs';
import {createTrial} from '../src/sim/trial.mjs';
import {resolveHazards,DT,erosionTicks} from '../src/sim/combat.mjs';
import {load,save} from '../src/saves.mjs';
import {botInput} from './sim-bot.mjs';

function encounter(power=2){
  const s=createGame(722);
  const kui=s.enemies.find(e=>e.id==='kui');
  Object.assign(s,{room:5,power,phase:1,enemies:[kui]});
  if(power===2){s.profile.clears=2;s.depth=3}
  Object.assign(s.player,{x:kui.x,z:kui.z+3.6});
  kui.cooldown=15;
  return s;
}
function strike(s,damage=10,source='kui'){
  const {x,z}=s.player;
  s.hazards.push({source,kind:'circle',x,z,t:DT,duration:.8,r:2,damage});
  resolveHazards(s);
}

test('only damaging Kui hits stack erosion, using the previous count and capping at three',()=>{
  const s=encounter(),p=s.player;
  for(const [index,expected] of [10,13,16,19,19].entries()){
    p.invuln=0;
    const hp=p.hp;
    strike(s);
    strike(s); // An overlapping echo lands inside the same invulnerability window.
    assert.equal(hp-p.hp,expected);
    assert.equal(p.erosion,Math.min(index+1,3));
    assert.equal(p.erosionTicks,240);
    assert.equal(s.events.findLast(e=>e.type==='hurt').erosion,p.erosion);
  }
  const hp=p.hp;
  step(s,{potion:true});
  assert.equal(p.hp-hp,18);
  assert.equal(p.potions,2);
});

test('perfect dodge cleanses before the counter, ordinary evasion just avoids damage',()=>{
  const s=encounter(),p=s.player;
  strike(s);
  p.dodge=.08;
  strike(s);
  assert.equal(p.erosion,1);
  p.dodge=.25;
  strike(s);
  assert.equal(p.erosion,undefined);
  assert.equal(p.erosionTicks,undefined);
  assert.ok(s.events.some(e=>e.type==='perfect'&&e.cleansed));
  assert.ok(p.counter>0);
});

test('four seconds of action without damage clears erosion, independent of hit stop and menus',()=>{
  const s=encounter(),p=s.player;
  strike(s);
  s.hitStop=2*DT;
  step(s);step(s);
  s.mode='inscribe';
  step(s);
  assert.equal(p.erosionTicks,erosionTicks);
  s.mode='play';
  for(let i=1;i<erosionTicks;i++)step(s);
  assert.equal(p.erosionTicks,1);
  step(s);
  assert.equal(p.erosion,undefined);
  assert.equal(p.erosionTicks,undefined);
});

test('ordinary routes, ambient lightning and both trial kits ignore erosion',()=>{
  for(const s of [encounter(0),encounter(1),createTrial(3),createTrial(3,true)]){
    strike(s);
    assert.equal(s.player.erosion,undefined);
  }
  const s=encounter();
  strike(s,9,'storm');
  assert.equal(s.player.erosion,undefined);
});

test('the mark cannot follow a player into a revival or a victory chest',()=>{
  const s=encounter();
  strike(s);
  s.player.invuln=0;
  strike(s,500);
  assert.equal(s.player.hp,0);
  assert.equal(s.player.erosion,undefined);
  const won=encounter();
  strike(won);
  won.enemies[0].hp=1;
  step(won,{skill:true});
  assert.ok(won.victory);
  assert.equal(won.player.erosion,undefined);
  assert.equal(won.player.erosionTicks,undefined);
});

test('a real altar-route save resumes erosion exactly and rejects malformed pairs without losing the account',()=>{
  const s=createGame(722);
  for(let i=0;i<60*120&&!s.phase;i++)step(s,botInput(s,2,'turtle'));
  assert.equal(s.phase,1);
  strike(s);
  assert.equal(s.player.erosion,1);
  const storage={getItem(){return this.raw},setItem(_,v){this.raw=v}};
  assert.ok(save(storage,s,{}));
  const restored=load(storage).state;
  for(let i=0;i<36;i++){step(s);step(restored)}
  assert.deepEqual(restored,s);
  const raw=storage.raw;
  for(const change of [{erosion:0},{erosion:4},{erosion:1.5},{erosion:undefined},
    {erosionTicks:0},{erosionTicks:241},{erosionTicks:undefined}]){
    const record=JSON.parse(raw);
    Object.assign(record.state.player,change);
    storage.raw=JSON.stringify(record);
    const got=load(storage);
    assert.equal(got.state,null);
    assert.deepEqual(got.profile,record.profile);
  }
  const old=JSON.parse(raw);
  delete old.state.player.erosion;
  delete old.state.player.erosionTicks;
  storage.raw=JSON.stringify(old);
  assert.ok(load(storage).state);
});

test('Return I always has a one-stack ceiling, even on a veteran account',()=>{
  const s=encounter(),p=s.player;
  s.depth=1;
  const hp=p.hp;
  for(let i=0;i<4;i++){p.invuln=0;strike(s,20)}
  assert.equal(p.erosion,1);
  assert.equal(p.hp,hp-20-3*23);
  const before=p.hp;
  step(s,{potion:true});
  assert.equal(p.hp-before,Math.round(72*.9));
});

test('clears unlock opt-in depths, with visible coffer floors and no HP scaling',()=>{
  function altar(clears){
    const s=createGame(722,{clears});
    for(let i=0;i<60*145&&s.mode!=='altar';i++)step(s,botInput(s,2,'turtle'));
    assert.equal(s.mode,'altar');
    return s;
  }
  const first=altar(0),base=altar(2);
  for(const [state,depth] of [[first,2],[altar(1),3],[base,0],[base,1.5],[base,4]]){
    step(state,{choice:2,depth});
    assert.equal(state.mode,'altar');
    assert.equal(state.power,-1);
    assert.equal(state.depth,undefined);
  }
  step(first,{choice:2});
  assert.equal(first.depth,1);
  const hp=first.enemies.find(e=>e.id==='kui').maxHp;
  let gold=0;
  for(const depth of [1,2,3]){
    const s=structuredClone(base);
    step(s,{choice:2,depth});
    assert.equal(s.depth,depth);
    assert.equal(s.enemies.find(e=>e.id==='kui').maxHp,hp);
    const storage={getItem(){return this.raw},setItem(_,v){this.raw=v}};
    assert.ok(save(storage,s,{}));
    assert.equal(load(storage).state.depth,depth);
    assert.equal(save(storage,{...s,depth:4},{}),false);
    for(let i=0;i<60*105&&s.mode!=='won';i++)step(s,botInput(s,2,'turtle'));
    assert.equal(s.mode,'won');
    assert.equal(s.deaths,0);
    if(depth===1)gold=s.lastReward.amount/2;
    assert.equal(s.lastReward.amount,Math.floor(gold*[0,2,2.5,3][depth]));
    const gear=s.profile.forge.items.find(g=>g.id===s.lastReward.gearId);
    assert.ok(gear.tier>=depth+1);
    assert.equal(createGame(722,s.profile).depth,undefined);
  }
});

test('a depleted temple retry restores one potion without stocking extras or rerolling gear',()=>{
  const s=createGame(722,{clears:2});
  for(let i=0;i<60*120&&s.mode!=='altar';i++)step(s,botInput(s,2,'turtle'));
  step(s,{choice:2,depth:3});
  const original=structuredClone(s.profile);
  for(const [start,left] of [[0,1],[1,1],[3,3]]){
    s.mode='dead';s.player.hp=0;s.player.potions=start;
    step(s,{interact:true});
    assert.equal(s.mode,'play');
    assert.equal(s.player.potions,left);
    assert.equal(s.depth,3);
    assert.deepEqual(s.profile,original);
  }
});
