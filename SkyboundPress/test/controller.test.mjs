import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
const {createControls}=await import('../src/input.mjs');

function setup(t,read) {
  const win=new EventTarget();
  for (const [key,value] of Object.entries({window:win,document:new EventTarget(),innerWidth:390,innerHeight:844,navigator:{getGamepads:read}})) {
    const previous=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>{if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key];});
  }
  const controls=createControls(()=> 'play',()=>{},()=>{},()=>({x:0,y:0,r:60}));
  t.after(()=>controls.dispose());
  return {poll:()=>controls.poll(false),emit:(type,data)=>win.dispatchEvent(Object.assign(new Event(type),data))};
}

function sample(count=17,axisCount=4) {
  return {id:'test',index:0,mapping:'standard',connected:true,
    axes:Array(axisCount).fill(0),buttons:Array.from({length:count},()=>({pressed:false,value:0}))};
}

test('gamepad permission denial does not block the first frame, keyboard or touch',t=>{
  let attempts=0;
  const {poll,emit}=setup(t,()=>{attempts++;throw new DOMException('blocked','SecurityError');});
  assert.equal(poll().forward,0);
  emit('keydown',{code:'KeyW'});
  assert.equal(poll().forward,1);
  emit('keyup',{code:'KeyW'});
  assert.equal(poll().forward,0);
  emit('pointerdown',{pointerType:'touch',pointerId:1,clientX:350,clientY:700});
  assert.equal(poll().jump,true);
  emit('pointercancel',{pointerId:1});
  assert.equal(poll().held,false);
  assert.equal(attempts,1);
});

test('losing gamepad access releases its actions without releasing the keyboard',t=>{
  const pad=sample();
  pad.buttons[4]={pressed:true,value:1};pad.axes[0]=.75;
  let denied=false;
  const {poll,emit}=setup(t,()=>{if(denied)throw new DOMException('blocked','SecurityError');return [null,pad];});
  emit('keydown',{code:'KeyW'});
  const held=poll();
  assert.ok(held.brake&&held.side>0);
  denied=true;
  const released=poll();
  assert.equal(released.brake,false);
  assert.equal(released.side,0);
  assert.equal(released.forward,1);
});

test('extra HID buttons and axes are irrelevant to a standard jump and steering',t=>{
  const pad=sample(84,18);
  pad.buttons[0]={pressed:true,value:1};pad.axes[1]=-1;
  const {poll}=setup(t,()=>[pad]);
  const first=poll();
  assert.equal(first.forward,1);
  assert.equal(first.jump,true);
  assert.equal(poll().jump,false);
  pad.buttons[0]={pressed:false,value:0};
  assert.equal(poll().held,false);
});
