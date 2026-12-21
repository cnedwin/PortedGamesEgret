import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { createSnowLocale } from '../src/i18n.mjs';
import { journeyPage } from '../src/journey/story.mjs';

const { createEngine,DisplayObjectContainer,Sprite } = await import('@egret/engine');
const { createPointerInput,createKeyboardInput } = await import('@egret/engine/input');
const { createUiSemantics } = await import('@egret/engine/ui/semantics');
const { createSnowMenus } = await import('../src/ui/menus.mjs');
const { DEFAULT_KEYS } = await import('../src/input.mjs');
const { openJourney } = await import('../src/journey/ledger.mjs');

// Real input, semantics, modal lifetimes and localized story. Only ink metrics,
// the game controller and browser presentation are replaced in this test.
async function fixture(t) {
  const engine=await createEngine({host:{surface:{},start(){},stop(){},async close(){},setTimeout(){return ()=>{};}}});
  const scope=engine.createScope(),stage=engine.stage,semantics=createUiSemantics();
  const layer=()=>{const node=scope.use(new DisplayObjectContainer());stage.addChild(node);return node;};
  const locale=createSnowLocale();
  const book=openJourney({getItem:()=>null,setItem(){},removeItem(){}});
  let screen={width:953,height:354},timestamp=0,playing=false,stack;
  const pointer=createPointerInput({engine,scope,...screen,size:()=>screen}),keyboard=createKeyboardInput({engine,scope});
  const pending=[],layouts=new Set(),paints=new Set(),events=[],inputStates=[];
  const register=set=>fn=>{set.add(fn);return ()=>set.delete(fn);};
  const host={
    scope,stage,combatLayer:layer(),menuLayer:layer(),semantics,pointer,keyboard,
    game:{engine,invalidate(){},async createAtlasLabel({scope,text,fontSize,lineHeight}){
      const width=text.length*fontSize*(locale.lang==='en'?.54:1);
      const display=scope.use(new Sprite()),bounds={x:0,y:0,width,height:lineHeight};
      display.graphics.beginFill(0xffffff).drawRect(0,0,width,lineHeight).endFill();
      return {bounds,display,ready:Promise.resolve()};
    }},
    metrics:()=>({screen,safe:{x:0,y:0,...screen},scale:44/48,touch:true}),
    registerLayout:register(layouts),registerPainter:register(paints),registerUpdate(){return ()=>{};},
    addSemantic(def,owner){const item=semantics.add(def);owner.use({dispose:()=>item.remove()});},
    track(job){pending.push(job);},setScreenStack(value){stack=value;},requestPublish(){},focus(){},
    blurToScene(){keyboard.focus(undefined);},syncLocale(){},onError(error){throw error;}
  };
  const input={keys:{...DEFAULT_KEYS},ask(){},setEnabled(value){inputStates.push(value);}};
  const menus=createSnowMenus(host,input,{quality:'auto',models:'auto',particles:'some',sound:'on',lang:'zh'},{
    locale,inJourney:()=>playing,onJourney(action,value){
      events.push([action,value]);
      if(action==='title')menus.showTitle();
      else if(action==='start'||action==='retry')show('loading');
      else if(action==='open'||action==='map'){playing=false;show('map');}
      else if(action==='ending'||action==='next'&&book.chapter===4)show('ending');
      else{
        if(action==='next')book.choose(book.chapter+1);
        if(action==='select')book.choose(value);
        if(action==='vow')book.oath(value);
        if(action==='hunt')book.toggleHunt();
        show('brief');
      }
    }
  });
  t.after(async()=>{await menus.dispose();await engine.dispose();semantics.dispose();});
  const show=(page,result)=>menus.showJourney(journeyPage(book,page,locale.t,result));
  async function ready(){
    while(pending.length)await Promise.all(pending.splice(0));
    for(const paint of paints)paint();
    semantics.publish();
    return semantics.snapshot.nodes.filter(n=>!n.hidden&&!n.inert);
  }
  const get=id=>{
    const node=semantics.snapshot.nodes.find(n=>n.id===id&&!n.hidden&&!n.inert);
    assert.ok(node,'Expected a visible '+id);
    return node;
  };
  const tap=(id,outside=false)=>{
    const {bounds:b}=get(id);
    const p={globalX:b.x+b.width/2,globalY:b.y+b.height/2};
    const contact=pointer.begin({...p,buttons:1,pointerType:'touch',pointerId:1,timestamp:++timestamp});
    pointer.end(contact,{...p,globalX:outside?0:p.globalX,buttons:0,timestamp:++timestamp});
  };
  const key=code=>{keyboard.keyDown({key:code,code});keyboard.keyUp({key:code,code});};
  const resize=async(width,height)=>{screen={width,height};for(const callback of layouts)callback();await ready();};
  async function play(){playing=true;await menus.closeJourney();await ready();}
  menus.ready();await ready();
  return {menus,keyboard,locale,book,ready,show,get,tap,key,resize,play,events,inputStates,stack};
}

test('the title offers the expedition immediately, skips locked chapters and accepts one action per page',async t=>{
  const {menus,ready,events,tap,key,get,resize,keyboard,stack,show,play}=await fixture(t);
  const old=['全屏','设置','踏雪上路','守草料场'];
  assert.deepEqual((await ready()).filter(n=>n.role==='button').map(n=>n.name),[...old,'续篇·雪夜上梁山']);
  assert.equal(keyboard.getSnapshot().focusedId,'snow-title:chapter');
  tap('snow-title:journey',true);
  assert.deepEqual(events,[]);
  tap('snow-title:journey');tap('snow-title:journey');
  await ready();
  assert.deepEqual(events,[['open',undefined]]);
  assert.ok(get('snow-journey:chapter-2').focused);
  assert.ok(!(await ready()).some(n=>n.id==='snow-journey:ending'));
  assert.ok(get('snow-journey:chapter-3').disabled);
  tap('snow-journey:chapter-3');
  assert.equal(events.length,1);
  key('Enter');key('Enter');await ready();
  assert.deepEqual(events.slice(1),[['select',2]]);
  assert.ok(get('snow-journey:start').focused);
  tap('snow-journey:vow:pursuit');await ready();
  assert.deepEqual(events.at(-1),['vow','pursuit']);
  assert.ok(get('snow-journey:vow:pursuit').checked);
  keyboard.focus('snow-journey:vow',{visible:true});await resize(429,829);
  assert.ok(get('snow-journey:vow:pursuit').focused);
  key('ArrowLeft');await ready();
  assert.deepEqual(events.at(-1),['vow','guard']);
  assert.ok(get('snow-journey:vow:guard').checked);
  assert.ok(await stack.back());await ready();
  assert.equal(menus.menuSnapshot().journeyData.page,'map');
  menus.handleKey('Escape');await ready();
  assert.ok(get('snow-title:chapter').focused);
  await show('brief');await ready();
  tap('snow-journey:start');await ready();
  assert.equal(menus.menuSnapshot().journeyData.page,'loading');
  menus.handleKey('Escape');
  assert.equal(events.at(-1)[0],'start');
  await show('error');await ready();
  tap('snow-journey:retry');await ready();
  assert.equal(events.at(-1)[0],'retry');
  await play();
  assert.equal(menus.menuSnapshot().journey,false);
  assert.ok(get('snow-tools:settings'));
});

test('only full chapter victories offer the continuation, and leaving a battle requires confirmation',async t=>{
  const {menus,ready,events,tap,get,show,play,inputStates}=await fixture(t);
  const result={heading:'风雪山神庙',line:'第一回　完',time:'1:20',parries:2,ripostes:1,lastName:'倒地',last:0,
    actions:['climb','temple','chapter','title'],mark:'甲'};
  await menus.showResult(result);await ready();
  assert.ok(get('snow-result:replay-climb').focused);
  assert.equal(get('snow-result:journey').name,'续写后篇');
  assert.deepEqual(menus.menuSnapshot().resultData.actions,result.actions);
  tap('snow-result:journey');await ready();
  assert.equal(events[0][0],'open');
  await menus.showResult({...result,mark:null,actions:['yard','title']});
  assert.deepEqual((await ready()).filter(n=>n.role==='button').map(n=>n.name),['再守一回','回到卷首']);
  await show('loading');await play();
  tap('snow-tools:settings');await ready();
  tap('snow-settings:leave');tap('snow-settings:leave');await ready();
  assert.equal(events.length,1);
  assert.equal(get('snow-settings:leave').name,'确认离开');
  menus.handleKey('Escape');await ready();
  assert.equal(inputStates.at(-1),true);
  tap('snow-tools:settings');await ready();
  assert.equal(get('snow-settings:leave').name,'返回选关');
  tap('snow-settings:leave');await ready();
  tap('snow-settings:leave');tap('snow-settings:leave');await ready();
  assert.equal(events.length,2);
  assert.equal(events.at(-1)[0],'map');
  assert.equal(inputStates.at(-1),false);
  assert.equal(menus.settingsOpen(),false);
  assert.ok(get('snow-journey:chapter-2').focused);
});

test('cleared routes show the optional hunt, rewards, retry and the replayable epilogue',async t=>{
  const {menus,book,show,ready,get,tap,events}=await fixture(t);
  book.data.cleared.push(2,3,4);
  book.data.letters.push(2,4);
  book.choose(3);
  await show('brief');await ready();
  tap('snow-journey:hunt');await ready();
  assert.equal(events.at(-1)[0],'hunt');
  assert.equal(menus.menuSnapshot().journeyData.hunt,true);
  await show('lost');await ready();
  tap('snow-journey:retry');await ready();
  assert.equal(events.at(-1)[0],'retry');
  await show('won',{nextBoon:'piercing',time:63.5,kills:7,hp:40});
  const victory=await ready();
  assert.ok(victory.some(n=>n.name.includes('1:03')&&n.name.includes('击倒 7')));
  assert.ok(victory.some(n=>n.name.includes('透甲寒星')));
  tap('snow-journey:next');await ready();
  assert.equal(book.chapter,4);
  await show('won');await ready();
  assert.equal(get('snow-journey:next').name,'读尾声');
  tap('snow-journey:next');await ready();
  assert.equal(menus.menuSnapshot().journeyData.page,'ending');
  tap('snow-journey:map');await ready();
  assert.equal(events.at(-1)[0],'map');
  assert.equal(get('snow-journey:ending').name,'重读尾声');
  tap('snow-journey:ending');await ready();
  assert.equal(events.at(-1)[0],'ending');
  assert.equal(menus.menuSnapshot().journeyData.page,'ending');
});

test('localized pages stay inside the safe area and retain full, disjoint touch targets after rotation',async t=>{
  const {book,show,ready,locale,resize}=await fixture(t);
  book.data.cleared.push(2,3,4);
  book.data.hunt=true;book.data.hunted.push(3);
  book.data.lessons={2:'slipBreak',3:'parryWine',4:'fiveStars'};
  book.choose(4);
  for(const [width,height] of [[953,354],[429,829],[960,540],[320,480],[640,320],[320,320]]){
    await resize(width,height);
    for(const lang of ['zh','en']){
      locale.set(lang);
      for(const page of ['map','brief','loading','error','won','lost','ending']){
        await show(page);
        const nodes=await ready();
        const controls=nodes.filter(n=>n.role==='button'||n.role==='radio');
        const context=[width,height,lang,page].join(' ');
        if(lang==='en')assert.doesNotMatch(nodes.map(n=>n.name).join(''),/[\u3400-\u9fff]/u,context);
        assert.equal(controls.length,page==='map'?5:page==='brief'?5:page==='loading'?0:2,context);
        for(const node of nodes){
          const b=node.bounds;
          assert.ok(b.x>=-.01&&b.y>=-.01&&b.x+b.width<=width+.01&&b.y+b.height<=height+.01,
            context+' '+node.id+' '+JSON.stringify(b));
        }
        for(const [i,{bounds:a}] of controls.entries()){
          assert.ok(a.width>=48&&a.height>=48,context+' '+JSON.stringify(a));
          for(const {bounds:b} of controls.slice(i+1))
            assert.ok(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y,context);
        }
      }
    }
  }
});
