import { observeDisplay } from '@egret/engine/display';
import { createStationCaption } from './station-captions.mjs';
import { createActionControl } from '@egret/engine/ui';
import { BOXES } from '../level.mjs';
import { TEXT } from '../text.mjs';
const cluster=[['jump','aim'],['crouch','interact'],['heal','grenade']];
const lowCover = BOXES.filter(b => b.solid && b.y+b.h/2 <= 1.35 && b.h > .35);
export function canVault(p) {
 return !p.crouching && lowCover.some(b => {
  const dx=Math.max(0,Math.abs(p.x-b.x)-b.w/2),dz=Math.max(0,Math.abs(p.z-b.z)-b.d/2);
  return dx*dx+dz*dz < 4.2**2;
 });
}
const tools=['bag','pause'];
const keys=[...cluster.flat(),"fire","swap","reload",...tools];
const labelKey=n=>n==='interact'?'use':n;
const fullNames={zh:{fire:'开火',aim:'瞄准',reload:'换弹',jump:'跳跃',crouch:'蹲下',interact:'按住互动',heal:'使用绷带',grenade:'手雷',swap:'切换武器',bag:'背包',pause:'暂停'},en:{fire:'Fire',aim:'Aim',reload:'Reload',jump:'Jump',crouch:'Crouch',interact:'Hold to use',heal:'Bandage',grenade:'Grenade',swap:'Swap weapon',bag:'Backpack',pause:'Pause'}};
export function layoutTouchControls(safe,scale){
 const unit=1/Math.max(.01,scale),gap=5*unit,size=48*unit,pitch=size+gap,edge=8*unit,right=safe.x+safe.width-edge,bottom=safe.y+safe.height-edge;
 const result={};cluster.forEach((row,ri)=>row.forEach((name,ci)=>{result[name]={x:right-(2-ci)*pitch-68*unit,y:bottom-(3-ri)*pitch+gap,w:size,h:size}}));
 const wide=safe.width>safe.height,offset=wide?120*unit:0;
 const sizeFire=68*unit;
 result.fire={x:right-sizeFire,y:bottom-134*unit,w:sizeFire,h:sizeFire};
 result.swap={x:right-58*unit,y:bottom-size,w:size,h:size};
 const density=Math.min(1.25,Math.max(44/48,scale));
 result.reload={x:right-size,y:safe.y+((wide?108:235)*density+4)*unit,w:size,h:size};
 tools.forEach((name,i)=>{result[name]={x:right-offset-(2-i)*pitch+gap,y:safe.y+edge,w:size,h:size}});return result;
}
// A normal lift keeps the pulse of a quick tap. A retired control must
// cancel even a tap that has yet to be sampled by the first world tick.
export function watchTouchHold(item,input){
 return observeDisplay(item.node,{removedFromStage(){
  input.hold(item.name,item.name,false,true);
  if(item.available&&!item.node.isDisposed){
   item.control.setEnabled(false);
   item.control.setEnabled(true);
  }
 }});
}
export function createTouchControls(play,input,semantics,settings){
 const port=play.browser.pointer,scope=play.scope,nodes=new Map();let visible=false,closing=false,stick,stickScale=0,boxes={},lang=settings.lang,layoutSignature='';
 const scale=()=>play.browser.screen.scale||1;
 function draw(item,pressed){
  const selected=(item.name==='aim'&&input.aim)||(item.name==='crouch'&&input.crouch);
  const active=pressed||selected;
  if(item.lit===active)return;
  item.lit=active;
  item.node.graphics.clear().beginFill(active?0x347968:item.name==="fire"?0xa54721:0x10212a,active ? .87 : .70)
   .drawCircle(24,24,23).endFill()
   .lineStyle(1.6,active?0x85f3cd:item.name==="fire"?0xffdb98:0xb3c6bd,.87).drawCircle(24,24,22.7);
 }
 function descriptor(name){return fullNames[lang]?.[name]??fullNames.en[name];}
 for(const name of keys){
  const node=play.sprite(undefined,play.ui);node.hitArea={x:0,y:0,width:48,height:48};node.touchEnabled=node.touchChildren=false;node.visible=false;
  const item={name,node,pressed:false,available:false,bounds:node.hitArea};nodes.set(name,item);
  const hold=['fire','reload','jump','heal','grenade','interact'].includes(name);
  item.control=createActionControl({input:port,target:node,onPressChange(pressed){item.pressed=pressed;if(hold)input.hold(name,name,pressed);if(!closing)draw(item,pressed);},onActivate(){if(!hold&&!closing)input.action(name);}});
  item.control.setEnabled(false);draw(item,false);
  if(hold)scope.use({dispose:watchTouchHold(item,input)});
  item.semantic=semantics.add({id:'fps-touch-'+name,role:name==='aim'||name==='crouch'?'switch':'button',describe:()=>{return{name:descriptor(name),bounds:item.bounds,hidden:!item.available,disabled:!item.available,...((name==='aim'||name==='crouch')?{checked:name==='aim'?input.aim:input.crouch}:{})};},onActivate:()=>input.action(name)});
 }
 // These circular controls do not overlap. Draw all faces first, then the
 // text atlas in one run. Each original node still owns its own hit
 // target, focus, press animation and contact ID.
 const captions=play.sprite(undefined,play.ui);
 captions.visible=captions.touchEnabled=captions.touchChildren=false;
 for(const [name,item] of nodes){
  item.label=createStationCaption(play,captions,TEXT[lang]?.touch[labelKey(name)]??TEXT.en.touch[labelKey(name)],name==='interact'?12:13);
 }
 // Native contacts report cancellation after onPressChange released the owner;
 // discard only that owner's unsampled action, not its neighbour's input.
 const unobserve=port.observe(({kind,target})=>{if(kind!=='cancel')return;for(const item of nodes.values())if(item.node===target)input.hold(item.name,item.name,false,true);});
 function relayout(){
  if(closing)return;const s=scale(),safe=play.safe,next=layoutTouchControls(safe,s),signature=[safe.x,safe.y,safe.width,safe.height,s,play.ui.x,play.ui.y,play.browser.frame.width,play.browser.frame.height].join(',');if(signature===layoutSignature)return;layoutSignature=signature;boxes=next;
  // Play moves its UI layer on screen changes only, before this callback.
  // Include its offset in the signature even if the safe area stayed put.
  for(const [name,item] of nodes){
   const {node,label}=item, box=boxes[name];
   node.x=box.x;node.y=box.y;
   node.scaleX=box.w/48;node.scaleY=box.h/48;
   const a=node.localToGlobal(0,0),b=node.localToGlobal(48,48);
   item.bounds={x:a.x,y:a.y,width:b.x-a.x,height:b.y-a.y};
   label.layout(box);
  }
  if(!stick||Math.abs(stickScale-s)>.01){if(stick&&!stick.isDisposed)play.remove(stick);stickScale=s;stick=play.touchStick({radius:56/s,floating:{area:()=>{const a=play.safe;return{x:a.x,y:a.y+a.height*.36,width:a.width*.4,height:a.height*.64}},exclude:(x,y)=>!visible||Object.values(boxes).some(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h),deadZonePx:8}});}
  input.setTouchTargets([...nodes.values()].map(i=>i.node),nodes.get('fire').node);play.invalidate();
 }
 function setVisible(next){next=Boolean(next);if(closing||next===visible)return;visible=next;captions.visible=visible;for(const item of nodes.values()){item.label.visible=item.available=visible;item.control.setEnabled(visible);item.node.visible=visible;item.node.touchEnabled=visible;draw(item,false);}play.invalidate();}
 function setLanguage(next){lang=next;for(const item of nodes.values())item.label.text=TEXT[lang]?.touch[labelKey(item.name)]??TEXT.en.touch[labelKey(item.name)];}
 function update(player){
  if(closing||!visible)return;
  const jump=nodes.get('jump'),enabled=jump.pressed||canVault(player);
  if (jump.available!==enabled) {
   jump.control.setEnabled(enabled);
   jump.node.visible=jump.node.touchEnabled=jump.available=jump.label.visible=enabled;
   play.invalidate();
  }
  for(const name of ['aim','crouch']){const item=nodes.get(name),selected=name==='aim'?input.aim:input.crouch;if(item.selected!==selected){item.selected=selected;draw(item,item.pressed);}}}
 const off=play.browser.onScreenChange(relayout);relayout();scope.use({dispose(){closing=true;unobserve();off();for(const item of nodes.values()){item.semantic.remove();item.control.dispose();}}});
 return{setVisible,setLanguage,update,relayout,snapshot:()=>({visible,boxes:Object.fromEntries(Object.entries(boxes).map(([name,b])=>[name,{...b}])),aim:input.aim,crouch:input.crouch})};
}