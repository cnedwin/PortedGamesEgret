// A paused realm's projected labels may remain visible and interactive without
// submitting an identical 2D canvas on every World3D frame. Exercise the
// actual browser, not a performance threshold or an invisible label switch.
import {resolve,dirname,relative,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';
import {ROOT,serve,launch,openPage,until,report} from '../../tools/lib/browser.mjs';
import {waitForCompleteTerrain} from './terrain-readiness.mjs';

const game=resolve(dirname(fileURLToPath(import.meta.url)),'..'),path=relative(ROOT,game).replaceAll('\\','/');
const server=await serve(),browser=await launch(),checks=[],check=(ok,words)=>checks.push([Boolean(ok),words]);
const out=process.env.NINE_RETENTION_OUTPUT;
const page=await openPage(browser,`${server.url}${path}/?seed=184&faction=caocao&branch=free&lang=zh&perfMeasure=1`,{width:1280,height:800});
const receipt={};
try{
  await until(page,()=>window.egretGame?.ready&&egretGame.screen==='play',30);
  await page.evaluate(()=>{const a=egretGame.app;a.setPaused(true);a.map.setDrift(null);a.map.jumpTo('luoyang',95)});
  if(await page.evaluate(()=>egretGame.ui.exists('button:收起首月建议'))){
    const p=await page.evaluate(()=>{const a=egretGame.app,g=a.game,n=egretGame.ui.find('button:收起首月建议'),r=g.canvas.getBoundingClientRect(),f=g.browser.frame,b=n.bounds;return{x:r.left+(b.x+b.width/2)*r.width/f.width,y:r.top+(b.y+b.height/2)*r.height/f.height}});await page.mouse.click(p.x,p.y);
  }
  await waitForCompleteTerrain(page,{timeoutMs:45000,visibleMarker:true});
  await page.evaluate(()=>egretGame.app.map.mapMarkers.textReadySnapshot());
  // Let the native preparation/atlas publish, then inspect actual on-demand
  // frame outcomes for a fixed number of turns, independent of the GPU speed.
  receipt.before=await page.evaluate(async()=>{
    const a=egretGame.app,m=a.map,stamp=()=>JSON.stringify({shown:m.mapMarkers.snapshot().shown,size:m.app.renderer.renderSize}),next=()=>new Promise(requestAnimationFrame);
    let result;
    // Dynamic 3D backing-size changes can legitimately move a projected
    // label by a fraction of a pixel. Measure only an actually fixed layout;
    // never retry or select a window because of its submitted-frame count.
    for(let attempt=0;attempt<3;attempt++){
      let last=stamp(),stable=0;
      for(let i=0;i<180&&stable<15;i++){await next();const current=stamp();stable=current===last?stable+1:0;last=current;}
      const initial=m.mapMarkers.snapshot(),initialStamp=stamp();a.uiHost.clearPerformance();for(let i=0;i<36;i++)await next();const data=a.uiHost.performanceSnapshot().frames;
      result={attempt,initial,final:m.mapMarkers.snapshot(),fixed:initialStamp===stamp(),day:a.state.day,view:{...m.rig.view},world:data.world.map(x=>x.outcome),play:data.play.map(x=>x.outcome)};
      if(result.fixed)return result;
    }
    return result;
  });
  const retained=receipt.before.play.filter(x=>x==='retained').length,submitted=receipt.before.play.filter(x=>x==='submitted').length;
  check(receipt.before.fixed&&receipt.before.initial.visible>0&&JSON.stringify(receipt.before.initial.shown)===JSON.stringify(receipt.before.final.shown),'stable native markers stay visibly placed at exactly the same bounds');
  check(receipt.before.world.length>=30&&retained>=30&&submitted<=1,`active World3D with stable marker UI is retained (world ${receipt.before.world.length}, retained ${retained}, submitted ${submitted})`);
  // Real pointer interaction must still hit the projected native marker.
  const target=await page.evaluate(()=>{const a=egretGame.app,g=a.game,marker=a.map.mapMarkers.snapshot().shown.find(x=>x.type==='place');if(!marker)return null;const b=marker.bounds,r=g.canvas.getBoundingClientRect(),f=g.browser.frame;return{id:marker.entity,x:r.left+(b.x+b.width/2)*r.width/f.width,y:r.top+(b.y+b.height/2)*r.height/f.height};});
  check(Boolean(target),'a real native place marker is available');
  if(target){await page.mouse.click(target.x,target.y);await until(page,()=>!!egretGame.app.sel?.node,15);check(await page.evaluate(id=>egretGame.app.sel.node===id,target.id),'actual mouse activates the retained native marker');}
  receipt.errors=page.problems;check(!page.problems.length,'no browser errors');
  if(out){await mkdir(out,{recursive:true});await page.screenshot({path:join(out,'after-marker.png')});await writeFile(join(out,'receipt.json'),JSON.stringify(receipt,null,2));}
}finally{await browser.close();await server.close();}
report('NineProvinces native marker retention',checks,receipt.errors??[]);
