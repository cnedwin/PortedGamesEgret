// Run once per fresh browser. EDGE=1 uses the installed Edge and native GPU.
// --low, --delay-hero and --delay-guard exercise separate startup paths.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {launch,serve} from '../../tools/lib/browser.mjs';

const low=process.argv.includes('--low');
const guard=process.argv.includes('--delay-guard'),hero=process.argv.includes('--delay-hero');
assert.ok(!(guard&&hero),'Run hero and guard delays separately.');
const host=await serve(),errors=[];
let browser;
try{
  browser=process.env.EDGE?await chromium.launch({channel:'msedge',args:['--enable-gpu']}):await launch();
  const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await page.addInitScript(()=>{
    const trace=window.startupTrace={links:[],tasks:[]};
    const gl=WebGL2RenderingContext.prototype,read=gl.getProgramParameter;
    gl.getProgramParameter=function(program,parameter){
      if(parameter!==this.LINK_STATUS||this.canvas.id!=='world')return read.call(this,program,parameter);
      const t=performance.now(),result=read.call(this,program,parameter);
      trace.links.push([t,performance.now()-t]);
      return result;
    };
    new PerformanceObserver(list=>{
      for(const task of list.getEntries())trace.tasks.push([task.startTime,task.duration]);
    }).observe({type:'longtask',buffered:true});
    const observer=new MutationObserver(()=>{
      if(document.getElementById('boot')?.hidden){
        trace.ready=performance.now();
        observer.disconnect();
      }
    });
    observer.observe(document,{subtree:true,attributes:true,attributeFilter:['hidden']});
  });
  const gate=Promise.withResolvers();
  let waiting=false;
  if(hero||guard){
    await page.route(hero?'**/wuzu.glb':'**/grunt.glb',async route=>{
      waiting=true;
      await gate.promise;
      await route.continue();
    });
  }
  const elapsed=()=>page.evaluate(()=>performance.now());
  const read=()=>page.evaluate(()=>window.liubo.read());
  try{
    await page.goto(host.url+'Shanhai/?verify=1&still=1&quality='+(low?'low':'high'),{waitUntil:'domcontentloaded'});
    if(hero){
      await page.waitForTimeout(4500);
      assert.ok(waiting);
      assert.equal(await page.evaluate(()=>document.getElementById('boot').hidden),false);
      gate.resolve();
    }
    await page.waitForFunction(()=>window.liubo?.read().ready,null,{timeout:60000});
    const title=await read();
    assert.deepEqual([...title.creatures.loading,...title.creatures.ready],['grunt']);
    const b=title.buttons.begin,tap=await elapsed();
    await page.touchscreen.tap(b.x*1280,b.y*720);
    if(guard){
      await page.waitForTimeout(2000);
      const blocked=await read();
      assert.ok(waiting);
      assert.equal(blocked.panel,'stream');
      assert.equal(blocked.tick,0);
      assert.equal(blocked.player.hp,title.player.hp);
      gate.resolve();
    }
    await page.waitForFunction(()=>!liubo.read().title&&liubo.read().tick>1,null,{timeout:60000});
    const playing=await elapsed();
    await page.waitForTimeout(1000);
    const {ready,links,tasks}=await page.evaluate(()=>window.startupTrace);
    assert.ok(ready>0&&ready<=tap&&links.length>0);
    assert.deepEqual(errors,[]);
    const peak=rows=>Math.round(Math.max(0,...rows.map(pair=>pair[1])));
    console.log({low,hero,guard,titleMs:Math.round(ready),entryMs:Math.round(playing-tap),
      longestLinkReadMs:peak(links),longestTaskAfterTapMs:peak(tasks.filter(([start])=>start>=tap))});
  }finally{gate.resolve()}
}finally{await browser?.close();await host.close()}
