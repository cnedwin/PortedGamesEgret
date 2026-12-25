import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

test('successive melee, spell and recoil numbers stay apart as they rise, even against the right edge', async () => {
  const {damagePosition}=await import('../src/view.mjs');
  for (const x of [310, 587]) {
    const live=[];
    for (const [offset, digits, delay] of [[0,2,0],[0,2,.16],[2,3,.02],[0,2,0],[4,1,.03],[0,4,.01]]) {
      for(const n of live) n.age+=delay;
      live.push(damagePosition(live,x+offset,224,digits,1,38,602));
    }
    for (let t=0;t<.72;t+=.01) {
      const top=n=>n.y-(1-Math.exp(-7*(n.age+t)))*34;
      for (const [i,n] of live.entries()) {
        assert.ok(n.x>=38 && n.x<=602);
        for (const other of live.slice(i+1)) {
          assert.ok(Math.abs(n.x-other.x)>=n.radius+other.radius || Math.abs(top(n)-top(other))>=31);
        }
      }
    }
  }
});

test('the array counts its windup and pulse intervals separately, then only slows', async () => {
  const {pulseProgress} = await import('../src/view.mjs');
  const cast = {total:.25,interval:.8,pulses:3,remaining:.125};
  assert.equal(pulseProgress(cast),.5);
  for (const i of [1,2]) assert.equal(pulseProgress({...cast,pulseIndex:i,pulses:3-i,remaining:.4}),.5);
  assert.equal(pulseProgress({...cast,pulses:0,pulseIndex:3}),null);
});

test('the camera fills the Fold7 browser on the smallest map without changing the regular field of view', async () => {
  const {sceneZoom} = await import('../src/view.mjs');
  const {MAPS} = await import('../src/sim/data.mjs');
  for (const map of Object.values(MAPS)) {
    for (const [w,h] of [[1753,540],[1449,540],[404,870]]) {
      const z=sceneZoom(w,h,map);
      assert.ok(map.width*z >= w && map.height*z >= h);
    }
  }
  assert.equal(sceneZoom(960,540,MAPS.city),1.04);
});

test('portrait camera keeps feet and head outside the edge controls, landscape keeps original bounds',async()=>{
  const {sceneZoom,cameraLimits}=await import('../src/view.mjs');
  const {MAPS}=await import('../src/sim/data.mjs');
  for(const map of Object.values(MAPS)){
    for(const [width,height] of [[472,870],[402,870],[768,1024],[1280,720]]){
      const zoom=sceneZoom(width,height,map), {top,bottom}=cameraLimits(width,height,map,zoom);
      if(width>height){
        assert.equal(top,0);
        assert.equal(bottom,map.height-height/zoom);
      }else{
        assert.ok((map.height-18-bottom)*zoom<height*.72);
        assert.ok((18-top-124)*zoom>height*.26);
        assert.ok(-top<=map.height*.46 && bottom+height/zoom<=map.height*1.46);
      }
    }
  }
});

test('cinnabar brackets follow the earliest live strike and respect the safe ring', async () => {
  const { imminentStrike, sealShader } = await import('../src/art/danger-seal.mjs');
  const { createShader2D } = await import('@egret/engine/shader2d');
  assert.equal((await createShader2D(sealShader).ready).state, 'ready');
  const ring = { x: 0, y: 0, shape: 'ring', innerRadius: 50, radius: 90, remaining: .5, total: 1 };
  const state = { hero: { x: 0, y: 0 }, enemies: [{ telegraph: ring }], hazards: [] };
  assert.equal(imminentStrike(state), null);
  state.hero.x = 70;
  assert.equal(imminentStrike(state), .5);
  state.hazards.push({ x: 70, y: 0, radius: 20, remaining: .25, total: 1 });
  assert.equal(imminentStrike(state), .75);
  state.hazards = [];
  state.hero.x = 0;
  ring.extra = [{ x: 0, y: 0, radius: 30 }];
  assert.equal(imminentStrike(state), .5);
  state.enemies[0].dead = true;
  assert.equal(imminentStrike(state), null);
});

const { DisplayObjectContainer, Sprite } = await import('@egret/engine');

test('depth ordering only moves actors when their stage order changes', async () => {
  const { commitDepthOrder } = await import('../src/view.mjs');
  assert.equal(typeof commitDepthOrder, 'function');
  const lane = new DisplayObjectContainer();
  const [a, hidden, b, c] = Array.from({ length: 4 }, () => lane.addChild(new Sprite()));
  hidden.visible = false;
  let moves = 0;
  const reorder = lane.setChildIndex.bind(lane);
  lane.setChildIndex = (child, index) => { moves++; reorder(child, index); };
  const order = () => Array.from({ length: lane.numChildren }, (_, index) => lane.getChildAt(index));
  commitDepthOrder(lane, [{ node: b }, { node: a }, { node: c }]);
  assert.deepEqual(order(), [hidden, b, a, c]);
  assert.ok(moves > 0);
  moves = 0;
  commitDepthOrder(lane, [{ node: b }, { node: a }, { node: c }]);
  assert.equal(moves, 0);
  commitDepthOrder(lane, [{ node: c }, { node: b }, { node: a }]);
  assert.deepEqual(order(), [hidden, c, b, a]);
});
