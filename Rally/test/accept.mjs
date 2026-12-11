// Native UI acceptance; game rules are exercised through actual keyboard/mouse and touch events.
import {dirname,relative,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';
import { ROOT, launch, matchBaseline, openPage, report, serve, until } from '../../tools/lib/browser.mjs';
import {ready,nodes,press,target,awaitMode,steeringInput,raceLocaleRoundTrip,testRandom} from './native-actions.mjs';
const GAME=resolve(dirname(fileURLToPath(import.meta.url)),'..'),path=relative(ROOT,GAME).split('\\').join('/');
const hardware=process.env.RALLY_HARDWARE==='1';
async function launchRally(){if(!hardware)return launch();if(!process.env.CHROMIUM_PATH)throw Error('RALLY_HARDWARE requires explicit CHROMIUM_PATH');const {chromium}=await import('playwright');return chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-software-rasterizer','--autoplay-policy=no-user-gesture-required']});}
const server=await serve(),browser=await launchRally(),checks=[],pages=[];
const check=(ok,words)=>{checks.push([Boolean(ok),words]);console.error(`${ok?'ok':'not ok'} - ${words}`);return Boolean(ok);};
const need=(ok,words)=>{if(!check(ok,words))throw Error(words);};
const url=`${server.url}${path}/?seed=7&lang=zh&quality=low`;
async function baseline(page,name,limit=.1){const record=process.argv.includes('--record-native')||process.argv.includes('--update');if(!existsSync(resolve(GAME,'test/baseline',name+'.png'))&&!record)throw Error('Missing reviewed screenshot baseline: '+name);const s=await matchBaseline(page,GAME,name,{limit,update:record});check(s.written||s.passed,name+': '+(s.written?'recorded reference':(s.share*100).toFixed(2)+'% differs'));}
async function nativeState(page){return page.evaluate(()=>{const q=window.__rally,host=q.ui;return{mode:q.mode,settings:{...q.settings},time:q.race?.time,lap:q.race?.human?.lap,frames:q.frames,overlay:host.game.loop.snapshot(),serial:host.game.host.getStatus().lastSerial,actualOverlay:host.overlay.canvas instanceof HTMLCanvasElement};});}
async function settings(page){return page.evaluate(()=>({...__rally.settings,data:JSON.parse(localStorage.getItem('jinxiu-rally')??'{}')}));}
const read=page=>page.evaluate(()=>{const r=window.__rally.race,h=r.human;return{mode:__rally.mode,state:r.state,lap:h?.lap,time:r.time,speed:h?.speed,steer:h?.steer,drifting:h?.drifting,finished:h?.finished};});
async function dragOutside(page,name){const at=await target(page,name);if(!at)throw Error('Named drag target unavailable: '+name);const v=page.viewportSize(),x=at.x<v.width/2?v.width-3:3,y=at.y<v.height/2?v.height-3:3;await page.mouse.move(at.x,at.y);await page.mouse.down();await page.mouse.move(x,y,{steps:5});await page.mouse.up();await page.waitForTimeout(160);}
const focusName=async page=>(await nodes(page)).find(n=>n.focused)?.name;
async function padPress(page,index){await page.evaluate(i=>Object.assign(window.__rallyTestPad.buttons[i],{pressed:true,value:1}),index);await page.waitForTimeout(150);await page.evaluate(i=>Object.assign(window.__rallyTestPad.buttons[i],{pressed:false,value:0}),index);await page.waitForTimeout(150);}
// Semantic readiness can precede the matching 3D frame. Step the browser clock only for
// the animated menu snapshots so GPU speed cannot pick a different camera or previous kart.
async function firstMenuFrame(page){
 const deadline=Date.now()+180000;
 while(Date.now()<deadline){
   await page.clock.fastForward(32);
   const state=await page.evaluate(()=>({frames:window.__rally?.frames,error:window.__rally?.error}));
   if(state.error)throw Error(state.error);
   if(state.frames>0){await page.clock.runFor(96);return;}
   await page.waitForTimeout(12);
 }
 throw Error('No 3D menu frame within the startup deadline');
}
async function resizeAndWait(page,viewport,query){
 await page.setViewportSize(viewport);
 await page.waitForFunction(({width,height})=>{
   const ui=window.__rally.ui,rect=ui.overlay.canvas.getBoundingClientRect();
   return ui.game.screen.orientation===(width>height?'landscape':'portrait')&&
     Math.abs(rect.width-width)<1.5&&Math.abs(rect.height-height)<1.5;
 },viewport,{timeout:30000});
 await ready(page,query);
}
// Check the actual native overlay, semantic tree and race identity through a
// viewport-only rotation. No scene or save state is reloaded or injected.
async function rotateWithoutLoss(page,mode,query){
 const viewport=page.viewportSize();await resizeAndWait(page,{width:852,height:393},query);const original=await page.evaluate(()=>{const q=__rally,u=q.ui;window.__rallyTestRotation=[u,u.game,u.overlay,u.semantics,q.race];return{mode:q.mode,settings:JSON.stringify(q.settings),focus:u.keyboard.getSnapshot().focusedId,time:q.race.time,lap:q.race.human?.lap,finished:q.race.human?.finished,finishTime:q.race.human?.finishTime};});
 for(const next of [{width:393,height:852},{width:852,height:393}]){await resizeAndWait(page,next,query);need(await page.evaluate(before=>{const q=__rally,u=q.ui,h=q.race.human;return window.__rallyTestRotation.every((v,i)=>v===[u,u.game,u.overlay,u.semantics,q.race][i])&&q.mode===before.mode&&JSON.stringify(q.settings)===before.settings&&u.keyboard.getSnapshot().focusedId===before.focus&&(before.mode==='race'?q.race.time>=before.time:(before.mode==='paused'||before.mode==='results')?q.race.time===before.time:true)&&(before.mode==='race'?h?.lap>=before.lap:h?.lap===before.lap)&&h?.finished===before.finished&&h?.finishTime===before.finishTime;},original),`${mode} rotation ${next.width}×${next.height} preserves overlay, focus and actual current state`);}
 await resizeAndWait(page,viewport,query);
}
try{
 const page=await openPage(browser,url,{width:1024,height:600,before:async page=>{
   const time=Date.UTC(2026,0,1);await page.clock.install({time});await page.clock.pauseAt(time+1000);
   await page.addInitScript(testRandom);
   await page.addInitScript(()=>{
     localStorage.setItem('jinxiu-rally',JSON.stringify({racer:2,klass:2,laps:5,quality:'low',lang:'zh',muted:true}));
     const buttons=Array.from({length:17},()=>({pressed:false,value:0,touched:false})),pad={index:0,id:'Rally acceptance standard pad',mapping:'standard',connected:true,axes:[0,0,0,0],buttons};
     Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});window.__rallyTestPad=pad;
   });
 }});pages.push(page);await firstMenuFrame(page);await ready(page,'button:开始');const gpu=await page.evaluate(()=>{const gl=document.querySelector('#stage').getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info');return gl?.getParameter(ext?.UNMASKED_RENDERER_WEBGL??gl.RENDERER);});need(typeof gpu==='string'&&(hardware?!/SwiftShader|Software/i.test(gpu):/SwiftShader/i.test(gpu)),`observed renderer: ${gpu}`);const saved=await settings(page);need(saved.racer===2&&saved.klass===2&&saved.laps===5&&saved.muted,'existing settings retain racer, class, lap count and mute');
 need((await nativeState(page)).actualOverlay&&await page.evaluate(()=>!document.querySelector('#ui .title,#ui .screen')),'native overlay title (no former DOM screen)');
 await baseline(page,'native-title');
 await dragOutside(page,'开始');need((await nativeState(page)).mode==='title','drag-release outside Start does not activate it');await dragOutside(page,'声音');need((await settings(page)).muted,'drag-release outside Sound does not toggle it');
 const beforeStatic=await nativeState(page);await page.clock.runFor(500);const afterStatic=await nativeState(page);need(afterStatic.frames>beforeStatic.frames&&afterStatic.overlay.steps>beforeStatic.overlay.steps,'World3D and overlay updates keep running at the title');
 await press(page,'声音');need(!(await settings(page)).muted,'sound switch toggles retained setting');
 await press(page,'画质: 低');need((await settings(page)).quality==='high','quality switch cycles to high');await press(page,'画质: 高');await press(page,'画质: 中');need((await settings(page)).quality==='low'&&(await settings(page)).data.quality==='low','quality cycle returns to baseline low and persists');
 await press(page,'English');await ready(page,'button:Start');need(await page.evaluate(()=>document.documentElement.lang==='en'),'English title is native and relabelled');await press(page,'中文');await ready(page,'button:开始');
 await press(page,'开始');await awaitMode(page,'select');const racers=(await nodes(page)).filter(n=>n.role==='radio'&&!n.inert);need(racers.some(n=>n.name==='熊猫 · 团团')&&racers.some(n=>n.name==='5'),'native racer and lap-selection radio controls');
 need(racers.some(n=>n.name==='美猴王 · 小圣'&&n.focused),'selected former-save racer receives initial focus');await press(page,'返回');await awaitMode(page,'title');need((await nodes(page)).some(n=>n.name==='开始'&&n.focused),'Back restores title Start focus');await press(page,'开始');await awaitMode(page,'select');
 await dragOutside(page,'熊猫 · 团团');need((await settings(page)).racer===2,'drag-release outside a racer does not select it');
 await press(page,'熊猫 · 团团');await press(page,'策马奔腾');await press(page,'1');const choices=await settings(page);need(choices.racer===1&&choices.klass===1&&choices.laps===1&&choices.data.racer===1&&choices.data.laps===1,'real choice is applied and stored');
 await page.clock.runFor(320);await baseline(page,'native-select');await page.clock.resume();
 await press(page,'出发！');await awaitMode(page,'race',180,'race');need(await page.evaluate(()=>__rally.race.human.racer===1&&__rally.race.laps===1),'selected Panda and one lap start normally');
 await page.keyboard.down('w');await until(page,()=>__rally.race.human.speed>12,180);await page.keyboard.up('w');await page.keyboard.press('Escape');await awaitMode(page,'paused');const now=await read(page);await page.waitForTimeout(450);need((await read(page)).time===now.time,'keyboard Escape pauses the actual race clock');await baseline(page,'native-pause');
 const locale=await raceLocaleRoundTrip(page);if(!locale.passed)console.error(JSON.stringify(locale));need(locale.passed,'Pause language change updates live HUD, native semantic controls and text without losing the race');
 await press(page,'继续');await awaitMode(page,'race');need((await read(page)).mode==='race','native Resume returns to the same race');
 const gamepad=async(on)=>page.evaluate(on=>Object.assign(window.__rallyTestPad.buttons[9],{pressed:on,value:on?1:0}),on);
 await gamepad(true);await awaitMode(page,'paused');await gamepad(false);await page.waitForTimeout(300);await press(page,'继续');await awaitMode(page,'race');need(true,'sampled standard controller Start opens native pause, native Resume works');
 const pickup=await steeringInput(page,{collect:true,until:s=>Boolean(s.item)&&s.roulette<=0,onProgress:s=>console.error(`item route ${Math.round(s.time)}s at ${Math.round(s.s)}m`)});
 if(pickup.item&&!pickup.finished){check(true,'real race collects an item');const itemCount=pickup.itemCount;await until(page,()=>__rally.race.human.spin<=0,45);await page.keyboard.down('e');try{await page.waitForFunction(count=>__rally.race.human.itemCount<count,itemCount,{timeout:45000,polling:100});}finally{await page.keyboard.up('e');}need(true,'actual item key spends the collected item');}else console.error('NOTE: no settled item before finish in this run; item HUD checkpoint is tested by the separate screen route.');
 const finish=pickup.finished?pickup:await steeringInput(page,{onProgress:s=>console.error(`race ${Math.round(s.time)}s at ${Math.round(s.s)}m`)});need(finish.finished&&finish.lap===1,'one legal complete lap driven by actual key events');await awaitMode(page,'results',180);await ready(page,'button:回到标题');
 const result=await page.evaluate(()=>__rally.race.results().map(r=>({human:r.kart.human,time:r.time,place:r.place})));need(result.length===8&&result.some(r=>r.human&&Number.isFinite(r.time)),'all eight genuine result rows include finished player time');
 await rotateWithoutLoss(page,'results','button:回到标题');
 const previousRace=await page.evaluate(()=>{window.__rallyTestPrevious=__rally.race;return __rally.race.time;});await press(page,'再来一局');await awaitMode(page,'race',180,'race');need(await page.evaluate(previous=>__rally.race!==window.__rallyTestPrevious&&__rally.race.time<previous&&__rally.race.laps===1,previousRace),'results Rematch opens a fresh legitimate race');await page.keyboard.press('Escape');await awaitMode(page,'paused');await press(page,'退出比赛');await awaitMode(page,'title');need(true,'Pause Quit race returns to native title');
 for(let i=0;i<6&&await focusName(page)!=='开始';i++)await page.keyboard.press('Tab');need(await focusName(page)==='开始','real Tab navigates to Start');await page.keyboard.press('Enter');await awaitMode(page,'select');const firstFocus=await focusName(page);await page.keyboard.press('ArrowRight');need(await focusName(page)!==firstFocus,'keyboard arrow moves menu focus');await page.keyboard.press('Escape');await awaitMode(page,'title');need(true,'keyboard-only confirm/escape follows screen stack');
 const padBefore=await focusName(page);await padPress(page,15);need(await focusName(page)!==padBefore,'simulated standard D-pad right moves native menu focus');for(let i=0;i<6&&await focusName(page)!=='开始';i++)await padPress(page,14);need(await focusName(page)==='开始','standard D-pad can return to Start');await padPress(page,0);await awaitMode(page,'select');await padPress(page,1);await awaitMode(page,'title');need(true,'standard controller A/B navigate selection and back');

 // Emulated touch profile is useful functional evidence, not physical-device timing.
 const touch=await openPage(browser,url,{width:852,height:393,scale:1,touch:true,before:async p=>p.addInitScript(testRandom)});pages.push(touch);await ready(touch,'button:开始');await press(touch,'开始','touch');await awaitMode(touch,'select');await press(touch,'熊猫 · 团团','touch');await press(touch,'1','touch');
 await rotateWithoutLoss(touch,'select','radio:熊猫 · 团团');await press(touch,'出发！','touch');await awaitMode(touch,'race',180,'race');await rotateWithoutLoss(touch,'race','button:暂停');
 const controlNames=['左转','右转','刹车与倒车','使用道具','小跳与漂移','暂停'],controls=await Promise.all(controlNames.map(n=>target(touch,n)));need(controls.every(c=>c&&c.width>=43.9&&c.height>=43.9),'all five race controls and Pause have actual ≥44px hit targets');
 await press(touch,'使用道具','touch');need((await read(touch)).mode==='race','item touch never opens Pause');await until(touch,()=>__rally.race.human.speed>20,180);const cdp=await touch.context().newCDPSession(touch);
 const p=(idx,id)=>({x:controls[idx].x,y:controls[idx].y,id,radiusX:2,radiusY:2,force:1});
 try{const position=await touch.evaluate(()=>[scrollX,scrollY,visualViewport.scale]);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p(0,0)]});await touch.waitForTimeout(180);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p(0,0),p(4,1)]});
   await until(touch,()=>['left','drift'].every(id=>__rally.hud.race.snapshot().touchControls[id].held),45);need(await touch.evaluate(()=>['left','drift'].every(id=>__rally.input.heldTouches().includes(id))),'two independent touch contacts reach both race intents');
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[p(0,0),{...p(4,1),x:420,y:195}]});await touch.waitForTimeout(120);need(await touch.evaluate(()=>['left','drift'].every(id=>__rally.hud.race.snapshot().touchControls[id].held))&&JSON.stringify(position)===JSON.stringify(await touch.evaluate(()=>[scrollX,scrollY,visualViewport.scale])),'native touch retains both intents across its region without page drag');await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await until(touch,()=>!__rally.hud.race.snapshot().touchControls.left.held&&!__rally.hud.race.snapshot().touchControls.drift.held&&!__rally.input.heldTouches().length,45);need(true,'touch cancellation clears both independent held intents');
 }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]}).catch(()=>{});await cdp.detach();}
 await press(touch,'暂停','touch');await awaitMode(touch,'paused');await rotateWithoutLoss(touch,'paused','button:继续');await press(touch,'继续','touch');await awaitMode(touch,'race');
 need(true,'touch pause/rotate/resume reached actual native race');
 // Deliberately refuse only the first manifest request in this fresh test context.
 // The expected HTTP/console error is retained separately; Retry must fetch it normally.
 let refused=0;const failure=await openPage(browser,url,{width:1024,height:600,before:async p=>{await p.route('**/assets/track-models/index.json',async route=>{if(!refused++){await route.fulfill({status:503,contentType:'text/plain',body:'Deliberate test-only manifest failure'});}else await route.continue();});}});pages.push(failure);await ready(failure,'button:重试');need(await failure.evaluate(()=>Boolean(__rally.models.failures.manifest)),'one refused model manifest opens native Retry');
 const intentional=failure.problems.splice(0);need(intentional.length>=1&&intentional.every(x=>x.includes('track-models/index.json')||/Failed to load resource.*503/i.test(x)),'only the deliberately refused HTTP503 was observed');
 const retry=await target(failure,'重试');need(Boolean(retry),'Retry is a named native semantic target');await Promise.all([failure.waitForNavigation({waitUntil:'domcontentloaded',timeout:180000}),failure.mouse.click(retry.x,retry.y)]);await ready(failure,'button:开始',180);need(await failure.evaluate(()=>__rally.models.loaded.length===12&&Object.keys(__rally.models.failures).length===0),'native Retry reloads genuine 12 models and clears failure');
 }catch(e){check(false,'walk stopped: '+e.message);const page=pages.at(-1);if(page)console.error(await page.evaluate(()=>window.__rally?.ui?.tester?.outline()).catch(()=>null));}
finally{const problems=pages.flatMap(p=>p.problems??[]);await browser.close();await server.close();report(`Rally native overlay acceptance (headless Chromium, ${hardware?'local hardware GPU':'SwiftShader'} and emulated touch)`,checks,problems);}
