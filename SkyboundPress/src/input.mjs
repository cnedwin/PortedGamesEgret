import {readStick} from './sim/pad.mjs';
import {createGamepadInput} from '@egret/engine/input/gamepad';
const keys={ArrowUp:'up',KeyW:'up',KeyS:'down',ArrowDown:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',
  Space:'jump',KeyR:'reset',Enter:'confirm',NumpadEnter:'confirm',Escape:'back',ShiftLeft:'brake',ShiftRight:'brake'};
const pads={0:'jump',1:'back',2:'reset',9:'back',12:'up',13:'down',14:'left',15:'right',4:'brake'};
const axis=a=>Math.abs(a)>.15?Math.sign(a)*(Math.abs(a)-.15)/.85:0;
const clamp=v=>Math.max(-1,Math.min(1,v));

// Submit only the axes and buttons used here. Extra HID channels (wheels,
// flight sticks) can exceed the engine's sample limits even while idle.
const lastButton=Math.max(...Object.keys(pads).map(Number));
function readController(list){
 for(const pad of list??[]){
  if(!pad?.connected||!Number.isInteger(pad.index)||pad.index<0||pad.index>31)continue;
  const buttons=[];
  for(let i=0;i<=lastButton&&i<(pad.buttons?.length??0);i++){
   const b=pad.buttons[i];
   buttons.push({pressed:!!b?.pressed,value:Math.max(0,clamp(Number(b?.value)||0))});
  }
  const axes=[0,1].map(i=>clamp(Number(pad.axes?.[i])||0));
  return {index:pad.index,id:pad.id??'',mapping:pad.mapping??'',buttons,axes};
 }
}

// Queue press edges independently of held state. A brief tap can fit between two frames.
export function createControls(mode,command,loseFocus,pad){
 const life=new AbortController(),held=new Map(),queue=[],stick={x:0,y:0,id:null},fingers=new Set();
 let touch=navigator.maxTouchPoints>0, last=0, suppress=false;
 const active=()=>mode()==='play'||mode()==='fall';
 const listen=(name,fn)=>window.addEventListener(name,fn,{capture:true,signal:life.signal});
 function press(id,action,time){
  if(!action||held.has(id))return;
  if(action==='back'||action==='reset'){command(action);return;}
  if(!active()){command(action==='jump'?'confirm':action);return;}
  held.set(id,action);
  if(action==='jump'&&mode()==='play')queue.push(time);
 }
 const gamepad=createGamepadInput({onButton:e=>{
  const id='pad'+e.index;
  if(e.pressed)press(id,pads[e.index],performance.now());else held.delete(id);
 }});
 function clear(){
  queue.length=0;held.clear();fingers.clear();stick.id=null;stick.x=stick.y=0;
  suppress=true;
 }
 function blur(){clear();gamepad.release();loseFocus();}
 listen('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||!keys[e.code])return;
  e.preventDefault();touch=false;if(!e.repeat)press(e.code,keys[e.code],e.timeStamp);
 });
 listen('keyup',e=>held.delete(e.code));
 listen('blur',blur);listen('gamepaddisconnected',blur);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)blur();},{signal:life.signal});
 function move(e){
  if(stick.id!==e.pointerId)return;
  const {side,forward}=readStick(stick.pad,e.clientX,e.clientY);
  stick.x=side;stick.y=forward;
 }
 listen('pointerdown',e=>{
  if(e.pointerType==='mouse')return;
  touch=true;
  if(!active()||e.clientY<innerHeight*.62)return;
  if(e.clientX<innerWidth*.46&&stick.id===null){stick.id=e.pointerId;stick.pad=pad();move(e);}
  else if(e.clientX>innerWidth*.55){fingers.add(e.pointerId);press(e.pointerId,'jump',e.timeStamp);}
 });
 listen('pointermove',move);
 function up(e){
  if(stick.id===e.pointerId){stick.id=null;stick.x=stick.y=0;}
  fingers.delete(e.pointerId);held.delete(e.pointerId);
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])listen(name,up);
 // A policy-blocked API is present but throws. Stop asking for this
 // document and still submit the empty sample to release held pad keys.
 let blocked=false;
 function poll(auto){
  let list;
  if(!blocked){
   try {list=navigator.getGamepads?.();}
   catch(error){
    if(error?.name!=='SecurityError'&&error?.name!=='NotAllowedError')throw error;
    blocked=true;
   }
  }
  const pad=readController(list);
  const x=axis(pad?.axes[0]||0),y=-axis(pad?.axes[1]||0);
  if(!x&&!y)suppress=false;
  if(pad)touch=false;
  last=Math.max(performance.now(),last+.01);
  gamepad.sample(pad?[pad]:[],last);
  const set=new Set(held.values());
  const at=queue.shift();
  const forward=Number(set.has('up'))-Number(set.has('down'))+(suppress?0:y)+stick.y;
  return {forward:clamp(auto?forward<-.2?0:1:forward),
   side:clamp(Number(set.has('right'))-Number(set.has('left'))+(suppress?0:x)+stick.x),
   jump:at!==undefined,at,held:set.has('jump'),brake:set.has('brake')};
 }
 return {poll,clear,get touch(){return touch;},dispose(){life.abort();gamepad.dispose();}};
}
