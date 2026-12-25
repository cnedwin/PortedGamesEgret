import test from 'node:test';
import assert from 'node:assert/strict';
import { lesson } from '../src/ui/first-run.mjs';

test('coaching follows actual light pickups, charge and flight, not elapsed time alone',()=>{
  const panda={grounded:true,tricks:{}};
  const g={state:'play',t:0,lantern:{chains:0,count:0,styles:0}};
  assert.match(lesson(g,panda,false,false,true),/WASD/);
  g.lantern.count=1;
  assert.match(lesson(g,panda,true,false,true),/翻滚/);
  g.lantern.styles=1;
  assert.match(lesson(g,panda,false,true,false),/B/);
  Object.assign(g.lantern,{chains:1,count:0,styles:0});
  assert.match(lesson(g,panda,false,false,true),/空格/);
  panda.charge=.4;
  assert.match(lesson(g,panda,false,false,true),/松开/);
  panda.grounded=false; panda.charge=0; panda.springFlight=true;
  assert.match(lesson(g,panda,false,false,true),/下砸/);
  g.t=36;
  assert.equal(lesson(g,panda,false,false,true),'');
});

test('survival teaches each missing body action and clears when mastered or down',()=>{
  const p={grounded:true,tricks:{}}, game={state:'play',t:1};
  assert.match(lesson(game,p,false,false,true),/肚皮撞/);
  p.tricks.bump=true;
  assert.match(lesson(game,p,false,false,true),/翻滚/);
  p.tricks.roll=true;
  assert.match(lesson(game,p,false,false,true),/空格/);
  p.down=true;
  assert.equal(lesson(game,p,false,false,true),'');
  p.down=false; p.tricks.slam=true;
  assert.equal(lesson(game,p,false,false,true),'');
});

test('a drum rebound has its own prompt and a completed lesson stays out of the way',()=>{
  const g={state:'play',t:12,lantern:{chains:1,count:3,styles:1}};
  const p={tricks:{},springFlight:true,grounded:false,combo:1,coach:true};
  assert.equal(lesson(g,p,false,false,true),'');
  p.coach=false;p.combo=0;g.lantern.chains=2;
  assert.equal(lesson(g,p,false,false,true),'');
});
