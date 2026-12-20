import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
const {checkView,planView}=await import('@egret/engine/web/view');
const moduleUrl=new URL('../src/ui/menus.mjs',import.meta.url);
const menus=()=>import(moduleUrl);
const settings=()=>({quality:'high',sensitivity:1,adsSensitivity:.62,invertY:false,volume:.8,fov:74,lang:'zh'});
const states=['title','pause','dead','debrief','panel','bag','boot','error'];
const cases=[
  ['narrow',409,728,'portrait','phone',44/48],
  ['shortWide',824,354,'landscape','phone',44/48],
  ['notchWide',800,429,'landscape','phone',44/48],
  ['tablet',960,720,'landscape','tablet',1.066],
  ['tabletPortrait',614,819,'portrait','tablet',1.25],
  ['desktop',1536,864,'landscape','tablet',1.25]
];
const defaultState=()=>({mode:'title',settings:settings(),panel:'settings',mouseStatus:null,touch:false,
  dead:{time:'04:10',terminals:'1/3'},debrief:{rating:'A',time:'06:16',accuracy:'31%',kills:'8',headshots:'3',
    rows:[{label:'intel',value:'1000',rarity:4}],total:'1000'},bag:null,boot:{message:'Loading',loaded:5,total:10},
  error:'Network failed',full:{available:true,active:false,busy:false,failed:false}});
const nop=()=>{};
const actions={deploy:nop,resume:nop,restart:nop,openPanel:nop,closePanel:nop,selectWeapon:nop,closeBag:nop,
  'drag-look':nop,changed:nop,click:nop,toggleFullscreen:nop,reload:nop};
test('all menu layouts are validated native view data, with complete stable named variants',async()=>{
  const {buildMenuView}=await menus(),s=defaultState();
  for(const lang of ['zh','en']){
    s.settings.lang=lang;
    for(const kind of states){
      const {description,bind}=buildMenuView(kind,s,actions);
      const names=checkView(description);
      assert.ok(names.size,kind);
      for(const name of Object.keys(bind))assert.ok(names.has(name),kind+': '+name);
      for(const [profile,width,height,orientation,form,scale] of cases){
        const frame={screen:{x:0,y:0,width,height},safe:{x:0,y:0,width,height},orientation,form};
        const plan=planView(description,frame);
        assert.ok(plan.parts.length>0,profile+kind);
        const root=plan.parts[0].rect;
        assert.ok(root.width<=width+.01&&root.height<=height+.01,profile+kind);
        // The planner can leave offscreen children under deliberate native scroll;
        // their declared hit sizes must still meet the minimum.
        for(const part of plan.parts){
          const interactive=part.part?.type==='button'||part.part?.type==='toggle';
          if(interactive)assert.ok(part.rect.width*scale>=43.9&&part.rect.height*scale>=43.9,profile+' '+kind+' '+part.part.name);
          let ancestor=part.parent,scrolling=false;
          while(ancestor>=0){if(plan.parts[ancestor].part.scroll){scrolling=true;break;}ancestor=plan.parts[ancestor].parent;}
          if(!scrolling)assert.ok(part.rect.x>=0&&part.rect.y>=0&&part.rect.x+part.rect.width<=width+.05&&part.rect.y+part.rect.height<=height+.05,
            profile+' '+kind+' '+part.part.name+' outside screen '+JSON.stringify(part.rect));
        }
      }
    }
  }
});
test('setting steppers quantize all old ranges, bound values, and invoke changed only on actual change',async()=>{
  const {buildMenuView}=await menus(),s=defaultState(),changes=[];
  const {bind}=buildMenuView('panel',s,{...actions,changed:key=>changes.push(key)});
  bind.sensitivityPlus.tap(s); assert.equal(s.settings.sensitivity,1.05);
  bind.adsSensitivityMinus.tap(s); assert.equal(s.settings.adsSensitivity,.61);
  bind.fovPlus.tap(s); assert.equal(s.settings.fov,75);
  bind.volumeMinus.tap(s); assert.equal(s.settings.volume,.75);
  assert.equal(bind.adsSensitivityValue.text(s),'0.61×');
  s.settings.volume=1;
  bind.volumePlus.tap(s); assert.equal(s.settings.volume,1);
  assert.deepEqual(changes,['sensitivity','adsSensitivity','fov','volume']);
});
test('deploy and resume actions are called synchronously, and waiting disables capture',async()=>{
  const {buildMenuView}=await menus(),s=defaultState(),events=[];
  const callbacks={...actions,click:()=>events.push('click'),deploy:()=>events.push('deploy'),resume:()=>events.push('resume'),
    openPanel:name=>events.push(name),restart:()=>events.push('restart'),toggleFullscreen:()=>events.push('fullscreen')};
  const title=buildMenuView('title',s,callbacks);
  title.bind.deploy.tap(s);
  assert.deepEqual(events,['click','deploy']);
  const pause=buildMenuView('pause',s,callbacks);
  pause.bind.resume.tap(s);
  assert.deepEqual(events,['click','deploy','click','resume']);
  s.mouseStatus='waiting';assert.equal(pause.bind.resume.disabled(s),true);
  assert.equal(pause.bind.dragLook.visible(s),false);
  // A second activation while the first trusted request is pending must not
  // immediately replace the modal that owns it or restart the game.
  const before=events.filter(name=>name!=='click');
  for(const name of ['resume','settings','controls','restart','fullscreen']){
    assert.equal(pause.bind[name].disabled?.(s)??false,true,name+' while lock pending');
    pause.bind[name].tap(s); // any already queued native activation is harmless
  }
  assert.deepEqual(events.filter(name=>name!=='click'),before);
  s.mouseStatus='failed';assert.equal(pause.bind.retryLabel?.text?.(s)??pause.bind.resume.text(s),'重试鼠标锁定');
  assert.equal(pause.bind.dragLook.visible(s),true);
  for(const status of [null,'failed','released']){
    s.mouseStatus=status;
    for(const name of ['settings','controls','restart','fullscreen']){
      assert.equal(pause.bind[name].disabled?.(s)??false,false,name+' after request settles');
    }
  }
  for(const name of ['settings','controls','restart','fullscreen'])pause.bind[name].tap(s);
  assert.deepEqual(events.filter(name=>name!=='click'),[...before,'settings','controls','restart','fullscreen']);
});
test('language, boot/result and backpack presentation do not mutate supplied game data',async()=>{
  const {snapshotDebrief,snapshotBag}=await menus();
  const game={t:376,stats:{shots:10,hits:3,kills:5,headshots:1},rating:()=> 'B',
    player:{weapon:'pistol',bandages:2,grenades:1},weapons:{rifle:{ammo:1,reserve:99},pistol:{ammo:4,reserve:Infinity},marksman:{ammo:2,reserve:16}},
    loot:[{key:'wire',value:4,rarity:1},{key:'chip',value:10,rarity:6}],lootValue:14,terminalsDone:1,terminals:[{}, {}, {}],attachments:['foregrip']};
  const d=snapshotDebrief(game),b=snapshotBag(game);
  assert.equal(d.time,'06:16');assert.equal(d.rows[1].key,'chip');assert.equal(d.rows[2].key,'wire');
  assert.equal(d.accuracy,'30%');assert.equal(b.rows.length,12);assert.equal(b.weapons[1].reserve,'∞');assert.equal(b.current,'pistol');
  assert.equal(game.loot[0].key,'wire');assert.equal(game.weapons.pistol.reserve,Infinity);
});




test('native stack menu lifecycle preserves the active modal, live bag and synchronous fullscreen call',async()=>{
  const {createMenus}=await menus(),s=settings(),opened=new Map(),calls=[],errors=[];
  const play={browser:{pointer:{cancelAll(reason){assert.equal(reason,'suspended');}}},show(description,options){
    const label=description.label;
    const v={description,options,focused:options.initialFocus,show(){},hide(){},refresh(){},
      close(){opened.delete(label);},focus(name){this.focused=name;return true;}};
    opened.set(label,v);return v;
  }};
  const doc=new EventTarget();
  doc.fullscreenEnabled=true;doc.exitFullscreen=()=>{calls.push('exit');doc.fullscreenElement=null;};
  const area={ownerDocument:doc,requestFullscreen(){calls.push('enter');doc.fullscreenElement=area;}};
  const menu=createMenus(play,area,s,{...actions,closeBag:undefined,onError:e=>errors.push(e)});
  const settle=()=>new Promise(r=>setTimeout(r,20));
  try{
    menu.show('title');await settle();
    const title=opened.get('断流行动');assert.ok(title);
    title.options.bind.fullscreen.tap(title.options.state);
    assert.deepEqual(calls,['enter']);await settle();
    assert.equal(menu.snapshot().fullscreen.active,true);
    title.options.bind.settings.tap(title.options.state);await settle();
    assert.equal(menu.snapshot().screens.modal,'fps-panel');
    const panel=opened.get('设置');panel.options.bind.controlsTab.tap(panel.options.state);await settle();
    assert.equal(menu.snapshot().panel,'controls');
    panel.options.bind.langEn.tap(panel.options.state);await settle();
    assert.equal(s.lang,'en');assert.equal(menu.snapshot().panel,'controls');
    assert.equal(menu.handleBack(),true);await settle();
    assert.equal(menu.snapshot().panel,null);assert.equal(menu.snapshot().screens.active,'fps-title');
    menu.show('none');await settle();assert.equal(menu.snapshot().screens.active,undefined);
    assert.equal(menu.toggleBag(true),true);await settle();assert.equal(menu.bagOpen,true);
    assert.equal(menu.snapshot().screens.active,'fps-bag');
    assert.equal(menu.handleBack(),true);await settle();assert.equal(menu.bagOpen,false);
    menu.setBoot({message:'Loading',loaded:3,total:9});await settle();
    assert.equal(menu.snapshot().screens.active,'fps-boot');
    menu.hideBoot();await settle();assert.equal(menu.snapshot().screens.active,undefined);
    menu.setError('Loading failed');await settle();assert.equal(menu.snapshot().screens.active,'fps-error');
    assert.deepEqual(errors,[]);
  }finally {await menu.dispose();}
});


test('native settings expose explicit pointer mode and reduced-motion choices with reliable defaults',async()=>{
  const {buildMenuView}=await menus(),s=defaultState(),changed=[];
  const buttons=buildMenuView('panel',s,{...actions,changed:key=>changed.push(key)}).bind;
  assert.equal(buttons.mouseModeLabel.text(s),'鼠标模式 · 原始锁定可选');
  assert.equal(buttons.mouseModeLock.text(s),'锁定');
  assert.equal(buttons.mouseModeDrag.text(s),'拖动');
  assert.equal(buttons.reducedMotionSystem.text(s),'跟随系统');
  assert.equal(buttons.reducedMotionReduce.text(s),'减少');
  assert.equal(buttons.reducedMotionNormal.text(s),'正常');
  assert.notEqual(buttons.mouseModeLock.color(s),buttons.mouseModeDrag.color(s));
  assert.notEqual(buttons.reducedMotionSystem.color(s),buttons.reducedMotionReduce.color(s));
  // Selecting the effective default is a no-op, even for old saved settings.
  buttons.mouseModeLock.tap(s);buttons.reducedMotionSystem.tap(s);
  assert.deepEqual(changed,[]);
  buttons.mouseModeDrag.tap(s);buttons.reducedMotionReduce.tap(s);
  assert.equal(s.settings.mouseMode,'drag');assert.equal(s.settings.reducedMotion,'reduce');
  buttons.reducedMotionNormal.tap(s);assert.equal(s.settings.reducedMotion,'normal');
  buttons.reducedMotionSystem.tap(s);assert.equal(s.settings.reducedMotion,'system');
  buttons.mouseModeLock.tap(s);assert.equal(s.settings.mouseMode,'lock');
  assert.deepEqual(changed,['mouseMode','reducedMotion','reducedMotion','reducedMotion','mouseMode']);
  s.settings.lang='en';
  assert.equal(buttons.mouseModeLabel.text(s),'Mouse mode · Raw optional');
  assert.equal(buttons.mouseModeLock.text(s),'Lock');
  assert.equal(buttons.mouseModeDrag.text(s),'Drag');
  assert.equal(buttons.reducedMotionSystem.text(s),'System');
  assert.equal(buttons.reducedMotionReduce.text(s),'Reduced');
  assert.equal(buttons.reducedMotionNormal.text(s),'Normal');
});

test('title is a left-aligned native dossier on wide screens and a centered card on portrait',async()=>{
  const {buildMenuView}=await menus(),s=defaultState();
  const {description,bind}=buildMenuView('title',s,actions);
  for(const [profile,w,h,orientation,form] of cases){
    const frame={screen:{x:0,y:0,width:w,height:h},safe:{x:0,y:0,width:w,height:h},orientation,form};
    const plan=planView(description,frame),card=plan.parts.find(p=>p.part.name==='mainCard');
    assert.ok(card,profile);
    if(orientation==='landscape'){
      assert.ok(card.rect.x<Math.max(40,w*.08),profile+' left margin');
      assert.ok(card.rect.width<w*.57,profile+' preserves right scene preview');
    }else assert.ok(Math.abs(card.rect.x+card.rect.width*.5-w*.5)<1,profile+' centered portrait');
  }
  assert.ok(description.skin.dim<=.32,'title preview has less dim than pause');
  assert.equal(bind.mainCard.label(s),'行动概要');
});
test('named structural menu groups have localized semantic labels rather than internal ids',async()=>{
  const {buildMenuView}=await menus(),s=defaultState();
  for(const lang of ['zh','en']){
    s.settings.lang=lang;
    for(const kind of states){
      const {description,bind}=buildMenuView(kind,s,actions);
      for(const [name,type] of checkView(description)){
        if(type!=='panel')continue;
        const actual=bind[name]?.label?.(s);
        assert.ok(typeof actual==='string'&&actual.trim()&&actual!==name,kind+' '+lang+' '+name);
      }
    }
  }
});

test('settings uses three visible native pages without offscreen interactive rows, with all choices retained',async()=>{
  const {buildMenuView}=await menus(),s=defaultState(),{description,bind}=buildMenuView('panel',s,actions);
  for(const [key,label] of [['display','画面'],['input','输入'],['general','通用']]){
    const suffix=key[0].toUpperCase()+key.slice(1),tab=bind['settings'+suffix+'Tab'];
    assert.equal(tab.text(s),label);tab.tap(s);assert.equal(s.settingsPage,key);assert.equal(tab.selected(s),true);
    for(const other of ['display','input','general'])assert.equal(bind[other+'Page'].visible(s),other===key);
  }
  assert.equal(bind.desktopRange.visible?.(s)??true,true);
  const names=checkView(description);
  for(const key of ['qualityHigh','mouseModeLock','sensitivityPlus','adsSensitivityPlus','fovPlus','volumePlus','reducedMotionReduce','invertYOn','langEn','fullscreenPanel'])assert.equal(names.get(key),'button',key);
  s.settings.lang='en';assert.equal(bind.settingsDisplayTab.text(s),'Display');assert.equal(bind.settingsInputTab.text(s),'Input');assert.equal(bind.settingsGeneralTab.text(s),'General');
});
test('backpack keeps 12 slots and exposes weapon, attachment and supply tabs on PC and touch',async()=>{
  const {buildMenuView}=await menus(),s=defaultState(),picked=[],calls=[];
  s.bag={rows:Array(12).fill(null),weapons:Array(3).fill({ammo:5,reserve:'9'}),current:'rifle',attachments:[]};
  const {description,bind}=buildMenuView('bag',s,{...actions,selectWeapon:k=>picked.push(k),closeBag:()=>calls.push('close')});
  const names=checkView(description);
  for(let i=0;i<12;i++)assert.equal(names.get('bagItem'+i),'text');
  for(const [key,label] of [['weapons','武器'],['attachments','配件'],['supplies','补给']]){
    const suffix=key[0].toUpperCase()+key.slice(1),tab=bind['bag'+suffix+'Tab'];
    assert.equal(tab.text(s),label);tab.tap(s);assert.equal(s.bagTab,key);assert.equal(tab.selected(s),true);
    for(const other of ['weapons','attachments','supplies'])assert.equal(bind['bag'+other[0].toUpperCase()+other.slice(1)+'Page'].visible(s),other===key);
  }
  bind.bagWeaponsTab.tap(s);
  for(const touch of [false,true]){
    s.touch=touch;assert.ok(bind.bagWeapon1.visible?.(s)??true);assert.equal(bind.bagWeapon1.label(s),'P-17 手枪');bind.bagWeapon1.tap(s);
  }
  assert.deepEqual(picked,['pistol','pistol']);assert.deepEqual(calls,['close','close']);
});

test('backpack delegates Close inside the native action before any asynchronous work',async()=>{
  const {createMenus}=await menus(),s=settings(),opened=new Map(),calls=[];
  const play={browser:{pointer:{cancelAll(){}}},show(description,options){
    const view={description,options,show(){},hide(){},refresh(){},close(){opened.delete(description.label)}};
    opened.set(description.label,view);return view;
  }};
  const doc=new EventTarget();doc.fullscreenEnabled=false;
  let menu;
  menu=createMenus(play,{ownerDocument:doc},s,{...actions,requestCloseBag(){calls.push('gesture');menu.toggleBag(false);}});
  const settle=()=>new Promise(r=>setTimeout(r,20));
  try{
    menu.show('none');await settle();menu.toggleBag(true);await settle();
    const bag=opened.get('背包');
    assert.equal(bag.options.initialFocus,'bagWeaponsTab');
    assert.equal(menu.snapshot().bagTab,'weapons');
    bag.options.bind.bagAttachmentsTab.tap(bag.options.state);
    assert.equal(menu.snapshot().bagTab,'attachments');
    bag.options.bind.closeBag.tap(bag.options.state);
    assert.deepEqual(calls,['gesture']);assert.equal(menu.bagOpen,false);
  }finally{await menu.dispose();}
});
test('help separates keyboard, touchscreen and mapped gamepad descriptions in both languages',async()=>{
  const {buildMenuView}=await menus(),s=defaultState(),{bind}=buildMenuView('panel',s,actions);
  assert.equal(bind.keyboardHeader.text(s),'键盘与鼠标');assert.equal(bind.touchHeader.text(s),'触屏');assert.equal(bind.padHeader.text(s),'手柄');
  assert.equal(bind.padKey0.text(s),'L Stick');assert.equal(bind.padKey11.text(s),'Start');
  s.settings.lang='en';assert.equal(bind.padHeader.text(s),'Gamepad');assert.equal(bind.padDesc11.text(s),'Pause');
  assert.match([0,1,2,3].map(i=>bind['padHelp'+i].text(s)).join(' '),/Tab \/ Shift\+Tab/);
});

test('optional raw mouse lock is localized and cannot silently replace ordinary lock',async()=>{
  const {buildMenuView}=await menus(),s=defaultState(),changes=[];
  const panel=buildMenuView('panel',s,{...actions,changed:key=>changes.push(key)}),b=panel.bind;
  assert.equal(b.mouseModeRaw.text(s),'原始锁定');
  assert.match(b.mouseModeLabel.text(s),/原始锁定可选/);
  assert.notEqual(b.mouseModeLock.color(s),b.mouseModeRaw.color(s));
  b.mouseModeLock.tap(s);assert.deepEqual(changes,[]);
  b.mouseModeRaw.tap(s);assert.equal(s.settings.mouseMode,'raw');assert.deepEqual(changes,['mouseMode']);
  assert.notEqual(b.mouseModeRaw.color(s),b.mouseModeLock.color(s));
  b.mouseModeRaw.tap(s);assert.deepEqual(changes,['mouseMode']);
  s.mouseStatus='failed';
  const pause=buildMenuView('pause',s,actions).bind;
  const notes=()=>[0,1,2].map(i=>pause['pointerNote'+i].text(s)).join('');
  assert.match(notes(),/普通锁定/);assert.match(notes(),/设置/);
  s.settings.lang='en';
  assert.equal(b.mouseModeRaw.text(s),'Raw lock');assert.match(b.mouseModeLabel.text(s),/Raw optional/);
  assert.match(notes(),/Choose Lock/);
  b.mouseModeLock.tap(s);assert.equal(s.settings.mouseMode,'lock');assert.deepEqual(changes,['mouseMode','mouseMode']);
  assert.match(notes(),/The browser could not lock/);
});

test('all three native pointer choices fit nine actual screen-profile geometries without an extra row',async()=>{
  const {buildMenuView}=await menus(),s=defaultState(),profiles=[
    [375,667,0,0,0,0],[393,852,0,59,0,34],[852,393,59,0,59,21],[360,800,0,24,0,0],
    [768,1024,0,0,0,0],[1024,768,0,0,0,0],[873,325,0,0,0,0],[884,1104,0,0,0,0],[1920,1080,0,0,0,0]];
  for(const lang of ['zh','en']){
    s.settings.lang=lang;s.settingsPage='input';
    const {description}=buildMenuView('panel',s,actions);
    for(const [w,h,l,t,r,b] of profiles){
      const upright=h>w,base=Math.min(w/(upright?420:960),h/(upright?760:540)),scale=Math.min(1.25,Math.max(44/48,base));
      const frame={screen:{x:0,y:0,width:w/scale,height:h/scale},safe:{x:l/scale,y:t/scale,width:(w-l-r)/scale,height:(h-t-b)/scale},orientation:upright?'portrait':'landscape',form:Math.min(w,h)>=600?'tablet':'phone'};
      const plan=planView(description,frame);
      const items=['mouseModeLock','mouseModeRaw','mouseModeDrag'].map(name=>plan.parts.find(p=>p.part.name===name)?.rect);
      assert.ok(items.every(r=>r&&r.width*scale>=43.9&&r.height*scale>=43.9),lang+' '+w+'x'+h);
      assert.ok(items.every(r=>Math.abs(r.y-items[0].y)<.01),'one existing preference row');
      const safe=frame.safe;
      for(let i=0;i<items.length;i++){
        const a=items[i];assert.ok(a.x>=safe.x-.01&&a.y>=safe.y-.01&&a.x+a.width<=safe.x+safe.width+.01&&a.y+a.height<=safe.y+safe.height+.01);
        if(i)assert.ok(items[i-1].x+items[i-1].width<a.x);
      }
    }
  }
});

test('compact title keeps a single prominent deployment control and a complete secondary row', async()=>{
  const {buildMenuView}=await menus();
  for (const lang of ['zh','en']) for (const touch of [true,false]) {
    const s={...defaultState(),touch};s.settings.lang=lang;
    const {description,bind}=buildMenuView('title',s,actions);
    checkView(description);
    const safe={x:64,y:0,width:852,height:325};
    const plan=planView(description,{screen:{x:0,y:0,width:980,height:349},safe,orientation:'landscape',form:'phone'});
    const rect=name=>plan.parts.find(p=>p.part.name===name)?.rect;
    const frame=rect('mainCard'),start=rect('deploy'),settings=rect('settings'),controls=rect('controls');
    assert.ok(frame.y>=safe.y && frame.y+frame.height<=safe.y+safe.height);
    assert.ok(start.width>frame.width*.86 && start.height>48);
    assert.equal(settings.y,controls.y);
    assert.ok(settings.y-start.y-start.height>=5);
    if(touch)assert.ok(Math.abs(controls.x+controls.width-start.x-start.width)<.1);
    const lines=Object.entries(bind).filter(([k])=>/^premise\d/.test(k)).map(([,v])=>v.text(s));
    assert.ok(lines.every(line=>!/^\s*[。，、]/.test(line)));
    const {TEXT}=await import('../src/text.mjs');
    assert.equal(lines.join('').replace(/\s/g,''),TEXT[lang].premise.replace(/\s/g,''));
  }
});

test('touch help leads on phones, while keyboard help remains first for mouse users',async()=>{
  const {buildMenuView}=await menus();
  for(const touch of [true,false]){
    const s={...defaultState(),touch,panel:'controls'};
    const {description}=buildMenuView('panel',s,actions);
    const frame={x:0,y:0,width:830,height:325};
    const {parts}=planView(description,{screen:frame,safe:frame,orientation:'landscape',form:'phone'});
    const headers=parts.filter(p=>['keyboardHeader','touchHeader','padHeader'].includes(p.part.name));
    assert.equal(headers.length,3);
    assert.equal(headers[0].part.name,touch?'touchHeader':'keyboardHeader');
  }
});

test('all 12 slots and all interactive rows fit inside the landscape bag on short safe areas',async()=>{
  const {buildMenuView}=await menus(),s={...defaultState(),touch:true};
  const {description}=buildMenuView('bag',s,actions);
  for(const height of [315,325,349,375,429]){
    const safe={x:60,y:0,width:826,height};
    const {parts}=planView(description,{screen:{x:0,y:0,width:946,height:height+24},safe,orientation:'landscape',form:'phone'});
    const frame=parts.find(p=>p.part.name==='bagCard').rect;
    for(const {part,rect} of parts.filter(p=>p.part.type==='button'||/^bagItem\d/.test(p.part.name))){
      assert.ok(rect.y>=frame.y+5&&rect.y+rect.height<=frame.y+frame.height-5,part.name+' at '+height);
      if(part.type==='button')assert.ok(rect.height>=48);
    }
  }
});

test('loading artwork belongs to the native screen, not progress events or gameplay',async()=>{
  const {createMenus}=await menus(),{Sprite}=await import('@egret/engine');
  const doc=new EventTarget(),ui=new Sprite(),events=[],errors=[];
  let changed,draws=0;
  const play={ui,screen:{x:-280,y:0,width:1520,height:540},browser:{
    onScreenChange(callback){changed=callback;return ()=>{changed=undefined;};}
  },sprite(draw,parent){
    const node=new Sprite();parent.addChild(node);
    const clear=node.graphics.clear.bind(node.graphics);
    node.graphics.clear=()=>{draws++;return clear();};
    draw?.(node.graphics);events.push('sprite');return node;
  },remove(node){ui.removeChild(node);node.dispose();events.push('remove');},
    show(description){events.push(description.label);return {show(){},hide(){},refresh(){},close(){}};}};
  const menu=createMenus(play,{ownerDocument:doc},settings(),{...actions,onError:e=>errors.push(e)});
  const settle=()=>new Promise(r=>setTimeout(r,20));
  try{
    menu.setBoot({loaded:0,total:46});await settle();
    assert.deepEqual(errors,[]);assert.equal(events[0],'sprite');
    assert.equal(ui.numChildren,1);assert.equal(draws,1);
    assert.equal(ui.getChildAt(0).touchEnabled,false);
    menu.setBoot({loaded:43,total:46});changed();await settle();
    assert.equal(draws,1,'no redraw on progress or unchanged viewport');
    play.screen={x:0,y:-52,width:420,height:864};changed();
    assert.equal(draws,2);
    menu.show('title');await settle();
    assert.equal(ui.numChildren,0);assert.equal(changed,undefined);
    menu.setBoot({loaded:1,total:46});await settle();
    menu.setError('Offline');await settle();
    assert.equal(ui.numChildren,0);assert.equal(changed,undefined);
    assert.deepEqual(errors,[]);
  }finally{await menu.dispose();ui.dispose();}
});

test('native loading count and status have separate bounds in both orientations',async()=>{
  const {buildMenuView}=await menus();
  for(const lang of ['zh','en']){
    const s={...defaultState(),boot:{message:lang==='zh'?'正在上传场景资源':'Loading Qinglan Station',loaded:43,total:46}};
    s.settings.lang=lang;
    const {description,bind}=buildMenuView('boot',s,actions);
    assert.equal(bind.loadCount.text(s),'43 / 46');
    assert.equal(bind.loadProgress.value(s),43/46);
    const phased={...s,boot:{...s.boot,loaded:96,total:100}};
    assert.equal(bind.loadCount.text(phased),'96%');
    assert.equal(bind.loadProgress.value(phased),.96);
    for(const [,width,height,orientation,form] of cases){
      const safe={x:0,y:0,width,height};
      const {parts}=planView(description,{screen:safe,safe,orientation,form});
      const rect=name=>parts.find(p=>p.part.name===name).rect;
      const label=rect('loading'),n=rect('loadCount'),frame=rect('mainCard');
      assert.ok(n.width>=78 && label.width>=200);
      assert.ok(n.x>=label.x+label.width || n.y>=label.y+label.height);
      assert.ok(n.x+n.width<=frame.x+frame.width&&n.y+n.height<frame.y+frame.height);
    }
  }
});

test('the briefing enables help and settings during streaming and preserves the panel on readiness',async()=>{
  const {createMenus}=await menus();
  const doc={addEventListener(){},removeEventListener(){}};
  const opened=[],commands=[];
  let painted=false,resolveText;
  const text=new Promise(resolve=>{resolveText=resolve;});
  const play={browser:{pointer:{cancelAll(){}}},show(description,options){
    const ref={description,options,focused:options.initialFocus,show(){},hide(){},refresh(){},close(){},
      textReady(name){if(name==='settings')return text;}};
    opened.push(ref);return ref;
  }};
  const settle=()=>new Promise(resolve=>setTimeout(resolve,10));
  const menu=createMenus(play,{ownerDocument:doc},settings(),{...actions,deploy:()=>commands.push('deploy')});
  try{
    menu.setBriefing(0,12);await settle();
    void menu.titleReady().then(()=>{painted=true;});
    await settle();
    assert.equal(painted,false,'wait for native settings label');
    resolveText();await menu.titleReady();
    assert.equal(painted,true,'allow the interactive briefing while station models stream');
    const {bind,state}=opened[0].options;
    assert.ok(bind.deploy.disabled(state));
    assert.match(bind.deploy.text(state),/12%/);
    bind.deploy.tap(state);assert.equal(commands.length,0);
    bind.settings.tap(state);await settle();
    assert.equal(menu.snapshot().panel,'settings');
    menu.setBriefing(1,83);
    assert.equal(bind.stationLoad.value(state),.83);
    menu.show('title');await settle();
    assert.equal(menu.snapshot().panel,'settings');
    assert.equal(menu.snapshot().screens.active,'fps-panel');
    assert.equal(menu.snapshot().boot,false);
    assert.equal(opened.length,2);
    menu.handleBack();await settle();
    assert.equal(bind.deploy.disabled(state),false);
    assert.equal(bind.deploy.text(state),'部署');
    bind.deploy.tap(state);assert.deepEqual(commands,['deploy']);
  }finally{await menu.dispose();}
});
