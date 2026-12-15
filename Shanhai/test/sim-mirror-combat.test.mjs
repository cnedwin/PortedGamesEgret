import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../src/sim/game.mjs';
import {contains} from '../src/sim/combat.mjs';

function fight({power=1,ratio=1,drained=false,kind='kui'}={}){
  const s=createGame(722,{clears:2,caveClears:1},3);
  const e=s.enemies.find(a=>a.kind===kind);
  e.hp=Math.floor(e.maxHp*ratio);
  e.cooldown=0;
  s.enemies=[e];
  Object.assign(s,{power:kind==='kui'?power:-1,room:e.room,drained,seal:power!==0});
  Object.assign(s.player,{x:e.x,z:e.z+4});
  for(let i=0;i<60&&!s.hazards.length;i++)step(s);
  assert.equal(s.hazards[0]?.source,kind);
  return s;
}

test('stepping into the hollow image avoids the reflected strike and cannot earn a false perfect',()=>{
  const s=fight(),[real,hollow]=s.hazards;
  assert.ok(real.mirror&&hollow.decoy&&contains(real,s.player));
  assert.equal(contains(hollow,hollow),false);
  const side=Math.sign(hollow.x-s.player.x);
  for(let i=0;i<14;i++)step(s,{x:side});
  assert.ok(!contains(real,s.player)&&Math.abs(hollow.x-s.player.x)<.6);
  for(let i=0;i<60&&real.t>.075;i++)step(s);
  step(s,{dodge:true,x:side});
  for(let i=0;i<8;i++)step(s);
  assert.equal(s.hazards.length,0);
  assert.equal(s.player.hp,s.player.maxHp);
  assert.equal(s.player.counter,0);
});

test('a perfect dodge exposes the caster and stops the entire fourth-phase combo',()=>{
  const s=fight({power:2,ratio:.1}),[real]=s.hazards;
  assert.equal(s.phase,4);
  assert.equal(s.hazards.filter(h=>h.decoy).length,2);
  assert.equal(new Set(s.hazards.map(h=>h.duration)).size,3);
  for(let i=0;i<70&&real.t>.085;i++)step(s);
  step(s,{dodge:true,x:1});
  for(let i=0;i<10&&!s.player.counter;i++)step(s);
  assert.ok(s.events.some(e=>e.type==='revealShadow'&&e.perfect));
  assert.ok(s.enemies[0].stun>1&&s.player.relay);
  assert.equal(s.hazards.length,0);
  for(let i=0;i<12;i++)step(s,{attack:true});
  assert.equal(s.ripostes,1);
});

test('the lamp and wielded mark preserve the original true strike',()=>{
  const normal=fight({ratio:.55}),lit=fight({ratio:.55,drained:true});
  assert.deepEqual(normal.hazards[0],lit.hazards[0]);
  assert.ok(!lit.hazards.some(h=>h.decoy)&&lit.hazards.some(h=>h.echo));
  step(normal,{skill:true});
  assert.ok(normal.events.some(e=>e.type==='revealShadow'&&!e.perfect));
  assert.equal(normal.hazards.length,1);
  assert.ok(normal.hazards[0].mirror);
  assert.equal(fight({power:0}).hazards.length,1);
});

test('the palace guardians teach a middle lane, false targets and a rotating fan',()=>{
  const wounded=kind=>fight({kind,ratio:.4}).hazards;
  const walls=wounded('turtle');
  assert.equal(walls.filter(h=>h.echo).length,1);
  assert.equal(wounded('fish').filter(h=>h.decoy).length,2);
  assert.equal(new Set(wounded('wing').map(h=>h.duration)).size,3);
});
