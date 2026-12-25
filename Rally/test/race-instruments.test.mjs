import assert from 'node:assert/strict';
import {test} from 'node:test';
import '../vendor/node-register.mjs';
const {createEngine,createAssetType,createAssetRef,createImageData2D,createTexture,DisplayObjectContainer}=await import('@egret/engine');
const {createPointerInput}=await import('@egret/engine/input');
const {createRaceHud,drivingLayout}=await import('../src/ui/race-hud.mjs');
const {createTrack}=await import('../src/track.mjs');
const {createRace}=await import('../src/sim.mjs');

test('driving targets fit a safe rect with cutouts and stay at least 44 CSS pixels wide',()=>{
  for(const [width,height,scale] of [[320,565,.92],[384,810,1],[420,760,1.02],[896,414,.92],[1100,550,1.25]]){
    const safe={x:33,y:14,width,height};
    const layout=drivingLayout({safe,scale});
    let previous=safe.x;
    for(const name of ['left','right','brake','item','drift']){
      const b=layout[name];
      assert.ok(b.x>previous&&b.x+b.width<=safe.x+width);
      assert.ok(b.y>=safe.y&&b.y+b.height<=safe.y+height);
      assert.ok(b.width*scale>=44&&b.height*scale>=44);
      previous=b.x+b.width;
    }
    assert.ok(layout.drift.width>=layout.item.width);
  }
});

async function fixture(t){
  const old=globalThis.OffscreenCanvas;
  // No browser or GPU in this test. Use fixed metrics for the one glyph page.
  globalThis.OffscreenCanvas=class {
    constructor(width,height){Object.assign(this,{width,height});}
    getContext(){return {measureText(){return {width:63};},strokeText(){},fillText(){}};}
  };
  const engine=await createEngine({host:{surface:{},start(){},stop(){},async close(){},setTimeout(){return()=>{};}}});
  const scope=engine.createScope(),raceLayer=scope.use(new DisplayObjectContainer());
  engine.stage.addChild(raceLayer);
  const safe={x:0,y:0,width:420,height:760},descriptions=new Map();
  const pointer=createPointerInput({engine,scope,...safe,capacity:8});
  t.after(async()=>{
    pointer.dispose();await engine.dispose();
    if(old===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=old;
  });
  let uploads=0;
  const game={async textureFromCanvas({width,height}){
    uploads++;
    const type=createAssetType('race-instruments-test',()=>true);
    const texture=createTexture(createImageData2D({width,height,pixels:new Uint8Array(width*height*4)}));
    engine.assets.register(type,{load:async()=>texture,dispose:()=>texture.dispose()});
    return scope.use(await engine.assets.acquire(createAssetRef(type,'page')));
  }};
  const host={scope,game,raceLayer,pointer,metrics:()=>({screen:safe,safe,scale:1,touch:true}),
    addSemantic:node=>descriptions.set(node.id,node.describe),registerLayout:()=>()=>{},requestPublish(){}};
  const track=createTrack(),race=createRace({track,entries:[{racer:1,human:false},{racer:0,human:true}]});
  const hud=await createRaceHud(host,track);
  hud.startRace();hud.setTouchAvailable(true);hud.setRacePauseAvailable(true);
  const step=dt=>hud.update(race,{reducedMotion:true},dt);
  return {hud,race,step,describe:id=>descriptions.get('race-hud:'+id)(),uploads:()=>uploads};
}

test('one clean exit produces one translated callout, with no second boost notice or leftover after restart',async t=>{
  const {hud,race,step,describe,uploads}=await fixture(t);
  const eventPair=kart=>[{type:'apex',kart},{type:'boost',source:'apex',kart}];
  const pair=eventPair(race.human.index);
  hud.consume(eventPair(0),race);step(.02);
  assert.equal(hud.snapshot().apex,'');
  hud.consume(pair,race);step(.02);
  assert.equal(hud.snapshot().apex,'完美切弯！');
  assert.equal(describe('apex').hidden,false);
  assert.deepEqual(hud.snapshot().popups,[]);
  hud.setSuspended(true);step(3);hud.setLanguage('en');
  assert.equal(describe('apex').name,'Perfect apex!');
  hud.setSuspended(false);step(1.2);
  assert.equal(hud.snapshot().apex,'');
  assert.equal(describe('apex').hidden,true);
  hud.consume(pair,race);step(.01);hud.startRace();step(.01);
  assert.equal(describe('apex').hidden,true);
  assert.equal(uploads(),1);
});

test('drift stages, release and turbo reuse their native glyph page and translated labels',async t=>{
  const {hud,race,step,describe,uploads}=await fixture(t);
  const {human}=race;
  human.drifting=true;
  for(const [level,name] of ['漂移蓄能','一档','二档','三档'].entries()){
    human.driftLevel=level;human.driftCharge=level+0.2;step(.03);
    const {drift}=hud.snapshot();
    assert.equal(drift.title,name);assert.equal(drift.visible,true);
    assert.equal(drift.hint,level?'松开漂移加速':'');
  }
  hud.setLanguage('en');
  assert.match(describe('drift-status').name,/Tier 3.*Release drift to boost/);
  human.drifting=false;human.driftLevel=0;human.driftCharge=0;
  hud.consume([{type:'turbo',kart:human.index,level:3}],race);step(.1);
  assert.equal(hud.snapshot().drift.title,'Ultra turbo!');
  step(.75);
  assert.equal(describe('drift-status').hidden,true);
  const changes=hud.snapshot().font.geometryChanges;
  for(let i=0;i<120;i++)step(1/60);
  assert.equal(hud.snapshot().font.geometryChanges,changes);
  assert.equal(uploads(),1);
});

test('time trial replaces place and items with the sector and gap, restoring normal controls on the next grid',async t=>{
  const {hud,race,step,describe,uploads}=await fixture(t);
  race.trial=true;
  const data=race.trialData={sector:1,apexCount:0,apexTotal:8,previousBest:null,delta:null};
  step(1/60);
  assert.equal(hud.snapshot().lap,'计时赛');
  assert.equal(describe('place').hidden,true);
  assert.equal(describe('sector').name,'赛段 1/3');
  assert.equal(describe('comparison').name,'完美切弯 0/8');
  assert.equal(describe('item').hidden,true);
  assert.equal(describe('item-status').hidden,true);
  assert.equal(describe('pause').hidden,false);
  const buttons=hud.snapshot().touchControls;
  assert.equal(Object.values(buttons).filter(c=>c.available).length,5);
  assert.ok(buttons.brake.x+buttons.brake.width<buttons.drift.x);
  data.apexCount=1;step(.01);
  assert.equal(describe('comparison').name,'完美切弯 1/8');
  data.sector=2;data.lastSplit={time:17.28,sector:1,delta:null};
  hud.consume([{type:'split',kart:race.human.index,...data.lastSplit}],race);step(.01);
  assert.equal(describe('comparison').name,'上段用时 0:17.28');
  assert.equal(describe('sector').name,'赛段 2/3');
  assert.equal(hud.snapshot().popups.length,1);
  hud.setLanguage('en');
  assert.equal(describe('sector').name,'Sector 2/3');
  assert.match(hud.snapshot().popups[0],/Sector 1 +0:17.28/);
  data.lastSplit=null;data.previousBest=61.24;step(.01);
  assert.equal(describe('comparison').name,'Best 1:01.24');
  data.delta=-1.24;data.lastSplit={time:17.28,sector:2,delta:2};step(.01);
  assert.equal(describe('comparison').name,'vs best -1.24s','cumulative gap wins over individual sector gap');
  data.delta=1.23;step(.01);
  assert.equal(describe('comparison').name,'vs best +1.23s');
  data.delta=-.001;step(.01);
  assert.equal(describe('comparison').name,'vs best 0.00s');
  hud.setLanguage('zh');data.delta=-.54;step(.01);
  assert.equal(describe('comparison').name,'对比纪录 -0.54秒');
  const changes=hud.snapshot().font.geometryChanges;
  for(let i=0;i<60;i++)step(1/60);
  assert.equal(hud.snapshot().font.geometryChanges,changes);
  hud.endRace();race.trial=false;hud.startRace();step(.01);
  assert.equal(describe('item').hidden,false);
  assert.equal(describe('place').hidden,false);
  assert.equal(describe('comparison').hidden,true);
  assert.equal(describe('sector').hidden,true);
  assert.equal(uploads(),1);
});

test('trial readouts fit the shared atlas and all course projections follow the new circuit without replacing the marker pool',async t=>{
  const {TRIAL_TEXT}=await import('../src/ui/race-trial.mjs');
  const {raceGlyphs}=await import('../src/ui/race-font.mjs');
  const {mapProjection,MAP_SIZE,createRaceMinimap}=await import('../src/ui/race-map.mjs');
  const letters=new Set(raceGlyphs());
  for(const ch of '+'+Object.values(TRIAL_TEXT).flatMap(l=>Object.values(l)).join(''))assert.ok(letters.has(ch),ch);
  const {hud,race,step}=await fixture(t);
  const engine=await createEngine({host:{surface:{},start(){},stop(){},async close(){},setTimeout(){return()=>{};}}});
  t.after(()=>engine.dispose());
  const scope=engine.createScope(),parent=scope.use(new DisplayObjectContainer());
  engine.stage.addChild(parent);
  const courses=['jiangnan','longjing','qiantang','jiangnan'].map(id=>createTrack(id));
  const map=createRaceMinimap(parent,scope,courses[0]),{root}=map;
  const children=Array.from({length:root.numChildren},(_,i)=>root.getChildAt(i));
  const pointer=children.at(-1),ghost=children[1];
  for(const track of courses){
    hud.setTrack(track);map.setTrack(track);
    race.track=track;step(.01);
    assert.equal(hud.snapshot().track,track.id);
    const point=track.sample(.24*track.length,0,{}),other=track.sample(.8*track.length,0,{});
    const projection=mapProjection(track,MAP_SIZE,13);
    map.update({trial:true,trialData:{ghost:other},human:point,karts:[point]});
    assert.equal(pointer.visible,true);assert.equal(ghost.visible,true);
    assert.equal(pointer.x,projection.x(point.x));assert.equal(pointer.y,projection.y(point.z));
    assert.equal(ghost.x,projection.x(other.x));assert.equal(ghost.y,projection.y(other.z));
    map.update({trial:true,trialData:{ghost:null},human:point,karts:[point]});
    assert.equal(ghost.visible,false);
    map.update({trial:false,human:point,karts:[point,{...other,racer:0}]});
    assert.equal(ghost.visible,true);
    assert.equal(root.numChildren,children.length);
    children.forEach((child,i)=>assert.equal(root.getChildAt(i),child));
  }
});

test('live hints distinguish item use, steering, drift charge and boost with no new atlas',async t=>{
  const {hud,race,step,describe,uploads}=await fixture(t);
  race.state='race';
  race.give(race.human,'chili3');step(.03);
  hud.consume([{type:'item',item:'chili3',kart:race.human.index}],race);
  assert.equal(hud.snapshot().banner,'分三次加速');
  assert.equal(hud.snapshot().itemHint,'点右下道具');
  assert.match(describe('item-status').name,/三连辣椒.*点右下道具/);
  assert.equal(hud.snapshot().drift.hint,'转向 + 按住漂移');
  race.human.driftReady=true;step(.03);
  assert.match(hud.snapshot().drift.hint,/44/);
  race.human.speed=22;step(.03);
  assert.equal(hud.snapshot().drift.hint,'现在转向');
  race.human.boost=1;race.human.boostDuration=1.6;step(.03);
  assert.equal(hud.snapshot().drift.title,'加速中');
  hud.setLanguage('en');
  assert.equal(hud.snapshot().itemHint,'Tap item below');
  assert.equal(hud.snapshot().drift.hint,'Time left');
  race.human.item=undefined;step(.03);
  assert.equal(hud.snapshot().itemHint,'');
  assert.equal(uploads(),1);
});
