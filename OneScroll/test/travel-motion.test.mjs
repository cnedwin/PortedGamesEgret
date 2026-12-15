import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
import {createExpedition} from '../src/expedition.mjs';
const {Object3D}=await import('@egret/engine/world3d');
const {traveler,animateTraveler}=await import('../src/figures.mjs');
const still={x:0,z:5,angle:0,district:'river',moving:false};
const create=()=>{
  const f=traveler(new Object3D());
  animateTraveler(f,0,still);
  return f;
};
test('a short stick throw shortens both the gait and shoulder swing',()=>{
  const slow=create(), fast=create();
  let short=0,long=0;
  for(let i=0;i<90;i++){
    for(const [f,pace] of [[slow,.17],[fast,1]]){
      animateTraveler(f,1/60,{...still,moving:true,pace});
    }
    short=Math.max(short,Math.abs(slow.feet[0].position[2]));
    long=Math.max(long,Math.abs(fast.feet[0].position[2]));
  }
  assert.ok(short<long*.67 && short>.055);
  assert.ok(slow.phase<fast.phase*.83 && slow.stride<fast.stride*.7);
});
test('the expedition publishes actual pace and turns to the crossing before lifting the brush',()=>{
  const game=createExpedition();
  game.step(.04,.26,0);
  assert.ok(Math.abs(game.state.pace-.26)<.001);
  game.step(.04,0,0);
  assert.equal(game.state.pace,0);
  Object.assign(game.state,{x:0,z:2.8,angle:1.15});
  assert.equal(game.context(),'落笔');
  game.action();
  assert.equal(game.state.angle,Math.PI);
});
test('feet roll from toe to heel and the ribbon follows a change of direction with a delay',()=>{
  const f=create();
  let down=0, up=0;
  for(let i=0;i<85;i++){
    animateTraveler(f,1/60,{...still,moving:true,pace:1});
    for(const foot of f.feet){
      down=Math.min(down,foot.quaternion[0]);
      up=Math.max(up,foot.quaternion[0]);
      assert.ok(foot.position[1]>=.127 && foot.position[1]<.31);
    }
  }
  assert.ok(down<-.045 && up>.048);
  const a=create(), b=create();
  for(let i=0;i<12;i++){
    animateTraveler(a,1/60,{...still,angle:1.5});
    animateTraveler(b,1/60,still);
  }
  assert.ok(Math.abs(a.ribbon.quaternion[1]-b.ribbon.quaternion[1])>.035);
  for(let i=0;i<80;i++){
    animateTraveler(a,1/60,{...still,angle:1.5});
    animateTraveler(b,1/60,still);
  }
  assert.ok(Math.abs(a.ribbon.quaternion[1]-b.ribbon.quaternion[1])<.002);
});
test('handing over the restored book finishes with a nod and a forward tilt of the book', ()=>{
  const f=create();
  const pose={...still,district:'temple',panel:'ending'};
  for(let i=0;i<45;i++)animateTraveler(f,1/60,pose);
  assert.ok(Math.abs(f.book.quaternion[0])>.035 && f.book.position[2]>.36);
  assert.ok(f.head.quaternion[0]>0);
  animateTraveler(f,0,still);
  assert.ok(Math.abs(f.book.quaternion[0])<.001 && f.book.scale[0]<.005);
});

test('a planted foot stays over the same point on the lane at walking and running speeds',()=>{
  for (const pace of [.2,.5,.65,1]) {
    const f=create(), dt=1/120, step=pace*4.5*dt;
    let grounded=0;
    for(let i=0;i<240;i++) {
      const foot=f.feet[0], [ ,y,z]=foot.position;
      animateTraveler(f,dt,{...still,z:i*step,moving:true,pace});
      if(i>=120 && y<.128001 && foot.position[1]<.128001) {
        const drift=step+f.player.scale[2]*(foot.position[2]-z);
        assert.ok(Math.abs(drift)<.0001,`pace ${pace} drifted by ${drift}`);
        grounded++;
      }
    }
    assert.ok(grounded>20);
  }
});

test('footfall cues alternate and occur on landing as the pace changes',()=>{
  const f=create(), sides=[];
  for(let i=0;i<240;i++) {
    const heels=f.feet.map(foot=>foot.position[1]);
    animateTraveler(f,1/60,{...still,moving:true,pace:i<120?.25:1});
    if(!f.landing) continue;
    const index=f.landing<0 ? 0 : 1;
    assert.ok(heels[index]>.128 && f.feet[index].position[1]<.128001);
    if(sides.length) assert.notEqual(sides.at(-1),f.landing);
    sides.push(f.landing);
  }
  assert.ok(sides.length>=15);
  animateTraveler(f,0,still);
  assert.equal(f.landing,0);
});
