import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';

const {createEngine,createAssetType,createAssetRef,createImageData2D,createTexture,isTexture,Sprite}=await import('@egret/engine');
const {decodeSRGBByte}=await import('@egret/contracts');
const {parseBitmapFont}=await import('@egret/engine/bitmapfont');
const {battleNumbers}=await import('../src/ui/numbers.mjs');
const sans='PingFang SC, Microsoft YaHei, Helvetica, sans-serif';
const opt={font:sans};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' ≠ '+b);

// A fixed cell fixture stands in for browser font rasterization. Parse the
// font and manage textures, meshes and Scope through public engine APIs.
async function setup(t){
  const engine=await createEngine({host:{surface:{},now:()=>performance.now(),close(){},
    setTimeout(fn,ms){const timer=setTimeout(fn,ms);return ()=>clearTimeout(timer)}}});
  t.after(()=>engine.dispose());
  const scope=engine.createScope(),labels=scope.use(new Sprite());
  const type=createAssetType('test.number-page',isTexture);
  const stats={pages:0};
  let texture,ready;
  engine.assets.register(type,{async load(){return texture},dispose(t){t.dispose()}});
  async function fixture({characters,fontSize:size,fontFamilies}){
    const width=32*characters.length,height=60;
    const chars=Array.from(characters,(c,i)=>({id:c.codePointAt(0),x:32*i,y:0,
      width:32,height,xoffset:0,yoffset:0,xadvance:32,page:0}));
    const font=parseBitmapFont({info:{face:fontFamilies[0],size},
      common:{lineHeight:height,base:size,scaleW:width,scaleH:height},pages:['digits'],chars});
    texture=createTexture(createImageData2D({width,height,pixels:new Uint8Array(width*height*4)}));
    const lease=scope.use(await engine.assets.acquire(createAssetRef(type,'page-'+ ++stats.pages)));
    return {font,pages:[lease]};
  }
  const browser={createGlyphFont(options){
    stats.options=options;
    return ready=fixture(options);
  }};
  const numbers=battleNumbers({browser,scope},labels,sans);
  return {scope,labels,numbers,stats,ready};
}

test('warm-up yields to game.text and numeric glyphs retain HUD baselines, tint and shadow',async t=>{
  const {scope,labels,numbers,stats,ready}=await setup(t);
  const hp=()=>numbers.draw('hp','124 / 266',151,39,14,0xffff00,{...opt,alpha:.9});
  numbers.begin();assert.equal(hp(),false);numbers.end();
  assert.equal(labels.numChildren,0);
  const {font}=await ready;
  assert.equal(stats.options.fontWeight,600);
  assert.deepEqual(stats.options.fontFamilies,sans.split(', '));
  numbers.begin();assert.equal(hp(),true);numbers.end();
  assert.equal(labels.numChildren,2);
  const shade=labels.getChildAt(0),face=labels.getChildAt(1);
  const mesh=face.getChildAt(0),dark=shade.getChildAt(0),lease=mesh.textureLease;
  assert.equal(lease,dark.textureLease);
  assert.equal(mesh.geometry.vertexCount,7*4); // spaces advance without drawing
  assert.deepEqual(mesh.geometry.lightColors.slice(0,4),[1,1,0,1]);
  assert.deepEqual(dark.geometry.lightColors.slice(0,3),[4,12,17].map(decodeSRGBByte));
  close(shade.x-face.x,1);close(shade.y-face.y,1.65);
  close(face.alpha,.9);close(shade.alpha,.9*.94);
  close(face.scaleX,14/font.size);close(face.y+face.scaleY*font.base,39+14*.375);
  const b=face.getBounds();
  close(face.x+(b.x+b.width/2)*face.scaleX,151);
  const geometry=mesh.geometry;
  numbers.begin();hp();numbers.end();
  assert.equal(mesh.geometry,geometry);
  scope.dispose();
  assert.ok(face.isDisposed&&mesh.isDisposed&&dark.isDisposed);
  assert.throws(()=>lease.value,{code:'ASSET_LEASE_RELEASED'});
  assert.equal(hp(),false);
});

test('1,500 changing values share one page across HUD slots, pauses and unsupported content',async t=>{
  const {labels,numbers,stats,ready}=await setup(t);
  await ready;
  const draw=text=>numbers.draw('dmg0',text,300,300,32,0xffe3a6,opt);
  numbers.begin();
  assert.ok(numbers.draw('ult-points','13 / 100',120,150,15,0x83ffe7,opt));
  assert.ok(numbers.draw('stopwatch','2 : 01',485,24,22,0xffcf82,opt));
  assert.ok(draw('−24×3'));numbers.end();
  const face=labels.getChildAt(5),mesh=face.getChildAt(0),lease=mesh.textureLease;
  for(let i=0;i<1500;i++){
    numbers.begin();
    assert.ok(draw((i%2?'+':'-')+i+'×2'));
    numbers.end();
  }
  assert.equal(labels.numChildren,6);
  assert.equal(face.getChildAt(0),mesh);
  assert.equal(mesh.textureLease,lease);
  assert.equal(stats.pages,1);
  assert.equal(new Set(stats.options.characters).size,17);
  assert.ok(face.visible&&!labels.getChildAt(0).visible);
  numbers.begin();assert.equal(draw('暴击'),false);numbers.end();
  assert.ok(!face.visible&&!labels.getChildAt(4).visible);
  numbers.begin();assert.ok(draw('−1'));numbers.end();
  assert.ok(face.visible);
  numbers.begin();numbers.end();
  assert.ok(!face.visible);
});

test('missing or rejected glyph support leaves soft labels available',async()=>{
  for(const browser of [{},{createGlyphFont:async()=>{throw Error('font not ready')}}]){
    const numbers=battleNumbers({browser,scope:{state:'open'}},{},sans);
    await new Promise(resolve=>setImmediate(resolve));
    numbers.begin();assert.equal(numbers.draw('hp','36 / 120',151,39,14,0xffffff,opt),false);numbers.end();
  }
});
