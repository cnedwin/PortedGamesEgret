import test from 'node:test';
import assert from 'node:assert/strict';
import {controls} from '../src/controls.mjs';
import {framing} from '../src/camera.mjs';
import {createHunt} from '../src/sim/hunt.mjs';

function rig(aspect=1.78){
  const eye=framing({aspect,setPosition(){},lookAt(){}});
  const s=createHunt(5,2,4),p=s.player;
  const zero=()=>({x:0,y:0});
  let send;
  const game={scope:{use(){}},browser:{pointer:{observe(fn){send=fn;return ()=>{}}}},
    keys:{axis:zero,look:zero,pressed:()=>false,down:()=>false},pointer:{}};
  // Offset the safe area from both window edges.
  const ui={w:935,h:570,pick:()=>undefined,point:(x,y)=>({x:x-45,y:y-19}),
    page:({x,y})=>({x:(x+45)/1000,y:(y+19)/600})};
  const input=controls(game,ui,()=>{},()=>{},()=>true,null,(u,v)=>eye.aim(u,v,p));
  const cursor=pointerType=>{
    const session={id:-1924126,pointerType};
    return (kind,globalX,globalY)=>send({kind,contact:{session,globalX,globalY}});
  };
  return {eye,s,p,input,cursor};
}

test('a long drag moves the thumb-stick origin and can reverse on the same side of the initial contact',()=>{
  const {input,cursor}=rig(),touch=cursor('touch');
  touch('begin',118,405);
  touch('move',382,405);
  assert.equal(input.read().x,1);
  touch('move',326,405);
  assert.equal(input.read().x,0);
  touch('move',267,405);
  assert.equal(input.read().x,-1);
  touch('cancel',267,405);
  assert.equal(input.read().x,0);
});

test('floor aim round-trips the visible point in portrait, during a hunt reveal and while zooming',()=>{
  for(const aspect of [.54,1.78,2.91]){
    const {s,eye,p,input,cursor}=rig(aspect),mouse=cursor('mouse');
    for(let tick=0;tick<150;tick++){
      p.x+=.014;s.time=tick/60;
      if(tick===78)eye.magnify(1.5);
      if(tick===108)eye.shake(.21,1.2);
      eye.move(s,1/60,false,false);
      const aim=eye.project(p.x+1.2,p.z-1.6);
      assert.ok(aim);
      mouse('begin',aim.u*1000,aim.v*600);
      if(tick%2)mouse('end',aim.u*1000,aim.v*600);
      const intent=input.read();
      assert.ok(intent.attack&&Math.abs(intent.aimX-.6)<1e-7&&Math.abs(intent.aimZ+.8)<1e-7);
      if(!(tick%2))mouse('end',aim.u*1000,aim.v*600);
      assert.equal(input.read().attack,false);
    }
    const feet=eye.project(p.x,p.z);
    assert.equal(eye.aim(feet.u,feet.v,p),undefined);
    assert.ok(eye.aim(.5,0,p).aimZ<0);
  }
});
