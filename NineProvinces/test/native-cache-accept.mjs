// Browser acceptance of native static board caching and cancellation.
// Uses actual semantic control rectangles and mouse input, not modified state.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {launch,serve} from '../../tools/lib/browser.mjs';
const out=process.env.NINE_ACCEPT_CAPTURE_DIR;
if(out)await mkdir(out,{recursive:true});
const server=await serve(),browser=await launch();
const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1,reducedMotion:'reduce'});
const errors=[],checks=[],samples=[];
page.on('pageerror',e=>errors.push(String(e.message)));
page.on('console',m=>{if(m.type()==='error'&&!/favicon|ReadPixels/.test(m.text()))errors.push(m.text())});
page.on('response',r=>{if(r.status()>=400&&!/favicon/.test(r.url()))errors.push('HTTP '+r.status()+' '+r.url())});
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:45000});
function check(ok,label){assert.ok(ok,label);checks.push(label);}
async function screenshot(name){if(out)await page.screenshot({path:join(out,name+'.png')});}
async function press(part){
  await page.evaluate(id=>{const a=egretGame.app,v=a.lab?.controller.nativeView??a.nativeTitle.view,r=v.visibleRect(id);if(!r||r.height+1<v.rect(id).height)v.focus(id)},part);
  await wait(id=>egretGame.app.uiHost.semantics.publish().nodes.some(n=>n.id.endsWith(':'+id)&&!n.hidden&&!n.inert&&!n.disabled),part);
  const p=await page.evaluate(id=>{const a=egretGame.app,g=a.game,n=a.uiHost.semantics.publish().nodes.find(n=>n.id.endsWith(':'+id)&&!n.hidden&&!n.inert&&!n.disabled),b=n.bounds,r=g.canvas.getBoundingClientRect(),f=g.browser.frame;return {x:r.left+(b.x+b.width/2)*r.width/f.width,y:r.top+(b.y+b.height/2)*r.height/f.height}},part);
  await page.mouse.click(p.x,p.y);
}
async function boardReady(label,start,child=false){
  await wait(child=>{const view=egretGame.app.lab?.controller.inspect();const data=child?view?.child?.visual:view?.visual;return data?.groundReady||data?.groundError},child);
  const sample=await page.evaluate(({start,child})=>{const a=egretGame.app,i=a.lab.controller.inspect(),v=child?i.child.visual:i.visual;return {elapsedMs:performance.now()-start,visual:v,frame:a.game.browser.getFrameUsage(),phase:i.phase}}, {start,child});
  check(sample.visual.groundReady&&!sample.visual.groundError,label+' native board becomes ready without error');
  samples.push({label,...sample});await screenshot(label);
}
try{
  await page.goto(server.url+'NineProvinces/?seed=1&lang=zh',{waitUntil:'domcontentloaded'});
  await wait(()=>window.egretGame?.ready&&egretGame.ui.exists('button:演武沙盘'));
  const start=await page.evaluate(()=>performance.now());await press('title-sandbox');
  await wait(()=>egretGame.app.lab?.controller.inspect().phase==='config');
  samples.push({label:'config',elapsedMs:await page.evaluate(t=>performance.now()-t,start)});
  const deployStart=await page.evaluate(()=>performance.now());
  await press('sandbox-encounter-breach');await wait(()=>egretGame.app.lab?.controller.inspect().phase==='deploy');
  await boardReady('deployment',deployStart);
  const coveredFrame=await page.evaluate(()=>egretGame.app.map.app.renderer.info.frame);
  await page.waitForTimeout(250);
  check(await page.evaluate(frame=>egretGame.app.map.app.renderer.info.frame===frame,coveredFrame),'Covered lab uses native deferred presentation without submitting hidden World3D');
  await page.evaluate(()=>{window.__cacheGame=egretGame.app.game;window.__cacheLab=egretGame.app.lab.controller;});
  await page.setViewportSize({width:411,height:813});
  await wait(()=>{const a=egretGame.app;return a.game.orientation==='portrait'&&a.lab.controller.inspect().visual?.groundReady});
  check(await page.evaluate(()=>egretGame.app.game===window.__cacheGame&&egretGame.app.lab.controller===window.__cacheLab&&egretGame.app.lab.controller.inspect().phase==='deploy'),'Portrait layout retains game, session and deployment');
  await screenshot('portrait');
  await page.setViewportSize({width:1280,height:800});await wait(()=>egretGame.app.game.orientation==='landscape'&&egretGame.app.lab.controller.inspect().visual?.groundReady);
  await press('sandbox-battle-toggle');await wait(()=>egretGame.app.lab.controller.inspect().phase==='fight');
  await wait(()=>egretGame.app.lab.controller.inspect().battle?.time>0);
  check(await page.evaluate(()=>egretGame.app.lab.controller.inspect().phase==='fight'),'Original battle advances on the same clock');
  const replayStart=await page.evaluate(()=>performance.now());await press('sandbox-replay');
  await wait(()=>egretGame.app.lab?.controller.inspect().child!=null);
  await boardReady('replay',replayStart,true);
  await press('replay-exit');
  await wait(()=>egretGame.app.lab?.controller.inspect().child==null);
  check(await page.evaluate(()=>egretGame.app.lab.controller.inspect().visual?.groundReady),'Returning from replay keeps the original cached board');
  const lastWorldFrame=await page.evaluate(()=>egretGame.app.map.app.renderer.info.frame);
  await press('sandbox-exit');await wait(()=>!egretGame.app.lab&&egretGame.ui.exists('button:演武沙盘'));
  await wait(frame=>egretGame.app.map.app.renderer.info.frame>frame,lastWorldFrame);
  check(true,'Returning to the realm resumes actual World3D submissions');
  check(errors.length===0,'No console or network errors');
}finally{
  if(out)await writeFile(join(out,'native-cache-accept.json'),JSON.stringify({checks,samples,errors},null,2));
  console.log(JSON.stringify({checks:checks.length,samples,errors},null,2));await browser.close();await server.close();
}
