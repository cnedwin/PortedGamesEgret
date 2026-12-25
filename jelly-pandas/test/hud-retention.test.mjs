import assert from 'node:assert/strict';
import test from 'node:test';
import '../vendor/node-register.mjs';
const { createEngine, DisplayObjectContainer, Sprite, createAssetType, createAssetRef, createTexture, createImageData2D } = await import('@egret/engine');
const { createPointerInput } = await import('@egret/engine/input');
const { createUiSemantics } = await import('@egret/engine/ui/semantics');
const { parseBitmapFont } = await import('@egret/engine/bitmapfont');
const { createTouchUi } = await import('../src/ui/touch.mjs');
const { createPlayHud } = await import('../src/ui/play-hud.mjs');

const size = (width,height) => ({width,height,scale:1,safe:{x:0,y:0,width,height}});
const locale = {lang:'en',zh:()=>false,t:key=>key,name:def=>def.en};
async function fixture(t) {
  const engine = await createEngine({host:{surface:{},start(){},stop(){},async close(){},setTimeout(){return ()=>{};}}});
  const scope = engine.createScope(), screen = size(932,320);
  const root = engine.stage.addChild(scope.use(new DisplayObjectContainer()));
  const semantics = createUiSemantics();
  // Use real stage geometry, contacts and bitmap counters. Supply fixed text
  // metrics in place of a browser's font provider.
  const label = async () => {
    const display = scope.use(new Sprite()), bounds = {x:0,y:0,width:30,height:12};
    display.graphics.beginFill(0xffffff).drawRect(0,0,30,12).endFill();
    return {display,bounds,ready:Promise.resolve(),set(){},dispose(){}};
  };
  const game = {scope, screen, invalidate(){}, createLabel:label, createAtlasLabel:label,
    async createGlyphFont({characters,fontSize}) {
      const w=characters.length*24, h=40;
      const font=parseBitmapFont({info:{face:'hud',size:fontSize},common:{lineHeight:h,base:30,scaleW:w,scaleH:h},
        pages:['hud'],chars:[...characters].map((c,i)=>({id:c.codePointAt(0),x:i*24,y:0,width:24,height:h,xoffset:0,yoffset:0,xadvance:24,page:0}))});
      const type = createAssetType('digits',()=>true);
      engine.assets.register(type,{load:async()=>createTexture(createImageData2D({width:w,height:h,pixels:new Uint8Array(w*h*4)})),dispose:texture=>texture.dispose()});
      return {font,pages:[scope.use(await engine.assets.acquire(createAssetRef(type,'hud')))]};
    }
  };
  const get = id => semantics.publish().nodes.find(n=>n.id===id);
  t.after(async()=>{semantics.dispose();await engine.dispose();});
  return {engine,game,root,semantics,get};
}

test('a moving thumb retains both circle meshes and jump feedback publishes its updated outline', async t => {
  const {engine,game,root,semantics,get} = await fixture(t);
  const pointer=game.pointer=createPointerInput({engine,scope:game.scope,width:932,height:320});
  let changes=0;
  const ui=await createTouchUi({game,root,semantics,t:locale.t,onChanged:()=>changes++},
    {bindTouchReset:()=>()=>{},touchMovement(){},touchAction(){},cancelTouchAction(){}});
  try {
    ui.setActive(true);
    const stick=root.getChildAt(0), ring=stick.getChildAt(0), thumb=stick.getChildAt(1);
    const {x,y,width,height}=get('touch-move').bounds;
    const center={globalX:x+width/2,globalY:y+height/2};
    const session=pointer.begin({...center,pointerType:'touch',pointerId:7,buttons:1,timestamp:1});
    const clears=[ring,thumb].map(s=>t.mock.method(s.graphics,'clear').mock);
    const start=thumb.x;
    pointer.move(session,{...center,globalX:center.globalX+15,buttons:1,timestamp:2});
    assert.ok(thumb.x>start);
    pointer.move(session,{...center,globalX:center.globalX-15,buttons:1,timestamp:3});
    assert.ok(thumb.x<start);
    assert.deepEqual(clears.map(c=>c.callCount()),[0,0]);
    pointer.end(session,{...center,buttons:0,timestamp:4});
    assert.equal(thumb.x,start);
    assert.deepEqual(clears.map(c=>c.callCount()),[1,0]);
    const normal=get('touch-jump').bounds, before=changes;
    ui.update({grounded:false,rebound:.1});
    assert.ok(changes>before);
    assert.ok(get('touch-jump').bounds.width>normal.width);
    ui.update({grounded:false,rebound:0});
    assert.deepEqual(get('touch-jump').bounds,normal);
    ui.layout(size(390,760));
    assert.ok(get('touch-move').bounds.width>width);
    assert.deepEqual(clears.map(c=>c.callCount()),[2,1]);
  } finally {ui.dispose();pointer.dispose();}
});

test('fractional healing still redraws, whole HP changes publish and upgrades only reflow the inventory', async t => {
  const {game,root,semantics,get} = await fixture(t);
  let changes=0, redraws=0;
  game.invalidate=()=>redraws++;
  const hud=await createPlayHud(game,{root,semantics,locale,onChanged:()=>changes++,onError:assert.fail});
  const p={human:true,skin:0,hp:51.1,maxHp:100,stamina:2.5,toys:[{id:0,level:1}],charms:new Map()};
  const sim={state:'play',pandas:[p],t:7,bossTimes:[80],bossIndex:0,xp:20,xpNeed:30,level:2,kills:1};
  hud.start();hud.update(sim,7,true);
  await Promise.resolve();
  const before=get('jelly-party-0').name;
  changes=redraws=0;
  p.hp=51.2;hud.update(sim,7.1,true);
  assert.ok(redraws>0);assert.equal(changes,0);
  p.hp=52.1;hud.update(sim,7.2,true);
  assert.ok(changes>0);assert.notEqual(get('jelly-party-0').name,before);
  const clears=t.mock.method(root.getChildAt(0).graphics,'clear').mock;
  const initial=get('jelly-build');
  p.toys[0].level++;hud.update(sim,7.3,true);
  assert.notEqual(get('jelly-build').name,initial.name);
  p.toys.push({id:1,level:1});hud.update(sim,7.4,true);
  assert.ok(get('jelly-build').bounds.x<initial.bounds.x);
  assert.equal(clears.callCount(),0,'inventory changes do not reconstruct the full-screen vignette');
  hud.layout(size(390,760));
  assert.ok(get('jelly-build').bounds.y>initial.bounds.y);
});

test('HUD reuses native text for repeating callouts and tips, with bounded slots and fresh locale and colour', async t => {
  const {game,root,semantics}=await fixture(t);
  const original=game.createAtlasLabel,labels=[],writes=[];
  let resolve;
  const delayed=new Promise(done=>{resolve=done;});
  game.createAtlasLabel=async options=>{
    const native=await original(options);
    const item={...native,...options,set(next){
      Object.assign(item,next);
      item.ready=next.text==='delayed'?delayed:Promise.resolve();
      writes.push(next);
    }};
    labels.push(item);
    return item;
  };
  const language={...locale};
  const hud=await createPlayHud(game,{root,semantics,locale:language,onChanged(){},onError:assert.fail});
  const announcements=labels.filter(x=>x.fontSize===46);
  const visible=()=>announcements.filter(x=>x.display.visible).map(x=>x.text);
  assert.equal(announcements.length,4);
  hud.start();
  for(const text of ['burst','drum','burst','drum']){
    hud.say(text,1,2,'good');
    await Promise.resolve();
    assert.deepEqual(visible(),[text]);
  }
  assert.equal(writes.length,2);
  hud.say('drum',1,2,'danger');
  await Promise.resolve();
  assert.notEqual(writes[1].color,writes[2].color);
  language.lang='zh';
  hud.say('drum',1,2,'danger');
  await Promise.resolve();
  assert.equal(writes[3].locale,'zh');
  const count=labels.length;
  hud.say('delayed',1);
  hud.say('newer',1);
  await Promise.resolve();
  resolve();
  await Promise.resolve();
  assert.deepEqual(visible(),['newer']);
  for(let i=0;i<35;i++)hud.say('bonus '+i,1);
  await Promise.resolve();
  assert.deepEqual(visible(),['bonus 34']);
  assert.equal(labels.length,count);

  const human={human:true,skin:0,hp:100,maxHp:100,stamina:2.5,toys:[],charms:new Map()};
  const run={trail:[],count:0,until:0,chains:3,goal:5,score:0};
  const sim={state:'play',pandas:[human],t:7,bossTimes:[80],bossIndex:0,xp:20,xpNeed:30,level:2,kills:1,lantern:run};
  for(const drum of [true,false,true,false]){
    run.drum=drum;
    hud.update(sim,7,true);
    await Promise.resolve();
  }
  assert.equal(writes.filter(x=>x.text==='Hit the drum to bounce').length,1);
  assert.equal(writes.filter(x=>x.text==='5 lights per set · survive').length,1);
  const lanterns=Array.from({length:root.numChildren},(_,i)=>root.getChildAt(i))
    .map(node=>node.getChildByName?.('lantern-progress')).find(Boolean);
  const halos=Array.from({length:5},(_,i)=>lanterns.getChildAt(i+1).getChildAt(0));
  const lit=()=>halos.filter(lamp=>lamp.visible).length;
  assert.equal(lit(),0);
  Object.assign(human,{x:0,z:0,tricks:{}});
  Object.assign(run,{trail:[{x:1,z:2}],count:2});
  hud.update(sim,7,true);
  assert.equal(lit(),2);
  Object.assign(run,{trail:[],count:0,until:8});
  hud.update(sim,7,true);
  assert.equal(lit(),5);
  sim.t=8;
  hud.update(sim,8,true);
  assert.equal(lit(),0);
  assert.equal(labels.length,count);
});

test('first-run coach clears all native action areas, including narrow and scaled landscape',async t=>{
  const {game,root,semantics,get,engine}=await fixture(t);
  const hud=await createPlayHud(game,{root,semantics,locale,onError:assert.fail});
  const pointer=game.pointer=createPointerInput({engine,scope:game.scope,width:960,height:540});
  const ui=await createTouchUi({game,root:root.addChild(game.scope.use(new DisplayObjectContainer())),semantics,t:locale.t,onChanged(){}},
    {bindTouchReset:()=>()=>{},touchMovement(){},touchAction(){},cancelTouchAction(){}});
  const human={human:true,grounded:true,skin:0,hp:100,maxHp:100,stamina:2.5,tricks:{},toys:[],charms:new Map()};
  const sim={state:'play',pandas:[human],t:1,bossTimes:[300],bossIndex:0,xp:0,xpNeed:20,level:1,kills:0};
  try {
    ui.setActive(true);hud.start();hud.setTouch(true);hud.update(sim,1,true);
    for(const [w,h,scale] of [[480,320,1],[320,180,1],[390,760,1],[960,540,1/3],[960,540,.5],[960,540,.75],[960,540,1]]){
      const display={...size(w,h),scale};hud.layout(display);ui.layout(display);hud.update(sim,1,true);
      const guide=get('jelly-lesson');
      assert.ok(!guide.hidden && /bump/i.test(guide.name));
      const a=guide.bounds;
      if(w>h && h*scale<287) assert.ok(a.y>h*.55,'tiny landscape keeps the centre clear');
      assert.ok(a.x>=0 && a.y>=0 && a.x+a.width<=w && a.y+a.height<=h,JSON.stringify({a,w,h,scale}));
      for(const key of ['move','jump','slam','roll','pause']){
        const b=get('touch-'+key).bounds;
        assert.ok(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y,JSON.stringify({w,h,scale,key,a,b}));
      }
    }
  } finally {ui.dispose();pointer.dispose();}
});
