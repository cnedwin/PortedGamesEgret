import assert from 'node:assert/strict';
import {test} from 'node:test';
import {setTimeout as wait} from 'node:timers/promises';
import {BOONS} from '../src/rules/boons.mjs';
import {createSnowLocale} from '../src/i18n.mjs';
import {paintSeal,sealFinishes} from '../src/ui/manual-seals.mjs';
import '../vendor/node-register.mjs';

const {createEngine,DisplayObjectContainer,Sprite}=await import('@egret/engine');
const {createKeyboardInput,createPointerInput}=await import('@egret/engine/input');
const {createUiSemantics}=await import('@egret/engine/ui/semantics');
const {createSnowMenus}=await import('../src/ui/menus.mjs');
const {DEFAULT_KEYS}=await import('../src/input.mjs');
const {manualLayout}=await import('../src/ui/manual.mjs');
const {combatHeaderLayout}=await import('../src/ui/kit.mjs');

test('every offered technique has a native emblem and simultaneous seals use different enamels',()=>{
  const ids=Object.keys(BOONS);
  for (const [i,a] of ids.entries()) {
    const node=new Sprite();
    paintSeal(node.graphics,a,sealFinishes([a])[0]);
    const bounds=node.getBounds();
    assert.ok(bounds.width>110&&bounds.height>110&&bounds.x>=0&&bounds.y>=0);
    node.dispose();
    for (let j=i+1;j<ids.length;j++) for (const c of ids.slice(j+1)) {
      const colors=sealFinishes([a,ids[j],c]);
      assert.equal(new Set(colors.map(color=>color.light)).size,3);
      assert.deepEqual(sealFinishes([c,ids[j],a]),colors.reverse());
    }
  }
});

test('manual actions fit the safe viewport in shortcut order, including partial offers',()=>{
  const inside=(b,w,h)=>b.x>=0&&b.y>=0&&b.width>0&&b.height>0&&b.x+b.width<=w+.01&&b.y+b.height<=h+.01;
  for (const [width,height] of [[953,354],[800,340],[320,480],[429,829],[768,1024],[960,540],[640,320],[320,320]]) {
    for (const count of [1,2,3]) {
      const {header,buttons,seal,key,title,detail,rows}=manualLayout({width,height},count);
      assert.equal(rows,height>=width);
      assert.ok(inside(header,width,height));
      assert.equal(buttons.length,count);
      for (const [i,b] of buttons.entries()) {
        assert.ok(inside(b,width,height)&&b.width>=48&&b.height>=48);
        assert.ok(header.y+header.height<=b.y+.01);
        if (i) {
          const prev=buttons[i-1];
          assert.ok(rows?prev.y+prev.height<b.y:prev.x+prev.width<b.x);
        }
        for (const r of [seal,key,title,detail]) assert.ok(inside(r,b.width,b.height));
        assert.ok(rows?title.x>seal.x+seal.width:title.y>key.y+key.height);
        assert.ok(detail.y>title.y+title.height);
      }
      const a=buttons[0],b=buttons.at(-1);
      assert.ok(Math.abs(a.x+b.x+b.width-width)<.01);
    }
  }
});

// Exercise the actual screen stack, focus, pointer capture, and menu guard.
// Only atlas measurement and presentation use stand-ins in this headless host.
async function menuFixture(t) {
  const engine=await createEngine({host:{surface:{},start(){},stop(){},async close(){},setTimeout(){return()=>{};}}});
  const {stage}=engine,scope=engine.createScope(),semantics=createUiSemantics(),locale=createSnowLocale('zh');
  const layer=()=>{const node=scope.use(new DisplayObjectContainer());stage.addChild(node);return node;};
  let screen={width:953,height:354},time=0,fullscreen=false,fullChange;
  const pointer=createPointerInput({engine,scope,...screen,size:()=>screen}),keyboard=createKeyboardInput({engine,scope});
  const layouts=new Set(),painters=new Set(),picks=[],pending=[],lines=[];
  const register=set=>callback=>{set.add(callback);return()=>set.delete(callback);};
  const host={
    scope,stage,combatLayer:layer(),menuLayer:layer(),semantics,pointer,keyboard,
    game:{engine,invalidate(){},async createAtlasLabel({scope,text,fontSize,lineHeight}){
      lines.push(text);
      const display=scope.use(new Sprite()),bounds={x:0,y:0,width:text.length*fontSize,height:lineHeight};
      display.graphics.beginFill(0xffffff).drawRect(0,0,bounds.width,bounds.height).endFill();
      return {bounds,display,ready:Promise.resolve()};
    }},
    registerLayout:register(layouts),registerPainter:register(painters),registerUpdate(){return()=>{};},
    get fullscreen(){return fullscreen;},
    onFullscreenChange(fn){fullChange=fn;return()=>{fullChange=undefined;};},
    toggleFullscreen(){fullscreen=!fullscreen;fullChange();},
    metrics:()=>({screen,scale:44/48,touch:true,safe:{x:0,y:0,...screen}}),
    addSemantic(def,owner){const node=semantics.add(def);owner.use({dispose:()=>node.remove()});},
    track(job){pending.push(job);},setScreenStack(){},requestPublish(){},focus(){},blurToScene(){keyboard.focus(undefined);},
    syncLocale(){},onError(error){throw error;}
  };
  const settings={quality:'auto',models:'auto',particles:'some',sound:'on',lang:'zh'};
  const menus=createSnowMenus(host,{keys:{...DEFAULT_KEYS},ask(){},setEnabled(){}},settings,{locale,onPick:i=>picks.push(i)});
  t.after(async()=>{await menus.dispose();await engine.dispose();semantics.dispose();});
  async function ready() {
    while(pending.length) await Promise.all(pending.splice(0));
    for(const paint of painters) paint();
    semantics.publish();
    return semantics.snapshot.nodes.filter(n=>n.id.startsWith('snow-choice:pick-'));
  }
  await ready();
  await menus.hideTitle();
  await ready();
  function press({bounds:b},{outside=false,x=.5,y=.5}={}) {
    const sample={globalX:b.x+b.width*x,globalY:b.y+b.height*y};
    const held=pointer.begin({...sample,buttons:1,pointerId:1,pointerType:'touch',timestamp:++time});
    pointer.end(held,{...sample,globalX:outside?1:sample.globalX,buttons:0,timestamp:++time});
  }
  async function rotate() {
    screen={width:429,height:829};
    for(const update of layouts) update();
    return ready();
  }
  return {menus,keyboard,ready,press,rotate,picks,lines,locale,host};
}

test('the modal guards early input and preserves the selected technique across a resize and language change',async t=>{
  const {menus,keyboard,ready,press,rotate,picks,lines,locale,host}=await menuFixture(t);
  const options=['parryBreath','slipBreak','fireCut'];
  host.combatLayer.alpha=.75;
  await menus.choose(options);
  const buttons=await ready();
  assert.equal(host.combatLayer.alpha,0);
  assert.deepEqual(buttons.map(b=>b.name),options.map(id=>BOONS[id].name));
  assert.ok(buttons[0].focused);
  menus.handleKey('Digit3');
  press(buttons[1]);
  assert.deepEqual(picks,[]);
  keyboard.moveFocus('next');
  locale.set('en');
  lines.length=0;
  const rotated=await rotate();
  assert.equal(host.combatLayer.alpha,0);
  assert.deepEqual(rotated.map(b=>b.name),options.map(id=>locale.t(BOONS[id].name)));
  assert.ok(rotated[1].focused);
  assert.ok(lines.includes('Choose one technique'));
  assert.doesNotMatch(lines.join(''),/[\u3400-\u9fff]/u);
  await wait(430);
  press(rotated[2],{outside:true});
  menus.handleKey('Digit1',{repeat:true});
  assert.deepEqual(picks,[]);
  keyboard.keyDown({code:'Enter',key:'Enter'});
  keyboard.keyUp({code:'Enter',key:'Enter'});
  menus.handleKey('Numpad3');
  assert.deepEqual(picks,[1]);
  assert.deepEqual(await ready(),[]);
  assert.equal(host.combatLayer.alpha,.75);
});

test('a penultimate page accepts a tap on its caption, a final page ignores unavailable indices',async t=>{
  const {menus,ready,press,picks}=await menuFixture(t);
  await menus.choose(['parryWine','denseRain']);
  const pair=await ready();
  await wait(430);
  press(pair[1],{y:.88});
  assert.deepEqual(picks,[1]);
  await ready();
  await menus.choose(['sharp']);
  const last=await ready();
  assert.equal(last.length,1);
  await wait(430);
  menus.handleKey('Digit3');
  assert.deepEqual(picks,[1]);
  menus.handleKey('Numpad1');
  assert.deepEqual(picks,[1,0]);
  await ready();
});

test('subtle corner icons retain full 44 CSS pixel contacts and localized accessible names',async t=>{
  const {host,menus,press,rotate,locale,ready}=await menuFixture(t);
  const buttons=()=>host.semantics.snapshot.nodes.filter(n=>n.id.startsWith('snow-tools:'));
  const [full,settings]=buttons();
  assert.deepEqual([full.name,settings.name],['全屏','设置']);
  const {toolbar}=combatHeaderLayout(host.metrics());
  assert.equal(full.bounds.x,toolbar.x);
  assert.equal(settings.bounds.x+settings.bounds.width,toolbar.x+toolbar.width);
  for(const action of buttons()) {
    assert.ok(action.bounds.width*host.metrics().scale>=44);
    assert.ok(action.bounds.height*host.metrics().scale>=44);
  }
  press(full,{x:.06,y:.06});
  await ready();
  assert.ok(host.fullscreen);
  assert.equal(buttons()[0].name,'退出全屏');
  locale.set('en');
  await rotate();
  assert.deepEqual(buttons().map(b=>b.name),['Exit fullscreen','Settings']);
  press(buttons()[1],{x:.95,y:.95});
  await ready();
  assert.ok(menus.settingsOpen());
  menus.handleKey('Escape');
  await ready();
  assert.equal(menus.settingsOpen(),false);
});
