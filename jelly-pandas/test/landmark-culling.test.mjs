import assert from 'node:assert/strict';
import { test } from 'node:test';

await import('../vendor/node-register.mjs');
const { Scene3D,createPerspectiveCamera3D,createWater3D,disposeSubtree3D,frustumIntersectsSphere }=await import('@egret/engine/world3d');
const {createFestival}=await import('../src/festival.mjs');
const {createWind}=await import('../src/wind.mjs');
const {ISLAND}=await import('../src/island.mjs');

// A triangle entirely beyond one clip plane cannot contribute fragments.
// Test against the engine's actual mirror projection as well as the camera.
function clipped(f,p,a,b,c) {
  for(let k=0;k<24;k+=4) {
    const x=f[k],y=f[k+1],z=f[k+2],w=f[k+3];
    if(x*p[a]+y*p[a+1]+z*p[a+2]+w<0 &&
       x*p[b]+y*p[b+1]+z*p[b+2]+w<0 &&
       x*p[c]+y*p[c+1]+z*p[c+2]+w<0)return true;
  }
  return false;
}

test('static landmark draws keep every potentially visible triangle and barge in both views',()=>{
  const camera=createPerspectiveCamera3D({fov:55,aspect:2.91,near:.3,far:400});
  function fixture(eye){
    const scene=new Scene3D(),sea=createWater3D({reflectionSize:512});
    sea.setPosition(0,ISLAND.sea,0);
    scene.addChild(sea);
    const festival=createFestival(scene,createWind(),sea,eye);
    return {scene,sea,festival,node:name=>scene.children.find(n=>n.name===name)};
  }
  const full=fixture(), live=fixture(camera);
  const at=(m,i)=>m.instanceMatrices.subarray(i*16,i*16+16);
  let hidden=0,retained=0,skippedBoats=0;
  for(let i=0;i<16;i++){
    const angle=i*Math.PI/4,range=i%2?11:33;
    camera.aspect=i<8?2.91:.56;
    camera.updateProjectionMatrix();
    camera.setPosition(range*Math.sin(angle),i%3?6:1,range*Math.cos(angle)).lookAt(0,1,0);
    const mirror=live.sea.reflection;
    assert.ok(mirror.update(camera,[0,1,0,-ISLAND.sea]));
    const views=[camera.frustum,mirror.camera.frustum];
    for(const f of [full,live])f.festival.update(i+1,.05,{x:0,z:0});
    for(const name of ['Moon bridge and waterside pavilions','Cloud sea and karst peaks']){
      const expected=full.node(name).geometry.index.data, mesh=live.node(name);
      const g=mesh.geometry,actual=g.index.data,p=g.getAttribute('position').data;
      assert.equal(mesh.castShadow,false);
      assert.equal(g.groups.length,1);
      const count=g.groups[0].count;
      let j=0;
      for(let k=0;k<expected.length;k+=3){
        const a=expected[k],b=expected[k+1],c=expected[k+2];
        if(j<count && actual[j]===a && actual[j+1]===b && actual[j+2]===c){
          j+=3;retained++;
        }else{
          for(const view of views)if(!clipped(view,p,3*a,3*b,3*c))assert.fail(name+' lost triangle '+k/3);
          hidden++;
        }
      }
      assert.equal(j,count,'retained triangles are in their original order');
      const version=g.index.version;
      live.festival.update(i+1.1,.05,{x:0,z:0});
      assert.equal(g.index.version,version,'no index upload for stationary camera');
    }
    full.festival.update(i+1.1,.05);
    const source=full.node('Lantern barges'),boats=live.node('Lantern barges');
    let slot=0;
    for(let j=0;j<source.count;j++){
      const m=at(source,j);
      if(slot<boats.count&&at(boats,slot)[12]===m[12])assert.deepEqual(at(boats,slot++),m);
      else{
        for(const view of views)assert.equal(frustumIntersectsSphere(view,[m[12],m[13],m[14],5.1]),false);
        skippedBoats++;
      }
    }
    assert.equal(slot,boats.count);
  }
  assert.ok(hidden>0 && retained>0 && skippedBoats>0);
  for(const {scene} of [full,live])disposeSubtree3D(scene);
});
