import assert from 'node:assert/strict';
import {test} from 'node:test';
import '../vendor/node-register.mjs';
const {createEngine,Sprite}=await import('@egret/engine');
const {createPointerInput}=await import('@egret/engine/input');
const {createSnowKit,rect}=await import('../src/ui/kit.mjs');

test('menu text wraps bilingual words and centers the measured Egret ink inside its box',async t=>{
  const engine=await createEngine({host:{surface:{},start(){},stop(){},async close(){},setTimeout(){return()=>{};}}});
  t.after(()=>engine.dispose());
  const scope=engine.createScope(), jobs=[], made=[];
  const host={scope,game:{async createAtlasLabel({text,fontSize,lineHeight}){
    const display=scope.use(new Sprite());
    const bounds={x:-2,y:-1,width:text.length*fontSize*1.2,height:lineHeight+2};
    display.graphics.beginFill(0xffffff).drawRect(bounds.x,bounds.y,bounds.width,bounds.height).endFill();
    made.push({text,display,bounds});
    return {display,bounds,ready:Promise.resolve()};
  }},track:job=>jobs.push(job),requestPublish(){}};
  const kit=createSnowKit(host,engine.stage);
  const box=rect(20,30,74,70),label=kit.label('风雪山神庙\nPlay on',{...box},{size:20,min:16,role:null,align:'center'});
  await Promise.all(jobs);
  const chinese=made.filter(({text})=>/[\u3400-\u9fff]/u.test(text)).map(({text})=>text);
  assert.ok(chinese.length>1,'CJK text wraps between characters');
  assert.equal(chinese.join(''),'风雪山神庙');
  const bounds=label.getBounds();
  assert.ok(bounds.width<=box.width+.01,JSON.stringify(bounds));
  assert.ok(bounds.height<=box.height+.01,JSON.stringify(bounds));
  assert.ok(Math.abs(bounds.x+bounds.width/2-box.width/2)<.5,JSON.stringify(bounds));
  assert.ok(Math.abs(bounds.y+bounds.height/2-box.height/2)<.5,JSON.stringify(bounds));
});

test('menu presses use native release handling and reject controls clipped during a press',async t=>{
  const engine=await createEngine({host:{surface:{},start(){},stop(){},async close(){},setTimeout(){return()=>{};}}});
  t.after(()=>engine.dispose());
  const scope=engine.createScope(),pointer=createPointerInput({engine,scope,width:240,height:120});
  const host={scope,pointer,game:{createAtlasLabel(){throw Error('Fixture does not draw a label');}},
    requestPublish(){},addSemantic(){},registerPainter(){return()=>{};}};
  let actions=0, ends=0, stamp=0;
  const tap=()=>actions++;
  const sample=(x,y,buttons)=>({globalX:x,globalY:y,buttons,timestamp:++stamp});
  const begin=(id,x,y)=>pointer.begin({...sample(x,y,1),pointerId:id,pointerType:'touch'});
  const press=createSnowKit(host,engine.stage).button({id:'ordinary',text:'',box:rect(10,10,50,48),onActivate:tap});
  press.node.on(pointer.events.end,()=>ends++);
  pointer.end(begin(1,20,20),sample(90,20,0));
  assert.equal(actions,0,'releasing outside must not activate');
  assert.equal(ends,1,'the native release remains observable on the control');
  assert.equal(press.control.pressed,false);
  pointer.end(begin(2,20,20),sample(20,20,0));
  assert.equal(actions,1,'releasing inside activates once');

  let clip=rect(0,60,100,60);
  const clipped=createSnowKit(host,engine.stage,{clip:()=>clip}).button({id:'clip',text:'',box:rect(10,65,50,48),onActivate:tap});
  const owned=begin(3,20,75);
  clip=rect(0,60,30,60);
  pointer.end(owned,sample(20,75,0));
  assert.equal(actions,1,'a partly exposed row cannot activate as its containing list changes');
  assert.equal(clipped.control.pressed,false);
});

test('the snow cover keeps priority over late menus without reindexing the stage',async t=>{
  const {createSnowBoot}=await import('../src/ui/boot.mjs');
  const {getDrawOrder}=await import('@egret/engine/display');
  const engine=await createEngine({host:{surface:{},start(){},stop(){},async close(){},setTimeout(){return()=>{};}}});
  t.after(()=>engine.dispose());
  const scope=engine.createScope(),stage=engine.stage;
  let tick;
  const boot=createSnowBoot({scope,stage,registerLayout:()=>()=>{},registerUpdate:fn=>{tick=fn;return()=>{};},requestPublish(){}},{covered:true});
  const cover=stage.getChildAt(0),menu=stage.addChild(scope.use(new Sprite()));
  assert.deepEqual(getDrawOrder(stage),[menu,cover]);
  tick(.1);
  assert.equal(stage.getChildIndex(menu),1);
  boot.finish();
  assert.equal(cover.visible,false);
  assert.equal(cover.touchChildren,false);
  boot.dispose();
  assert.deepEqual(getDrawOrder(stage),[menu]);
});
