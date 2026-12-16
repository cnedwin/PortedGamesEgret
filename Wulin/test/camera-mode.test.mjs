import test from 'node:test';
import assert from 'node:assert/strict';
import { seatCamera, approachHeight } from '../src/view/camera-mode.mjs';
test('commands are stationary, touring remains optional and honours reduced motion',()=>{
  const ui={page:'seat',tags:true,commandCollapsed:false};
  assert.deepEqual(seatCamera(ui),{tags:true,drift:0});
  ui.commandCollapsed=true;
  assert.deepEqual(seatCamera(ui),{tags:false,drift:.02});
  assert.equal(seatCamera(ui,true).drift,0);
  assert.equal(seatCamera({...ui,sheet:{kind:'settings'}}).drift,0);
  ui.scenicTags=true;
  assert.deepEqual(seatCamera(ui),{tags:true,drift:0});
  ui.tags=false;
  ui.commandCollapsed=false;
  assert.deepEqual(seatCamera(ui),{tags:false,drift:0});
});
test('the realm camera settles exactly and can be retargeted without overshoot',()=>{
  let y=0;
  for(const goal of [2.73,0,29,3.14]){
    for(let i=0;i<150;i++){
      const next=approachHeight(y,goal,1/60);
      assert.ok(next>=Math.min(y,goal)&&next<=Math.max(y,goal));
      y=next;
    }
    assert.equal(y,goal);
  }
});

import { sceneRatio } from '../src/view/camera-mode.mjs';
test('automatic density is bounded on small screens, respecting power saving and arena overrides',()=>{
  assert.equal(sceneRatio('low',undefined,true,932,320),1.5);
  assert.equal(sceneRatio('low',undefined,true,430,932),1.5);
  assert.equal(sceneRatio('low',undefined,true,820,1180),1);
  assert.equal(sceneRatio('low',undefined,false,932,320),1);
  assert.equal(sceneRatio('low',1.25,true,932,320),1.25);
  assert.equal(sceneRatio('high',undefined,false,1280,800),1.5);
});
