import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
const {checkView,planView}=await import('@egret/engine/web/view');
const {battleWords,projectBattleUi,buildBattleHud,buildBattlePrompt}=await import('../web/jyx2/ui/native/battle-ui.mjs');
const {buildBattleResult,normalizeResultCopy}=await import('../web/jyx2/ui/native/battle-result-ui.mjs');

const words=battleWords('en');
const actor={name:'Synthetic player',side:0,hp:6,maxHp:9,mp:4,maxMp:8,learnedMagics:[1,2],moved:false};
const target={name:'Synthetic counterpart',side:1,hp:3,maxHp:7,action:'wait'};
function state(overrides={}){
  return {result:null,pendingResult:null,round:2,turn:actor,canAct:true,auto:false,moveRange:3,target,activeMagicName:'Sample',
    ...overrides};
}
test('battle UI projection reads only host-provided flags, choices, preview and counts',()=>{
  const plain=projectBattleUi({state:state(),actions:['move','status','rest']},words);
  assert.equal(plain.phase,'active');
  assert.equal(plain.commands.KeyM.enabled,true);
  assert.equal(plain.commands.KeyI.enabled,false);
  assert.equal(plain.commands.Enter.enabled,false);
  assert.equal(plain.actor.hpRatio,2/3);
  assert.equal(plain.target.vitalRatio,3/7);
  const selecting=projectBattleUi({state:state({selection:{type:'move'}}),actions:['move'],
    preview:{type:'move',path:[{},{}],stamina:2},context:{}},words);
  assert.equal(selecting.commands.Enter.enabled,true);
  assert.equal(selecting.commands.KeyM.pressed,true);
  assert.equal(selecting.target.showMeter,false);
  assert.match(selecting.target.detail,/2 \/ 3/);
  const disabled=projectBattleUi({state:state({auto:true}),actions:['move','status']},words);
  assert.equal(disabled.commands.KeyM.enabled,false);
  assert.equal(disabled.commands.Tab.pressed,true);
});
test('modal phase and invalid preview are explicit without changing any game rule',()=>{
  assert.equal(projectBattleUi({state:undefined},words).phase,'hidden');
  assert.equal(projectBattleUi({state:state({result:false})},words).phase,'hidden');
  assert.equal(projectBattleUi({state:state(),context:{prompt:'restart'}},words).phase,'confirm');
  assert.equal(projectBattleUi({state:state(),context:{prompt:'host-owned-prompt'}},words).phase,'hidden');
  const invalid=projectBattleUi({state:state({selection:{type:'move'}}),context:{invalid:true}},words);
  assert.equal(invalid.target.tone,'warning');
});
const frames=[
  {orientation:'landscape',form:'phone',screen:{x:-180,y:0,width:1320,height:540},safe:{x:-120,y:0,width:1200,height:490}},
  {orientation:'portrait',form:'phone',screen:{x:0,y:0,width:492,height:990},safe:{x:0,y:40,width:492,height:900}},
  {orientation:'landscape',form:'tablet',screen:{x:0,y:0,width:960,height:720},safe:{x:0,y:0,width:960,height:720}},
  {orientation:'portrait',form:'tablet',screen:{x:0,y:0,width:720,height:960},safe:{x:0,y:0,width:720,height:960}}
];
function safely(plan,name,min=74){
  const {rect:r}=plan.parts[plan.names.get(name)],s=plan.area;
  assert.ok(r.width>=min&&r.height>=min,JSON.stringify({name,r,variant:plan.variant}));
  assert.ok(r.x>=s.x&&r.y>=s.y&&r.x+r.width<=s.x+s.width+1e-6&&r.y+r.height<=s.y+s.height+1e-6,JSON.stringify({name,r,s}));
  return r;
}
function noOverlap(rects){
  for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){
    const a=rects[i],b=rects[j];
    assert.ok(Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)<=0.01||
      Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)<=0.01,JSON.stringify({a,b}));
  }
}
test('actual native planner keeps all primary command targets within safe area and non-overlapping',()=>{
  const views=buildBattleHud(words),prompt=buildBattlePrompt(words);
  assert.ok(checkView(views).size>0);assert.ok(checkView(prompt).size>0);
  for(const frame of frames){
    const plan=planView(views,frame);
    noOverlap(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyF','KeyM','KeyI','Enter','KeyB','KeyT','KeyV','KeyL','Tab','more']
      .map(name=>safely(plan,name)));
    for(const name of ['KeyR','Escape'])safely(plan,name);
    const confirmation=planView(prompt,frame);
    noOverlap(['confirm-back','confirm-accept'].map(name=>safely(confirmation,name)));
  }
});
test('fixed 640×360 design keeps compact primary controls separate and secondary commands available',()=>{
  const frame={orientation:'landscape',form:'phone',screen:{x:0,y:0,width:640,height:360},safe:{x:0,y:0,width:640,height:360}};
  const desc=buildBattleHud(words,{compact:true});
  assert.ok(checkView(desc).size>0);
  const plan=planView(desc,frame);
  noOverlap(['KeyW','KeyA','KeyS','KeyD','KeyM','KeyI','Enter','KeyB','Tab','more'].map(name=>safely(plan,name,56)));
  noOverlap(['KeyQ','KeyF','KeyR','Escape','KeyM','KeyI','Enter','KeyB','KeyT','KeyV','KeyL','Tab','more'].map(name=>safely(plan,name,56)));
  for(const name of ['actor-card','target-card','encounter-context'])assert.ok(plan.names.has(name));
});
test('result screen accepts only injected summary records and has native scrollable details',()=>{
  const result=normalizeResultCopy({won:false,summary:'Original synthetic summary · Sample record',detail:'Return to the test scene.'},words);
  assert.equal(result.won,false);
  assert.ok(result.lines.some(line=>line.includes('Sample record')));
  const view=buildBattleResult(words,result);
  assert.ok(checkView(view).size>0);
  for(const frame of frames){
    const plan=planView(view,frame);
    safely(plan,'continue');
    assert.ok(plan.names.has('result-scroll'));
  }
});

test('injected encounter metadata is preserved without changing commands or result',()=>{
  const meta={title:'Synthetic arena',status:'3 / 5',hint:'Choose a cell'};
  const ui=projectBattleUi({state:state(),actions:['move'],context:meta},words);
  assert.deepEqual(ui.metadata,meta);
  assert.equal(ui.commands.KeyM.enabled,true);
  assert.equal(projectBattleUi({state:state({result:false}),context:meta},words).phase,'hidden');
});
test('previews show the actual recipient, stamina and only the first strike energy',()=>{
  const rival={...target,hp:19,maxHp:40};
  const input={state:state({turn:{...actor,physicalPower:34,poison:8},selection:{type:'magic'}}),
    preview:{type:'magic',name:'Palm',targets:[rival],mp:5,stamina:3,strikes:2}};
  const ui=projectBattleUi(input,words);
  assert.equal(ui.actor.stamina,'SP 34');
  assert.match(ui.actor.condition,/Poison 8/);
  assert.equal(ui.target.vitalRatio,19/40);
  assert.equal(ui.target.detail,rival.name);
  assert.equal(ui.target.vitals,'HP 19/40 · 1st MP −5 · SP −6');
  assert.equal(ui.commands.Enter.text,'Cast');
  assert.equal(ui.commands.Enter.label,'Confirm preview');
  assert.match(ui.guidance,/Cast/);
  const empty=projectBattleUi({...input,preview:{...input.preview,mp:0,targets:[]}},battleWords('zh'));
  assert.equal(empty.commands.Enter.enabled,true);
  assert.match(empty.guidance,/仍會消耗/);
  assert.doesNotMatch(empty.target.vitals,/−0/);
  assert.equal(empty.target.showMeter,false);
  const invalid=projectBattleUi({...input,context:{invalid:true}},words);
  assert.equal(invalid.commands.Enter.enabled,false);
  assert.equal(invalid.target.tone,'warning');
});

test('battle HUD ignores animation-only ticks, tracks in-place changes, and dismisses the preview with Escape',async t=>{
  const {createBattleControls}=await import('../web/jyx2/ui/native/battle-ui.mjs');
  const live=state({turn:{...actor,physicalPower:25},selection:{type:'move'}}),controls=[];
  let refreshed=0,presented=0,bindings,enabled=['move','status'],locale='en';
  const game={orientation:'landscape',screen:{width:640},show(_view,{bind}){
    bindings=bind;
    return {show(){presented++},refresh(){refreshed++},close(){}};
  }};
  const ui=createBattleControls(game,{language:()=>locale,getState:()=>live,
    getModel:()=>({listActions:()=>enabled}),press:code=>{controls.push(code);live.selection=null}});
  t.after(()=>ui.dispose());
  const initial=refreshed;
  for(let i=0;i<100;i++){live.frame=i;ui.update()}
  assert.equal(refreshed,initial);
  assert.equal(bindings['cancel-preview'].visible(),true);
  bindings['cancel-preview'].tap();
  assert.deepEqual(controls,['Escape']);
  assert.equal(bindings['cancel-preview'].visible(),false);
  assert.equal(refreshed,initial+1);
  live.turn.hp=3;
  live.turn.physicalPower=2;
  enabled=['status'];
  ui.update();
  assert.equal(bindings['hp-text'].text(),'HP 3/9');
  assert.equal(bindings['actor-condition'].text(),'SP 2');
  assert.equal(bindings.KeyM.disabled(),true);
  locale='zh';
  ui.update();
  assert.equal(bindings['KeyI-caption'].text(),'武學');
  assert.equal(bindings.KeyI.label(),'選擇武學');
  assert.equal(presented,0);
});

test('long settlement copy rotates safely with different line counts and no orphan punctuation',()=>{
  const copy=normalizeResultCopy({won:false,entries:['XP +0'],detail:
    'Continue to return to 小蝦米居; this defeat will be recorded and saved automatically.'},words);
  const view=buildBattleResult(words,copy);
  assert.ok(checkView(view).size>0);
  const notes=root=>root.children.find(part=>part.name==='result-scroll').children
    .filter(part=>part.type==='text').map(part=>part.text);
  const landscape=notes(view.root),portrait=notes(view.portrait);
  assert.ok(portrait.length>landscape.length);
  for(const lines of [portrait,landscape]){
    assert.ok(lines.every(line=>!/^\s*[;。，、,]/u.test(line)));
    assert.equal(lines.slice(1).join('').replaceAll(' ',''),copy.detail.replaceAll(' ',''));
  }
});

test('portrait preview preserves the stamina cost and poison warning for a double strike',async t=>{
  const {createBattleControls}=await import('../web/jyx2/ui/native/battle-ui.mjs');
  let bindings;
  const game={orientation:'portrait',screen:{width:360},show(_view,{bind}){
    bindings=bind;
    return {variant:'portrait',refresh(){},close(){}};
  }};
  const ui=createBattleControls(game,{getState:()=>state({turn:{...actor,poison:3},selection:{type:'magic'}}),
    getPreview:()=>({type:'magic',targets:[{...target,hp:40,maxHp:90}],mp:7,stamina:3,strikes:2}),press(){}});
  t.after(()=>ui.dispose());
  assert.match(bindings['target-vitals-secondary'].text(),/體−6/);
  assert.equal(bindings['turn-state'].text(),'中毒 3 · 武學落點');
});

test('compact battle wings leave a live terrain corridor and keep both command pages inside the safe area',()=>{
  // The play host expresses safe bounds in UI units. Include a narrow phone
  // and the effective dimensions after Egret applies its tablet scale.
  const shapes=[[932,320],[873,325],[640,360],[320,568],[360,780],[548,731],[914,571]];
  for(const language of ['en','zh']){
    const description=buildBattleHud(battleWords(language),{compact:true});
    for(const [width,height] of shapes){
      const upright=height>width,area={x:9,y:17,width,height};
      const frame={orientation:upright?'portrait':'landscape',form:Math.min(width,height)>500?'tablet':'phone',
        safe:area,screen:{x:0,y:0,width:width+18,height:height+34}};
      const plan=planView(description,frame);
      const primary=['KeyM','KeyI','KeyB','Tab','more','Enter'];
      const primaryRects=primary.map(name=>safely(plan,name,44));
      const panelRects=['actor-card','target-card','encounter-context','compact-skill'].map(name=>safely(plan,name,1));
      noOverlap([...primaryRects,...panelRects,...['KeyW','KeyA','KeyS','KeyD','cancel-preview'].map(name=>safely(plan,name,44))]);
      noOverlap([...primaryRects,...['KeyQ','KeyF','KeyT','KeyV','KeyL','KeyR','Escape'].map(name=>safely(plan,name,44))]);
      if(!upright){
        const left=safely(plan,'command-rail',44),right=safely(plan,'settings-rail',44);
        assert.ok(left.x+left.width<area.x+width/2&&right.x>area.x+width/2);
      }
    }
  }
});

test('battle input ignores the painted wings while leaving the open terrain between them tappable',async t=>{
  const {createBattleControls}=await import('../web/jyx2/ui/native/battle-ui.mjs');
  const area={x:0,y:0,width:932,height:320},frame={safe:area,screen:area,orientation:'landscape',form:'phone'};
  let bindings;
  const game={orientation:'landscape',screen:area,show(description,{bind}){
    bindings=bind;
    const plan=planView(description,frame);
    return {variant:plan.variant,close(){},refresh(){},visibleRect(name){
      return bind[name]?.visible?.()===false?undefined:plan.parts[plan.names.get(name)].rect;
    }};
  }};
  const ui=createBattleControls(game,{layout:'compact',getState:()=>state({selection:{type:'magic'}}),
    getModel:()=>({listActions:()=>['magic','move']}),press(){},
    getContext:()=>({title:'Arena',status:'Round 1 · Remaining enemies 3/12'}),
    getPreview:()=>({name:'降龍十八掌',type:'magic',targets:[target],strikes:2,stamina:4})});
  t.after(()=>ui.dispose());
  assert.equal(ui.ownsPoint({x:465,y:296}),false);
  assert.equal(ui.ownsPoint({x:90,y:296}),true);
  assert.equal(ui.ownsPoint({x:761,y:296}),true);
  assert.equal(ui.ownsPoint({x:32,y:21}),true);
  assert.match(bindings['encounter-status'].text(),/3\/12$/);
  assert.match(bindings['target-name'].text(),/×2$/);
  const lines=['encounter-hint','encounter-hint-end'].map(k=>bindings[k].text());
  assert.ok(lines.every(line=>line.length>1&&!/^[。，]/u.test(line)));
  assert.equal(lines.join(''),'點「出招」執行，或取消後重新選擇。');
  assert.equal(bindings['cancel-preview'].visible(),true);
  bindings.more.tap();
  assert.equal(bindings['cancel-preview'].visible(),false);
  assert.equal(bindings['battle-dpad'].visible(),false);
  assert.equal(bindings['skill-strip'].visible(),true);
  assert.equal(bindings['extra-rail'].visible(),true);
});

test('settlement keeps the town name intact and Continue pinned outside a long scrolling reward list',()=>{
  const result=normalizeResultCopy({won:true,entries:Array.from({length:25},(_,n)=>'XP +'+n),
    detail:'Continue to return to 小蝦米居; this victory will be recorded and saved automatically.'},words);
  const desc=buildBattleResult(words,result);
  const rows=desc.portrait.children.find(p=>p.name==='result-scroll');
  assert.equal(rows.scroll,'vertical');
  assert.ok(rows.children.some(part=>part.text?.includes('小蝦米居;')));
  for(const [width,height] of [[932,320],[320,568]]){
    const area={x:0,y:0,width,height};
    const plan=planView(desc,{orientation:width>height?'landscape':'portrait',form:'phone',screen:area,safe:area});
    noOverlap([safely(plan,'result-scroll',44),safely(plan,'continue')]);
  }
});

test('enemy turns expose only the two utilities, and valid selections open the thumb controls',async t=>{
  const {createBattleControls}=await import('../web/jyx2/ui/native/battle-ui.mjs');
  let live=state({turn:target,canAct:false}),preview,bind;
  const sent=[];
  const game={orientation:'landscape',screen:{width:640},show(_desc,options){
    bind=options.bind;
    return {refresh(){},close(){}};
  }};
  const hud=createBattleControls(game,{language:'en',getState:()=>live,getPreview:()=>preview,
    getModel:()=>({listActions:()=>['move','magic','rest','status']}),press:key=>sent.push(key)});
  t.after(()=>hud.dispose());
  for(const name of ['settings-rail','battle-dpad','cancel-preview','Enter','compact-skill','target-card','skill-strip']){
    assert.equal(bind[name].visible(),false,name);
  }
  assert.equal(bind.Tab.disabled(),false);
  assert.equal(bind.more.disabled(),false);
  assert.equal(bind.Tab.label(),'Automatic play');
  bind.KeyI.tap();
  assert.deepEqual(sent,[]);
  live=state({selection:{type:'magic'}});
  hud.update();
  assert.equal(bind['skill-strip'].visible(),true);
  assert.equal(bind['battle-dpad'].visible(),true);
  assert.equal(bind['cancel-preview'].visible(),true);
  assert.equal(bind.Enter.visible(),false);
  bind.KeyQ.tap();
  bind.KeyF.tap();
  bind.Enter.tap();
  assert.deepEqual(sent,['KeyQ','KeyF']);
  preview={type:'magic',name:'Palm',mp:3,stamina:2,targets:[target]};
  hud.update();
  assert.equal(bind.Enter.visible(),true);
  assert.equal(bind['target-card'].visible(),true);
  assert.equal(bind.Enter.label(),'Confirm preview');
  bind.Enter.tap();
  assert.deepEqual(sent,['KeyQ','KeyF','Enter']);
  live=state({auto:true,canAct:false});
  preview=null;
  hud.update();
  assert.equal(bind['Tab-active'].visible(),true);
  assert.equal(bind.Tab.label(),'Automatic play');
  bind.Tab.tap();
  assert.equal(sent.at(-1),'Tab');
});

test('preview follows a new destination even when path length and cost stay unchanged',async t=>{
  const {createBattleControls}=await import('../web/jyx2/ui/native/battle-ui.mjs');
  const live=state({selection:{type:'move'}}),destination={x:9,y:21};
  const preview={type:'move',path:[destination],stamina:2};
  let bind,refreshes=0;
  const game={orientation:'landscape',screen:{width:640},show(_desc,options){
    bind=options.bind;
    return {refresh(){refreshes++},close(){}};
  }};
  const hud=createBattleControls(game,{language:'en',getState:()=>live,getPreview:()=>preview,press(){}});
  t.after(()=>hud.dispose());
  assert.equal(bind['target-name'].text(),'Move · 9, 21');
  const previous=refreshes;
  destination.x=11;
  hud.update();
  assert.equal(refreshes,previous+1);
  assert.equal(bind['target-name'].text(),'Move · 11, 21');
});

test('a live translated result replaces the sheet while keeping a single continuation',async t=>{
  const {createBattleResultUi}=await import('../web/jyx2/ui/native/battle-result-ui.mjs');
  const settled=[],sheets=[];
  let locale='en';
  const game={show(description,{bind}){
    assert.ok(checkView(description).size>0);
    const sheet={description,bind,closed:false,show(){},hide(){},activate(){},deactivate(){},close(){this.closed=true}};
    sheets.push(sheet);
    return sheet;
  }};
  const ui=createBattleResultUi(game,{language:()=>locale,onContinue:record=>settled.push(record)});
  t.after(()=>ui.dispose());
  const copy={won:true,entries:['XP +42']};
  ui.show(copy);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(sheets.length,1);
  ui.show({...copy});
  assert.equal(sheets.length,1);
  locale='zh';
  const next={won:true,entries:['經驗 +42'],detail:'繼續後返回小蝦米居，戰績將自動保存。'};
  ui.show(next);
  assert.ok(sheets[0].closed);
  const page=sheets[1],rows=page.description.portrait.children.find(p=>p.name==='result-scroll').children;
  assert.equal(page.bind.continue.text(),'繼續');
  assert.equal(rows.at(-1).text,'戰績將自動保存。');
  page.bind.continue.tap();
  assert.equal(ui.continue(),false);
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(settled,[next]);
  assert.ok(page.closed);
});

test('a sole move destination keeps confirmation live without pointing into blocked cells',()=>{
  const cells=[{x:2,y:4}];
  const project=(type,preview,context)=>projectBattleUi({
    state:state({selection:{type,cells}}),preview,context,actions:['move','magic','dart']
  },words);
  const selected=project('move',{type:'move',path:cells,stamina:2});
  assert.equal(selected.commands.Enter.enabled,true);
  assert.equal(selected.commands.Escape.enabled,true);
  assert.equal(project('move',null,{invalid:true}).commands.Enter.enabled,false);
  for(const code of ['KeyW','KeyA','KeyS','KeyD']){
    assert.equal(selected.commands[code].enabled,false);
    assert.equal(project('magic').commands[code].enabled,true);
    assert.equal(project('dart').commands[code].enabled,true);
  }
});

test('a change of turn, preview or destination count updates native button emphasis and input together',async t=>{
  const {createBattleControls}=await import('../web/jyx2/ui/native/battle-ui.mjs');
  const cells=[{x:2,y:4}],live=state({selection:{type:'move',cells}});
  const views=new Map(),commands=[];
  const get=name=>{if(!views.has(name))views.set(name,{});return views.get(name)};
  const game={orientation:'landscape',screen:{width:932},show(){return{get,refresh(){},close(){}}}};
  let preview;
  const ui=createBattleControls(game,{layout:'compact',getState:()=>live,getPreview:()=>preview,
    getModel:()=>({listActions:()=>['move','magic']}),press:code=>commands.push(code)});
  t.after(()=>ui.dispose());
  assert.ok(get('Enter').alpha<1&&get('KeyW').alpha<1);
  assert.equal(ui.emit('Enter'),false);
  assert.equal(ui.emit('KeyW'),false);
  preview={type:'move',path:[cells[0]],stamina:2};
  ui.update();
  assert.equal(get('Enter').alpha,1);
  assert.equal(ui.emit('Enter'),true);
  cells.push({x:2,y:5});
  ui.update();
  assert.equal(get('KeyW').alpha,1);
  assert.equal(ui.emit('KeyW'),true);
  live.canAct=false;
  ui.update();
  assert.ok(get('KeyM').alpha<1&&get('Enter').alpha<1&&get('KeyW').alpha<1);
  assert.equal(get('Tab').alpha,1);
  assert.equal(ui.emit('KeyW'),false);
  assert.deepEqual(commands,['Enter','KeyW']);
});

test('landscape Cancel sits beside More and leaves the cells directly above Confirm tappable',()=>{
  const description=buildBattleHud(words,{compact:true});
  for(const [width,height] of [[640,360],[780,360],[873,325],[932,320]]){
    const area={x:0,y:0,width,height};
    const plan=planView(description,{orientation:'landscape',form:'phone',screen:area,safe:area});
    const cancel=safely(plan,'cancel-preview',44),more=safely(plan,'more',44),confirm=safely(plan,'Enter',44);
    assert.equal(cancel.y,more.y);
    assert.ok(cancel.x>more.x+more.width&&cancel.x+cancel.width<width/2);
    assert.ok(confirm.x>width/2);
  }
});

test('portrait previews preserve coordinates, enemy count and stock, and a re-tap never discards an aim',async t=>{
  const {createBattleControls}=await import('../web/jyx2/ui/native/battle-ui.mjs');
  const live=state({selection:{type:'move'}}),commands=[];
  let bind,locale='zh',preview={type:'move',path:[{x:30,y:20}],stamina:2};
  const game={orientation:'portrait',screen:{width:320},show(_desc,options){
    bind=options.bind;return {variant:'portrait',refresh(){},close(){}};
  }};
  const status=()=>locale==='zh'?'第 123 回合 · 剩餘敵人 12/15':'Round 123 · Remaining enemies 12/15';
  const ui=createBattleControls(game,{getState:()=>live,getPreview:()=>preview,language:()=>locale,
    getContext:()=>({status:status()}),getModel:()=>({listActions:()=>['magic','move','dart']}),press:key=>commands.push(key)});
  t.after(()=>ui.dispose());
  assert.match(bind['target-name'].text(),/30, 20$/);
  assert.match(bind['encounter-status'].text(),/123.*12\/15$/);
  assert.equal(bind['encounter-status'].label(),status());
  bind.KeyM.tap();
  assert.deepEqual(commands,[]);
  bind.KeyI.tap();
  assert.deepEqual(commands,['KeyI']);
  live.selection.type='magic';
  preview={type:'magic',targets:[],stamina:3};
  ui.update();
  bind.KeyI.tap();
  bind['compact-skill'].tap();
  assert.deepEqual(commands,['KeyI']);
  bind.Enter.tap();
  assert.deepEqual(commands,['KeyI','Enter']);
  live.selection.type='dart';
  preview={type:'dart',targets:[{...target,hp:990,maxHp:999}],stock:1234,stamina:3};
  for(locale of ['en','zh']){
    ui.update();
    assert.match(bind['encounter-status'].text(),/123.*12\/15$/);
    const text=['target-vitals','target-vitals-secondary'].map(name=>bind[name].text()).join(' ');
    assert.match(text,/990\/999.*−3.*1234/);
    assert.doesNotMatch(text,/…/);
  }
});

test('a spending warning follows empty attacks, full health and poison-free allies without blocking legal commands',async t=>{
  const {createBattleControls}=await import('../web/jyx2/ui/native/battle-ui.mjs');
  const live=state({selection:{type:'magic'}});
  let bind,preview={type:'magic',targets:[],stamina:3};
  const game={orientation:'portrait',screen:{width:320},show(_desc,options){
    bind=options.bind;return {variant:'portrait',refresh(){},close(){}};
  }};
  const ui=createBattleControls(game,{getState:()=>live,getPreview:()=>preview,language:'en',press(){}});
  t.after(()=>ui.dispose());
  const guide=()=>['encounter-hint','encounter-hint-end'].map(k=>bind[k].text()).join(' ').trim();
  for(const [type,targets,warning] of [
    ['magic',[],'No target.'],['dart',[],'No target.'],
    ['medicine',[{...actor,hp:9}],'Full HP.'],['detox',[{...actor,poison:0}],'No poison.']
  ]){
    live.selection.type=type;
    preview={type,targets,stamina:3};
    ui.update();
    assert.equal(bind['commit-warning'].visible(),true);
    assert.equal(guide(),warning+' Costs still apply.');
    assert.match(bind['Enter-caption'].text(),/\?$/);
    assert.equal(bind.Enter.disabled(),false);
    assert.equal(bind.Enter.visible(),true);
  }
  preview.targets[0].poison=8;
  ui.update();
  assert.equal(bind['commit-warning'].visible(),false);
  assert.equal(bind['Enter-caption'].text(),'Cleanse');
  assert.match(bind['target-vitals'].label(),/Poison 8/);
});

test('the complete save note fits above Continue on a short result sheet without scrolling',()=>{
  for(const [locale,summary,detail] of [
    ['en','XP +0','Continue to return to 小蝦米居; this defeat will be recorded and saved automatically.'],
    ['zh','經驗 +0','繼續後回到小蝦米居，記錄本場戰敗並自動存檔。']
  ]){
    const W=battleWords(locale);
    const desc=buildBattleResult(W,normalizeResultCopy({won:false,summary,detail},W));
    for(const [width,height] of [[360,780],[320,568],[780,360],[932,320]]){
      const area={x:0,y:0,width,height};
      const plan=planView(desc,{orientation:width>height?'landscape':'portrait',form:'phone',screen:area,safe:area});
      const scroll=safely(plan,'result-scroll',44);
      const content=plan.parts.filter(part=>part.parent===plan.names.get('result-scroll'));
      const last=content.at(-1).rect;
      assert.ok(last.y+last.height<=scroll.y+scroll.height-6+1e-6,JSON.stringify({width,height,last,scroll}));
      noOverlap([scroll,safely(plan,'continue')]);
    }
  }
});

test('the native camera row keeps its page open, observes limits and honours reduced motion and 2D battles',async t=>{
  const {createBattleControls}=await import('../web/jyx2/ui/native/battle-ui.mjs');
  const input={cameraZoom:1,cinematic:true};
  const commands=[];
  let bind;
  const game={screen:{width:640},show(_view,options){bind=options.bind;return {refresh(){},close(){}}}};
  const live=state({selection:{type:'move'}});
  const ui=createBattleControls(game,{getState:()=>live,language:'en',getContext:()=>input,
    press:code=>commands.push(code)});
  t.after(()=>ui.dispose());
  assert.equal(bind['camera-rail'].visible(),false);
  bind.more.tap();
  assert.equal(bind['camera-rail'].visible(),true);
  assert.equal(bind.KeyC.label(),'Disable cinematic camera');
  bind.Equal.tap();
  assert.equal(bind['camera-rail'].visible(),true);
  input.cameraZoom=1.6;
  ui.update();
  assert.equal(bind['zoom-readout'].text(),'160%');
  assert.equal(bind.Equal.disabled(),true);
  bind.Equal.tap();bind.Minus.tap();bind.KeyC.tap();
  input.cameraZoom=.6;input.cinematic=false;
  ui.update();
  assert.equal(bind.KeyC.label(),'Enable cinematic camera');
  assert.equal(bind.Minus.disabled(),true);
  bind.Minus.tap();
  input.reducedMotion=true;
  ui.update();
  assert.equal(bind.KeyC.disabled(),true);
  bind.KeyC.tap();
  input.cameraZoom=undefined;
  ui.update();
  assert.equal(bind['camera-rail'].visible(),false);
  for(const code of ['Minus','Equal','KeyC'])assert.equal(ui.emit(code),false);
  assert.deepEqual(commands,['Equal','Minus','KeyC']);
  assert.equal(live.selection.type,'move');
});

test('camera touch targets share a second page without overlapping the commands or the current actor',()=>{
  for(const [width,height,compact] of [[932,320,true],[640,360,true],[320,568,true],[393,852,true],
    [960,720,false],[492,900,false],[1320,490,false]]){
    const safe={x:5,y:9,width,height};
    const desc=buildBattleHud(words,{compact});
    const plan=planView(desc,{safe,screen:safe,orientation:width>height?'landscape':'portrait',form:'phone'});
    noOverlap([
      ...['actor-card','encounter-meta','extra-rail','command-rail','settings-rail','skill-strip']
        .map(name=>safely(plan,name,1)),
      ...['Minus','Equal','KeyC'].map(name=>safely(plan,name,compact?56:74))
    ]);
  }
});

test('the upcoming cast follows the actual remaining round, including duplicate names and in-place changes',async t=>{
  const {createBattleControls}=await import('../web/jyx2/ui/native/battle-ui.mjs');
  const other={...target,name:'劍客'},second={...other},friend={...actor,name:'同伴'};
  const live=state({turnOrder:[actor,other,friend,second,{...actor,dead:true,name:'不顯示'}]});
  let bind;
  const game={orientation:'portrait',screen:{width:360},show(_desc,options){
    bind=options.bind;return {variant:'portrait',refresh(){},close(){}};
  }};
  const ui=createBattleControls(game,{getState:()=>live,press(){}});
  t.after(()=>ui.dispose());
  assert.equal(bind['turn-order'].label(),'接續  敵方 劍客 › 我方 同伴 › 敵方 劍客');
  assert.match(bind['turn-order'].text(),/^接續  敵·劍客/);
  other.dead=true;
  ui.update();
  assert.equal(bind['turn-order'].label(),'接續  我方 同伴 › 敵方 劍客');
  live.turnOrder.splice(1);
  ui.update();
  assert.equal(bind['turn-order'].text(),'');
  assert.equal(bind['turn-order'].label(),'');
});

test('a late turn portrait cannot overwrite the new actor or release a texture borrowed from the map',async t=>{
  const {createBattleControls}=await import('../web/jyx2/ui/native/battle-ui.mjs');
  const {Sprite,Bitmap,createEngine,createTexture,createImageData2D,createAssetType,createAssetRef,isTexture}=await import('@egret/engine');
  const engine=await createEngine({host:{surface:{width:640,height:360},close(){},
    setTimeout(fn,ms){const handle=setTimeout(fn,ms);return ()=>clearTimeout(handle)}
  }}),scope=engine.createScope();
  let released=0;
  const type=createAssetType('battle-ui-test',isTexture);
  engine.assets.register(type,{load:async()=>createTexture(createImageData2D({width:3,height:1,pixels:new Uint8Array(12)})),
    dispose(texture){released++;texture.dispose()}});
  const lease=scope.use(await engine.assets.acquire(createAssetRef(type,'avatar')));
  const delayed=Promise.withResolvers(),seen=[];
  const nodes=new Map(),root=new Sprite();
  const node=name=>{
    if(!nodes.has(name))nodes.set(name,root.addChild(new Sprite()));
    return nodes.get(name);
  };
  const game={orientation:'landscape',screen:{width:640},show(){
    return {get:node,rect:()=>({width:54,height:54}),refresh(){},close(){root.dispose()}};
  }};
  const live=state({turn:{...actor,headId:11}});
  const ui=createBattleControls(game,{getState:()=>live,loadPortrait:id=>{
    seen.push(id);return id===11?delayed.promise:Promise.resolve(lease);
  },press(){}});
  t.after(async()=>{await ui.dispose();scope.dispose();await engine.dispose()});
  await Promise.resolve();
  live.turn={...target,headId:12};
  ui.update();
  await new Promise(resolve=>setImmediate(resolve));
  const portrait=node('actor-portrait'),picture=portrait.getChildAt(0);
  assert.ok(picture instanceof Bitmap);
  assert.equal(picture.touchEnabled,false);
  assert.equal(picture.scaleX,picture.scaleY);
  delayed.resolve(lease);
  live.turn.hp--;
  ui.update();
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(seen,[11,12]);
  assert.equal(portrait.numChildren,1);
  assert.equal(portrait.getChildAt(0),picture);
  live.turn.headId=undefined;
  ui.update();
  assert.equal(portrait.numChildren,0);
  assert.equal(released,0);
});

test('Fold7 narrow browser chrome clears the status card above both control pages',()=>{
  for(const [width,height] of [[873,269],[740,266],[780,294]]){
    const area={x:0,y:0,width,height};
    const plan=planView(buildBattleHud(words,{compact:true,short:true}),{orientation:'landscape',form:'phone',screen:area,safe:area});
    for(const controls of [['KeyW','KeyA','KeyS','KeyD'],['KeyT','KeyV','KeyL','KeyR','Escape','KeyC','Equal','Minus']]){
      noOverlap([...['actor-card','encounter-meta'].map(k=>safely(plan,k,1)),
        ...[...controls,'more','Tab','KeyM','KeyI','KeyB','Enter','KeyQ','KeyF'].map(k=>safely(plan,k,44))]);
    }
  }
});

test('the Play safe rectangle is converted to UI units again after every resize',async t=>{
  const {createBattleControls}=await import('../web/jyx2/ui/native/battle-ui.mjs');
  const live=state(),sizes=[];
  let closed=0;
  const game={orientation:'landscape',safe:{x:0,y:0,width:1168,height:360},uiScale:360/269,
    show(view){
      const area={x:0,y:0,width:game.safe.width/game.uiScale,height:game.safe.height/game.uiScale};
      const plan=planView(view,{orientation:'landscape',form:'phone',screen:area,safe:area});
      const top=safely(plan,'actor-card',1),up=safely(plan,'KeyW',44),zoom=safely(plan,'Equal',44);
      noOverlap([top,up]);noOverlap([top,zoom]);
      sizes.push(up.height);
      return {refresh(){},close(){closed++}};
    }};
  const controls=createBattleControls(game,{layout:'compact',getState:()=>live,press(){}});
  t.after(()=>controls.dispose());
  game.uiScale=1;controls.update();
  game.uiScale=360/269;controls.update();controls.update();
  assert.deepEqual(sizes,[46,56,46]);
  assert.equal(closed,2);
});

test('the Chinese action button identifies one short target without obscuring a multi-target or empty warning',()=>{
  const view=targets=>projectBattleUi({state:state({selection:{type:'magic'}}),
    preview:{type:'magic',name:'野球拳',targets,stamina:3}},battleWords('zh')).commands.Enter.text;
  assert.equal(view([{...target,name:'林平之'}]),'擊林平之');
  assert.equal(view([target,target]),'出招');
  assert.equal(view([]),'出招？');
});
