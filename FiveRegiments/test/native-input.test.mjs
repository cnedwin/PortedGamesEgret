import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
const { createInput } = await import('../src/input.mjs');

function host(t) {
  // The fake browser supplies events but lock ownership is maintained by the Play API,
  // which is what the real browser integration exercises separately.
  const w = new EventTarget(), d = new EventTarget(), canvas = new EventTarget();
  const descriptors = new Map();
  const set=(key,value)=>{descriptors.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});};
  set('addEventListener',w.addEventListener.bind(w));
  set('removeEventListener',w.removeEventListener.bind(w));
  set('document',d);
  set('navigator',{ getGamepads:()=>[],userActivation:{isActive:true} });
  d.hasFocus=()=>true;
  canvas.requestPointerLock=()=>{};
  d.pointerLockElement=null;
  const calls=[], claims=new Map();
  let locked=false;
  const game={canvas,keys:{claim(name,predicate){claims.set(name,predicate);return()=>claims.delete(name);}},pointer:{
    get locked(){return locked;},get lockPending(){return false;},
    lock(){calls.push('lock');locked=true;d.pointerLockElement=canvas;d.dispatchEvent(new Event('pointerlockchange'));return Promise.resolve({status:'locked'});},
    unlock(){calls.push('unlock');if(locked){locked=false;d.pointerLockElement=null;d.dispatchEvent(new Event('pointerlockchange'));}}
  }};
  const restore=()=>{for(const [key,desc] of descriptors)if(desc)Object.defineProperty(globalThis,key,desc);else delete globalThis[key];};
  function event(target,type,values={}){const e=new Event(type,{cancelable:true});Object.assign(e,values);target.dispatchEvent(e);return e;}
  return {w,d,canvas,calls,claims,game,event,restore};
}
test('native pointer ownership follows Play API and gameplay keys leave the menu alone', t=>{
  const h=host(t);let active=false,pauses=0;
  const input=createInput(h.game,{settings:{},isActive:()=>active,onPause:()=>pauses++});
  t.after(()=>{input.dispose();h.restore();});
  assert.equal(h.claims.get('Tab')(),false);
  const tab=h.event(h.w,'keydown',{code:'Tab'});
  assert.equal(tab.defaultPrevented,false);
  assert.equal(input.state.hidePanels,false);
  h.event(h.w,'keydown',{code:'Space'});
  assert.equal(input.sample(1/60).step,false);
  active=true;
  input.capture(true);
  assert.deepEqual(h.calls,[],'entering the battle only arms capture; a previous menu activation must not request lock');
  h.event(h.canvas,'mousedown',{button:0});
  assert.deepEqual(h.calls,[],'do not request lock while native pointer capture is still held');
  h.event(h.w,'mouseup',{button:0});
  h.event(h.canvas,'click',{button:0});
  assert.deepEqual(h.calls,['lock']);
  assert.equal(input.state.pointerLocked,true);
  assert.equal(h.claims.get('Tab')(),true);
  const combatTab=h.event(h.w,'keydown',{code:'Tab'});
  assert.equal(combatTab.defaultPrevented,true);
  assert.equal(input.state.hidePanels,true);
  h.event(h.w,'keydown',{code:'Space'});
  assert.equal(input.sample(1/60).step,true);
  input.capture(false);
  assert.deepEqual(h.calls,['lock','unlock']);
  assert.equal(input.state.pointerLocked,false);
  assert.equal(pauses,0,'intentional unlock does not reopen the pause menu');
  active=false;
  h.event(h.w,'keydown',{code:'Escape'});
  assert.equal(pauses,0);
});
test('clear and lost lock retire pending input so resume never commits gestures', t=>{
  const h=host(t);let pauses=0;
  const input=createInput(h.game,{settings:{},onPause:()=>pauses++});
  t.after(()=>{input.dispose();h.restore();});
  input.capture(true);
  h.event(h.canvas,'mousedown',{button:0});h.event(h.w,'mouseup',{button:0});
  h.event(h.canvas,'click',{button:0});
  h.event(h.w,'mousemove',{movementX:24,movementY:0});
  h.event(h.canvas,'mousedown',{button:0});
  assert.equal(input.sample(1/60).meleeDown,true);
  h.game.pointer.unlock();
  assert.equal(pauses,1);
  h.event(h.w,'mouseup',{button:0});
  assert.equal(input.sample(1/60).meleeUp,false);
  input.state.touch.move=[0,1];input.state.touch.guard=true;input.state.touch.tapGuard=true;
  input.state.touch.tapAttack=true;input.state.touch.strikeLine='O';
  input.clear();
  const neutral=input.sample(1/60);
  assert.equal(Math.hypot(...neutral.move),0);
  assert.equal(neutral.guard,false);
  assert.equal(neutral.attack,false);
});

function preciseInput(t) {
  const browser=host(t),settings={control:'directional',assist:false};
  const input=createInput(browser.game,{settings});
  t.after(()=>{input.dispose();browser.restore();});
  input.state.precision=true;
  const event=(type,values)=>browser.event(type==='mousedown'?browser.canvas:browser.w,type,values);
  const sample=(opts={})=>input.sample(1/60,opts);
  input.capture(true);
  browser.game.pointer.lock();
  return {event,input,sample,settings};
}

test('all eight keypad taps are latched, keep their own directions and include no synthetic repeats',t=>{
  const {event,sample}=preciseInput(t);
  const codes=[8,9,6,3,2,1,4,7];
  for(const key of codes){
    const code='Numpad'+key;
    event('keydown',{code});event('keydown',{code,repeat:true});event('keyup',{code});
  }
  for(const d of ['O','UR','R','DR','T','DL','L','UL']){
    const a=sample();
    assert.deepEqual([a.meleeDirection,a.direction,a.meleeLine,a.meleeDown,a.meleeUp],[d,d,d.at(-1),true,true]);
  }
  assert.equal(sample().attack,false);
});

test('precision mouse redirects on a short stroke and keeps a loaded direction on a wide turn',t=>{
  const {event,sample}=preciseInput(t);
  event('mousedown',{button:0});assert.equal(sample().meleeDown,true);
  event('mousemove',{movementX:-18,movementY:-20});
  const held=sample();assert.deepEqual([held.direction,held.meleeDirection,held.meleeAim],['UL','UL','L']);
  event('mousemove',{movementX:76,movementY:1});event('mouseup',{button:0});
  event('mousemove',{movementX:15,movementY:15});event('mousedown',{button:0});
  const release=sample();assert.deepEqual([release.meleeUp,release.meleeDirection],[true,'UL']);
  const second=sample();assert.deepEqual([second.meleeDown,second.meleeDirection],[true,'DR']);
});

test('Q remains independent of guard and a same-frame new press cannot disappear',t=>{
  const {event,sample}=preciseInput(t);
  event('mousedown',{button:0});sample();
  event('keydown',{code:'KeyQ'});event('mouseup',{button:0});event('keyup',{code:'KeyQ'});
  event('keydown',{code:'Numpad7'});event('keyup',{code:'Numpad7'});
  const cancel=sample();
  assert.deepEqual([cancel.meleeCancel,cancel.manualCancel,cancel.guard,cancel.attack],[true,true,false,false]);
  const retry=sample();
  assert.deepEqual([retry.meleeDown,retry.meleeUp,retry.meleeDirection,retry.meleeCancel],[true,true,'UL',false]);
  event('mousedown',{button:0});sample();event('blur',{});
  assert.equal(sample().manualCancel,false);
  assert.equal(sample().attack,false);
});

test('manual guard wins against assist and never replaces a separately held attack',t=>{
  const {input,sample,settings}=preciseInput(t);
  const threat={threat:'R',threatDirection:'UR'};
  input.state.lastDevice='touch';
  input.beginHeldTouchAttack('DL');input.state.touch.guard=true;
  assert.equal(sample(threat).guardDirection,'DL');
  settings.assist=true;
  assert.equal(sample(threat).guardDirection,'UR');
  input.state.touch.guardDirection='DR';
  const guarded=sample(threat);
  assert.deepEqual([guarded.guardDirection,guarded.guardLine,guarded.meleeDirection,guarded.meleeLine],['DR','R','DL','L']);
  input.clear();settings.control='classic';
  input.state.touch.guard=true;
  assert.equal(sample(threat).line,'R');
});

test('the eight sectors are symmetric, hysteretic, and crossing through the centre can re-aim',async()=>{
  const {startAim,updateAim}=await import('../src/precision-input.mjs');
  const aim=startAim(100,100);
  updateAim(aim,106,90);assert.equal(aim.direction,null);
  updateAim(aim,136,100);assert.equal(aim.direction,'R');
  updateAim(aim,136,116);assert.equal(aim.direction,'R');
  updateAim(aim,136,124);assert.equal(aim.direction,'DR');
  updateAim(aim,136,114);assert.equal(aim.direction,'DR');
  updateAim(aim,105,104);assert.equal(aim.withdraw,true);
  updateAim(aim,67,75);assert.equal(aim.withdraw,false);assert.equal(aim.direction,'UL');
});

test('a wide turn during preparation keeps the same line across mouse report rates',t=>{
  const {event,sample}=preciseInput(t);
  let referenceTurn;
  for(const reports of [1,2,4,8,16]){
    event('mousemove',{movementX:20,movementY:0});
    event('mousedown',{button:0});
    const start=sample();
    assert.equal(start.meleeDirection,'R');
    for(let i=0;i<reports;i++)event('mousemove',{movementX:-80/reports,movementY:0});
    event('mouseup',{button:0});
    const release=sample();
    const turn=release.face-start.face;
    referenceTurn??=turn;
    assert.ok(turn>0&&Math.abs(turn-referenceTurn)<1e-9,'the full turn reaches the camera');
    assert.deepEqual([release.meleeDirection,release.meleeUp],['R',true],reports+' reports in one tick');
  }
});

test('mouse preparation ignores leftover drift but accepts a fresh short stroke on release',t=>{
  const {event,sample}=preciseInput(t);
  event('mousemove',{movementX:-5,movementY:0});
  event('mousedown',{button:0});
  assert.equal(sample().meleeDirection,'R');
  event('mousemove',{movementX:-5,movementY:0});
  assert.equal(sample().meleeDirection,'R');
  for(let i=0;i<4;i++)event('mousemove',{movementX:-5,movementY:-5});
  event('mouseup',{button:0});
  const release=sample();
  assert.deepEqual([release.meleeDirection,release.meleeUp],['UL',true]);
});

test('releasing one movement or sprint key keeps its physical alias held',t=>{
  const {event,sample}=preciseInput(t);
  for(const [forward,other,shift,otherShift] of [
    ['KeyW','ArrowUp','ShiftLeft','ShiftRight'],['ArrowUp','KeyW','ShiftRight','ShiftLeft']
  ]){
    for(const code of [forward,shift,other,otherShift])event('keydown',{code});
    const both=sample();
    assert.equal(both.move[1],1);
    assert.equal(both.sprint,true);
    for(const code of [other,otherShift])event('keyup',{code});
    const held=sample();
    assert.deepEqual([held.move[1],held.sprint],[1,true]);
    for(const code of [forward,shift])event('keyup',{code});
    const free=sample();
    assert.deepEqual([Math.hypot(...free.move),free.sprint],[0,false]);
  }
});

test('third-person zoom follows vertical wheel travel and survives a first-person round trip',t=>{
  const h=host(t),input=createInput(h.game,{settings:{control:'directional'}});
  t.after(()=>{input.dispose();h.restore();});
  const wheel=(deltaY,deltaX=0)=>h.event(h.canvas,'wheel',{deltaMode:0,deltaX,deltaY});
  const sample=()=>{input.sample(1/60);return input.state.zoom;};
  const toggle=()=>{
    h.event(h.w,'keydown',{code:'KeyV'});h.event(h.w,'keyup',{code:'KeyV'});
    sample();
    return input.state.view;
  };
  wheel(0,100);
  assert.equal(sample(),1);
  wheel(100);
  assert.ok(Math.abs(sample()-1.08)<1e-9);
  for(let i=0;i<10;i++)wheel(-10);
  assert.ok(Math.abs(sample()-1)<1e-9,'split wheel reports undo one full notch');
  wheel(100);
  const before=sample();
  assert.equal(toggle(),'first');
  wheel(100);
  sample();
  assert.equal(toggle(),'third');
  assert.equal(sample(),before);
});

test('a deliberate right-button stroke overrides assist for this guard only',t=>{
  const {event,sample,settings}=preciseInput(t);
  settings.assist=true;
  const first={threat:'R',threatDirection:'UR'},next={threat:'R',threatDirection:'DR'};
  event('mousedown',{button:2});
  assert.equal(sample(first).guardDirection,'UR');
  event('mousemove',{movementX:-18,movementY:-18});
  const manual=sample(first);
  assert.deepEqual([manual.guard,manual.guardDirection,manual.guardLine],[true,'UL','L']);
  assert.equal(sample(next).guardDirection,'UL');
  event('mouseup',{button:2});
  assert.equal(sample(next).guard,false);
  event('mousedown',{button:2});
  assert.equal(sample(next).guardDirection,'DR');
  event('mouseup',{button:2});
});

test('short held PC directions steer the gesture without pulling the camera',t=>{
  const {event,input,sample}=preciseInput(t);
  for(const button of [0,2]){
    const {yaw,pitch}=input.state;
    event('mousedown',{button});sample();
    event('mousemove',{movementX:17,movementY:-18});
    const aimed=sample();
    assert.equal(button===0?aimed.meleeDirection:aimed.guardDirection,'UR');
    assert.deepEqual([input.state.yaw,input.state.pitch],[yaw,pitch]);
    event('mouseup',{button});sample();
  }
});

test('a single continuous held turn split across ticks keeps the original direction',t=>{
  const {event,sample,input}=preciseInput(t);
  event('mousedown',{button:0});const at=sample();
  for(let i=0;i<5;i++){
    event('mousemove',{movementX:-17,movementY:0});
    sample();
  }
  event('mouseup',{button:0});
  const released=sample();
  assert.equal(released.meleeDirection,at.meleeDirection);
  assert.ok(Math.abs(released.face-at.face-.0022*85)<1e-6);
  assert.equal(input.state.manualTurn,true);
  input.clear();assert.equal(input.state.manualTurn,false);
});

test('short, normal and deliberate strokes can be set independently of mouse look',t=>{
  const {event,sample,settings,input}=preciseInput(t);
  settings.stroke=6;
  event('mousedown',{button:0});
  event('mousemove',{movementX:-7,movementY:0});
  assert.equal(sample().meleeDirection,'L');
  settings.stroke=14;
  event('mousemove',{movementX:5,movementY:0});
  event('mousemove',{movementX:7,movementY:0});
  assert.equal(sample().meleeDirection,'L');
  event('mousemove',{movementX:4,movementY:0});
  assert.equal(sample().meleeDirection,'R');
  const before=input.state.yaw;
  event('mousemove',{movementX:48,movementY:0});
  assert.ok(Math.abs(input.state.yaw-before)>.09);
});
