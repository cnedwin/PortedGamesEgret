import { register } from 'node:module';
import test from 'node:test';
import assert from 'node:assert/strict';
import { HALL_AT, PLOT, SEAT_PLOTS } from '../src/core/seat-layout.mjs';
import { SECTS } from '../src/data/sects.mjs';
import { BUILDINGS } from '../src/data/goods.mjs';

register('../tools/egret-resolve.mjs', import.meta.url);
const { createBuilding }=await import('../src/view/buildings.mjs');
const { batchSeatBuilding }=await import('../src/view/seat-batches.mjs');
const { cloisters }=await import('../src/view/seat-cloisters.mjs');
const { regionOf }=await import('../src/view/seat-region.mjs');
const { stoneCourses, pave }=await import('../src/view/seat-garden.mjs');
const { build, BOX }=await import('../src/view/shapes.mjs');

test('each hall upgrade adds real detail, keeping existing point lights and batches',()=>{
  for(const {id} of SECTS){
    const stages=new Set();
    for(let level=1;level<=BUILDINGS.hall.max;level++){
      const hall=batchSeatBuilding(createBuilding('hall',level,id,'high'));
      let draws=0,triangles=0;
      hall.traverse(({geometry})=>{
        if(!geometry)return;
        draws++;
        triangles+=geometry.index.data.length/3;
      });
      stages.add(triangles);
      assert.equal(hall.lanterns.length,2,id);
      assert.ok(draws<=3 && triangles<25000,id);
    }
    assert.equal(stages.size,BUILDINGS.hall.max,id);
  }
});

test('the two galleries stay on the north terrace, clear of building plots and the central walkway',()=>{
  for(const {id} of SECTS){
    const parts=[],lit=[];
    cloisters(parts,lit,regionOf(id),HALL_AT.z);
    const geometry=build([...parts,...lit]);
    assert.ok(geometry.index.data.length/3<1600,id);
    const p=geometry.getAttribute('position').data;
    for(let i=0;i<p.length;i+=3){
      const x=Math.abs(p[i]),z=p[i+2];
      assert.ok(x>6.54&&x<11.2&&z>HALL_AT.z-8.7&&z<HALL_AT.z+1.5,id);
      assert.ok(SEAT_PLOTS.every(at=>Math.abs(z-at.z)>PLOT/2),id);
    }
  }
});

test('bevelled paving keeps the summit heights clear of inlays and the mobile contact shadows',()=>{
  const parts=[];
  stoneCourses(parts,regionOf('wudang'));
  const faces=new Set();
  for(const [shape,[,y],scale] of parts){
    if(shape===BOX)continue;
    faces.add(shape);
    const normal=shape.getAttribute('normal').data,p=shape.getAttribute('position').data;
    assert.ok(normal.every(Number.isFinite));
    assert.ok(p.length/3<24);
    for(let i=1;i<p.length;i+=3)assert.ok(y+scale[1]*p[i]<.092);
    const idx=shape.index.data;
    for(let i=0;i<idx.length;i+=3){
      const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
      assert.ok((p[b+2]-p[a+2])*(p[c]-p[a])-(p[b]-p[a])*(p[c+2]-p[a+2])>0);
    }
  }
  assert.equal(faces.size,6);
});

test('all twelve path finishes fit the shared court batch without covering the seal or lot markers',()=>{
  for(const {id} of SECTS){
    const base=[],finished=[];
    stoneCourses(base,regionOf(id));
    pave(finished,regionOf(id));
    const detail=finished.slice(base.length);
    assert.ok(detail.length>0,id);
    const mesh=build(detail);
    assert.ok(mesh.index.data.length/3<5700,id);
    const points=mesh.getAttribute('position').data;
    for(let i=0;i<points.length;i+=3){
      const x=points[i],y=points[i+1],z=points[i+2];
      assert.ok(Math.hypot(x,z+7.7)>2.12,id);
      assert.ok(y>0 && y<.23,id);
      // Only the grass in the verge rises above the marker plane.
      if(y>=.12)assert.ok(Math.abs(x)>2.7 && Math.abs(x)<3.5,id);
    }
    const all=build(finished);
    assert.ok(all.vertexCount<22000,id);
    assert.ok(all.getAttribute('normal').data.every(Number.isFinite));
    assert.ok(all.index.data.every(index=>index<all.vertexCount));
  }
});
