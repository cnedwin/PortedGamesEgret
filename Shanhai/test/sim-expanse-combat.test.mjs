import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../src/sim/game.mjs';
import {contains} from '../src/sim/combat.mjs';
import {pillars} from '../src/sim/prison-map.mjs';

const veteran={clears:9,caveClears:1,mirrorClears:1,gorgeClears:1,cityClears:1,fallsClears:1,
  prisonClears:1,palaceClears:1,marshClears:1};
function encounter(chapter,{power=1,ratio=1,drained=false,kind='kui',dz=4,order=132}={}){
  const s=createGame(722,veteran,chapter);
  const e=s.enemies.find(o=>o.kind===kind);
  e.hp=Math.floor(e.maxHp*ratio);
  e.cooldown=0;
  s.enemies=[e];
  Object.assign(s,{room:e.room,power:kind==='kui'?power:-1,drained,seal:power===1});
  if(chapter===9)s.slayerOrder=order;
  Object.assign(s.player,{x:e.homeX,z:e.homeZ+dz});
  for(let i=0;i<60&&!s.hazards.length;i++)step(s);
  assert.equal(s.hazards[0]?.source,e.id);
  return s;
}
function awaitEvent(s,type,frames=90){
  for(let i=0;i<frames;i++){
    step(s);
    const event=s.events.find(e=>e.type===type);
    if(event)return event;
  }
  assert.fail('missing '+type+' in chapter '+s.chapter);
}

test('Zheng taps the actual pounce direction before moving between connected landing points',()=>{
  const s=encounter(4),e=s.enemies[0],[a,b]=s.hazards;
  assert.ok(a.pounce&&a.travel&&b.echo&&b.t-a.t>.6);
  const tap=awaitEvent(s,'stoneBeat');
  assert.equal(tap.angle,a.angle);
  assert.ok(a.t>.42&&a.t<=.45);
  awaitEvent(s,'surge');
  assert.equal(e.rush.t,13);
  const resumed=JSON.parse(JSON.stringify(s));
  for(let i=0;i<13;i++){step(s);step(resumed)}
  assert.deepEqual(resumed.enemies,s.enemies);
  assert.ok(!e.rush&&Math.hypot(e.x-b.x,e.z-b.z)<1e-7);
  assert.equal(encounter(4,{drained:true}).hazards.length,1);
});

test('Bifang spreads from a fixed spark, the beacon diverts one branch and Surge leaves the spark intact',()=>{
  const s=encounter(5,{ratio:.5}),lit=encounter(5,{ratio:.5,drained:true});
  assert.equal(s.hazards.filter(h=>h.beat===2&&h.ember).length,2);
  assert.equal(lit.hazards.filter(h=>h.beat===2).length,1);
  const {x,z}=s.hazards[0];
  step(s,{skill:true,x:1});
  assert.ok(s.events.some(e=>e.type==='breakCast'&&e.cancelled===4));
  assert.equal(s.enemies[0].stun,0);
  assert.equal(s.hazards.length,1);
  assert.deepEqual([s.hazards[0].x,s.hazards[0].z],[x,z]);
});

test('the two Manman attacks converge only when the floodgate is shut',()=>{
  const joined=encounter(6);
  const [a,b,c]=joined.hazards;
  assert.ok(a.torrent&&b.torrent&&a.side===-b.side&&a.t===b.t);
  assert.ok(contains(a,joined.player)&&contains(b,joined.player)&&c.merge&&c.t>b.t);
  // Both lanes hit the same frame. A single, timed counter must interrupt
  // their confluence exactly once, with no second perfect to farm.
  for(let i=0;i<75&&a.t>.09;i++)step(joined);
  step(joined,{dodge:true,x:1});
  let breaks=0;
  for(let i=0;i<30;i++){
    step(joined,{attack:true});
    breaks+=joined.events.filter(e=>e.type==='breakCast'&&e.perfect).length;
  }
  assert.equal(breaks,1);
  assert.equal(joined.ripostes,1);
  assert.equal(joined.hazards.length,0);
  for(const option of [{drained:true},{power:0}]){
    const [left,right,...rest]=encounter(6,option).hazards;
    assert.ok(right.t-left.t>.6&&left.side===-right.side);
    assert.equal(rest.length,0);
  }
});

test('a bone pillar physically clips the charge, protects the hero and opens a stun window',()=>{
  const s=encounter(7,{dz:-9.5}),e=s.enemies[0],line=s.hazards[0];
  assert.equal(line.cover,2);
  assert.ok(!contains(line,s.player));
  awaitEvent(s,'surge');
  assert.equal(e.rush.cover,2);
  assert.equal(e.broken,undefined);
  const broken=awaitEvent(s,'boneBreak',13);
  assert.equal(e.rush,undefined);
  assert.deepEqual([broken.x,broken.z],[pillars[2].x,pillars[2].z]);
  assert.equal(e.broken,4);
  assert.equal(s.player.hp,s.player.maxHp);
  assert.ok(e.stun>2);
});

test('Luwu marks eight different cells and the announced gate survives every beat',()=>{
  const s=encounter(8,{power:2,ratio:.1});
  const {exit}=s.hazards[0],point={x:4*(exit%3-1),z:-38+4*(Math.floor(exit/3)-1)};
  const cells=s.hazards.filter(h=>h.cell!==undefined);
  assert.equal(new Set(cells.map(h=>h.cell)).size,8);
  assert.ok(s.hazards.every(h=>h.exit===exit&&!contains(h,point)));
  assert.equal(new Set(s.hazards.map(h=>h.beat)).size,4);
  assert.equal(awaitEvent(s,'palaceBeat').exit,exit);
});

test('Xiangliu orders the three broods by guardian deaths and the canal weakens the poison',()=>{
  for(const [order,expected] of [[132,[1,7,4]],[321,[7,4,1]],[2,[4,1,7]]]){
    const {hazards}=encounter(9,{ratio:.21,order});
    assert.deepEqual(hazards.filter(h=>h.lead).map(h=>h.head),expected);
    assert.equal(new Set(hazards.filter(h=>!h.pool).map(h=>h.head)).size,9);
    assert.ok(hazards.at(-1).pool);
  }
  assert.ok(encounter(9,{ratio:.21,drained:true}).hazards.every(h=>!h.pool));
});

test('Zhuyin alternates hot and cold breath and inverts the final eclipse beat',()=>{
  const s=encounter(10,{power:2,ratio:.1});
  assert.ok(s.events.some(e=>e.type==='sunTurn'&&e.day));
  assert.ok(s.hazards[0].day&&!s.hazards.at(-1).day);
  const next=awaitEvent(s,'sunTurn',280);
  assert.equal(next.day,false);
  assert.ok(!s.hazards[0].day&&s.hazards.at(-1).day);
});

test('all twenty-one wounded guardians advertise a delayed move before it can deal damage',()=>{
  for(let chapter=4;chapter<=10;chapter++)for(const kind of ['turtle','fish','wing']){
    const s=encounter(chapter,{kind,ratio:.43});
    const first=s.hazards[0];
    assert.ok(first.duration>.7&&s.hazards.some(h=>h.echo&&h.t-first.t>.49),chapter+' '+kind);
  }
});
