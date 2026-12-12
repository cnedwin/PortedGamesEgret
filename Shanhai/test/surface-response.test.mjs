import {test} from 'node:test';
import assert from 'node:assert/strict';
import {surfaceResponse} from '../src/land/surface-response.mjs';
import {createGame} from '../src/sim/game.mjs';
import {laterKeys} from '../src/sim/realms.mjs';

await import('../vendor/node-register.mjs');
const {Scene3D}=await import('@egret/engine/world3d');
const {createEnvironment}=await import('../src/environment.mjs');

test('contacts alternate across real movement and remain at the world contact during a pause',()=>{
  const wave=surfaceResponse(false,false),p={x:0,z:0,moving:true};
  wave.update(p,0);
  wave.update(p,.5);
  assert.equal(wave.power,0);
  p.z=1.2;wave.update(p,.2);
  assert.ok(wave.power>0&&wave.x<0);
  const first=wave.z;
  p.z+=.52;wave.update(p,.08);
  assert.equal(wave.z,first);
  const age=wave.age;
  wave.update(p,0);
  assert.equal(wave.age,age);
  p.z+=.7;wave.update(p,.12);
  assert.ok(wave.x>0);
  p.z+=12;wave.update(p,.01);
  assert.equal(wave.power,0);
  p.moving=false;
  p.z+=1.9;wave.update(p,.2);
  assert.equal(wave.power,0);
});

test('dodge, finisher and ultimate take priority over steps, reset on respawn and respect reduced motion',()=>{
  for(const reduced of [false,true]){
    const wave=surfaceResponse(true,reduced),p={x:0,z:1,moving:true};
    wave.update(p,0);
    wave.emit({type:'impact',combo:1,x:0,z:1});
    wave.emit({type:'ultimate',x:NaN,z:1});
    assert.equal(wave.power,0);
    let last=0;
    for(const event of [{type:'dodge'},{type:'impact',combo:3},{type:'ultimate'}]){
      wave.emit({...event,x:0,z:1});
      if(reduced)assert.equal(wave.power,0);
      else assert.ok(wave.power>last);
      last=wave.power;
    }
    p.x=2;wave.update(p,.1);
    wave.emit({type:'skill',echo:true,x:3,z:7});
    assert.equal(wave.x,0);assert.equal(wave.power,last);
    const next={...p};wave.update(next,.01);
    assert.equal(wave.power,0);
    wave.emit({type:'perfect',x:3,z:4});
    wave.update(next,1);
    assert.equal(wave.power,0);
  }
});

test('all ten ground materials receive finite contacts without altering weather, hazards or scene budgets',()=>{
  const profile={clears:10,...Object.fromEntries(laterKeys.map(k=>[k,1]))};
  for(const low of [false,true]){
    const scene=new Scene3D(),world=createEnvironment(scene,{low});
    try{
      for(let chapter=1;chapter<=10;chapter++){
        const s=createGame(722,profile,chapter),p=s.player;
        Object.assign(p,{x:-1.75,z:-33.25});
        s.phase=2;
        s.hazards=[{source:'kui',palace:true,exit:7}];
        world.update(s,.1,p);
        const shaders=new Map();
        let before=0,after=0;
        scene.traverse(m=>{before++;if(m.material?.shader)shaders.set(m.material.shader.key,m.material.shader.uniforms)});
        const stone=shaders.get(['','liubo-stone','luwu-stone','qingqiu-palace'][chapter]??'realm-stone');
        world.emit({type:'ultimate',x:p.x,z:p.z});
        world.update(s,.16,p);
        scene.traverse(()=>after++);
        assert.equal(after,before);
        assert.ok(stone.every(Number.isFinite));
        if(chapter===1){
          assert.equal(Math.floor(stone[6]/2)/32,p.x);
          assert.equal(Math.floor(stone[10]/2)/32,p.z);
          assert.equal(Math.floor(stone[14]/256),20);
          const sea=shaders.get('liubo-sea');
          for(const i of [6,10,14])assert.ok(Math.abs(stone[i]-2*Math.floor(stone[i]/2)-sea[i])<.001);
        }else{
          assert.equal(stone[12],p.x);assert.equal(stone[13],p.z);assert.equal(stone[15],1);
          assert.ok(stone[14]>0&&stone[14]<1);
          if(chapter===8)assert.equal(stone[8],7);
          const air=shaders.get(['','','luwu-air','qingqiu-petals'][chapter]??'realm-air');
          assert.equal(air[15],low?0:1);
        }
        world.update(s,.88,p);
        if(chapter===1)assert.ok(stone[14]<=1);
        else assert.equal(stone[15],0);
      }
    }finally{world.dispose()}
  }
});
