import assert from 'node:assert/strict';
import {test} from 'node:test';
import '../vendor/node-register.mjs';

const {createEngine,Sprite,createAssetType,createAssetRef,createImageData2D,createTexture,isTexture}=await import('@egret/engine');
const {parseBitmapFont}=await import('@egret/engine/bitmapfont');
const {createHudCounters}=await import('../src/ui/hud-counters.mjs');

test('one Egret glyph page renders changing bearings and distances and closes with the HUD',async t=>{
  const engine=await createEngine({host:{surface:{},now:()=>performance.now(),close(){},
    setTimeout(fn,ms){const timer=setTimeout(fn,ms);return ()=>clearTimeout(timer);}}});
  t.after(()=>engine.dispose());
  const scope=engine.createScope(),layer=scope.use(new Sprite()),originals=[];
  const type=createAssetType('test.station-counters',isTexture);
  const width=512,height=48;
  engine.assets.register(type,{
    async load(){return createTexture(createImageData2D({width,height,pixels:new Uint8Array(width*height*4)}));},
    dispose(texture){texture.dispose();},
  });
  let pages=0, ready;
  async function glyphs({characters,fontSize:size}){
    const chars=Array.from(characters,(ch,i)=>({id:ch.codePointAt(0),x:36*i,y:0,width:36,height,
      xoffset:0,yoffset:0,xadvance:36,page:0}));
    const font=parseBitmapFont({info:{face:'sans-serif',size},common:{lineHeight:height,base:size,
      scaleW:width,scaleH:height},pages:['numbers'],chars});
    const ref=scope.use(await engine.assets.acquire(createAssetRef(type,'atlas-'+ ++pages)));
    return {font,pages:[ref]};
  }
  const counters=createHudCounters({scope,browser:{createGlyphFont(o){return ready=glyphs(o);}},
    text(text){const node={text,visible:true};originals.push(node);return node;}});
  const angle=counters.create('000°',{layer,size:11,color:0xffffff,y:46});
  const distance=counters.create('',{layer,size:15,color:0xffffff,y:18});
  angle.text='010°';
  assert.equal(originals[0].text,'010°');
  await ready;
  assert.equal(layer.numChildren,2);
  assert.ok(originals.every(n=>!n.visible));
  const first=layer.getChildAt(0),x=first.x;
  for(let i=0;i<360;i++){
    angle.text=String(i).padStart(3,'0')+'°';
    distance.text=(i%75)+' m';
  }
  assert.equal(layer.getChildAt(0),first);
  assert.equal(first.x,x);
  assert.ok(first.x<0&&layer.getChildAt(1).x<0);
  assert.equal(pages,1);
  counters.dispose();
  assert.equal(layer.numChildren,0);
  scope.dispose();
});

test('font refusal keeps the original native text live',async()=>{
  const original={visible:true};
  const counters=createHudCounters({browser:{createGlyphFont:async()=>{throw Error('unavailable');}},text:()=>original});
  const counter=counters.create('000°',{});
  await Promise.resolve();
  counter.text='359°';
  assert.equal(original.text,'359°');
  assert.ok(original.visible);
  counters.dispose();
});
