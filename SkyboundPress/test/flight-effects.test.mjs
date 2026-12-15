import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
import {createRun} from '../src/sim/world.mjs';
const {Scene3D}=await import('@egret/engine/world3d');
const {createTrail}=await import('../src/trail.mjs');
const {createFox}=await import('../src/fox.mjs');

function fixture(t){
 const scene=new Scene3D(),trail=createTrail(scene),s=createRun();
 const brush=scene.getObjectByName('Flying ink'),leaf=scene.getObjectByName('Gold inlay');
 const pos=brush.geometry.getAttribute('position'),texture=brush.material.map;
 t.after(()=>{
  trail.dispose();
  assert.equal(scene.numChildren,0);
  assert.ok(brush.geometry.isDisposed&&leaf.material.isDisposed&&texture.isDisposed);
 });
 s.started=true;
 function render(time,events=[],reduced=false){
  Object.assign(s,{time,events});
  trail.update(s,true,reduced);
  assert.ok(leaf.count<=leaf.capacity);
  assert.ok(pos.data.every(Number.isFinite));
 }
 return {s,brush,pos,leaf,render};
}

test('jump, wing and reward share one bounded brush and stop after a miss or retry',t=>{
 const {s,brush,pos,leaf,render}=fixture(t);
 render(0);
 const base=leaf.count;
 assert.equal(brush.visible,false);
 assert.equal(brush.geometry.drawCount/3,336);
 Object.assign(s,{grounded:false,standing:-1,vy:9,speed:8,vz:-8});
 render(.1,['jump']);
 assert.ok(brush.visible);
 const jump=pos.data.slice();
 s.soaring=true;
 render(.25,['soar','verse','glyph','bead']);
 render(.35);
 assert.notDeepEqual(pos.data,jump);
 assert.ok(leaf.count>base);
 const version=pos.version;
 s.mode='pause';
 render(.35,['soar']);
 assert.equal(pos.version,version);
 s.mode='fall';
 render(.36);
 assert.equal(brush.visible,false);
 s.mode='play';
 s.soaring=false;
 render(.37,['respawn']);
 assert.equal(brush.visible,false);
 assert.equal(leaf.count,base);
});

test('brush follows the contact on a moving sort, including a buffered takeoff',t=>{
 const {s,brush,pos,render}=fixture(t);
 s.grounded=false;s.standing=-1;
 render(.1);
 s.tiles[0].press=1;
 render(.2,['land','perfect','jump']);
 const before=pos.data.slice();
 s.tiles[0].x+=.37;
 render(.2);
 // A moving sort carries the print. The airborne wake stays with the fox.
 const offsets=pos.data.filter((_,i)=>i%3===0).map((x,i)=>x-before[i*3]);
 assert.ok(offsets.some(x=>Math.abs(x-.37)<.0001));
 assert.ok(offsets.some(x=>x===0));
 render(.88);
 assert.equal(brush.visible,false);
});

test('reduced motion and comfort mode suppress moving strokes and gold bursts',t=>{
 const {s,brush,leaf,render}=fixture(t);
 render(0);
 const glints=leaf.count;
 Object.assign(s,{speed:9,vz:-9,draft:2.7});
 render(.1);
 assert.ok(brush.visible);
 render(.2,['land','perfect','bead','glyph','verse'],true);
 assert.equal(brush.visible,false);
 assert.equal(leaf.count,glints);
 s.grounded=false;s.soaring=true;
 render(.3,['soar'],true);
 assert.equal(brush.visible,false);
});

test('the first paw plants before the torso yields, rebounds and settles',t=>{
 const fox=createFox(),chest=fox.root.getObjectByName('spine');
 t.after(()=>fox.dispose());
 for(const hz of [30,60,120]){
  const dt=1/hz,scale=[];
  for(let i=0;i<hz/2;i++)fox.update(dt,{mode:'play',grounded:false,vy:-10});
  for(let i=0;i<hz/2;i++){
   fox.update(dt,{mode:'play',grounded:true,land:Math.max(0,1-i*dt*5.5)});
   scale.push(chest.scale[1]);
  }
  assert.ok(scale[0]<1&&Math.min(...scale)<scale[0]);
  assert.ok(Math.max(...scale)>1.02);
  assert.equal(scale.at(-1),1);
 }
});
