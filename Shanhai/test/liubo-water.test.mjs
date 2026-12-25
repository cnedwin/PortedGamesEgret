import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/sim/game.mjs';
import {ROOMS} from '../src/sim/level.mjs';
import {framing} from '../src/camera.mjs';
await import('../vendor/node-register.mjs');
const {createEnvironment}=await import('../src/environment.mjs');
const {Scene3D,createPerspectiveCamera3D}=await import('@egret/engine/world3d');

test('the thunder court keeps both banks of cast horns in the existing batch',async()=>{
  const {landmarks}=await import('../src/land/relics.mjs');
  const {Batch}=await import('../src/land/batch.mjs');
  function make(low){
    const b=new Batch();
    landmarks(b,5,0,0,null,null,[],low);
    assert.ok(b.positions.every(Number.isFinite)&&b.normals.every(Number.isFinite));
    return b;
  }
  const low=make(true),fine=make(false);
  const extra=(fine.count-low.count)/3;
  assert.ok(extra>0&&extra<=10*(88-32));
  // Only the cast replaces vertices. Exclude the unchanged five-sided
  // spires, then compare every position and outward normal after reflection.
  const points=b=>Array.from({length:b.vertices},(_,i)=>b.positions.subarray(3*i,3*i+3));
  const unchanged=new Set(points(low).map(p=>p.join('/')));
  const banks=[[],[]];
  points(fine).forEach((p,i)=>{
    if(unchanged.has(p.join('/')))return;
    const [x,y,z]=p,[nx,ny,nz]=fine.normals.subarray(3*i,3*i+3);
    banks[Number(x>0)].push([Math.abs(x),y,z,nx*Math.sign(x),ny,nz].join('/'));
  });
  assert.ok(banks[0].length>0);
  assert.deepEqual(banks[0].sort(),banks[1].sort());
});

for(const low of [false,true])test('Liubo water and horizon share the coast across camera changes, low='+low,()=>{
  const scene=new Scene3D(),world=createEnvironment(scene,{low});
  const eye=framing(createPerspectiveCamera3D({near:.095,far:196,fov:44,aspect:16/9}));
  const s=createGame(722),lens={pitch:.092,angle:0,zoom:.71};
  const sky=scene.getObjectByName('Night sky'),city=scene.getObjectByName('Drowned capital');
  const water=scene.getObjectByName('East Sea'),map=water.material.map;
  const look=(title=false,photo=null)=>{
    const frame=eye.move(s,1,title,false,true,false,photo);
    world.update(s,1/60,frame);
  };
  try{
    look(true);
    assert.ok(city.parent.visible && sky.visible);
    look();
    assert.ok(!city.parent.visible && !sky.visible);
    look(false,lens);
    assert.ok(sky.visible && sky.parent.visible && !city.parent.visible);
    assert.equal(sky.material.shader.uniforms[2],1);
    for(const room of [5,20]){
      s.room=room;s.player.x=ROOMS[room].x;s.player.z=ROOMS[room].z;
      look(false,lens);
      assert.ok(sky.visible && sky.parent.visible);
      for(let j=0;j<3;j++)assert.ok(Math.abs(sky.position[j]-eye.position[j])<.001);
      if(room===5)assert.equal(sky.material.shader.uniforms[2],0,'the storm pass owns the moon');
    }
    assert.ok(map && map===water.material.map);
    assert.equal(water.material.shader.key,'liubo-sea');
    assert.equal(water.material.shader.uniforms[15],Number(low));
    assert.ok(!water.material.shader.glsl.includes('texture('));
    const {width,height,data}=map.source;
    assert.equal(width,height);
    assert.ok(width<=320 && data.byteLength===width*height*4);
    const depth=(x,z)=>data[4*(Math.floor((z+64)*height/144)*width+Math.floor((x+72)*width/144))];
    for(const {x,z} of ROOMS)assert.equal(depth(x,z),255);
    assert.ok(depth(10,56)>depth(15,56) && depth(15,56)>depth(15,78));
    assert.equal(scene.getObjectByName('Foam · shore').material,water.material);
    look(true);
    assert.ok(city.parent.visible && sky.visible);
  }finally{world.dispose()}
  assert.ok(map.isDisposed && sky.geometry.isDisposed && water.geometry.isDisposed);
});
