// Exercise both full and compact nameplates on an actual low-quality landscape
// viewport. A subpixel oscillation in a hidden glyph used to repaint the HUD.
import {resolve,dirname,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {ROOT,serve,launch,openPage,until,report} from '../../tools/lib/browser.mjs';
import {nativePart} from './native-battle-browser.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const path=relative(ROOT,root).replaceAll('\\','/');
const server=await serve(),browser=await launch(),checks=[];
const check=(ok,words)=>checks.push([Boolean(ok),words]);
try{
  const page=await openPage(browser,`${server.url}${path}/?seed=7&lang=zh&quality=low&perfMeasure=1`,{width:932,height:320});
  await until(page,()=>window.egretGame?.app?.nativeTitle?.illustrated,45);
  await nativePart(page,'title-nanpi');
  await nativePart(page,'battle-begin');
  await until(page,()=>egretGame.app.battle?.phase==='fight'&&egretGame.app.battle.tempo.paused,30);
  const data=await page.evaluate(async()=>{
    const {battle,uiHost}=egretGame.app,next=()=>new Promise(requestAnimationFrame);
    const shown=()=>battle.view.markers.snapshot().shown;
    // Allow streaming and the intro camera to settle before checking drift.
    let last='',steady=0;
    for(let i=0;i<240&&steady<24;i++){
      await next();
      const current=JSON.stringify(shown());
      steady=current===last?steady+1:0;last=current;
    }
    const size=()=>JSON.stringify(egretGame.app.map.app.renderer.renderSize);
    // A new backing size legitimately changes projection. Reject a window
    // only on a size change, never on interaction or submission results.
    for(let attempt=0;attempt<4;attempt++){
      const before=shown(),start=size();
      uiHost.clearPerformance();
      let resized=false;
      for(let i=0;i<42;i++){await next();if(start!==size()){resized=true;break;}}
      if(resized){for(let i=0;i<8;i++)await next();continue;}
      const frames=uiHost.performanceSnapshot().frames;
      return {before,after:shown(),steady,world:frames.world.length,
        retained:frames.play.filter(x=>x.outcome==='retained').length};
    }
    throw Error('3D backing size did not stabilise');
  });
  check(data.before.some(x=>x.mode==='compact')&&data.before.some(x=>x.mode==='full'),'both compact and full nameplates are on screen');
  if(data.steady<24||JSON.stringify(data.before)!==JSON.stringify(data.after))console.log(JSON.stringify(data));
  check(data.steady>=24&&JSON.stringify(data.before)===JSON.stringify(data.after),'stationary nameplates keep stable interaction bounds');
  check(data.world>=36&&data.retained>=36,`World3D kept drawing while 2D stayed retained (${data.world} world, ${data.retained} retained)`);
  const commandState=()=>page.evaluate(()=>{
    const {battle}=egretGame.app;
    const selected=battle.nativeHud.units.find(u=>u.selected)?.id;
    return JSON.stringify({selected,phase:battle.phase,tempo:battle.tempo,battle:battle.battle});
  });
  const beforeStudy=await commandState();
  await nativePart(page,'battle-locate');
  await until(page,()=>egretGame.app.map.camera.children.some(c=>c.name==='battle-horizon'&&c.visible),15);
  // Read the actual camera subject after each pointer action. The three
  // lenses can frame an officer and a crew differently on a short screen.
  for(const kind of ['spear','archer','ram']){
    if(kind!=='spear')await nativePart(page,'battle-study-next');
    for(const [step,shot] of [0,1,2,0].entries()){
      if(step)await nativePart(page,'battle-study-lens');
      await page.waitForFunction(({kind,shot})=>{
        const {map,battle}=egretGame.app,view=map.rig.inspection;
        return view?.shot===shot&&battle.battle.units.some(u=>u.side===0&&u.kind===kind&&u.pos===view.subject.cell);
      },{kind,shot},{timeout:10000});
    }
  }
  await nativePart(page,'battle-study-back');
  await until(page,()=>!egretGame.app.map.camera.children.some(c=>c.name==='battle-horizon'&&c.visible),15);
  check(await commandState()===beforeStudy,'cycling all three lenses for infantry, archers and ram preserves the battle, orders and selection');
  check(await page.evaluate(()=>egretGame.app.battle.tempo.paused),'inspect restores the paused command view and hides the sky');
  await nativePart(page,'battle-bpause');
  await until(page,()=>egretGame.app.battle.battle.time>0,10);
  check(!page.problems.length,'retained controls resume combat without browser errors');
}finally{await browser.close();await server.close();}
report('NineProvinces battle markers',checks,[]);
