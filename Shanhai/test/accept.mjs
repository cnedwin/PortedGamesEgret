import {species} from '../src/creature-library.mjs';
import {chromium} from 'playwright';
import {fileURLToPath} from 'node:url';
import {serve,launch,matchBaseline} from '../../tools/lib/browser.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const dir=process.env.QA_DIR||'test/result';
await mkdir(dir,{recursive:true});
const host=await serve();
let browser,page;
const issues=[],receipts=[];
try{
 const angle=process.platform==='win32'?'d3d11':process.platform==='darwin'?'metal':'gl';
 browser=process.env.EDGE?await chromium.launch({channel:'msedge',args:['--enable-gpu','--use-angle='+angle,'--autoplay-policy=no-user-gesture-required']}):await launch();
 page=await browser.newPage({viewport:{width:1280,height:720},locale:'zh-CN',hasTouch:true,reducedMotion:'no-preference'});
 page.on('pageerror',e=>{issues.push(e.message);console.error(String(e.stack).slice(0,680))});
 page.on('console',m=>{if(['error','warning'].includes(m.type())&&!/favicon|ReadPixels/.test(m.text())){console.log(m.text().slice(0,500));if(m.type()==='error')issues.push(m.text().slice(0,250))}});
 page.on('response',r=>{if(r.status()>=400)issues.push(r.url())});
 const read=()=>page.evaluate(()=>window.liubo.read());
 const wait=fn=>page.waitForFunction(fn,null,{timeout:16000});
 const snap=async name=>{
  await page.waitForTimeout(250);
  const view=await read();
  receipts.push({name,...view});
  console.log(name,view.panel,view.title,view.room,view.tick,view.draws,view.player.hp);
  await page.screenshot({path:join(dir,name+'.png')});
 };
 const tap=async key=>{
   // Menu transitions publish their next hit targets on a submitted frame.
   await page.waitForFunction(k=>Boolean(window.liubo?.read().buttons[k]),key,{timeout:16000});
   const b=(await read()).buttons[key];assert(b,'button '+key);
   const {width,height}=page.viewportSize();
   await page.touchscreen.tap(b.x*width,b.y*height);await page.waitForTimeout(160);
 };
 const response=await page.goto(host.url+'Shanhai/?verify=1&still=1'+(process.env.QUERY||''));
 assert.equal(response.status(),200);
 await wait(()=>window.liubo?.read().ready);
 await snap('01-title');
 const warm=(await read()).creatures;assert.deepEqual([...warm.ready,...warm.loading],['grunt']);
 if(!process.env.QUERY){
   const baseline=await matchBaseline(page,fileURLToPath(new URL('..',import.meta.url)),'coast',{tolerance:45,limit:.045});
   console.log('title baseline',baseline.share);
   assert.ok(baseline.written||baseline.passed,'title visual regression');
 }
 await tap('guide');
 assert.equal((await read()).panel,'guide');
 await tap('back');
 await tap('language');
 assert.equal(await page.locator('html').getAttribute('lang'),process.env.QUERY?.includes('lang=en')?'zh-CN':'en');
 await tap('language');
 await tap('begin');
 await wait(()=>!liubo.read().title);
 await page.waitForTimeout(920);
 await snap('02-play');
 await page.keyboard.down('j');await page.waitForTimeout(1630);await page.keyboard.up('j');
 await snap('03-fight');
 // A retained HUD has no preparation sample. Capture one submitted frame
 // atomically so its counters and its 3D timings belong to the same callback.
 const submitted=await wait(()=>{
   const current=liubo.lastFrame();
   return current?.preparation===undefined?false:current;
 });
 const timing=await submitted.jsonValue();
 await submitted.dispose();
 receipts.at(-1).frameTiming=timing;
 assert.ok(Number.isFinite(timing.sceneSubmit)&&Number.isFinite(timing.overlaySubmit),'3D and HUD timings');
 assert.ok(timing.callbackStart<=timing.sceneStart&&timing.sceneStart<=timing.time&&timing.end<=timing.callbackEnd,
   '3D clock, game update and HUD belong to one browser frame');
 const prep=timing.preparation;
 assert.ok(prep?.batches>0&&prep.cacheHits+prep.cacheMisses>0,'HUD preparation counters');
 assert.equal(prep.cacheMisses,prep.cacheMissAbsent+prep.cacheMissTransform+prep.cacheMissClip+
   prep.cacheMissChanged+prep.cacheMissDynamic+prep.cacheMissBudget);
 const cdp=await page.context().newCDPSession(page);
 const pair=d=>[-d,d].map((x,i)=>({x:680+x,y:320,id:i+1}));
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:pair(56)});
 for(const d of [64,76,83,91])await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:pair(d)});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await wait(()=>liubo.read().zoom>1.16);
 await snap('03-zoom');
 await page.keyboard.press('q');await page.keyboard.press('q');await page.keyboard.press('q');
 await tap('map');
 await wait(()=>{const c=liubo.read().creatures;return c.ready.length+c.failed.length===7});
 const skins=(await read()).creatures;
 assert.deepEqual(skins.failed,[]);
 assert.deepEqual(skins.ready.slice().sort(),species.slice().sort());
 await snap('04-map');
 assert.equal((await read()).panel,'map');
 await tap('back');
 await page.setViewportSize({width:932,height:320});await snap('05-short');
 await tap('bag');await snap('06-bag');await tap('back');
 await page.setViewportSize({width:1280,height:720});
 if(!process.env.QUICK){
   await page.evaluate(async()=>{const {botInput}=await import('./test/sim-bot.mjs');liubo.drive(s=>botInput(s,1,'all'),12)});
   await page.waitForFunction(()=>liubo.read().keys>0,null,{timeout:60000});await snap('07-mark');
   await page.waitForFunction(()=>liubo.read().phase>0,null,{timeout:90000});await snap('08-kui');
   await page.waitForFunction(()=>liubo.read().mode==='won',null,{timeout:60000});await snap('09-victory');
   const info=await read();assert.equal(info.profile.clears,1);assert.equal(info.keys,3);
   await page.reload();await wait(()=>window.liubo?.read().ready);
   assert.deepEqual((await read()).profile,info.profile);await snap('10-restored');
 }
 assert.deepEqual(issues,[]);
} catch(e){
 await page?.screenshot({path:join(dir,'error.png')}).catch(()=>{});
 throw e;
}finally{
 await browser?.close();await host.close();
 await writeFile(join(dir,'results.json'),JSON.stringify({issues,receipts},null,2));
}
