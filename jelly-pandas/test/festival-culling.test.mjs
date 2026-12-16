import assert from 'node:assert/strict';
import { test } from 'node:test';

await import('../vendor/node-register.mjs');
const { Scene3D, createPerspectiveCamera3D, createWater3D, disposeSubtree3D,
  frustumIntersectsSphere }=await import('@egret/engine/world3d');
const {createFestival}=await import('../src/festival.mjs');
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
