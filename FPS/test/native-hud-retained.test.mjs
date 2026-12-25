import assert from 'node:assert/strict';
import { register } from 'node:module';
import { test } from 'node:test';

register('../tools/egret-resolve.mjs', import.meta.url);
const { DisplayObject, Sprite } = await import('@egret/engine');
const { createPerspectiveCamera3D } = await import('@egret/engine/world3d');
const { createCombatHud } = await import('../src/ui/hud.mjs');
const { createGame } = await import('../src/sim.mjs');

function fixture() {
  // Real engine display objects and graphics record actual changed writes. A
  // lightweight Play facade omits browser rendering and the unrelated cards.
  const menu={};
  const changes = { visible:0, clear:0, writes:0 }, ui = new Sprite();
  const tracked=['visible','alpha','x','y','rotation'].map(key=>[key,Object.getOwnPropertyDescriptor(DisplayObject.prototype,key)]);
  const make = parent => {
    const node = new Sprite();parent.addChild(node);
    for(const [key,descriptor] of tracked)Object.defineProperty(node,key,{
      configurable:true,get(){return descriptor.get.call(this);},
      set(value){
        changes.writes++;
        if(key==='visible'&&descriptor.get.call(this)!==value)changes.visible++;
        descriptor.set.call(this,value);
      }
    });
    const clear = node.graphics.clear.bind(node.graphics);
    node.graphics.clear = () => {changes.clear++;return clear();};
    return node;
  };
  const screen={x:0,y:0,width:960,height:540};
  const play={ui,screen,safe:screen,orientation:'landscape',browser:{screen:{scale:1}},scope:{use(){}},
    hints:()=>({set(){},dispose(){}}),sprite:(_,parent=ui)=>make(parent),
    text:(text,options)=>{if(text==='N')menu.map=options.layer;const node=make(options.layer??ui);node.text=text;node.x=options.x??0;node.y=options.y??0;return node;},
    show:(view,config)=>{Object.assign(menu,{view,...config});return {show(){},hide(){},close(){}};},remove:node=>node.parent?.removeChild(node)};
  const game=createGame({seed:7}),p=game.player,target=game.terminals[0];
  const yaw=-Math.atan2(target.x-p.x,-(target.z-p.z));
  const camera=createPerspectiveCamera3D({fov:70,aspect:960/540,near:.03,far:460});
  camera.setPosition(p.x,p.y+p.eye,p.z).lookAt(target.x,1.7,target.z);
  const eye={x:p.x,y:p.y+p.eye,z:p.z,yaw,pitch:0,fov:70,aspect:960/540};
  const hud=createCombatHud(play,{camera,stage:null,settings:{lang:'zh'}});hud.setVisible(true);
  hud.update(game,0,eye);assert(hud.snapshot().markerCount>0);
  changes.writes=changes.visible=changes.clear=0;
  return{hud,game,eye,changes,play,menu};
}

test('stationary HUD markers retain native visibility without a hide/show cycle on every update',()=>{
  const {hud,game,eye,changes}=fixture();
  hud.update(game,0,eye);
  assert.equal(changes.visible,0,'unchanged visible compass markers do not publish false then true');
  assert.equal(changes.clear,0);
});

test('changing one retained HUD shape does not rebuild the other invisible/unchanged shape',()=>{
  const {hud,game,eye,changes}=fixture();
  const gap=hud.snapshot().state.gap;
  game.weapons[game.player.weapon].heat=1;
  hud.update(game,0,eye);
  assert.notEqual(hud.snapshot().state.gap,gap,'fixture changes the existing displayed spacing');
  assert.equal(changes.clear,1,'only changing crosshair geometry is regenerated');
});

test('transient feedback draws immediately on appearance and can hide without rebuilding retained shapes',()=>{
  const {hud,game,eye,changes}=fixture();
  hud.handle({type:'shot',enemy:true,killed:true});
  hud.update(game,0,eye);
  assert(hud.snapshot().state.hitLeft>0);
  assert.equal(changes.clear,1,'the newly visible feedback shape is drawn immediately');
  changes.clear=0;
  hud.update(game,.4,eye);
  assert.equal(hud.snapshot().state.hitLeft,0);
  assert.equal(changes.clear,0,'expiry is only a visibility change');
});

test('touch HUD frees the center, separates the clock and wraps radio messages above the lower edge',async()=>{
  const {planView}=await import('@egret/engine/web/view');
  const {hudTextWidth}=await import('../src/ui/hud-state.mjs');
  const {TEXT}=await import('../src/text.mjs');
  const {hud,game,eye,play,menu}=fixture();
  hud.setTouch(true);
  for(const lang of ['zh','en'])for(const width of [720,800,1016]){
    hud.setLanguage(lang);
    const safe={x:0,y:0,width,height:325};
    play.uiScale=1.5;
    play.safe={...safe,width:width*play.uiScale,height:safe.height*play.uiScale};
    const {parts}=planView(menu.view,{screen:safe,safe,orientation:'landscape',form:'phone'});
    const part=name=>parts.find(p=>p.part.name===name);
    const obj=part('objective').rect,radio=part('comms').rect,vitals=part('vitals').rect;
    assert.ok(obj.width<=260&&obj.height<=110);
    assert.ok(radio.y>safe.height*.65&&radio.x>=vitals.x+vitals.width);
    for(const [key,words] of Object.entries(TEXT[lang].comms)){
      hud.handle({type:'comms',key});hud.update(game,0,eye);
      const heading=part('objectiveTitle');
      assert.ok(hudTextWidth(menu.bind.objectiveTitle.text(menu.state),heading.part.size)<=heading.rect.width);
      const lines=Array.from({length:4},(_,i)=>menu.bind['commsP'+i].text(menu.state));
      assert.equal(lines.join('').replace(/\s/g,''),words.replace(/\s/g,''));
      for(const line of lines)assert.ok(hudTextWidth(line,14)<=radio.width-8);
    }
  }
});

test('unchanged HUD skips transform, opacity and visibility writes even across minimap ticks',()=>{
  const {hud,game,eye,changes}=fixture();
  for(let frame=0;frame<120;frame++){game.t+=1/60;hud.update(game,1/60,eye);}
  assert.equal(changes.writes,0);
  eye.yaw+=.001;
  hud.update(game,0,eye);
  assert.ok(changes.writes>0,'fractional bearing changes still move the compass immediately');
});

test('off-map movement leaves the overlay clean and a partially clipped dot returns on its first map tick',()=>{
  const {hud,game,eye,changes}=fixture(),p=game.player;
  const enemy={x:p.x+50,z:p.z,sees:true};
  game.enemies.splice(0,game.enemies.length,enemy);
  const tick=()=>{game.t+=.05;hud.update(game,.05,eye);};
  tick();enemy.x--;tick();
  assert.equal(hud.snapshot().mapDots.enemy,1,'logical eligibility remains independent of clipping');
  assert.equal(changes.writes,0);
  // Center is just beyond the circular mask, but the edge of this dot is visible.
  enemy.x=p.x+32.5;tick();
  assert.equal(changes.visible,1);
  enemy.x=p.x+32;tick();
  assert.equal(changes.visible,1,'kept in the same visible slot');
  enemy.x=p.x+50;tick();
  assert.equal(changes.visible,2);
});

test('reset repopulates cached objective and counters even on an identical fresh run',()=>{
  const {hud,game,eye}=fixture();
  const before=hud.snapshot().state;
  hud.reset();hud.update(game,0,eye);
  const after=hud.snapshot().state;
  for(const k of ['title','slots','value','clock'])assert.equal(after[k],before[k],k);
});

test('landscape minimap clears both corner buttons and the status panel at phone and tablet scales',async()=>{
  const {planView}=await import('@egret/engine/web/view');
  const {layoutTouchControls}=await import('../src/ui/touch.mjs');
  const {hud,game,eye,play,menu}=fixture();
  hud.setTouch(true);
  for(const scale of [320/540,390/540,1024/960,1.4]){
    const safe=play.safe=play.screen={x:0,y:0,width:960,height:540};
    play.uiScale=Math.min(1.25,Math.max(44/48,scale))/scale;
    play.browser.screen.scale=scale;
    hud.update(game,0,eye);
    const uiRect={...safe,width:safe.width/play.uiScale,height:safe.height/play.uiScale};
    const {parts}=planView(menu.view,{screen:uiRect,safe:uiRect,orientation:'landscape',form:'phone'});
    const statusY=parts.find(p=>p.part.name==='ammo').rect.y*play.uiScale;
    const {pause}=layoutTouchControls(safe,scale);
    // The map is inset by the same margin from the right and upper edges.
    const radius=menu.map.y-10*menu.map.scaleY;
    assert.ok(menu.map.y+radius<=statusY-3*play.uiScale,'map covers status at scale '+scale);
    assert.ok(menu.map.x-radius>=pause.x+pause.w,'map covers pause at scale '+scale);
  }
});

test('the marksman eyepiece covers the viewport only above the existing aim threshold',()=>{
  const {hud,game,eye,play,changes}=fixture();
  const scope=play.ui.getChildAt(0).getChildByName('marksman-eyepiece');
  game.player.weapon='marksman';
  game.player.aim=.8;
  hud.update(game,0,eye);
  assert.equal(scope.visible,false);
  game.player.aim=.81;
  for(const [width,height] of [[1280,540],[540,960]]) {
    play.screen=play.safe={x:0,y:0,width,height};
    hud.update(game,0,eye);
    assert.equal(scope.visible,true);
    assert.deepEqual([scope.x,scope.y],[width/2,height/2]);
    const box=scope.getBounds();
    assert.equal(box.width,width);
    assert.equal(box.height,height);
    changes.clear=0;
    hud.update(game,0,eye);
    assert.equal(changes.clear,0);
  }
});
