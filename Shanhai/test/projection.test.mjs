import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import '../vendor/node-register.mjs';
import {createHunt,routes} from '../src/sim/hunt.mjs';
import {collectibles} from '../src/actors/collection.mjs';
import {HERO_FILES} from '../src/origins.mjs';

const {Scene3D,loadGltf3D}=await import('@egret/engine/world3d');
const {createActors}=await import('../src/actors.mjs');
const {bindHero}=await import('../src/actors/wuzu.mjs');
const load=async path=>loadGltf3D(await readFile(new URL('../'+path,import.meta.url)),{
  decodeImage:async()=>({width:1,height:1,data:new Uint8Array([255,255,255,255])})
});
const snapshot=m=>m.instanceMatrices.slice(0,m.count*16);

test('mobile shadows track the four actual skeletons through steps, hit stop and hero swaps',async t=>{
  const scene=new Scene3D(),actors=createActors(scene,{low:true});
  t.after(()=>actors.dispose());
  const batch=scene.getObjectByName('Foot contacts');
  for(const [i,file] of HERO_FILES.entries()){
    const hero=bindHero(scene,await load(file));
    actors.setHero(hero);
    const s=createHunt(3,i,3),p=s.player;
    actors.update(s,1/60);
    assert.equal(batch.count,10);
    const neutral=snapshot(batch);
    const head=hero.root.getObjectByName('mixamorig:Head').getWorldPosition();
    assert.ok(Math.abs(neutral[3*16+12]-head[0]+head[1]*.76)<.001);
    assert.ok(Math.abs(neutral[3*16+14]-head[2]-head[1]*.92)<.001);
    Object.assign(p,{attack:.2,combo:1});
    s.actionTick=12;
    actors.update(s,1/60);
    const hit=snapshot(batch);
    assert.notDeepEqual(hit,neutral);
    s.tick+=2;actors.update(s,1/30);
    assert.deepEqual(snapshot(batch),hit);
    actors.update(s,0,{title:true});
    assert.equal(batch.count,4);
  }
});

test('all ten hunt bosses add only bounded contact instances on mobile, and none after culling',async t=>{
  const scene=new Scene3D(),actors=createActors(scene,{low:true});
  t.after(()=>actors.dispose());
  const batch=scene.getObjectByName('Foot contacts');
  for(const n of routes.keys()){
    const s=createHunt(3,0,n),id=collectibles(s)?.kui??'kui';
    actors.setCreature(id,await load('assets/creatures/'+id+'.glb'));
    actors.update(s,1/60);
    assert.ok(batch.count>=4&&batch.count<=10,id+' '+batch.count);
    assert.ok(snapshot(batch).every(Number.isFinite));
    actors.update(s,1/60,{inView:()=>false});
    assert.equal(batch.count,0);
    actors.setCreature(id,null);
  }
});
