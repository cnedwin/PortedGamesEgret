import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
await import('../vendor/node-register.mjs');
const {Scene3D, RenderList3D, createPerspectiveCamera3D}=await import('@egret/engine/world3d');
const {createFlora}=await import('../src/view3d/flora.mjs');
const {NODES}=await import('../src/data/map.mjs');
const {landAt}=await import('../src/sim/land.mjs');

const centre={x:NODES.luoyang.x,z:NODES.luoyang.y,d:95};
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const bytes=arr=>Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength);

function cameraAt(scene,{x,z,d}){
  const gy=Math.max(0,landAt(x,z,{}).height);
  const pitch=(64-22*(1-(d-20)/(300-20))**1.6)*Math.PI/180;
  const camera=createPerspectiveCamera3D({fov:38,near:1,far:2400});
  camera.aspect=435/272;
  camera.setPosition(x,gy+Math.sin(pitch)*d,z+Math.cos(pitch)*d);
  camera.lookAt(x,gy,z);
  scene.addChild(camera);return camera;
}
function setup(quality,spatialBatches,tiles,view,forceDetail=false){
  const scene=new Scene3D(),flora=createFlora(scene,{quality,spatialBatches});
  for(const tile of tiles)flora.onTile(tile,true);
  const camera=cameraAt(scene,view);
  flora.update(view,forceDetail);flora.cull?.(camera);
  return {scene,flora,camera};
}
function walk(node,predicate,out=[]){
  if(predicate(node))out.push(node);
  for(const child of node.children)walk(child,predicate,out);
  return out;
}
function allFlora(scene){return walk(scene,m=>m.userData?.landscape==='flora');}
function geometryHash(geometry){
  const source=[...geometry.attributes].map(([key,attr])=>[key,attr.itemSize,attr.normalized,hash(bytes(attr.data))]);
  return JSON.stringify([geometry.topology,geometry.drawCount,source,hash(bytes(geometry.index.data))]);
}
function records(meshes,whole=false){
  const out=[];
  for(const mesh of meshes){
    const {tile,kind}=mesh.userData;
    const geometry=geometryHash(mesh.geometry);
    for(let i=0;i<(whole?mesh.capacity:mesh.count);i++){
      out.push(JSON.stringify([tile,kind,geometry,mesh.castShadow,mesh.receiveShadow,mesh.pickable,
        bytes(mesh.instanceMatrices.subarray(i*16,(i+1)*16)).toString('hex'),
        bytes(mesh.instanceColors.subarray(i*3,(i+1)*3)).toString('hex')]));
    }
  }
  return out.sort();
}
function renderList(scene,camera){const list=new RenderList3D();list.build(scene,camera);return list;}
function renderedFlora(list){
  const items=list.opaque.filter(item=>item.mesh.userData?.landscape==='flora');
  return {draws:items.length,triangles:items.reduce((n,o)=>n+o.count/3*o.mesh.count,0)};
}
function tilesWithin({x,z,d}){
  const reach=Math.min(290,d*1.5+100),tiles=[];
  for(let tz=Math.floor((z-reach)/64);tz<=Math.floor((z+reach)/64);tz++)
    for(let tx=Math.floor((x-reach)/64);tx<=Math.floor((x+reach)/64);tx++){
      const dist=Math.hypot(Math.max(tx*64-x,0,x-(tx+1)*64),Math.max(tz*64-z,0,z-(tz+1)*64));
      if(dist<=reach)tiles.push({x:tx,z:tz});
    }
  return tiles;
}

test('spatial flora at the measured low-quality fixed scene submits fewer offscreen triangles while keeping near/far instance membership',()=>{
  const tiles=tilesWithin(centre),a=setup('low',false,tiles,centre),b=setup('low',true,tiles,centre);
  assert.equal(tiles.length,60);
  assert.deepEqual(a.flora.stats,b.flora.stats);
  assert.deepEqual(records(allFlora(a.scene)),records(allFlora(b.scene)));
  const before=renderedFlora(renderList(a.scene,a.camera)),after=renderedFlora(renderList(b.scene,b.camera));
  assert.equal(before.triangles,14584,'the control is the measured fixed Luoyang camera');
  assert.ok(after.triangles<before.triangles*.6,`expected tighter submission, got ${before.triangles} -> ${after.triangles}`);
  assert.ok(after.draws<=before.draws*2,'bounded draw tradeoff');
});

test('spatial flora preserves byte-identical full matrices, colors, geometry, deterministic prefix and LOD transitions',()=>{
  const tiles=[{x:34,z:14},{x:34,z:13},{x:35,z:13}];
  for(const quality of ['low','medium','high']){
    const a=setup(quality,false,tiles,centre),b=setup(quality,true,tiles,centre);
    function equal(){
      assert.deepEqual(a.flora.stats,b.flora.stats);
      assert.deepEqual(records(allFlora(a.scene),true),records(allFlora(b.scene),true));
      assert.deepEqual(records(allFlora(a.scene)),records(allFlora(b.scene)));
    }
    equal();
    for(const [view,forceDetail] of [[{...centre,d:24},false],[{...centre,d:96},false],[{...centre,d:300},false],[centre,true],[centre,false]]){
      a.flora.update(view,forceDetail);b.flora.update(view,forceDetail);equal();
    }
    for(const tile of tiles){a.flora.onTile(tile,false);b.flora.onTile(tile,false);}
    assert.equal(allFlora(a.scene).length,0);assert.equal(allFlora(b.scene).length,0);
  }
});

test('spatial flora preserves original distance admission and every valid shadow-casting instance, including outside the camera frustum',()=>{
  const tiles=[{x:34,z:14},{x:34,z:13},{x:35,z:13}];
  const a=setup('medium',false,tiles,centre,true),b=setup('medium',true,tiles,centre,true);
  for(const eye of [{x:centre.x,y:75,z:centre.z+60},{x:centre.x+350,y:75,z:centre.z},{x:centre.x+450,y:75,z:centre.z}]){
    for(const probe of [a,b]){
      probe.camera.setPosition(eye.x,eye.y,eye.z);
      // Deliberately look away: an off-camera original caster still belongs
      // to the renderer's shadow list if it passed the native distance rule.
      probe.camera.lookAt(eye.x+300,0,eye.z+300);
      probe.flora.cull?.(probe.camera);
    }
    const listA=renderList(a.scene,a.camera),listB=renderList(b.scene,b.camera);
    assert.deepEqual(records(listA.shadowCasters.filter(m=>m.userData?.landscape==='flora')),
      records(listB.shadowCasters.filter(m=>m.userData?.landscape==='flora')));
  }
});

test('the low tier uses the measured sixteen-unit culling cells without changing any active instance',()=>{
  const tiles=tilesWithin(centre),a=setup('low',false,tiles,centre),b=setup('low',true,tiles,centre);
  const before=renderedFlora(renderList(a.scene,a.camera)),after=renderedFlora(renderList(b.scene,b.camera));
  assert.deepEqual(before,{draws:20,triangles:14584});
  assert.deepEqual(after,{draws:38,triangles:3392});
  assert.deepEqual(records(allFlora(a.scene)),records(allFlora(b.scene)));
});
test('stationary spatial flora retains exact LOD and parent culling; camera and tile changes invalidate it',()=>{
  const tiles=[{x:34,z:14},{x:34,z:13},{x:35,z:13}];
  const a=setup('medium',false,tiles,centre),b=setup('medium',true,tiles,centre);
  const source=walk(b.scene,m=>m.userData?.landscape==='flora-source');
  assert.ok(source.length>0);
  const calls={writes:0,culls:0};
  for(const mesh of source){
    const update=mesh.updateWorldMatrix.bind(mesh);
    mesh.updateWorldMatrix=()=>{calls.culls++;return update();};
    let geometry=mesh.geometry;
    Object.defineProperty(mesh,'geometry',{configurable:true,get(){return geometry;},set(value){calls.writes++;geometry=value;}});
  }
  const before={...b.flora.stats};
  for(let i=0;i<24;i++){
    b.flora.update({...centre},false);b.flora.cull(b.camera);
  }
  assert.deepEqual(b.flora.stats,before);
  assert.deepEqual(calls,{writes:0,culls:0});
  b.camera.aspect=272/435;b.flora.cull(b.camera);
  assert.ok(calls.culls>0,'projection changes are not retained');
  for(const p of [a,b]){
    p.flora.update({...centre,d:24},true);p.flora.cull(p.camera);
  }
  assert.ok(calls.writes>0,'LOD changes invalidate the retained source');
  assert.deepEqual(a.flora.stats,b.flora.stats);
  assert.deepEqual(records(allFlora(a.scene)),records(allFlora(b.scene)));
  const added={x:33,z:14};
  for(const p of [a,b]){p.flora.onTile(added,true);p.flora.update({...centre,d:24},true);p.flora.cull(p.camera);p.flora.onTile(tiles[0],false);p.flora.update({...centre,d:24},true);p.flora.cull(p.camera);}
  assert.deepEqual(a.flora.stats,b.flora.stats);
  assert.deepEqual(records(allFlora(a.scene)),records(allFlora(b.scene)));
});
