import assert from 'node:assert/strict';
import {test} from 'node:test';
import '../vendor/node-register.mjs';
const {createEngine,Sprite}=await import('@egret/engine');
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
