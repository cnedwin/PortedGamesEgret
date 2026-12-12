import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../src/sim/game.mjs';
import {createTrial} from '../src/sim/trial.mjs';
import {jobsFor,JOBS,ORIGINS,promote,validProgress} from '../src/sim/progression.mjs';
import '../vendor/node-register.mjs';

function arena(origin,job=0,points=[[0,3]]){
  const s=createGame(722,{origin,job,xp:4400});
  s.storm=30;
  s.enemies=s.enemies.filter(e=>e.room===0).slice(0,points.length);
  for(const [i,e] of s.enemies.entries()){
    const [x,d]=points[i];
    Object.assign(e,{x,z:s.player.z-d,stun:5,hp:1000,maxHp:1000});
  }
  return s;
}
function play(s,input,frames){
  const events=[];
  for(let i=0;i<frames;i++){
    step(s,i?{}:input);
    events.push(...s.events);
  }
  return events;
}

test('four origin trees retain the original job IDs and promotion gates',()=>{
  assert.equal(jobsFor(),JOBS);
  assert.equal(createGame().profile.origin,undefined);
  assert.equal(createTrial(6).profile.origin,undefined);
  for(const origin of [-1,1.2,4,'2'])assert.equal(validProgress({origin}),false);
  assert.equal(new Set(ORIGINS.flatMap((_,i)=>jobsFor(i).map(j=>j.name))).size,28);
  for(const origin of [1,2,3])for(const id of [3,4,5,6]){
    const s=createGame(722,{origin});
    const branch=id<5?1:2;
    assert.equal(s.profile.job,0);
    assert.equal(promote(s,branch,0),false);
    s.profile.xp=1400;
    assert.ok(promote(s,branch,0));
    assert.equal(promote(s,id,branch),false);
    s.profile.xp=3400;
    assert.ok(promote(s,id,branch));
    assert.equal(createGame(723,s.profile).profile.origin,origin);
    assert.ok(jobsFor(origin)[id].ultimate);
  }
});

test('mobile shots pierce on the third contact and the hunting path extends their range',()=>{
  for(const [job,third,expected] of [[0,false,1],[0,true,2],[5,false,2]]){
    const s=arena(1,job,[[0,3],[0,6],[3.1,5]]);
    if(third)Object.assign(s.player,{combo:2,comboWindow:.5});
    const events=play(s,{attack:true},12);
    assert.equal(events.filter(e=>e.kind==='shot').length,expected);
    assert.equal(s.enemies[2].hp,1000);
    assert.equal(s.player.z,56);
  }
  for(const job of [1,2]){
    const s=arena(1,job,[[0,8.7]]);
    play(s,{attack:true},10);
    assert.equal(s.enemies[0].hp<1000,job===2);
  }
});

test('the arcanist chains from the last body and detonates Starfall around a distant target',()=>{
  const s=arena(2,0,[[0,4],[3,4],[5,5]]);
  Object.assign(s.player,{combo:2,comboWindow:.5});
  const chains=play(s,{attack:true},16).filter(e=>e.kind==='arc');
  assert.equal(chains.length,3);
  assert.equal(chains[2].fromX,3);
  assert.equal(new Set(chains.map(e=>e.id)).size,3);
  const fire=arena(2,4,[[0,6.7],[3,6.7]]);
  const events=play(fire,{skill:true},30);
  assert.equal(events.find(e=>e.type==='skill').z,56-6.7);
  assert.equal(events.filter(e=>e.type==='hit').length,4);
  assert.equal(fire.player.energy,0);
  assert.equal(fire.player.link,undefined);
});

test('a mobile rite pays once, heals once per wave and can be cancelled by a dodge',()=>{
  const s=arena(3,5,[[0,2],[1,3]]);
  s.player.hp=90;
  const events=play(s,{skill:true},31);
  assert.equal(events.filter(e=>e.kind==='pulse').length,3);
  assert.equal(events.filter(e=>e.type==='hit').length,6);
  assert.equal(s.player.hp,99);
  assert.equal(s.player.energy,0);
  const cancelled=arena(3,5);
  play(cancelled,{skill:true},5);
  const remaining=play(cancelled,{dodge:true,x:1},30);
  assert.ok(!remaining.some(e=>e.kind==='pulse'));
});

test('twelve ultimates replay from their cast frame with distinct timing and bounded effects',async()=>{
  const {Scene3D}=await import('@egret/engine/world3d');
  const {createEffects}=await import('../src/effects.mjs');
  const expected=[[1,3,1,2],[4,1,1,4],[4,1,1,1]];
  const scene=new Scene3D(),fx=createEffects(scene,{low:true});
  const meshes=scene.children.at(-1).children.filter(n=>n.isInstanced);
  try{
    for(const origin of [1,2,3])for(const job of [3,4,5,6]){
      const s=arena(origin,job);
      s.player.valor=100;
      step(s,{ultimate:true});
      const resumed=JSON.parse(JSON.stringify(s));
      const events=[...s.events,...play(s,{},58)];
      play(resumed,{},58);
      assert.deepEqual(resumed,s);
      assert.equal(s.player.valor,0);
      assert.equal(s.player.ultimate,0);
      assert.equal(events.filter(e=>e.type==='hit'&&e.ultimate===job).length,expected[origin-1][job-3]);
      assert.ok(events.some(e=>e.type==='orbit'&&e.origin===origin));
      for(const e of events)fx.emit(e);
      fx.update(s,1/60);
      for(const mesh of meshes){
        assert.ok(mesh.count<=mesh.capacity);
        assert.ok(mesh.instanceMatrices.every(Number.isFinite));
      }
      fx.update(s,0,{title:true});
    }
  }finally{fx.dispose()}
});
