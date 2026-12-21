import assert from 'node:assert/strict';
import test from 'node:test';
import {createTrial,stepTrial} from '../src/sim/trial.mjs';
import {createGame,step} from '../src/sim/game.mjs';
import {load,save} from '../src/saves.mjs';
import {botInput} from './sim-bot.mjs';

function prepare(distance=4.8){
  const s=createTrial(4,true),k=s.enemies[0];
  s.player.z=k.z+distance;
  while(!s.hazards.length&&s.tick<200)stepTrial(s);
  const h=s.hazards[0];
  assert.ok(h.lightning&&h.source==='kui');
  while(h.t>3/60+1e-8)stepTrial(s);
  stepTrial(s,{dodge:true,dodgeX:1});
  stepTrial(s);
  stepTrial(s);
  assert.equal(s.events.filter(e=>e.type==='perfect'&&e.relay).length,1);
  return s;
}
function run(s,n,input={}){
  const events=[];
  for(let i=0;i<n;i++){stepTrial(s,input);events.push(...s.events)}
  return events;
}

test('a centred sidestep leaves one usable reply, with one physical or ranged hit and no double payment',()=>{
  for(const [distance,damage] of [[4.8,90],[11,42]]){
    const s=prepare(distance),k=s.enemies[0],p=s.player;
    assert.equal(k.hp,k.maxHp);
    run(s,17);
    assert.equal(p.dodge,0);
    assert.ok(p.relay&&p.counter>0);
    assert.ok(Math.hypot(p.x-p.relay.x,p.z-p.relay.z)<=p.relay.r);
    stepTrial(s,{attack:true});
    assert.ok(p.contact>0&&p.relay);
    const restored=JSON.parse(JSON.stringify(s));
    const events=run(s,12);
    assert.deepEqual(run(restored,12),events);
    assert.deepEqual(events.filter(e=>e.type==='hit').map(e=>e.amount),[damage]);
    assert.equal(events.filter(e=>e.type==='thunder'&&e.relay).length,1);
    assert.equal(events.filter(e=>e.type==='impact').length,1);
    assert.equal(k.maxHp-k.hp,damage);
    assert.equal(s.returns,1);
    assert.equal(s.lastRelay.outcome,'sent');
    assert.equal(s.lastMiss,undefined);
    assert.equal(s.ripostes,1);
    assert.equal(p.relay,undefined);
  }
});

test('a buffered answer works during hit stop, while leaving the pool or waiting too long spends no bolt',()=>{
  const s=prepare(11);
  stepTrial(s,{attack:true});
  assert.equal(s.player.counter,.75);
  assert.equal(run(s,12).filter(e=>e.type==='thunder'&&e.relay).length,1);
  for(const leave of [true,false]){
    const s=prepare(11),p=s.player;
    run(s,leave?24:51,leave?{x:1}:{});
    assert.equal(!!p.counter,leave);
    assert.equal(run(s,12,{attack:true}).filter(e=>e.type==='thunder'&&e.relay).length,0);
    assert.equal(p.relay,undefined);
    assert.equal(s.enemies[0].hp,s.enemies[0].maxHp);
    assert.equal(s.ripostes,0);
    assert.equal(s.lastMiss.outcome,leave?'outside':'late');
    assert.equal(s.lastMiss.struck,leave);
    assert.equal(s.lastMiss.inside,!leave);
  }
});

test('only a perfect evasion of Kui lightning primes the pool, including tide bolts in the chapter rules',()=>{
  for(const [source,lightning,dodge,ready] of [
    ['storm',true,true,false],['kui',false,true,false],['kui',true,false,false],['kui',true,true,true]
  ]){
    const s=createTrial(4),p=s.player;
    s.hazards=[{id:'h1',x:p.x,z:p.z,kind:'circle',source,lightning,tide:true,r:3.1,t:1/60,duration:1,damage:13}];
    stepTrial(s,{dodge,dodgeX:1});
    assert.equal(!!p.relay,ready);
    assert.equal(s.lastMiss,undefined);
    assert.equal(s.events.some(e=>e.type==='perfect'),dodge);
    assert.equal(s.enemies[0].hp,s.enemies[0].maxHp);
    if(ready)assert.equal(p.relay.r,5);
  }
});

test('a ring and a simultaneous bolt grant one reply in either order, never borrowing a future bolt',()=>{
  for(const first of [false,true])for(const wait of [1,2]){
    const s=createTrial(3),p=s.player;
    const ring={kind:'ring',source:'kui',x:0,z:p.z-3.5,r:3.5,t:1/60,duration:1,damage:9};
    const bolt={...ring,kind:'circle',z:p.z,r:2.7,lightning:true,t:wait/60};
    s.hazards=first?[bolt,ring]:[ring,bolt];
    stepTrial(s,{dodge:true,dodgeX:1});
    assert.equal(s.events.filter(e=>e.type==='perfect').length,1);
    assert.equal(!!p.relay,wait===1);
  }
});

test('a chapter save resumes in the grounded window and again mid-counter without duplicating the return',()=>{
  const s=createGame(722),p=s.player;
  for(let i=0;i<8100&&!s.phase;i++)step(s,botInput(s));
  assert.equal(s.phase,1);
  const slot={getItem(){return this.raw},setItem(k,v){this.raw=v}};
  s.hazards=[{id:'bolt',source:'kui',kind:'circle',x:p.x,z:p.z,r:2.7,angle:0,t:1/60,duration:.9,length:0,damage:10,lightning:true}];
  Object.assign(p,{dodge:0,dodgeCd:0,ultimate:0,attack:0,skill:0,contact:0,counter:0,buffer:{}});
  s.hitStop=0;
  step(s,{dodge:true,dodgeX:1});
  assert.ok(p.relay&&save(slot,s,{}));
  const resumed=load(slot).state;
  step(resumed,{attack:true});
  step(resumed);
  step(resumed);
  assert.ok(resumed.player.contact&&resumed.player.relay&&save(slot,resumed,{}));
  const restored=load(slot).state;
  let bolts=0;
  for(let i=0;i<40;i++){
    step(restored);
    bolts+=restored.events.filter(e=>e.type==='thunder'&&e.relay).length;
  }
  assert.equal(bolts,1);
  assert.equal(restored.player.relay,undefined);
  assert.ok(save(slot,restored,{}));
});
