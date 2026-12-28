import assert from 'node:assert/strict';
import test from 'node:test';
import '../vendor/node-register.mjs';
import { createExpedition } from '../src/expedition.mjs';
import { positionCamera, createWalkInput, groundPoint } from '../src/framing.mjs';
const { createPerspectiveCamera3D } = await import('@egret/engine/world3d');

test('the painted landing, not the viewport centre, is the destination in expanded portrait layouts', () => {
  for (const width of [400,430,515]) {
    const camera = createPerspectiveCamera3D({aspect:width/860,near:.1,far:150});
    positionCamera(camera,{x:0,z:6,district:'river'},1.18);
    camera.updateViewMatrices();
    const [x,y] = camera.worldToScreenPoint([],[-1,0,3]);
    const spot = groundPoint(camera,{width,height:860},(x+1)*width/2,(1-y)*430);
    assert.ok(Math.abs(spot.x+1)<.001 && Math.abs(spot.z-3)<.001);
    assert.equal(groundPoint(camera,{width,height:860},width/2,0),null);
  }
});

test('mouse drag stops on lift or pinch, and crossing into ink range cannot turn a walk into a brush stroke', () => {
  const walk = createWalkInput();
  const e = createExpedition();
  const drag = (phase,dy,ink=false,y=550) => walk.drag({phase,x:190,y:y+dy,totalX:0,totalY:dy},ink);
  drag('start',-40);
  assert.equal(drag('move',-120,true),false);
  assert.deepEqual(walk.axes(e.state,0,0),[0,-1]);
  drag('end',-120,true);
  assert.deepEqual(walk.axes(e.state,0,0),[0,0]);
  assert.equal(drag('start',-12,true),true);
  assert.deepEqual(walk.axes(e.state,0,0),[0,0]);
  drag('cancel',-12,true);
  assert.equal(drag('start',-58,true,730),false);
  assert.deepEqual(walk.axes(e.state,0,0),[0,-1]);
  walk.clear();
  assert.deepEqual(walk.axes(e.state,0,0),[0,0]);
});

test('tap navigation stops at a destination, at the sealed quay, and on keyboard takeover', () => {
  const walk = createWalkInput(), e=createExpedition(), state=e.state;
  const move=()=>{e.step(.09,...walk.axes(state,0,0));walk.settle(state);};
  walk.go({x:1.4,z:4.5});
  for(let i=0;i<20;i++)move();
  assert.ok(Math.hypot(state.x-1.4,state.z-4.5)<.08 && !state.moving);
  walk.go({x:0,z:-5});
  for(let i=0;i<60;i++)move();
  assert.ok(state.z>=1.4 && !state.moving);
  assert.equal(walk.target,null);
  walk.go({x:2,z:4});
  assert.deepEqual(walk.axes(state,-1,0),[-1,0]);
  assert.equal(walk.target,null);
});

test('changing desktop size adjusts the sharpness cap without raising the touch budget',async()=>{
  const { sceneRatio } = await import('../src/framing.mjs');
  assert.equal(sceneRatio(400,810,true),2);
  assert.equal(sceneRatio(800,1600,true),1.45);
  assert.equal(sceneRatio(390,844,false),1.45);
});

test('leaving the stage interrupts both tap walking and a pending ink release', async t=>{
  const {createEngine,Sprite}=await import('@egret/engine');
  const {watchWalk}=await import('../src/walk-input.mjs');
  const engine=await createEngine({host:{surface:{},start(){},stop(){},async close(){},setTimeout(){return()=>{};}}});
  t.after(()=>engine.dispose());
  const target=engine.stage.addChild(new Sprite()),walk=createWalkInput();
  const browser=new EventTarget();
  let interruptions=0;
  const stop=watchWalk(target,browser,walk,()=>interruptions++);
  walk.go({x:2,z:3});
  engine.stage.removeChild(target);
  assert.equal(walk.target,null);
  engine.stage.addChild(target);
  const drag={x:150,y:410,totalX:0,totalY:-110};
  assert.equal(walk.drag({...drag,phase:'start'},true),true);
  browser.dispatchEvent(new Event('blur'));
  assert.equal(walk.drag({...drag,phase:'end'},true),false);
  assert.equal(interruptions,2);
  stop();
  browser.dispatchEvent(new Event('pagehide'));
  assert.equal(interruptions,2);
});
