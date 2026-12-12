import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {collection} from '../src/actors/collection.mjs';

async function withGuardian(id,check){
  await import('../vendor/node-register.mjs');
  const {loadGltf3D}=await import('@egret/engine/world3d');
  const {creatureSkin}=await import('../src/actors/creatures.mjs');
  const bytes=await readFile(new URL('../assets/creatures/'+id+'.glb',import.meta.url));
  const asset=await loadGltf3D(bytes,{
    decodeImage:async()=>({width:1,height:1,data:new Uint8Array([255,255,255,255])})
  });
  const actor=creatureSkin('kui',asset,true,collection[id]).create();
  let light;
  actor.root.traverse(n=>{if(n.skeleton)light=n.material.shader.uniforms});
  const e={id:'kui',hp:100,moveNo:1,phase:2,windupMax:1};
  const s={time:0,hazards:[],power:2};
  function pose(time,windup=0,attack=0,hazards=[],contact=null){
    s.time=time;s.hazards=hazards;
    e.windup=windup;e.attack=attack;
    actor.pose(e,s,0,0,contact?1:0,0,contact,0);
    return light[6];
  }
  const read=name=>[...actor.root.getObjectByName(name).quaternion];
  const reset=()=>actor.reset(e);
  try{reset();check(pose,read,reset,e)}
  finally{actor.dispose();asset.dispose()}
}

const difference=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]));

test('all ten guardians follow through across contact, freeze on hit-stop and settle to rest',async()=>{
  const guardians=['kui',...Object.keys(collection).filter(id=>collection[id].kind==='kui')];
  assert.equal(guardians.length,10);
  for(const id of guardians)await withGuardian(id,(pose,read,reset)=>{
    const joint=({xiangliu:'Branch3',gudiao:'Neck',bifang:'Neck'})[id]??'Head';
    pose(.79,.21);
    const load=read(joint);
    const beforeContact=pose(59/60,1/60);
    const approach=read(joint);
    const contact=pose(1,0,.4);
    const release=read(joint);
    assert.equal(beforeContact,0,id+' keeps the impact flash behind the tell');
    assert.ok(contact>.98,id+' lights on the damaging tick');
    assert.ok(difference(load,release)>.025,id+' has a distinct load');
    assert.ok(difference(approach,release)<.045,id+' does not snap at contact');
    pose(1.1,0,.3);
    const follow=read(joint);
    pose(1.1,0,.3);
    assert.deepEqual(read(joint),follow,id+' freezes');
    assert.equal(pose(1.4),0,id+' clears the flash');
    const rest=read(joint);
    reset();pose(1.4);
    assert.deepEqual(read(joint),rest,id+' recovers');
    pose(1.1);
    assert.ok(difference(follow,read(joint))>.02,id+' carries momentum');
  });
});

test('a head or wing forewarns its own lane and carries through only the active move',async()=>{
  for(const [id,joint,other,lane] of [
    ['xiangliu','Branch5','Branch2',{head:5}],['manman','TipR','TipL',{side:-1}]
  ])await withGuardian(id,(pose,read,reset,e)=>{
    const cue={source:'kui',echo:true,t:1/60,...lane};
    pose(1,0,0,[cue]);
    const active=read(joint),idle=read(other);
    pose(1+1/60);
    const after=read(joint);
    assert.ok(difference(active,after)<.061,id+' follows the removed hazard');
    reset();pose(1,0,0,[{source:'kui',echo:true,t:1/60}]);
    assert.ok(difference(active,read(joint))>.06,id+' warns the active lane');
    assert.deepEqual(read(other),idle,id+' keeps the opposite tip clear');
    pose(1,0,0,[cue]);
    e.stun=.72;
    pose(1+1/60);
    const broken=read(joint);
    assert.ok(difference(after,broken)>.04,id+' stops when interrupted');
    reset();pose(1+1/60);
    assert.deepEqual(read(joint),broken,id+' clears pooled actor cues');
  });
});

test('a riposte turns the head in the incoming direction, with less recoil during a live cast',async()=>{
  await withGuardian('qiongqi',(pose,read)=>{
    const recoil=wind=>{
      pose(1,wind,0,[],{angle:-Math.PI/2,riposte:true});
      const left=read('Head');
      pose(1,wind,0,[],{angle:Math.PI/2,riposte:true});
      return difference(left,read('Head'));
    };
    const free=recoil(0);
    assert.ok(free>.1);
    assert.ok(recoil(.2)<.5*free);
  });
});
