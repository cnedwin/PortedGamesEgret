import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';
import { SEAT_PLOTS, GATE_AT, HALL_AT, LANDMARK_AT, PLOT } from '../src/core/seat-layout.mjs';
import { REGIONS } from '../src/view/seat-region.mjs';

register('../tools/egret-resolve.mjs',import.meta.url);
const { courtRelief, courtBoundary, outerClearance }=await import('../src/view/court-relief.mjs');
const { build }=await import('../src/view/shapes.mjs');

test('school edges leave saved plots and the approach on level ground',()=>{
  const shapes=new Set();
  for(const id of Object.keys(REGIONS)){
    const h=courtRelief(id),edge=outerClearance(id);
    for(const {x,z} of [GATE_AT,HALL_AT,LANDMARK_AT,...SEAT_PLOTS])assert.equal(h(x,z,0),0,id);
    for(const {x,z} of SEAT_PLOTS)for(const a of [-PLOT/2,PLOT/2])for(const b of [-PLOT/2,PLOT/2]){
      assert.equal(h(x+a,z+b,0),0,id);
      assert.ok(edge(x+a,z+b)<-1,id);
    }
    for(let z=36;z<=65;z++)for(const x of [-3.4,0,3.4])assert.equal(h(x,z,0),0,id);
    const outline=[];
    for(let i=0;i<50;i++){
      const x=49*Math.sin(i*.13),z=49*Math.cos(i*.13);
      outline.push(edge(x,z).toFixed(2));
      assert.ok(Number.isFinite(h(x,z,1)));
      assert.equal(h(x,z,1),h(-x,z,1));
    }
    shapes.add(outline.join());
  }
  assert.equal(shapes.size,12);
});

test('all static edges are finite and bounded within a single grounds mesh',()=>{
  for(const region of Object.values(REGIONS))for(const low of [true,false]){
    const parts=[];
    courtBoundary(parts,region,low);
    assert.ok(parts.every(p=>p[2].every(t=>t>0)),region.id);
    const mesh=build(parts);
    assert.ok(mesh.getAttribute('position').data.every(Number.isFinite));
    assert.ok(mesh.getAttribute('normal').data.every(Number.isFinite));
    assert.ok(mesh.index.data.length/3<6600,region.id+' '+mesh.index.data.length/3);
  }
});
