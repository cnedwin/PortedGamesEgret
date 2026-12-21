import '../vendor/node-register.mjs';
import test from 'node:test';import assert from 'node:assert/strict';
const {encounterConfig} = await import('../src/sim/battle-sandbox.mjs');
const {createReplayCursor} = await import('../src/ui/native-replay-model.mjs');

test('Native sandbox delegates real simulation, single external clock, natural result, replay and rematch; campaign unchanged',async()=>{
 const {createNativeBattlePlayground}=await import('../src/ui/battle-playground-native.mjs');let setup,scene,child,closed=false,draws=0,ticks=0,model;
 const app={uiHost:{},state:{token:'untouched'},calm:()=>true,sound:{play(){}}};const before=JSON.stringify(app.state);
 const ui=createNativeBattlePlayground(app,{createSetup(_host,options){setup=options;return {destroy(){}}},createPresentation(_host,options){scene={options,draw(){draws++},setTiles(){},tick(){ticks++},render(value){model=value},focus(){},inspect(){return{}},hide(){},show(){},destroy(){}};return scene;},openReplay(tape,{onExit,tab}){const cursor=createReplayCursor(tape,{tab,playerSide:0});child={cursor,onExit,inspect:cursor.inspect,update:dt=>cursor.update(dt),destroy(){}};return child;},onExit(){closed=true}});
 assert.equal(ui.inspect().phase,'config');setup.onStart(encounterConfig('spears'));assert.equal(ui.inspect().phase,'deploy');const find=id=>[...model.controls,...model.rows].find(r=>r.id===id);assert(find('battle-toggle'));assert(find('tempo-pause'));find('tempo-pause').action();find('battle-toggle').action();assert.equal(ui.inspect().phase,'fight');find('speed-4').action();const initial=ui.inspect().battle.time;ui.update(.2);assert(ui.inspect().battle.time>initial);assert(draws>0&&ticks>0);
 find('replay').action();assert(child);assert.equal(ui.inspect().paused,true);const frozen=ui.inspect().battle.time;child.cursor.toggle();ui.update(.25);assert.equal(ui.inspect().battle.time,frozen);assert(child.cursor.cursor>0);child.onExit();assert.equal(ui.inspect().child,null);find('battle-toggle').action();
 for(let i=0;i<12000&&ui.inspect().phase!=='result';i++)ui.update(.1);
 assert.equal(ui.inspect().phase,'result');assert(ui.inspect().battle.over);assert(ui.inspect().tape.frames.length>2);find('replay').action();assert.equal(child.cursor.tab,'report');child.onExit();find('rematch').action();assert.equal(ui.inspect().phase,'deploy');assert.equal(ui.inspect().battle.time,0);find('exit').action();assert(closed);assert.equal(JSON.stringify(app.state),before);
});
test('Sandbox battle native toolbar keeps every fixed control at least 44 CSS px on landscape and portrait',async()=>{
 const {checkView,planView}=await import('@egret/engine/web/view');const {labAction,labText,buildNativeSandboxBattleView,sandboxBattleLayout}=await import('../src/ui/native-sandbox-battle-view.mjs');
 const model={title:'Sandbox',clock:'Deployment',objective:'Game objective',situation:'',notice:'Game hints',controls:Array.from({length:8},(_,i)=>labAction('toolbar-'+i,'Action '+i,()=>{})),rows:[labText('guide','Original guidance'),labAction('unit-1','Unit 1',()=>{})]};
 for(const [width,height]of [[873,325],[852,393],[390,844],[768,1024],[1280,800]]){const scale=44/48,safe={x:0,y:0,width:width/scale,height:height/scale},layout=sandboxBattleLayout(safe.width,safe.height,scale),{description}=buildNativeSandboxBattleView(model,layout);checkView(description);const p=planView(description,{screen:safe,safe,orientation:width>height?'landscape':'portrait'});for(const name of model.controls.map(c=>'sandbox-'+c.id)){const r=p.parts[p.names.get(name)].rect;assert(r.width*scale>=44-1e-7&&r.height*scale>=44-1e-7,`${width}x${height}: ${name}`);assert(r.x+r.width<=safe.width+1e-7&&r.y+r.height<=safe.height+1e-7);}const board=p.parts[p.names.get('sandbox-live-board')].rect;assert(board.width>0&&board.height>0);}
});
test('Native Nanpi result and lab router restore owned native pages, focus and one clock; no save writes',async()=>{
 const {checkView,planView}=await import('@egret/engine/web/view');const {createNativeBattleLabRouter,buildNativeNanpiResult}=await import('../src/ui/native-battle-lab-router.mjs');const {recordedAutoBattle}=await import('../src/sim/battle-history.mjs');const {createSandboxSetup}=await import('../src/sim/battle-sandbox.mjs');
 const done=recordedAutoBattle(createSandboxSetup(encounterConfig('breach')));const {description}=buildNativeNanpiResult(done,{onReplay(){},onRetry(){},onExit(){}});checkView(description);const safe={x:0,y:0,width:873,height:325},p=planView(description,{screen:safe,safe,orientation:'landscape'});for(const name of ['nanpi-replay','nanpi-retry','nanpi-return']){const r=p.parts[p.names.get(name)].rect;assert(r.width>=44&&r.height>=44&&r.y+r.height<=325);}
 let mapa=true,ui=true,updates=0,focus='',onExit;const title={focused:'title-sandbox',hide(){this.hidden=true},show(){this.hidden=false},focus(name){focus=name}},app={screen:'title',state:{player:'liubei'},nativeTitle:{view:title},dialogs:{},hud:{refresh(){}},sound:{theme(){}},uiHost:{setInputEnabled(on){ui=on}},map:{setVisible(on){mapa=on;ui=on}}};const before=JSON.stringify(app.state);
 const router=createNativeBattleLabRouter(app,{openSandbox(_app,o){onExit=o.onExit;return {update(){updates++},key(){return true},destroy(){}}}});assert(router.open());assert.equal(mapa,false);assert.equal(ui,true);assert(title.hidden);router.update(.1);assert.equal(updates,1);assert(router.key('Space'));onExit();assert.equal(app.lab,null);assert(mapa&&ui&&!title.hidden);assert.equal(focus,'title-sandbox');assert.equal(JSON.stringify(app.state),before);
});
test('Retained native sandbox board draws recorded state and emits feedback only from actual changes',async()=>{
 const {createNativeLabBoard}=await import('../src/ui/native-lab-board.mjs');const make=()=>{const g={};for(const name of ['clear','beginFill','endFill','drawRect','drawCircle','moveTo','lineTo','lineStyle'])g[name]=()=>g;return {graphics:g};};let removed=0,hit=0;const game={sprite:make,text(value){return {text:value}},onTap(){},gestures(){return()=>{}},remove(){removed++},invalidate(){}};const tiles=Array(308).fill('plain'),board=createNativeLabBoard(game,{},tiles,{bake:async()=>null});board.setBox({x:0,y:0,width:800,height:470});const unit={id:0,side:0,kind:'spear',formation:'square',pos:20,troops:5000,start:5000,rage:0};const feedback=e=>{if(e.kind==='impact')hit++};board.draw([unit],{time:0,onFeedback:feedback});board.draw([{...unit,troops:4900}],{time:1,onFeedback:feedback});assert.equal(hit,1);assert.equal(board.inspect().actualHits,1);board.draw([{...unit,troops:4900}],{time:1,onFeedback:feedback});assert.equal(hit,1);board.tick(2);assert.equal(board.inspect().effects,0);board.draw([unit],{time:0,onFeedback:feedback});assert.equal(hit,1);board.close();assert(removed>0);
});
test('Seeded sandbox draws through real public runtime Graphics without invalid geometry',async()=>{
 const {Sprite}=await import('@egret/runtime');const {createNativeLabBoard}=await import('../src/ui/native-lab-board.mjs');const {createSandboxBattle}=await import('../src/sim/battle-sandbox.mjs');const b=createSandboxBattle(encounterConfig('breach'));
 const parent=new Sprite(),game={sprite(_draw,container){const node=new Sprite();container.addChild(node);return node;},text(value,{layer}){const node=new Sprite();node.text=value;layer.addChild(node);return node;},onTap(){},gestures(){return()=>{}},invalidate(){},remove(node){node.parent?.removeChild(node)}};
 const board=createNativeLabBoard(game,parent,b.tiles,{bake:async()=>null});board.setBox({x:0,y:0,width:800,height:470});assert.doesNotThrow(()=>board.draw(b.units,{time:0,gate:b.gate?.at,keep:b.keep}));assert.equal(board.inspect().units,b.units.length);board.close();assert.equal(parent.numChildren,0);
});

test('both trial outcomes offer a detached Pingyuan council and separate confirmation', async()=>{
 const {createNativeNanpiResult}=await import('../src/ui/native-battle-lab-router.mjs');
 const {checkView, planView}=await import('@egret/engine/web/view');
 const {pingyuanPreview}=await import('../src/sim/nanpi-trial.mjs');
 const model=pingyuanPreview(3100);
 assert.deepEqual([model.days,model.cost,model.troops,model.garrison,model.reinforcement],[2,35,7800,800,2000]);
 for (const winner of [0,1]) {
  const done={result:{winner,why:'keep'},tape:{events:[],frames:[{keepHeld:8}]},report:{sides:[{remaining:8100,losses:3100}]}};
  const before=JSON.stringify(done);
  let calls=0, active;
  const game={show(description,options){
    checkView(description);
    for(const [width,height] of [[873,325],[390,844]]) {
      const safe={width,height,x:0,y:0};
      const layout=planView(description,{screen:safe,safe,orientation:width>height?'landscape':'portrait'});
      for (const name of Object.keys(options.bind)) {
        const r=layout.parts[layout.names.get(name)].rect;
        assert.ok(r.width>=44&&r.height>=44&&r.y+r.height<=height,name);
      }
    }
    active=options.bind;
    return {close(){}};
  }};
  const result=createNativeNanpiResult({game},done,{onCampaign(){calls++},onReplay(){},onRetry(){},onExit(){}});
  active['nanpi-prepare'].tap();
  active['plan-cancel'].tap();
  assert.equal(calls,0);
  active['nanpi-prepare'].tap();
  active['plan-confirm'].tap();
  assert.equal(calls,1);
  assert.equal(JSON.stringify(done),before);
  result.destroy();
 }
});
