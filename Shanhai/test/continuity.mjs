// EDGE=1 node test/continuity.mjs > /tmp/shanhai-memory.json
// Diagnostic only. Full collections between chapters invalidate frame timings.
import {strict as assert} from 'node:assert';
import {chromium} from 'playwright';
import {launch,serve} from '../../tools/lib/browser.mjs';

const host=await serve(),samples=[],errors=[];
let browser;
try{
  browser=process.env.EDGE?await chromium.launch({channel:'msedge',args:['--use-angle=metal']}):await launch();
  const page=await browser.newPage({viewport:{width:932,height:320},hasTouch:true});
  page.on('pageerror',error=>errors.push(error.message));
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Runtime.enable');
  async function record(chapter){
    await cdp.send('HeapProfiler.collectGarbage');
    const {usedSize,backingStorageSize}=await cdp.send('Runtime.getHeapUsage');
    const {nodes,jsEventListeners}=await cdp.send('Memory.getDOMCounters');
    samples.push({chapter,usedSize,backingStorageSize,nodes,jsEventListeners});
  }
  const wait=fn=>page.waitForFunction(fn,null,{timeout:90000});
  await page.goto(host.url+'Shanhai/?verify=1&quality=low');
  await wait(()=>window.liubo?.read().ready);
  await record(0);
  for(let n=1;n<=10;n++){
    const b=await page.evaluate(id=>liubo.read().buttons[id],n===1?'begin':'realmNext');
    await page.touchscreen.tap(b.x*932,b.y*320);
    await wait(()=>liubo.read().buttons.pause);
    await page.evaluate(async()=>{
      const {botInput}=await import('./test/sim-bot.mjs');
      liubo.drive(s=>botInput(s,1,'all'),24);
    });
    await wait(()=>liubo.read().mode==='won');
    await page.waitForTimeout(320);
    const s=await page.evaluate(()=>liubo.read());
    assert.equal(s.chapter,n);
    assert.equal(s.profile.codex,2**(4*n)-1);
    assert.ok(s.creatures.ready.length<=7);
    assert.equal(s.warning,false);
    await record(n);
  }
  assert.deepEqual(errors,[]);
  // Leave headroom for differences in engine caches and Chromium versions.
  // Check the peak, not only X, since bounded geometry caches can roll over.
  const peak=Math.max(...samples.map(v=>v.usedSize));
  assert.ok(peak-samples[1].usedSize<60*1024**2,'HUD retained more than 60 MiB after chapter I');
}finally{
  console.log(JSON.stringify({samples,errors},null,2));
  await browser?.close();
  await host.close();
}
