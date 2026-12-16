import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { SECTS } from '../src/data/sects.mjs';
import { BUILDINGS } from '../src/data/goods.mjs';
import { HALL_AT, LANDMARK_AT } from '../src/core/seat-layout.mjs';
import { REGIONS, regionOf, ridgeHeight } from '../src/view/seat-region.mjs';
import { createCourtTour } from '../src/view/court-tour.mjs';

register('../tools/egret-resolve.mjs', import.meta.url);
const { processionalCourt }=await import('../src/view/seat-court.mjs');
const { Object3D }=await import('@egret/engine/world3d');
const { courtLamps }=await import('../src/view/seat-light.mjs');

test('every school has a regional skyline, paving and a distinct ceremonial object in one batch',()=>{
  const signatures=new Set(),tints=new Set();
  assert.deepEqual(Object.keys(REGIONS).sort(),SECTS.map(s=>s.id).sort());
  for(const {id} of SECTS){
    const region=regionOf(id),lit=[];
    tints.add(region.mist);
    const {mesh,smoke}=processionalCourt(HALL_AT.z,HALL_AT.z+11.5,region,lit);
    const geometry=mesh.geometry;
    assert.ok(['shaolin','yaowang','mingjiao','gaibang'].includes(id) ? smoke>0 : !smoke,id);
    assert.equal(mesh.children.length,0);
    for(const name of ['position','normal','uv']){
      assert.ok(geometry.getAttribute(name).data.every(Number.isFinite),id);
    }
    const positions=geometry.getAttribute('position').data;
    assert.ok(geometry.index.data.every(i=>i<positions.length/3));
    signatures.add(createHash('sha256').update(positions).digest('hex'));
    assert.equal(ridgeHeight(-38,9,region),9);
  }
  assert.equal(tints.size,12);
  assert.equal(signatures.size,12);
  assert.ok(ridgeHeight(-67,20,regionOf('caobang'))<.14);
});

function camera(){
  return {target:[2,1,-6],distance:43,yaw:0,pitch:.39,minPitch:.2,minDistance:14,gestureVersion:0,
    set(props){Object.assign(this,props);}};
}

test('both the pagoda tips and the horizontal taiji have dedicated views with a portrait fit',()=>{
  for(const {id} of SECTS){
    const o=camera(),viewport={clientWidth:932,clientHeight:320};
    const tour=createCourtTour(o,viewport,()=>id);
    tour.set(true,3,1,true);
    assert.deepEqual([o.target[0],o.target[2]],[LANDMARK_AT.x,LANDMARK_AT.z]);
    assert.ok(id==='wudang'?o.pitch>.9:o.pitch<.55);
    assert.ok(o.distance>15&&o.distance<21);
    viewport.clientWidth=360;
    viewport.clientHeight=800;
    tour.set(true,3,2,true);
    assert.ok(o.distance>36);
    o.gestureVersion++;
    o.distance=17;
    viewport.clientWidth=1200;
    tour.set(true,3,3,true);
    assert.equal(o.distance,17);
    tour.leave();
    assert.deepEqual(o.target,[2,1,-6]);
    assert.equal(o.distance,43);
    assert.equal(o.minDistance,14);
  }
});

test('upgrading the hall pulls the lens back and a garden cut clears the roofs',()=>{
  let level=1;
  const o=camera(),tour=createCourtTour(o,null,()=> 'emei',()=>level);
  tour.set(true,1,1,true);
  const d=o.distance;
  level=BUILDINGS.hall.max;
  tour.set(true,1,1,true);
  assert.ok(o.distance>d+6);
  tour.set(true,3,2,false);
  tour.tick(.52);
  assert.ok(o.target[1]>8);
  o.gestureVersion++;
  o.target[0]=-4;
  tour.tick(1);
  assert.equal(o.target[0],-4);
  tour.set(true,1,2,true);
  assert.equal(o.target[0],0);
});

test('the garden reuses the court fill light and returns it to the steps',()=>{
  const scene=new Object3D();
  const update=courtLamps(scene,[{x:0,z:HALL_AT.z,lamps:[[-3,3,-20,0,1],[3,3,-20,0,1]]}],[],true);
  const count=scene.children.length;
  update(21,0,1,[LANDMARK_AT.x,2,LANDMARK_AT.z]);
  const fill=scene.children.find(c=>!c.geometry && c.position[0]===LANDMARK_AT.x);
  assert.ok(fill?.visible&&fill.intensity>0);
  update(21,0,2,[0,1,0]);
  assert.equal(fill.position[0],0);
  assert.equal(scene.children.length,count);
});
