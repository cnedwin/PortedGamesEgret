import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {COMBAT_PAGE} from '../src/ui/combat-glyphs.mjs';
import {test} from 'node:test';
import '../vendor/node-register.mjs';
const {createEngine,createAssetType,createAssetRef,createTexture,createImageData2D,DisplayObjectContainer}
  =await import('@egret/engine');
const {createPointerInput,createKeyboardInput}=await import('@egret/engine/input');
const {createUiSemantics}=await import('@egret/engine/ui/semantics');
const {createUiRoot,createActionControl}=await import('@egret/engine/ui');
const {createCombatHud,combatPadLayout,combatCaptionLane}=await import('../src/ui/combat-hud.mjs');
const {combatHeaderLayout}=await import('../src/ui/kit.mjs');
const {combatGlyphs}=await import('../src/ui/combat-font.mjs');
const {createSnowLocale,SNOW_WORDS}=await import('../src/i18n.mjs');
const {createGame,spawn,step}=await import('../src/rules/game.mjs');
const {createInput,DEFAULT_KEYS,DEEDS}=await import('../src/input.mjs');

const overlap=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
test('all seven action boxes meet native safe-target geometry on phone, notch, tablet and desktop designs',()=>{
  for(const [w,h,scale,insets] of [
    [953,354,44/48,[0,0,0,0]],[929,429,44/48,[0,64.4,0,64.4]],[429,930,44/48,[64,0,37,0]],
    [409,728,44/48,[0,0,0,0]],[768,1024,1,[0,0,0,0]],[1024,768,1,[0,0,0,0]]
  ]){
    const [top,right,bottom,left]=insets,safe={x:left,y:top,width:w-left-right,height:h-top-bottom};
    const {cells}=combatPadLayout(safe,scale),boxes=Object.values(cells);
    assert.equal(boxes.length,7);
    for(const [i,b] of boxes.entries()){
      assert.ok(b.width*scale>=44-1e-8&&b.height*scale>=44-1e-8);
      assert.ok(b.x>=safe.x&&b.y>=safe.y&&b.x+b.width<=safe.x+safe.width&&b.y+b.height<=safe.y+safe.height);
      for(const c of boxes.slice(i+1))assert.equal(overlap(b,c),false);
    }
  }
});

test('combat glyph page contains the complete bilingual vocabulary without per-value sources',()=>{
  const glyphs=new Set(combatGlyphs());
  for(const phrase of [...Object.keys(SNOW_WORDS),...Object.values(SNOW_WORDS),'0:12.34 +25 ×3','←↑→↓'])
    for(const ch of phrase)if(ch.codePointAt(0)>=32)assert.ok(glyphs.has(ch),'Missing glyph '+ch+' in '+phrase);
});

async function fixture(t, motion, controller){
  const engine=await createEngine({host:{surface:{},start(){},stop(){},async close(){},setTimeout(){return()=>{};}}});
  const scope=engine.createScope(),combatLayer=scope.use(new DisplayObjectContainer());engine.stage.addChild(combatLayer);
  let screen={width:953,height:354,scale:44/48,safe:{x:0,y:0,width:953,height:354}},
    inputs={stick:[0,0],held:new Set(),edges:[]},layout,uploads=0;
  const semantics=createUiSemantics(),locale=createSnowLocale('zh'),pointer=createPointerInput({engine,scope,width:953,height:354,size:()=>screen,capacity:16}),
    keyboard=createKeyboardInput({engine,scope});
  const host={scope,combatLayer,pointer,keyboard,semantics,async loadTexture(path){
    assert.match(path,/^assets\/fonts\/snow-combat\.webp\?page=[a-z0-9-]+$/);
    const page=await readFile(new URL('../'+path,import.meta.url));
    assert.equal(page.toString('ascii', 8,16),'WEBPVP8L');
    const {width,height}=COMBAT_PAGE;
    uploads++;const type=createAssetType('test-snow-hud-font',()=>true),
      value=createTexture(createImageData2D({width,height,pixels:new Uint8Array(width*height*4)}));
    engine.assets.register(type,{load:async()=>value,dispose:()=>value.dispose()});
    return scope.use(await engine.assets.acquire(createAssetRef(type,'glyphs')));
  },metrics:()=>({screen,safe:screen.safe,scale:screen.scale,touch:screen.touch??true,portrait:screen.height>screen.width}),
    registerLayout(fn){layout=fn;return()=>{layout=undefined;};},requestPublish(){},
    addSemantic(def){const node=semantics.add(def);scope.use({dispose:()=>node.remove()});return node;}};
  const input=controller??{keys:{...DEFAULT_KEYS},hold(name,on){if(on){inputs.held.add(name);inputs.edges.push(name);}else inputs.held.delete(name);},setStick(x,y){inputs.stick=[x,y];}};
  let time=0;
  const begin=(id,x,y)=>pointer.begin({pointerId:id,pointerType:'touch',globalX:x,globalY:y,buttons:1,timestamp:++time*10});
  const move=(held,x,y)=>pointer.move(held,{globalX:x,globalY:y,buttons:1,timestamp:++time*10});
  const end=(held,x,y)=>pointer.end(held,{globalX:x,globalY:y,buttons:0,timestamp:++time*10});
  const cancel=held=>pointer.cancel(held,'lostcapture');
  t.after(async()=>{await engine.dispose();semantics.dispose();});
  const hud=await createCombatHud(host,input,{locale,motion}),game=createGame(7),view={screen:(x,y,z)=>[.5,.5,.9]};
  return{engine,hud,game,view,host,locale,input,inputs,begin,move,end,cancel,get uploads(){return uploads;},resize(next){screen=next;layout();}};
}

test('keyboard hints stay inside the action row and clear of speech, including rebound keys',async t=>{
  const f=await fixture(t),{hud,input,game,view,host,locale}=f;
  hud.setVisible(true);hud.setInteractive(true);
  for(const [width,height] of [[1024,576],[650,408],[393,780]]){
    const safe={x:4,y:8,width:width-8,height:height-16};
    f.resize({width,height,scale:1,safe,touch:false});
    const lane=combatCaptionLane(host.metrics());
    for(const lang of ['zh','en']){
      locale.set(lang);hud.setLanguage();
      input.keys.stars=lang==='zh'?'KeyF':'KeyZ';hud.labelKeys();hud.update(game,view);host.semantics.publish();
      const nodes=host.semantics.snapshot.nodes,bag=nodes.find(n=>n.id==='snow-combat:bag');
      const keys=nodes.filter(n=>n.id.startsWith('snow-combat:key-')&&!n.hidden);
      assert.equal(keys.length,7);
      assert.ok(keys.find(n=>n.id==='snow-combat:key-stars').name.endsWith(lang==='zh'?' F':' Z'));
      assert.ok(keys.find(n=>n.id==='snow-combat:key-attack').name.endsWith(lang==='zh'?'左键':'LMB'));
      for(const [i,{bounds:b}] of keys.entries()){
        assert.ok(b.y>=lane.y+lane.height+10,'the entire key legend leaves a gap below speech');
        assert.ok(b.x>=safe.x&&b.x+b.width<=safe.x+safe.width);
        assert.equal(overlap(b,bag.bounds),false);
        for(const other of keys.slice(i+1))assert.equal(overlap(b,other.bounds),false);
      }
      assert.equal(hud.snapshot().font.missing,0);
    }
  }
  assert.equal(f.uploads,1);
});

test('Lu Qian replaces the objective and stays clear of fighting controls and hints through rotation',async t=>{
  const f=await fixture(t),{hud,game,view,host,locale}=f;
  hud.setVisible(true);hud.setInteractive(true);
  game.stage='boss';game.hero.tipsy=1;game.hero.edge=1;
  hud.update(game,view);hud.hint('看准抬手，快挨打时格挡可弹反。','guard');
  for(const [width,height,touch] of [[1024,576,false],[953,354,true],[409,728,true],[350,800,true],[390,784,false]]){
    const safe={x:0,y:12,width,height:height-24};
    f.resize({width,height,scale:44/48,safe,touch});
    for(const lang of ['zh','en']){
      locale.set(lang);hud.setLanguage();hud.update(game,view);host.semantics.publish();
      const get=id=>host.semantics.snapshot.nodes.find(n=>n.id==='snow-combat:'+id);
      const boss=get('boss');
      assert.ok(!boss.hidden&&boss.name.includes(locale.t('陆谦')));
      assert.equal(get('goal'),undefined,'an inactive objective is absent from the published UI');
      assert.ok(boss.bounds.y+boss.bounds.height<safe.y+safe.height*.45);
      const tools=combatHeaderLayout(host.metrics()).toolbar;
      assert.equal(overlap(boss.bounds,tools),false);
      for(const id of ['hint','bag','hero-status',...DEEDS.map(name=>touch?name:'key-'+name)]){
        assert.equal(overlap(boss.bounds,get(id).bounds),false,width+' '+lang+' '+id);
      }
    }
  }
});

test('combat meters have clearly labeled native glyphs in both languages without new texture leases', async t=>{
  const {hud,game,view,locale,host,...f}=await fixture(t);
  hud.setVisible(true);hud.setInteractive(true);hud.update(game,view);
  assert.deepEqual(hud.snapshot().statLabels,['气血','气力','枪意']);
  locale.set('en');hud.setLanguage();hud.update(game,view);
  assert.deepEqual(hud.snapshot().statLabels,['Health','Stamina','Resolve']);
  assert.equal(hud.snapshot().font.pages,1);
  assert.equal(f.uploads,1);
});

test('portrait status chips stay outside the fullscreen and settings targets',async t=>{
  const f=await fixture(t),{hud,game,view,locale,host}=f;
  const status=()=>host.semantics.snapshot.nodes.find(node=>node.id==='snow-combat:hero-status');
  hud.setVisible(true);hud.setInteractive(true);
  game.hero.tipsy=2;game.hero.edge=1;game.hero.gourd=game.hero.maxGourd;
  for(const [width,height,insets] of [[448,887,[0,0]],[350,800,[24,20]],[953,354,[8,0]]]){
    const [top,bottom]=insets,scale=44/48,safe={x:0,y:top,width,height:height-top-bottom};
    f.resize({width,height,scale,safe});
    const {toolbar}=combatHeaderLayout(host.metrics()),buttonWidth=(toolbar.width-6)/2;
    assert.ok(buttonWidth*scale>=44-1e-8&&toolbar.height*scale>=44-1e-8);
    assert.ok(toolbar.x>=safe.x&&toolbar.x+toolbar.width<=safe.x+safe.width);
    for(const [language,full] of [['zh','满壶'],['en','Full gourd']]){
      locale.set(language);hud.setLanguage();hud.update(game,view);host.semantics.publish();
      const chipGroup=status();
      assert.ok(chipGroup&&!chipGroup.hidden&&chipGroup.name.includes(full));
      assert.equal(overlap(chipGroup.bounds,toolbar),false,width+' '+language);
    }
  }
});

test('a late visibilitychange reset after native HUD scope teardown is harmless', async t=>{
  const {hud,game,view,host,inputs}=await fixture(t);
  hud.setVisible(true);hud.setInteractive(true);hud.update(game,view);
  const controls=hud.snapshot();
  assert.equal(controls.pads.guard.available,true);
  // pagehide disposes the overlay before the browser can deliver its final
  // visibilitychange; the same reset callback still clears the gameplay input.
  host.scope.dispose();
  assert.doesNotThrow(()=>hud.releaseTouch());
  assert.equal(inputs.held.size,0);
});

test('charged spear rain keeps a fixed local gradient disc, physical rim and full touch target',async t=>{
  const f=await fixture(t),{hud,game,view,host}=f;
  hud.setVisible(true);hud.setInteractive(true);
  function findPad(node){
    if(node.name==='梨花枪雨'&&node.hitArea)return node;
    for(let i=0;i<node.numChildren;i++){
      const pad=findPad(node.getChildAt(i));if(pad)return pad;
    }
  }
  const sizes=new Set();
  for(const [width,height] of [[411,757],[953,354],[350,800]]){
    f.resize({width,height,scale:44/48,safe:{x:0,y:0,width,height},touch:true});
    for(const will of [55.9,100,0,100]){
      game.hero.will=will;hud.update(game,view);
      const {box,ready}=hud.snapshot().pads.rain,pad=findPad(host.combatLayer),disc=pad.getChildAt(0);
      assert.equal(ready,will===100);
      assert.equal(pad.hitArea.width,box.width);sizes.add(box.width);
      assert.equal(disc.x,box.width/2);assert.equal(disc.y,box.height/2);
      assert.equal(disc.scaleX,disc.scaleY);
      assert.ok(Math.abs(disc.getBounds().width-68)<.1,'same local circle on every screen');
      assert.ok(Math.abs(disc.width-(box.width-2))<.1,'one-unit inset on either side');
      const contact=f.begin(3,box.x+box.width/2,box.y+box.height/2);
      assert.equal(hud.snapshot().pads.rain.held,true);
      assert.ok(Math.abs(disc.width-(box.width-2))<.1,'held rim stays inside the button');
      f.end(contact,box.x+box.width/2,box.y+box.height/2);
      assert.equal(hud.snapshot().pads.rain.held,false);
    }
  }
  assert.ok(sizes.size>1);
});

test('native HUD honors and watches the system reduced-motion preference',async t=>{
  let listener;
  const motion={current:()=>true,watch(fn){listener=fn;return()=>{listener=undefined;};}};
  const {hud,game,view,host}=await fixture(t,motion);
  hud.setVisible(true);hud.setInteractive(true);hud.update(game,view);
  assert.equal(hud.flyPickup('coin',0,.5,.5),false,'decorative flight omitted under reduced motion');
  assert.equal(typeof listener,'function');
  listener(false);
  assert.equal(hud.flyPickup('coin',0,.5,.5),true,'the native system preference changes without reloading');
  host.scope.dispose();
  assert.equal(listener,undefined,'leaving the HUD releases the host preference subscription');
});

async function stepControls(t){
  const input=createInput({...DEFAULT_KEYS});
  t.after(()=>input.dispose());
  const f=await fixture(t,undefined,input),{hud,game,view}=f;
  hud.setVisible(true);hud.setInteractive(true);hud.update(game,view);
  const {pads,stick}=hud.snapshot(),hero=game.hero;
  const center=b=>[b.x+b.width/2,b.y+b.height/2];
  let id=2;
  const down=name=>f.begin(++id,...center(pads[name].box));
  const tap=name=>f.end(down(name),...center(pads[name].box));
  const tick=()=>step(game,input.sample(hero,null),1/60);
  return {...f,hero,down,tap,tick,origin:center(stick.box),radius:stick.radius};
}

test('a native Snow Step tap between ticks travels along facing for 0.2 s and can chain into sweep',async t=>{
  const {hero,tap,tick}=await stepControls(t);
  const {x,z,stamina}=hero;
  tap('glide');
  assert.ok(tick().some(e=>e.type==='glideStart'));
  for(let i=1;i<12;i++)tick();
  assert.ok(Math.abs(hero.z-z+2.04)<1e-6&&Math.abs(hero.x-x)<1e-6);
  assert.ok(Math.abs(hero.stamina-stamina+4.8)<1e-6);
  tick();assert.equal(hero.state,'free');
  tap('glide');tick();tap('attack');
  assert.ok(tick().some(e=>e.type==='swing'&&e.form==='sweep'));
});

test('held Snow Step follows the stick, respects its magnitude and stops on release or cancel',async t=>{
  const {hero,down,tick,origin:[x,y],radius,begin,move,end,cancel}=await stepControls(t);
  const pad=down('glide'),stick=begin(2,x,y);
  for(let i=0;i<18;i++)tick();
  assert.equal(hero.state,'glide');
  move(stick,x+radius*.5,y);
  const at=hero.x;
  for(let i=0;i<6;i++)tick();
  assert.ok(Math.abs(hero.x-at-.51)<1e-6);
  end(stick,x,y);tick();assert.equal(hero.state,'free');
  cancel(pad);
  const quick=down('glide');tick();assert.equal(hero.state,'glide');
  cancel(quick);tick();assert.equal(hero.state,'free');
});

test('centring the stick retires a tap before the next push',async t=>{
  const {hero,tap,tick,origin:[x,y],radius,begin,move}=await stepControls(t);
  const stick=begin(2,x,y);
  move(stick,x+radius,y);tap('glide');tick();assert.equal(hero.state,'glide');
  move(stick,x,y);tick();assert.equal(hero.state,'free');
  move(stick,x+radius,y);tick();assert.equal(hero.state,'free');
});

test('lost contact, pause, guard and empty stamina cannot queue automatic movement',async t=>{
  const {game,view,hero,tick,tap,down,cancel,hud,input}=await stepControls(t);
  const z=hero.z;
  cancel(down('glide'));tick();
  tap('glide');hud.setInteractive(false);hud.setInteractive(true);tick();
  tap('glide');input.reset();tick();
  const guard=down('guard');tap('glide');tick();cancel(guard);tick();
  hero.stamina=0;hero.staminaWait=.5;hud.update(game,view);
  tap('glide');tick();
  const empty=down('glide');tick();
  assert.deepEqual(hud.snapshot().notes,['等气力恢复再踏雪']);
  hero.stamina=100;tick();cancel(empty);
  assert.equal(hero.z,z);assert.equal(hero.state,'free');
  input.keyboard.press('Key:ShiftLeft');tick();assert.equal(hero.z,z);
  input.keyboard.press('Key:KeyW');tick();assert.equal(hero.state,'glide');
});

test('production native stick and guard maintain separate contact owners, original analogue amplitude, cancel/reset and turn',async t=>{
  const f=await fixture(t),{hud,game,view,inputs}=f;
  const idle=hud.snapshot().font.geometryChanges;hud.update(game,view);assert.equal(hud.snapshot().font.geometryChanges,idle,'title HUD is not updated');
  hud.setVisible(true);hud.setInteractive(true);hud.update(game,view);
  const s=hud.snapshot(),b=s.stick.box,x=b.x+b.width*.5,y=b.y+b.height*.5,g=s.pads.guard.box;
  const stick=f.begin(1,x,y);
  f.move(stick,x+s.stick.radius*.5,y);assert.ok(Math.abs(inputs.stick[0]-.5)<1e-6&&inputs.stick[1]===0);
  const guard=f.begin(2,g.x+g.width/2,g.y+g.height/2);assert.equal(inputs.held.has('guard'),true);
  const refused=f.begin(3,x,y);f.move(refused,x-s.stick.radius,y);f.end(refused,x,y);
  assert.ok(Math.abs(inputs.stick[0]-.5)<1e-6);
  f.move(stick,s.pads.attack.box.x+s.pads.attack.box.width/2,y);
  assert.ok(inputs.stick[0]>.99);assert.equal(inputs.held.has('guard'),true);
  f.end(stick,950,350);assert.deepEqual(inputs.stick,[0,0]);assert.equal(inputs.held.has('guard'),true);
  f.cancel(guard);assert.equal(inputs.held.has('guard'),false);
  const attack=s.pads.attack.box,held=f.begin(4,attack.x+attack.width/2,attack.y+attack.height/2);
  assert.equal(inputs.held.has('attack'),true);hud.setInteractive(false);assert.equal(inputs.held.size,0);
  hud.setInteractive(true);f.end(held,940,340);assert.equal(inputs.held.size,0);
  const next=f.begin(5,x,y);f.move(next,x+s.stick.radius,y);assert.ok(inputs.stick[0]>.9);
  f.resize({width:429,height:920,scale:44/48,safe:{x:0,y:59,width:429,height:820}});
  assert.deepEqual(inputs.stick,[0,0]);assert.equal(hud.snapshot().stick.active,false);
  assert.equal(hud.snapshot().pads.guard.available,true);
  f.end(next,x,y);assert.deepEqual(inputs.stick,[0,0]);
});

test('combat bindings update retained bars, cooldown, counter, bag, loot and projected native marker without another glyph lease',async t=>{
  const f=await fixture(t),{hud,game,view,host,locale}=f;
  hud.setVisible(true);hud.setInteractive(true);hud.update(game,view);
  game.hero.counter=.4;game.hero.starsWait=3;game.hero.will=100;game.hero.gourd=2;game.bag.coin=4;game.boons=['fiveStars'];
  const foe=spawn(game,'blade',0,0,'swift');foe.hp=foe.maxHp/2;
  hud.update(game,view);hud.hint('金环亮起，出枪接回马枪。','attack');hud.note('铜钱 ×4',0);hud.flyPickup('coin',0,.5,.5);
  const s=hud.snapshot();assert.equal(s.pads.attack.label,'回马枪');assert.equal(s.pads.stars.off,true);assert.equal(s.pads.rain.ready,true);
  assert.equal(s.pads.drink.count,2);assert.equal(s.pips.active,1);assert.equal(s.bag.total,4);assert.equal(s.font.pages,1);assert.equal(f.uploads,1);
  host.semantics.publish();
  const tag=host.semantics.snapshot.nodes.find(n=>n.id==='snow-combat:bag').bounds,px=tag.x+tag.width/2,py=tag.y+tag.height/2;
  const swipe=f.begin(1,px,py);f.move(swipe,px+30,py);f.end(swipe,px,py);assert.equal(hud.snapshot().bag.open,false,'swipe is not bag activation');
  const tap=f.begin(2,px,py);f.end(tap,px,py);assert.equal(hud.snapshot().bag.open,true);
  host.semantics.publish();
  assert.ok(host.semantics.snapshot.nodes.some(n=>n.id==='snow-combat:bag-next'));
  host.keyboard.focus('snow-combat:bag-next',{visible:true});
  host.keyboard.keyDown({code:'Enter',key:'Enter'});host.keyboard.keyUp({code:'Enter',key:'Enter'});
  assert.equal(hud.snapshot().bag.page,1);
  assert.equal(host.keyboard.getSnapshot().focusedId,'snow-combat:bag-previous','focus moves to a still-available page arrow');
  locale.set('en');hud.setLanguage();hud.update(game,view);host.semantics.publish();
  assert.equal(hud.snapshot().pads.attack.label,'Returning Spear');assert.equal(hud.snapshot().bag.rows[1].name,'Five Stars');
  assert.equal(hud.snapshot().font.missing,0);assert.equal(f.uploads,1);
  host.keyboard.focus('snow-combat:bag',{visible:true});
  host.keyboard.keyDown({code:'Enter',key:'Enter'});host.keyboard.keyUp({code:'Enter',key:'Enter'});
  assert.equal(hud.snapshot().bag.open,false);
  hud.setStaged(true);assert.equal(hud.snapshot().stick.available,false);assert.equal(Object.values(hud.snapshot().pads).some(p=>p.available),false);
});

test('a fresh native modal must retire physical combat contacts before creating its managed root',async t=>{
  const f=await fixture(t),{engine,hud,game,view,host,inputs}=f;
  hud.setVisible(true);hud.setInteractive(true);hud.update(game,view);
  const state=hud.snapshot(),box=state.stick.box,guard=state.pads.guard.box;
  const x=box.x+box.width/2,y=box.y+box.height/2;
  const oldStick=f.begin(1,x,y);f.move(oldStick,x+state.stick.radius*.5,y);
  const oldGuard=f.begin(2,guard.x+guard.width/2,guard.y+guard.height/2);
  assert.equal(host.pointer.contacts.length,2);
  assert.equal(inputs.held.has('guard'),true);

  // This is the same takeover used when a manual fragment opens the choice
  // modal during combat. Disabling controls clears intentions, not sessions.
  hud.setInteractive(false);
  assert.deepEqual(inputs.stick,[0,0]);assert.equal(inputs.held.size,0);
  assert.equal(host.pointer.contacts.length,2);
  let picked=0;
  const options={engine,scope:host.scope,id:'held-combat-choice',origin:{x:x-32,y:y-24},
    viewport:{width:64,height:48},density:1,input:host.pointer,keyboard:{input:host.keyboard,idPrefix:'held-combat-choice'},
    tree:{id:'choice',kind:'leaf',explicitWidth:64,explicitHeight:48,content:{
      revision:1,
      prepare(context){
        const content=context.scope.use(new DisplayObjectContainer());
        content.touchEnabled=true;content.hitArea={x:0,y:0,width:64,height:48};
        return {content,measuredHeight:48};
      },
      onAttach(context){context.scope.use(createActionControl({input:host.pointer,target:context.content,onActivate:()=>picked++}));}
    }}};
  assert.throws(()=>createUiRoot(options),error=>error?.code==='UI_INPUT_BUSY');
  host.pointer.cancelAll('suspended');
  assert.equal(host.pointer.contacts.length,0);
  assert.equal(host.pointer.state,'active');
  const root=createUiRoot(options);
  try{
    const result=root.commit(await root.prepare());
    assert.equal(result.kind,'committed');assert.deepEqual(result.postCommitErrors,[]);
    assert.equal(f.end(oldStick,x,y),false);assert.equal(f.end(oldGuard,x,y),false);
    assert.equal(picked,0,'old releases cannot choose an option on the new modal');
    const fresh=f.begin(3,x,y);assert.ok(fresh);
    f.end(fresh,x,y);assert.equal(picked,1,'a genuinely new contact activates the visible option');
  }finally{root.dispose();}
});

test('hero health follows his head independently of the enemy pip pool',async t=>{
  const {hud,game,view}=await fixture(t);
  hud.setVisible(true);hud.setInteractive(true);
  game.hero.hp=30;
  hud.update(game,view);
  const bar=hud.snapshot().overhead;
  assert.ok(bar.visible);
  assert.equal(bar.fraction,.25);
  view.screen=()=>[.62,.46,.9];
  hud.update(game,view);
  assert.ok(hud.snapshot().overhead.x>bar.x);
  view.screen=()=>[.5,.5,1.1];
  hud.update(game,view);
  assert.equal(hud.snapshot().overhead.visible,false);
});
