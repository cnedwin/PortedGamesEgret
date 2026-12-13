import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import '../vendor/node-register.mjs';
const {Geometry3D, Mesh3D, InstancedMesh3D, createBoxGeometry3D, mat4Identity}=await import('@egret/engine/world3d');
const {farEnough,readIndexPack,installStationDetail}=await import('../src/station-detail.mjs');
const {stationLayoutHash}=await import('../src/asset-models.mjs');

const identity=()=>mat4Identity(new Float32Array(16));
test('the closest visible instance, screen scale and camera zoom determine distant detail',()=>{
  const matrix=identity();matrix[14]=-22;
  const both=new Float32Array(32);both.set(matrix);both.set(identity(),16);
  const sphere=[0,0,0,1], view=identity();
  assert.equal(farEnough(both,1,sphere,view,15),true);
  assert.equal(farEnough(both,2,sphere,view,15),false);
  assert.equal(farEnough(both,1,sphere,view,25),false);
  both[0]=2;assert.equal(farEnough(both,1,sphere,view,15),false);
  both[0]=1;view[14]=7;assert.equal(farEnough(both,1,sphere,view,15),false);
});
test('the shipping pack contains only smaller triangle streams and rejects damaged metadata',async()=>{
  const bytes=await readFile(new URL('../assets/station.lod',import.meta.url));
  const rows=readIndexPack(bytes);
  assert.ok(rows.length>=12);
  for(const row of rows){
    assert.ok(row.count<row.original);
    assert.ok(row.error>0&&row.error<1);
    assert.equal(row.count%3,0);
    const indices=row.decode();
    assert.equal(indices.length,row.count);
    assert.ok(indices.every(i=>i<row.vertices));
  }
  assert.throws(()=>readIndexPack(bytes.subarray(0,bytes.length-1)));
  assert.throws(()=>readIndexPack(new Uint8Array(16)));
});
test('shared attributes, independent cameras, conservative fallback and scope disposal',()=>{
  const geometry=createBoxGeometry3D(1,1,1),mesh=new InstancedMesh3D(geometry,new Mesh3D().material,1);
  geometry.clearGroups();
  mesh.name='crate';const base=identity();base[14]=-100;mesh.setMatrixAt(0,base);
  const camera={projectionKind:'perspective',viewMatrix:identity(),projectionMatrix:identity()};
  const row={names:['crate'],vertices:geometry.vertexCount,original:geometry.drawCount,hash:stationLayoutHash(geometry),error:.02,decode:()=>new Uint16Array([0,1,2])};
  const camera2={...camera,viewMatrix:identity()};camera2.viewMatrix[14]=99;
  let calls=0;
  const previous=mesh.beforeRender=()=>{calls++};
  const missed=installStationDetail([mesh],[{...row,hash:row.hash^1}],{height:600});
  assert.equal(missed.matched,0);missed.dispose();
  const detail=installStationDetail([mesh],[row],{height:600});
  assert.equal(detail.matched,1);mesh.beforeRender(camera);
  const reduced=mesh.geometry;
  assert.ok(reduced instanceof Geometry3D);
  assert.equal(reduced.drawCount,3);
  assert.equal(reduced.getAttribute('position'),geometry.getAttribute('position'));
  mesh.beforeRender(camera2);assert.equal(mesh.geometry,geometry);
  mesh.beforeRender(camera);assert.equal(mesh.geometry,reduced);assert.equal(calls,3);
  detail.dispose();assert.equal(mesh.beforeRender,previous);assert.equal(mesh.geometry,geometry);
  assert.ok(reduced.isDisposed&&!geometry.isDisposed);
});
