// Run against a disposable Pages build (SITE_DIR) or a published Shanhai/
// directory (ENTRY_URL). Use a new browser for each cold navigation.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {chromium} from 'playwright';
import {launch,serve} from '../../tools/lib/browser.mjs';

const {ENTRY_URL,SITE_DIR,EDGE,QUALITY,DELAY_MS,RETRY}=process.env;
const melee=process.argv.includes('--melee');
if(melee)assert.ok(!ENTRY_URL&&!SITE_DIR,'The encounter driver runs only on the local checkout');
const host=ENTRY_URL?null:await serve({root:SITE_DIR?resolve(SITE_DIR):undefined});
const url=new URL(ENTRY_URL||host.url+'Shanhai/');
url.searchParams.set('verify','1');
if(QUALITY)url.searchParams.set('quality',QUALITY);
let browser;
try{
  browser=EDGE?await chromium.launch({channel:'msedge',args:['--enable-gpu','--use-angle=d3d11']}):await launch();
  const page=await browser.newPage({viewport:{width:1280,height:720},locale:'zh-CN'});
  page.setDefaultTimeout(90000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])});
  let failures=0,retrying=false;
  if(RETRY||DELAY_MS)await page.route('**/*',async route=>{
    const path=new URL(route.request().url()).pathname;
    if(RETRY&&!retrying&&path.endsWith('/engine/dist/web/display.js')&&(!failures||RETRY!=='once')){
      failures++;
      return route.abort('failed');
    }
    if(DELAY_MS)await new Promise(resolve=>setTimeout(resolve,Number(DELAY_MS)));
    await route.continue();
  });
  await page.addInitScript(()=>{
    performance.setResourceTimingBufferSize(4096);
    const observer=new MutationObserver(()=>{
      if(document.querySelector('#boot')?.hidden){
        performance.mark('probe:title');
        observer.disconnect();
      }
    });
    observer.observe(document,{subtree:true,attributes:true,attributeFilter:['hidden']});
  });
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  if(RETRY){
    const button=page.getByRole('button',{name:/重试|Retry/});
    await page.waitForFunction(()=>window.liubo?.read().ready||document.querySelector('#boot button'));
    assert.ok(failures>0);
    if(await button.isVisible()){
      retrying=true;
      await Promise.all([page.waitForEvent('domcontentloaded'),button.click()]);
    }else assert.equal(RETRY,'once','Expected a retry action during an outage');
  }
  await page.waitForFunction(()=>window.liubo?.read().ready);
  const result=await page.evaluate(()=>{
    const marks=Object.fromEntries(performance.getEntriesByType('mark')
      .filter(m=>/^(shanhai|probe):/.test(m.name)).map(m=>[m.name,Math.round(m.startTime)]));
    const entries=performance.getEntriesByType('resource');
    const group=pattern=>{
      const rows=entries.filter(r=>pattern.test(r.name));
      if(!rows.length)return null;
      return {count:rows.length,start:Math.round(Math.min(...rows.map(r=>r.startTime))),
        last:Math.round(Math.max(...rows.map(r=>r.responseEnd))),
        encoded:rows.reduce((total,r)=>total+r.encodedBodySize,0)};
    };
    const nav=performance.getEntriesByType('navigation')[0];
    return {html:Math.round(nav.responseEnd),marks,modules:group(/\/(shared\/egret|vendor)\/.+\.js$/),
      chapter:group(/\/bundle\/chapter\.(gz|mjs)/),hero:group(/\/wuzu\.glb/),low:liubo.read().low};
  });
  assert.ok(result.marks['probe:title']>0);
  assert.equal(result.hero?.count,1);
  assert.equal(result.chapter?.count,1);
  const {x,y}=await page.evaluate(()=>liubo.read().buttons.begin);
  await page.waitForTimeout(350);
  await page.evaluate(()=>{
    document.addEventListener('pointerdown',()=>{
      performance.mark('probe:begin');
      const sample=()=>{
        const state=liubo.read();
        if(!state.title&&!performance.getEntriesByName('probe:entered').length)performance.mark('probe:entered');
        if(state.title||state.tick<=1)requestAnimationFrame(sample);
        else performance.mark('probe:play');
      };
      requestAnimationFrame(sample);
    },{once:true,capture:true});
  });
  await page.mouse.click(x*1280,y*720);
  await page.waitForFunction(()=>performance.getEntriesByName('probe:play').length);
  Object.assign(result,await page.evaluate(()=>{
    const elapsed=name=>Math.round(performance.measure('elapsed','probe:begin','probe:'+name).duration);
    const guard=performance.getEntriesByType('resource').find(r=>r.name.includes('/grunt.glb'));
    return {toPlay:elapsed('play'),toScene:elapsed('entered'),guardEnd:guard&&Math.round(guard.responseEnd)};
  }));
  if(melee){
    result.encounter=await page.evaluate(async()=>{
      const {botInput}=await import('./test/sim-bot.mjs');
      const gl=document.querySelector('#world').getContext('webgl2');
      const info=gl.getExtension('WEBGL_debug_renderer_info');
      const gpu=info&&gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
      const crowded=[],approach=[];
      let peak=0,previous;
      // One simulation step per driver callback. This measures callback
      // spacing under load, independent of the monitor's refresh rate.
      liubo.drive(s=>{
        const now=performance.now();
        let nearby=0;
        for(const e of s.enemies)if(e.hp>0&&(e.x-s.player.x)**2+(e.z-s.player.z)**2<100)nearby++;
        peak=Math.max(peak,nearby);
        if(previous&&nearby>=3)crowded.push(now-previous);
        if(previous&&s.tick>=60&&s.tick<=120)approach.push(now-previous);
        previous=now;
        return botInput(s,1,'all');
      },1);
      try{
        const end=performance.now()+90000;
        while(liubo.read().tick<2200){
          if(performance.now()>end)throw Error('Encounter timed out');
          await new Promise(resolve=>setTimeout(resolve,150));
        }
      }finally{liubo.drive(null)}
      if(!approach.length||!crowded.length)throw Error('Missing approach or melee samples');
      crowded.sort((a,b)=>a-b);
      return {gpu,peak,kills:liubo.read().kills,approachMax:Math.max(...approach),samples:crowded.length,
        p95:crowded[Math.ceil(crowded.length*.95)-1],max:crowded.at(-1),over50:crowded.filter(t=>t>=50).length};
    });
  }else{
    await page.keyboard.down('j');
    await page.waitForFunction(()=>liubo.read().tick>80);
    await page.keyboard.up('j');
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({browser:browser.version(),failures,retrying,...result}));
}finally{
  await browser?.close();
  await host?.close();
}
