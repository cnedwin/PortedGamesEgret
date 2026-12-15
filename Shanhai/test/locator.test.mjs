import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import '../vendor/node-register.mjs';
import {guardianMarker} from '../src/ui/locator.mjs';
import {framing} from '../src/camera.mjs';
import {createTrial} from '../src/sim/trial.mjs';

test('guardian cut-away locates feet and facing through a high-zoom rear crossing',async()=>{
  const {loadGltf3D,Scene3D}=await import('@egret/engine/world3d');
  const {createActors}=await import('../src/actors.mjs');
  const {bindHero}=await import('../src/actors/wuzu.mjs');
  const model=async name=>loadGltf3D(await readFile(new URL('../assets/'+name+'.glb',import.meta.url)),{
    decodeImage:async()=>({width:1,height:1,data:new Uint8Array([255,255,255,255])})
  });
  const scene=new Scene3D(),actors=createActors(scene,{low:true});
  try{
    const warrior=await model('wuzu');
    actors.setHero(bindHero(scene,warrior));
    actors.setCreature('kui',await model('creatures/kui'));
    const body=warrior.materials.find(m=>m.name==='Armour').shader.uniforms;
    const face=warrior.materials.find(m=>m.name==='Jade Crown').shader.uniforms;
    for(const zoom of [.78,1,1.59,1.65]){
      const s=createTrial(6),boss=s.enemies[0],p=s.player;
      const eye=framing({aspect:932/320,setPosition(){},lookAt(){}});
      const project=(x,z,y)=>{const q=eye.project(x,z,y);return q&&{x:q.u*932,y:q.v*320}};
      const locate=()=>{
        for(let n=0;n<90;n++)eye.move(s,1/60,false,false);
        actors.update(s,1/60,{eye});
        return guardianMarker(project,p,boss,actors.cover);
      };
      eye.magnify(zoom);
      Object.assign(p,{x:boss.x,z:boss.z-2.2,angle:Math.PI});
      const loc=locate();
      assert.equal(loc.alpha,1);
      assert.ok(body[13]<0);
      assert.ok(Math.abs(loc.heading+90)<1);
      assert.deepEqual({x:loc.x,y:loc.y},project(p.x,p.z,.08));
      p.angle=Math.PI/2;
      assert.ok(Math.abs(locate().heading)<1);
      p.z=boss.z+2;
      assert.equal(locate(),null);
      assert.ok(body[13]===0&&face[13]===1);
      // Within the old rectangular trigger, but outside the actual drum.
      p.z=boss.z-2.5;p.x=boss.x+2.7;
      assert.equal(locate(),null);
      p.x=boss.x;p.z=boss.z-6.4;
      assert.equal(locate(),null);
    }
  }finally{actors.dispose()}
});

test('marker leaves the ground clear when no live guardian covers the warrior',()=>{
  const s=createTrial(4),boss=s.enemies[0],p=s.player;
  const project=(x,z)=>({x,y:z});
  for(const extra of [{hp:0},{major:false}])
    assert.equal(guardianMarker(project,p,{...boss,...extra},1),null);
  assert.equal(guardianMarker(project,p,boss,0),null);
  assert.equal(guardianMarker(()=>null,p,boss,1),null);
});
