import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
const {Sprite}=await import('@egret/engine');
const {createMenuArt}=await import('../src/view/menu-art.mjs');

test('native menu ink respects scroll clips, draws once, and never owns the pointer',()=>{
  const layer=new Sprite(), art=createMenuArt(layer);
  const bounds={'menu-panel':{x:15,y:40,width:356,height:568},'title-heading':{x:32,y:88,width:322,height:70},
    'page-scroll':{x:32,y:167,width:322,height:357},road:{x:32,y:167,width:158,height:48},
    ring:{x:32,y:520,width:322,height:4}};
  const v={visible:true,visibleRect:key=>bounds[key],rect:key=>bounds[key]};
  const initial=art.update(v,{kind:'title',help:false},'zh');
  assert.ok(initial);assert.equal(initial.touchEnabled,false);
  assert.ok(initial.getBounds().width>=285);
  assert.equal(art.update(v,{kind:'title',help:false},'zh'),initial);
  art.clear();assert.ok(!initial.parent);
  assert.equal(art.update(null,null,'zh'),null);
  assert.equal(art.update(v,{kind:'loading'},'zh'),null);
});

test('campaign journey and service seal redraw only when their scroll area changes',()=>{
  const layer=new Sprite(), art=createMenuArt(layer),offset={offset:0};
  const rect={x:20,y:120,width:560,height:52},clip={...rect,height:400};
  const v={visible:true,visibleRect:id=>id==='page-scroll'?clip:rect,scroll:()=>offset};
  const page={kind:'card',journey:{total:3,at:1,seal:'swift'}};
  const journey=art.update(v,page,'en');
  assert.ok(journey);
  assert.equal(journey.touchEnabled,false);
  assert.ok(journey.getBounds().width>240);
  art.clear();
  assert.ok(art.update(v,{kind:'career',insignia:[{name:'icon-ring',key:'ring',held:true}]},'zh'));
  assert.equal(layer.numChildren,1);
  art.clear();
  assert.equal(layer.numChildren,0);
});

test('expanded phone menus keep the compact heading and align ink to the Stage',()=>{
  const layer=new Sprite();layer.x=124;layer.y=12;
  const art=createMenuArt(layer);
  const v={visible:true,rect:()=>({height:42}),visibleRect:key=>({
    'title-heading':{x:20,y:12,width:350,height:62},
    'page-scroll':{x:20,y:80,width:350,height:250}
  })[key]};
  const node=art.update(v,{kind:'title'},'zh');
  assert.equal(node.x,-124);assert.equal(node.y,-12);
  assert.equal(node.getBounds().width,0);
  art.clear();
});
