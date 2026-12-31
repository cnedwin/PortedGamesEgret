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
    const pos=water.geometry.getAttribute('position').data;
    const uv=water.geometry.getAttribute('uv').data;
    assert.ok(pos.length>12 && pos.length/3<=(low?625:2304));
    assert.ok(water.material.shader.uniforms[5]>0);
    for(let j=0,k=0;j<pos.length;j+=3,k+=2){
      assert.ok(Math.abs(pos[j+1]+.68)<1e-5);
      assert.ok(Math.abs(uv[k]*144-72-pos[j])<.0001);
      assert.ok(Math.abs(uv[k+1]*144-64-pos[j+2])<.0001);
    }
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

test('reduced motion holds the surface still without dropping the shore material',()=>{
  const scene=new Scene3D(),world=createEnvironment(scene,{reduced:true});
  try{
    const game=createGame(722),eye=framing(createPerspectiveCamera3D());
    world.update(game,1/60,eye.move(game,1,true,false,true,false,null));
    const sea=scene.getObjectByName('East Sea');
    assert.equal(sea.material.shader.uniforms[5],0);
    assert.equal(sea.material,scene.getObjectByName('Foam · shore').material);
  }finally{world.dispose()}
});

for(const low of [false,true])test('the shoreline joins across sectors and follows the same chart as open water, low='+low,()=>{
  const scene=new Scene3D(),world=createEnvironment(scene,{low});
  try{
    const s=createGame(722);
    let joins=0,bridges=0;
    for(const [i,room] of ROOMS.entries()){
      s.room=i;
      Object.assign(s.player,{x:room.x,z:room.z});
      world.update(s,1/60,s.player);
      const g=scene.getObjectByName('Foam · '+room.id).geometry;
      const pos=g.getAttribute('position').data,uv=g.getAttribute('uv').data;
      const ends=new Map();
      for(let j=0;j<pos.length;j+=12){
        for(let k=j;k<j+12;k+=3){
          assert.ok(Math.abs(uv[k/3*2]*144-72-pos[k])<.0001);
          assert.ok(Math.abs(uv[k/3*2+1]*144-64-pos[k+2])<.0001);
          assert.ok(Math.abs(pos[k+1]+(k<j+6?.64:.65))<1e-5);
        }
        // Consecutive strips, including the closing one, must have the same
        // outer endpoint wherever they meet at the inner waterline.
        for(const k of [j,j+3]){
          if(Math.abs(Math.hypot(pos[k]-room.x,pos[k+2]-room.z)-room.r-.13)>.0001){
            bridges++;
            continue;
          }
          const key=pos[k]+','+pos[k+2],outer=k===j?j+9:j+6;
          const tip=[pos[outer],pos[outer+2]];
          if(ends.has(key)){
            assert.deepEqual(tip,ends.get(key),room.id);
            joins++;
          }
          ends.set(key,tip);
        }
      }
    }
    assert.ok(joins>500&&bridges>0);
  }finally{world.dispose()}
});
