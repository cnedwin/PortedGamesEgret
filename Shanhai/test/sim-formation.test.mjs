import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/sim/game.mjs';
import {advanceEnemies,resolveHazards,DT} from '../src/sim/combat.mjs';
import {distance} from '../src/sim/chapter.mjs';
import {walkable} from '../src/sim/level.mjs';

function encounter(){
  const s=createGame(722);
  Object.assign(s.player,{x:0,z:38});
  s.room=1;
  s.enemies=s.enemies.filter(e=>e.room===1);
  for(const e of s.enemies)Object.assign(e,{cooldown:8,x:0,z:35});
  return s;
}

function tick(s){
  const before=s.enemies.map(({x,z})=>({x,z}));
  advanceEnemies(s);
  resolveHazards(s);
  s.enemies.forEach((e,i)=>{
    assert.ok(distance(e,before[i])<=DT*e.speed+1e-8,'no pushes outside the movement budget');
    assert.ok(walkable(e.x,e.z,e.radius));
  });
}

test('an exactly overlapping pack takes distinct positions and settles without moving the player',()=>{
  const s=encounter(),initial=structuredClone(s.player);
  for(let i=0;i<90;i++)tick(s);
  const copy=structuredClone(s);
  for(let i=0;i<90;i++){tick(s);tick(copy)}
  for(const e of s.enemies){
    assert.equal(e.moving,false);
    for(const other of s.enemies)if(e!==other)assert.ok(distance(e,other)>=e.radius+other.radius);
  }
  assert.deepEqual(s.player,initial);
  assert.deepEqual(s,copy);
});

test('infantry flank a planted guard and a caller clears its line before casting',()=>{
  const s=encounter(),[left,caller,right,guard]=s.enemies;
  s.enemies.length=4;
  left.x=-.45;right.x=.45;caller.z=31;
  Object.assign(guard,{z:36.4,windup:1.8,windupMax:1.8});
  for(let i=0;i<65;i++){
    tick(s);
    assert.equal(guard.x,0);
    assert.equal(guard.z,36.4);
  }
  assert.ok(left.x<-.9&&right.x>.9);
  assert.ok(Math.abs(caller.x)>1&&distance(caller,s.player)>6);
  caller.cooldown=0;
  tick(s);
  const line=s.hazards.find(h=>h.source===caller.id);
  assert.equal(line.kind,'line');
  const {angle,x,z}=line;
  s.player.x=2;
  for(let i=0;i<30;i++)tick(s);
  assert.deepEqual([caller.x,caller.z,caller.angle,line.angle],[x,z,angle,angle]);
});

test('a pressured caller backs out between casts while a guard holds its ground',()=>{
  const s=encounter(),[,caller,,guard]=s.enemies;
  s.enemies=[caller,guard];
  Object.assign(caller,{x:-1.5,z:38});
  Object.assign(guard,{x:1.7,z:38});
  for(let i=0;i<55;i++)tick(s);
  assert.ok(caller.x<-2.6&&Math.abs(guard.x-1.61)<.001);
  assert.ok(Math.abs(caller.angle-Math.PI/2)<.001,'still faces the player');
});

test('follow-up arrows shorten their tell without drifting from animation or retargeting the dodge',()=>{
  for(const [room,moveNo,duration] of [[0,0,.86],[1,0,.79],[1,1,.74]]){
    const s=encounter(),e=s.enemies[1];
    s.enemies=[e];
    // Place the same archer and player seven units apart in each room.
    const z=room?38:52;
    Object.assign(s.player,{z});
    Object.assign(e,{room,z:z-7,cooldown:0,moveNo});
    s.room=room;
    advanceEnemies(s);
    const h=s.hazards[0];
    assert.equal(h?.kind,'line');
    assert.ok(Math.abs(h.duration-duration)<1e-8);
    assert.equal(e.windupMax,h.duration);
    assert.equal(h.t,h.duration);
    const angle=h.angle;
    s.player.x=2;
    resolveHazards(s);
    for(let i=0;i<60&&s.hazards.length;i++){
      advanceEnemies(s);
      resolveHazards(s);
      assert.equal(h.angle,angle);
      assert.equal(e.windup===0,!s.hazards.length);
    }
    assert.equal(s.hazards.length,0);
    assert.equal(s.player.hp,s.player.maxHp);
    assert.ok(e.attack>0);
  }
});
