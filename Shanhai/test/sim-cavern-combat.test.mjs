import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../src/sim/game.mjs';

function fight({power=1,ratio=1,drained=false,foresight=false,kind='kui'}={}){
  const s=createGame(722,{clears:1},2);
  const e=s.enemies.find(a=>a.kind===kind);
  e.hp=Math.floor(e.maxHp*ratio);
  e.cooldown=0;
  s.enemies=[e];
  Object.assign(s,{room:e.room,power:kind==='kui'?power:-1,drained,foresight,seal:power!==0});
  Object.assign(s.player,{x:e.x,z:e.z+4});
  for(let i=0;i<60&&!s.hazards.length;i++)step(s);
  assert.equal(s.hazards[0]?.source,kind);
  return s;
}

test('the ambush locks to the cast point and a timely dodge and reply silence the second beat',()=>{
  const s=fight(),[pool,ring]=s.hazards;
  assert.ok(pool.ripple&&pool.lightning&&ring.echo&&ring.kind==='ring');
  const origin=pool.x;
  for(let i=0;i<70&&pool.t>.1;i++)step(s);
  step(s,{dodge:true,x:1});
  let silenced;
  for(let i=0;i<28;i++){
    step(s,{attack:true});
    const reply=s.events.find(e=>e.relay&&e.type==='thunder');
    if(reply)silenced=reply.silenced;
  }
  assert.equal(pool.x,origin);
  assert.equal(silenced,1);
  assert.equal(s.player.hp,s.player.maxHp);
  assert.equal(s.hazards.length,0);
});

test('altar, sluice and foresight remove different beats or extend both tells equally',()=>{
  const wet=fight({ratio:.54}),dry=fight({ratio:.54,drained:true}),early=fight({ratio:.54,foresight:true});
  assert.equal(wet.hazards.filter(h=>h.tide).length,1);
  assert.deepEqual(dry.hazards,wet.hazards.filter(h=>!h.tide));
  wet.hazards.forEach((h,i)=>assert.ok(Math.abs(early.hazards[i].duration-h.duration-.3)<1e-8));
  step(wet,{skill:true});
  assert.equal(wet.hazards.length,1);
  assert.ok(wet.hazards[0].ripple&&!wet.hazards[0].echo);
  assert.equal(fight({power:0}).hazards.length,1);
  assert.equal(fight({power:1,ratio:.1}).phase,3);
  const flood=fight({power:2,ratio:.1});
  assert.equal(flood.phase,4);
  assert.equal(new Set(flood.hazards.map(h=>h.duration)).size,3);
});

test('the wounded cavern wardens teach a shell wake, pearl pulse and forked cry',()=>{
  for(const [kind,shapes] of [['turtle',['line','ring']],['fish',['circle','ring']],['wing',['line','line','line']]]){
    const s=fight({kind,ratio:.43});
    assert.deepEqual(s.hazards.map(h=>h.kind),shapes);
    assert.ok(s.hazards.slice(1).every(h=>h.echo&&h.duration-s.hazards[0].duration>.5));
  }
});
