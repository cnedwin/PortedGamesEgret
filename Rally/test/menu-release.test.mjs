// Route real pointer contacts through the same menu controls as the game.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
const { createEngine, DisplayObjectContainer } = await import('@egret/engine');
const { createPointerInput } = await import('@egret/engine/input');
const { createRallyKit } = await import('../src/ui/kit.mjs');

test('native menu controls reject out-of-bounds release without losing keyboard/semantic activation',async()=>{
  const engine=await createEngine({host:{surface:{},start(){},stop(){},async close(){},setTimeout(){return()=>{};}}});
  const scope=engine.createScope(),input=createPointerInput({engine,scope,width:200,height:100});
  // Empty visual labels need no atlas. Semantic names and control wiring still come from the game.
  const before=globalThis.OffscreenCanvas;
  globalThis.OffscreenCanvas=class {getContext(){return null;}};
  try {
    const parent=scope.use(new DisplayObjectContainer()),semantics=new Map();
    engine.stage.addChild(parent);
    const kit=createRallyKit({pointer:input,scope,requestPublish(){},registerPainter:()=>()=>{},
      addSemantic:node=>semantics.set(node.id,node)},parent);
    const rect=x=>({x,y:0,width:40,height:40});
    let activations=0,observedEnds=0;
    const button=kit.action({id:'start',text:'',name:'Start',rect:rect(0),onActivate(){activations++;}});
    const action=button.control;
    const toggle=kit.toggle({id:'sound',text:'',name:'Sound',rect:rect(50),checked:false}).control;
    const choice=kit.choice({id:'driver',name:'Driver',items:[
      {key:'a',name:'A',text:'',rect:rect(100)},{key:'b',name:'B',text:'',rect:rect(150)}
    ],selected:'a'}).control;
    scope.use({dispose:button.node.on(input.events.end,()=>observedEnds++)});
    let clock=0;
    const begin=(x,y,id)=>input.begin({pointerId:id,pointerType:'touch',globalX:x,globalY:y,buttons:1,timestamp:++clock});
    const move=(s,x,y)=>input.move(s,{globalX:x,globalY:y,buttons:1,timestamp:++clock});
    const end=(s,x,y)=>input.end(s,{globalX:x,globalY:y,buttons:0,timestamp:++clock});
    const cancel=s=>input.cancel(s,'viewport');
    for(const [i,x] of [5,55,155].entries()){
      const s=begin(x,5,i+1);move(s,x,75);end(s,x,75);
    }
    assert.equal(activations,0);assert.equal(action.pressed,false);
    assert.equal(toggle.checked,false);assert.equal(toggle.pressed,false);
    assert.equal(choice.selected,'a');
    assert.equal(observedEnds,1,'outside releases remain visible to other native listeners');

    // A refused contact cannot retire or activate the owner's pending press.
    const owner=begin(5,5,4),second=begin(5,6,5);
    end(second,90,90);assert.equal(action.pressed,true);assert.equal(activations,0);
    move(owner,5,60);move(owner,5,8);end(owner,5,8);
    assert.equal(activations,1);assert.equal(action.pressed,false);

    let s=begin(55,5,6);end(s,55,5);assert.equal(toggle.checked,true);
    s=begin(155,5,7);end(s,155,5);assert.equal(choice.selected,'b');
    // Exercise the actual semantic bindings after an outside release.
    semantics.get('rally-ui:start').onActivate();assert.equal(activations,2);
    semantics.get('rally-ui:sound').onActivate();assert.equal(toggle.checked,false);
    semantics.get('rally-ui:driver:a').onActivate();assert.equal(choice.selected,'a');
    // The native cancellation path remains intact.
    s=begin(5,5,8);cancel(s);assert.equal(action.pressed,false);assert.equal(activations,2);
  }finally{
    if(before===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=before;
    input.dispose();await engine.dispose();
  }
});
