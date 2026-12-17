import assert from 'node:assert/strict';
import { test } from 'node:test';

await import('../vendor/node-register.mjs');
const { Scene3D, InstancedMesh3D, createPerspectiveCamera3D, createWater3D, disposeSubtree3D,
  frustumIntersectsSphere }=await import('@egret/engine/world3d');
const {createFestival,createParade}=await import('../src/festival.mjs');
const {createWind}=await import('../src/wind.mjs');
const {ISLAND}=await import('../src/island.mjs');

test('garden culling retains visible plants, mirror festoons and exact paired colours through camera turns',()=>{
  const camera=createPerspectiveCamera3D({fov:55,aspect:2.16,near:.3,far:400});
  const field=eye=>{
    const scene=new Scene3D(), sea=createWater3D({reflectionSize:0});
    sea.setPosition(0,ISLAND.sea,0);
    scene.addChild(sea);
    const festival=createFestival(scene,createWind(),sea,eye);
    return {scene,festival,node:name=>scene.children.find(n=>n.name===name)};
  };
  const all=field({position:camera.position}), trimmed=field(camera);
  const player={x:0,z:0};
  const groups=['Bamboo grass','Meadow blossoms','Falling peach petals','Silk lantern strings'];
  const at=(mesh,i)=>mesh.instanceMatrices.subarray(i*16,i*16+16);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    camera.setPosition(8*Math.sin(a),4,8*Math.cos(a)).lookAt(0,1,0);
    camera.updateViewMatrices();
    for(const {festival} of [all,trimmed])festival.update(1,.1,player);
    for(const name of groups){
      const source=all.node(name),mesh=trimmed.node(name);
      assert.ok(mesh.count<source.count,name);
      const seen=new Map();
      for(let j=0;j<mesh.count;j++)seen.set(at(mesh,j)[12],j);
      for(let j=0;j<source.count;j++){
        const m=at(source,j),slot=seen.get(m[12]);
        if(slot!==undefined){
          assert.deepEqual(at(mesh,slot),m);
          if(mesh.instanceColors)assert.deepEqual(mesh.instanceColors.slice(slot*3,slot*3+3),source.instanceColors.slice(j*3,j*3+3));
          continue;
        }
        if(name==='Silk lantern strings'){
          for(let end=-13;end<=13;end+=2){
            const x=m[12]+end*m[0], z=m[14]+end*m[2];
            for(const y of [-8,-4,0,4,8])assert.equal(
              frustumIntersectsSphere(camera.frustum,[x,ISLAND.sea+y,z,.4]),false,'rope or mirrored rope is visible');
          }
        } else assert.equal(frustumIntersectsSphere(camera.frustum,[m[12],m[13],m[14],.11]),false,name);
      }
    }
  }
  const grass=trimmed.node('Bamboo grass'), version=grass.instanceVersion;
  trimmed.festival.update(1.1,.1,player);
  assert.equal(grass.instanceVersion,version,'no repeated upload for stationary plots');
  for(const {scene} of [all,trimmed])disposeSubtree3D(scene);
});


test('relay star clipping preserves colour, geometry, authored capacity and event order',()=>{
  const eye=createPerspectiveCamera3D({fov:55,aspect:2.91,near:.3,far:400});
  const scene=new Scene3D();
  function fixture(camera){
    let stars;
    const parade=createParade(scene,(geometry,material,capacity)=>{
      stars=new InstancedMesh3D(geometry,material,capacity);
      stars.setColorAt(0,1,1,1);
      scene.addChild(stars);
      return stars;
    },camera);
    // A deliberately overfull route checks that hidden instances still consume
    // their slots before later, differently coloured fireworks are admitted.
    for(let i=0;i<3;i++)parade.burst({x:2*i-2,y:1,z:2,type:'festival'});
    return {draw(run,player){parade.update(run,player,2,.47);return stars;}};
  }
  const run={trail:Array.from({length:16},(_,i)=>({x:i%2?-13:13,z:i*3-24}))};
  const player={x:0,y:1,z:1};
  const all=fixture().draw(run,player);
  assert.equal(all.count,all.capacity);
  let removed=0,visible=0;
  for(let i=0;i<8;i++){
    const angle=i*Math.PI/4;
    eye.setPosition(8*Math.sin(angle),4,8*Math.cos(angle)).lookAt(0,1,0);
    eye.updateViewMatrices();
    const trimmed=fixture(eye).draw(run,player);
    let n=0;
    for(let j=0;j<all.count;j++){
      const m=all.instanceMatrices.subarray(j*16,j*16+16);
      if(n<trimmed.count&&m[12]===trimmed.instanceMatrices[n*16+12]&&m[14]===trimmed.instanceMatrices[n*16+14]){
        assert.deepEqual(trimmed.instanceMatrices.subarray(n*16,n*16+16),m);
        assert.deepEqual(trimmed.instanceColors.subarray(n*3,n*3+3),all.instanceColors.subarray(j*3,j*3+3));
        n++;visible++;
      }else{
        const r=Math.hypot(m[0],m[1],m[2]);
        assert.equal(frustumIntersectsSphere(eye.frustum,[m[12],m[13],m[14],r]),false);
        removed++;
      }
    }
    assert.equal(n,trimmed.count);
  }
  assert.ok(visible>0 && removed>0);
  disposeSubtree3D(scene);
});

test('islet streams preserve all visible crowns, reflections, cast shadows and regrowing trunks',()=>{
  const camera=createPerspectiveCamera3D({fov:59,aspect:2.91,near:.3,far:400});
  function make(eye){
    const scene=new Scene3D(),sea=createWater3D({reflectionSize:0});
    sea.setPosition(0,ISLAND.sea,0);scene.addChild(sea);
    const festival=createFestival(scene,createWind(),sea,eye);
    return {scene,festival,trees:scene.children.find(n=>n.name==='Peach and bamboo islets')};
  }
  const all=make({position:camera.position}),trimmed=make(camera);
  const player={x:0,z:0},point=[0,0,0,.3];
  let skipped=0;
  for(let i=0;i<20;i++){
    const a=i*.47;
    camera.setPosition(12*Math.sin(a),6,12*Math.cos(a)).lookAt(0,1,0);
    camera.updateViewMatrices();
    for(const {festival} of [all,trimmed])festival.update(i+1,.03,player);
    const source=all.trees,mesh=trimmed.trees;
    const v=source.geometry.getAttribute('position').data;
    let kept=0;
    for(let j=0;j<source.count;j++){
      const m=source.instanceMatrices.subarray(j*16,j*16+16);
      if(kept<mesh.count && mesh.instanceMatrices[kept*16+12]===m[12]){
        assert.deepEqual(mesh.instanceMatrices.subarray(kept*16,kept*16+16),m);
        kept++;
      }else{
        skipped++;
        for(let k=0;k<v.length;k+=3){
          const x=v[k]*m[0]+v[k+2]*m[8]+m[12],z=v[k]*m[2]+v[k+2]*m[10]+m[14],y=v[k+1]*m[5]+m[13];
          point[0]=x;point[1]=2*ISLAND.sea-y;point[2]=z;
          assert.equal(frustumIntersectsSphere(camera.frustum,point),false,'reflected grove');
          for(const t of [0,.5,1]){
            const drop=t*Math.max(0,y+4.6);
            point[0]=x+drop*25/26;point[1]=y-drop;point[2]=z-drop*12/26;
            assert.equal(frustumIntersectsSphere(camera.frustum,point),false,'canopy or projected shadow');
          }
        }
      }
    }
    assert.equal(kept,mesh.count);
  }
  assert.ok(skipped>0);
  for(const {scene} of [all,trimmed])disposeSubtree3D(scene);
});
