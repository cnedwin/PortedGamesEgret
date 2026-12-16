import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';
import { createCourtTour } from '../src/view/court-tour.mjs';

register('../tools/egret-resolve.mjs', import.meta.url);
const { Object3D } = await import('@egret/engine/world3d');
const { createBuilding } = await import('../src/view/buildings.mjs');
const { lightFootprint, courtSun, courtLamps } = await import('../src/view/seat-light.mjs');
const view=()=>({target:[3,2,-8],distance:37,yaw:-.3,pitch:.46,minPitch:.2,minDistance:14,gestureVersion:0,
  set(v){Object.assign(this,v);}});

test('scenic hours and shots restore the command view even after a manual interruption',()=>{
  const o=view(),tour=createCourtTour(o);
  tour.set(true,1,1,false);
  tour.tick(.36);
  assert.ok(o.distance<37 && o.distance>27);
  assert.equal(tour.hour,17.95);
  o.gestureVersion++;
  o.distance=18;
  tour.tick(1);
  assert.equal(o.distance,18);
  tour.set(true,2,2,true,{x:-2,z:-14});
  assert.equal(tour.hour,20.65);
  assert.equal(o.target[0],-2);
  tour.set(false);
  assert.equal(tour.hour,null);
  for (const key of ['target','distance','yaw','pitch','minDistance','minPitch'])assert.deepEqual(o[key],view()[key]);
});

test('portrait keeps a moving subject in frame and clears passers-by only in the sight line',()=>{
  const o=view(),tour=createCourtTour(o),actor={x:-2,z:-14};
  tour.set(true,2,3,true,actor);
  actor.x=-2.2;
  tour.tick(.04);
  assert.equal(o.target[0],-2.2);
  const passer={x:-2.9,z:-12};
  assert.ok(tour.obstructs(passer));
  for(const p of [actor,{x:-2,z:-16},{x:3,z:-13},{x:-5,z:-5}])assert.ok(!tour.obstructs(p));
  o.gestureVersion++;
  o.target[0]=6;
  tour.tick(.05);
  assert.equal(o.target[0],6);
  assert.ok(!tour.obstructs(passer));
});

function hall(){
  const node=createBuilding('hall',1,'shaolin','low');
  node.setPosition(0,.6,-24);
  node.setScale(1.35);
  return lightFootprint(node,{x:0,z:-24},0,1.35);
}
test('mobile eaves follow the sun in shared buffers, without extra shadow casters or pick targets',()=>{
  const root=new Object3D(),building=hall();
  assert.ok(building.w>3 && building.d>2 && building.h>3);
  const update=courtSun(root,[building],[[12,7,1]],9);
  assert.equal(root.children.length,2);
  const [roof,forms]=root.children;
  const actor={x:0,z:2,figure:{action:'idle',node:{visible:true}}};
  const pos=roof.geometry.getAttribute('position');
  update({hour:7,travels:[-.68,-.34,-.42]},[actor]);
  assert.ok(pos.data[0]<0 && pos.data.every(Number.isFinite));
  assert.equal(forms.count,2);
  actor.figure.node.visible=false;
  update({hour:18,travels:[.68,-.34,-.42]},[actor]);
  assert.equal(forms.count,1);
  assert.equal(pos,roof.geometry.getAttribute('position'));
  assert.ok(pos.data[0]>0 && pos.data.every(Number.isFinite));
  assert.ok(root.children.every(n=>!n.castShadow&&!n.pickable));
});

test('hall and incense lamps sleep by day and keep a fixed light budget at night',()=>{
  for(const low of [true,false]){
    const root=new Object3D(),building=hall();
    assert.ok(building.lamps.length>=2);
    const update=courtLamps(root,[building],[-4,4,12].flatMap(z=>[[3,1,z],[-3,1,z]]),low);
    update(12,.2,7);
    assert.ok(root.children.every(n=>!n.visible));
    update(21,-.2,12);
    assert.equal(root.children.length,(low?3:7)+2);
    assert.ok(root.children.every(n=>n.visible));
    assert.ok(root.children.filter(n=>!n.geometry).every(n=>n.intensity>0));
  }
});

test('the vertical hall view fits both eaves and a manual zoom wins over viewport changes',()=>{
  const o=view(),canvas={clientWidth:393,clientHeight:852},tour=createCourtTour(o,canvas);
  tour.set(true,1,1,true);
  assert.ok(o.distance>46 && o.distance<54);
  canvas.clientWidth=852;
  canvas.clientHeight=393;
  tour.set(true,1,1,true);
  assert.equal(o.distance,27);
  o.gestureVersion++;
  o.distance=19;
  canvas.clientWidth=240;
  tour.set(true,1,1,true);
  assert.equal(o.distance,19);
});
