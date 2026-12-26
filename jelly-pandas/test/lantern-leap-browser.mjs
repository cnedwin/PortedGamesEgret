// OUT=/path/to/run node test/lantern-leap-browser.mjs
// Serve the packaged game or --modules, drive the live game from the opening, inspect only.
// The browser gamepad fixture provides device state, not simulation commands.
import assert from 'node:assert/strict';
import {mkdir, mkdtemp, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {serve,openPage,identifyGpu} from '../../tools/lib/browser.mjs';
import {tap,point} from './screen-route.mjs';

const out=process.env.OUT??await mkdtemp(join(tmpdir(),'lantern-leap-'));
await mkdir(out,{recursive:true});
const server=await serve(), report={tests:[]};
let browser;
async function check(device){
  const touch=device==='touch', pad=device==='gamepad';
  const result={device};
  report.tests.push(result);
  let page,cdp;
  try{
    page=await openPage(browser,server.url+'jelly-pandas/?seed=7&lang=zh'+(process.argv.includes('--modules')?'&modules=1':''),{
      width:touch?844:1152,height:touch?390:648,touch,reducedMotion:false,
      before:async page=>{
        if(pad) await page.addInitScript(()=>{
          window.leapPad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
          Object.defineProperty(navigator,'getGamepads',{value:()=>[window.leapPad]});
        });
      }
    });
    const read=(fn,arg)=>page.evaluate(fn,arg);
    const until=(fn,timeout=5500)=>page.waitForFunction(fn,null,{timeout});
    const player={page,read};
    const snapshot=()=>read(()=>{
      const {game,ui}=window.__jellyPandas,p=game.pandas[0],r=game.lantern;
      return {t:game.t,z:p.z,vy:p.motor.velocity[1],vz:p.motor.velocity[2],
        charged:p.lampReady,air:!p.grounded,leaps:r.leaps,links:r.links,count:r.count,score:r.score,
        feedback:ui.semantics.snapshot.nodes.find(n=>n.id==='jelly-announcement')?.name};
    });
    await page.locator('#egret-launch').waitFor({state:'hidden'});
    await until(()=>window.egretGame?.ready,45000);
    await tap(player,{id:'menu-title-rush'});
    await until(()=>window.__jellyPandas.mode==='play'&&window.__jellyPandas.game.t>.35);
    const buttons={};
    if(touch){
      cdp=await page.context().newCDPSession(page);
      for(const [i,key] of ['move','jump','slam'].entries()){
        const p=await point(player,{id:'touch-'+key});
        buttons[key]={id:i+1,x:p.x,y:p.y-(i===0?p.h*.39:0)};
      }
    }
    async function press(key,down){
      if(touch){
        // CDP touchEnd takes the released contact, not the fingers still held.
        await cdp.send('Input.dispatchTouchEvent',{type:down?'touchStart':'touchEnd',touchPoints:[buttons[key]]});
      }else if(pad){
        await read(({key,down})=>{
          if(key==='move')window.leapPad.axes[1]=down?-1:0;
          else Object.assign(window.leapPad.buttons[key==='jump'?0:1],{pressed:down,value:Number(down)});
        },{key,down});
      }else await page.keyboard[down?'down':'up']({move:'KeyW',jump:'Space',slam:'KeyQ'}[key]);
    }
    await press('move',true);
    await press('jump',true);
    await until(()=>window.__jellyPandas.game.pandas[0].z<-.55);
    await press('jump',false);
    await until(()=>window.__jellyPandas.game.pandas[0].z<-3.14);
    await press('slam',true);
    await until(()=>window.__jellyPandas.game.pandas[0].lampReady);
    await press('slam',false);
    result.impact=await snapshot();
    await press('jump',true);
    await until(()=>window.__jellyPandas.game.pandas[0].jumpHeld);
    await press('jump',false);
    await until(()=>window.__jellyPandas.game.lantern.leaps===1&&!window.__jellyPandas.game.pandas[0].grounded);
    // Publishing one semantic frame can lag behind the launch impulse.
    await until(()=>window.__jellyPandas.ui.semantics.snapshot.nodes.some(n=>n.id==='jelly-announcement'&&n.name.includes('踏灯飞跃 +60')));
    result.takeoff=await snapshot();
    assert.equal(result.takeoff.score-result.impact.score,60);
    await until(()=>window.__jellyPandas.game.lantern.links===1);
    await press('move',false);
    await until(()=>window.__jellyPandas.ui.semantics.snapshot.nodes.some(n=>n.id==='jelly-announcement'&&n.name.includes('空中接灯')));
    result.catch=await snapshot();
    await page.screenshot({path:join(out,device+'.png')});
    assert.ok(result.impact.charged&&result.takeoff.air&&result.takeoff.vz < -12);
    assert.ok(result.catch.air && result.catch.count>result.impact.count);
    assert.match(result.catch.feedback,/空中接灯/);
    assert.deepEqual(page.problems,[]);
    console.log(device,JSON.stringify(result));
  }catch(err){
    result.error=String(err);
    result.last=await page?.evaluate(()=>{
      const s=window.__jellyPandas,p=s?.game?.pandas[0];
      return {mode:s?.mode,t:s?.game?.t,x:p?.x,z:p?.z,charge:p?.charge,tricks:p?.tricks,leaps:s?.game?.lantern?.leaps,links:s?.game?.lantern?.links};
    }).catch(()=>null);
    console.error(device,result);
    await page?.screenshot({path:join(out,device+'-error.png')}).catch(()=>{});
    process.exitCode=1;
  }finally{
    await cdp?.detach().catch(()=>{});
    await page?.context().close();result.closed=!!page?.isClosed();
  }
}
try{
  browser=await chromium.launch(process.platform!=='darwin'?{args:['--enable-unsafe-swiftshader']}:{channel:'msedge',args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']});
  report.edge=browser.version();report.gpu=await identifyGpu(browser);
  for(const mode of ['keyboard','touch','gamepad'])await check(mode);
}finally{
  try{await browser?.close();report.browserClosed=!browser?.isConnected();}
  finally{await server.close();report.serverClosed=true;await writeFile(join(out,'results.json'),JSON.stringify(report,null,2)+'\n');}
}
