import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
await import('../vendor/node-register.mjs');
const {createGeometry3D,createStandardMaterial3D,Mesh3D,Scene3D,createPerspectiveCamera3D,RenderList3D}=await import('@egret/engine/world3d');
const {createRoads}=await import('../src/view3d/routes.mjs');
const {createWaters}=await import('../src/view3d/water.mjs');

// Count and hash the exact ordered attribute bytes of every source triangle.
// Local index remapping and mesh placement alone must not change this multiset.
function triangles(geometries){
  const keys=[];
  for(const g of geometries){
    const attrs=[...g.attributes.entries()].sort(([a],[b])=>a.localeCompare(b));
    const arrays=attrs.map(([name,a])=>({name,a,bytes:Buffer.from(a.data.buffer,a.data.byteOffset,a.data.byteLength),stride:a.itemSize*a.data.BYTES_PER_ELEMENT}));
    for(let i=0;i<g.drawCount;i+=3){
      let key='';
      for(let k=0;k<3;k++){
        const ix=g.index?.data[i+k]??i+k;
        for(const {name,a,bytes,stride} of arrays)
          key+=name+':'+a.itemSize+':'+a.normalized+':'+bytes.subarray(ix*stride,(ix+1)*stride).toString('hex')+';';
      }
      keys.push(key);
    }
  }
  keys.sort();
  const hash=createHash('sha256');
  for(const key of keys)hash.update(key+'\n');
  return {count:keys.length,sha256:hash.digest('hex')};
}
function submitted(scene,camera){
  const list=new RenderList3D();list.build(scene,camera);
  return [...list.opaque,...list.transparent].reduce((n,item)=>n+item.count/3*(item.mesh.isInstanced?item.mesh.count:1),0);
}
function testScene(){
  const camera=createPerspectiveCamera3D({fov:38,near:1,far:2400});
  camera.setPosition(0,12,24);camera.lookAt(0,0,0);camera.aspect=1.6;
  return {scene:new Scene3D(),camera};
}
function meshScene(parts,material){
  const {scene,camera}=testScene();scene.addChild(camera);
  for(const g of parts)scene.addChild(new Mesh3D(g,material));
  return {scene,camera};
}
test('space-batched indexed triangles retain every attribute and winding while rejecting offscreen batches natively',async()=>{
  const {partitionStaticTriangles}=await import('../src/view3d/static-triangle-batches.mjs');
  const geometry=createGeometry3D({
    positions:[1,0,1,5,0,1,1,0,5,5,0,5,450,0,1,454,0,1,450,0,5],
    normals:Array.from({length:7},()=>[0,1,0]).flat(),
    uvs:[-0,0,1,0,0,1,1,1,0,0,1,0,0,1],colors:Array.from({length:7},(_,i)=>[i/7,.5,1]).flat(),
    indices:[0,2,1,1,2,3,4,6,5]
  });
  const parts=partitionStaticTriangles(geometry,{cellSize:96});
  assert.equal(parts.length,2);
  assert.deepEqual(triangles(parts),triangles([geometry]));
  assert.equal(geometry.isDisposed,false);
  const material=createStandardMaterial3D();
  const before=meshScene([geometry],material),after=meshScene(parts,material);
  assert.equal(submitted(before.scene,before.camera),3);
  assert.equal(submitted(after.scene,after.camera),2);
  for(const part of parts)part.dispose();geometry.dispose();material.dispose();
});
test('single spatial cell keeps the original geometry rather than allocating a copy',async()=>{
  const {partitionStaticTriangles}=await import('../src/view3d/static-triangle-batches.mjs');
  const g=createGeometry3D({positions:[0,0,0,1,0,0,0,0,1],indices:[0,2,1]});
  assert.deepEqual(partitionStaticTriangles(g,{cellSize:96}),[g]);
  g.dispose();
});
function familyNodes(scene,name,visibleOnly=true){
  const result=[];
  function visit(node,visible){
    visible=visible&&node.visible;
    if(visibleOnly&&!visible)return;
    if(node.userData?.landscape===name&&node.geometry)result.push(node);
    for(const child of node.children??[])visit(child,visible);
  }
  visit(scene,true);
  return result;
}
const family=(scene,name)=>familyNodes(scene,name).map(m=>m.geometry);
function nearRegions(scene){
  const regions=new Map();
  for(const mesh of familyNodes(scene,'land-roads-near')){
    const key=JSON.stringify(mesh.userData.tile);
    if(!regions.has(key))regions.set(key,[]);
    regions.get(key).push(mesh.geometry);
  }
  return [...regions].map(([key,geometries])=>({key,...triangles(geometries)})).sort((a,b)=>a.key.localeCompare(b.key));
}
test('real map water and road static batches keep original geometry, near/far behavior and material policy',()=>{
  const old=new Scene3D(),next=new Scene3D(),aWater=createWaters(old,{quality:'low',spatialBatches:false}),bWater=createWaters(next,{quality:'low',spatialBatches:true}),aRoad=createRoads(old,{spatialBatches:false}),bRoad=createRoads(next,{spatialBatches:true});
  for(const zoom of [95,180,95]){
    aWater.update(0,zoom);bWater.update(0,zoom);aRoad.update(zoom);bRoad.update(zoom);
    for(const name of ['river-ribbon','land-roads','land-bridges']){
      const a=family(old,name),b=family(next,name);
      if(name==='land-roads'&&zoom===95||name==='land-bridges'&&zoom===180){assert.equal(a.length,0);assert.equal(b.length,0);continue;}
      assert.ok(a.length>0,name+' reference is present');
      assert.ok(b.length>a.length,name+' has spatially bounded batches');
      assert.deepEqual(triangles(b),triangles(a),name+' zoom '+zoom);
    }
    assert.equal(aWater.stats.detail,bWater.stats.detail);
    assert.equal(aWater.stats.triangles,bWater.stats.triangles);
    assert.equal(aRoad.stats.detail,bRoad.stats.detail);
    assert.equal(aRoad.stats.triangles,bRoad.stats.triangles);
    assert.equal(family(next,'land-roads-near').reduce((n,g)=>n+g.drawCount,0),family(old,'land-roads-near').reduce((n,g)=>n+g.drawCount,0));
  }
  // Low water is still the same unanimated material configuration and original
  // near/far geometry. All batches retain ordinary culling/shadow semantics.
  for(const m of next.children.filter(m=>['river-ribbon','land-roads','land-bridges'].includes(m.userData?.landscape))){
    assert.equal(m.frustumCulled,true);assert.equal(m.receiveShadow,true);assert.equal(m.pickable,m.userData.landscape==='river-ribbon');
  }
});
test('near roads partition the original parent regions at 80 units without changing triangles or area visibility',()=>{
  const old=new Scene3D(),next=new Scene3D();
  const a=createRoads(old,{spatialBatches:true,nearSpatialBatches:false}),b=createRoads(next,{spatialBatches:true,nearSpatialBatches:true});
  a.update(95);b.update(95);
  assert.ok(b.stats.nearBatches>a.stats.nearBatches,'native near batches are finer');
  assert.equal(a.stats.fullDetailTriangles,b.stats.fullDetailTriangles);
  assert.deepEqual(nearRegions(next),nearRegions(old),'every original region retains its exact triangle multiset');
  // Original application-level visibility remains based on the parent 160-unit
  // region; only native culling subdivides the geometry of an admitted region.
  const view={x:2188.125,z:920.4,d:95};
  a.update(95,false,view);b.update(95,false,view);
  assert.equal(a.stats.triangles,b.stats.triangles);
  assert.deepEqual(nearRegions(next),nearRegions(old));
  a.update(180,false,view);b.update(180,false,view);
  assert.equal(family(old,'land-roads-near').length,0);assert.equal(family(next,'land-roads-near').length,0);
  a.update(95,false,view);b.update(95,false,view);
  assert.deepEqual(nearRegions(next),nearRegions(old));
});
