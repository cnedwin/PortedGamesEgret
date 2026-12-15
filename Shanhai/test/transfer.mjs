// EDGE=1 QA_DIR=/tmp/loading node test/transfer.mjs [standalone.html]
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {serve,launch} from '../../tools/lib/browser.mjs';

const out=process.env.QA_DIR||'test/result',host=await serve();
const runs=[],errors=[];
let browser;
try{
  await mkdir(out,{recursive:true});
  browser=process.env.EDGE?await chromium.launch({channel:'msedge',args:['--use-angle=metal']}):await launch();
  const editions=['web','fallback'];
  if(process.argv[2])editions.push('offline');
  for(const edition of editions){
    const offline=edition==='offline';
    const page=await browser.newPage({viewport:{width:932,height:390},hasTouch:true,offline});
    try{
      const row={edition,requests:[],aborts:[]};
      runs.push(row);
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{
        if(r.url().startsWith('http'))row.requests.push(new URL(r.url()).pathname);
      });
      page.on('requestfailed',r=>row.aborts.push(new URL(r.url()).pathname));
      const cdp=await page.context().newCDPSession(page);
      if(!offline){
        await cdp.send('Network.enable');
        await cdp.send('Network.emulateNetworkConditions',{
          offline:false,latency:40,downloadThroughput:1250000,uploadThroughput:625000
        });
        if(edition==='fallback')await page.route(/\/bundle\/chapter\.gz(?:\?.*)?$/,r=>r.fulfill({body:'invalid'}));
      }else{
        // Exercise the legacy decoder for Safari versions without fromBase64.
        await page.addInitScript(()=>Object.defineProperty(Uint8Array,'fromBase64',{value:undefined}));
      }
      const url=offline?pathToFileURL(process.argv[2]).href:host.url+'Shanhai/';
      await page.goto(url+'?verify=1&lang='+(edition==='fallback'?'en':'zh'),{waitUntil:'commit'});
      const wait=f=>page.waitForFunction(f,null,{timeout:15000});
      if(!offline){
        await wait(()=>/(?:\d+%|\d+\.\d MiB)/.test(document.querySelector('#progress')?.textContent));
        await page.waitForTimeout(500);
        row.label=await page.locator('#progress').textContent();
        await page.screenshot({path:join(out,edition+'.png')});
      }
      await wait(()=>window.liubo?.read().ready);
      assert.equal(await page.evaluate(()=>document.getElementById('boot').hidden),true);
      assert.equal(row.requests.filter(u=>u.endsWith('wuzu.glb')).length,offline?0:1);
      assert.ok(!row.aborts.some(u=>u.endsWith('/wuzu.glb')),'the initial hero transfer must finish cleanly');
      assert.equal(row.requests.some(u=>u.endsWith('chapter.mjs')),edition==='fallback');
      assert.ok(!row.requests.some(u=>u.toLowerCase().includes('webgpu')));
      await page.keyboard.press('o');
      await wait(()=>liubo.read().buttons.origin1);
      const tap=async key=>{
        const b=await page.evaluate(k=>liubo.read().buttons[k],key);
        await page.touchscreen.tap(b.x*932,b.y*390);
      };
      await tap('origin1');
      if(!offline)await wait(()=>liubo.read().originLoading);
      await tap('origin2');
      await wait(()=>liubo.read().originPreview===2&&!liubo.read().originLoading);
      const state=await page.evaluate(()=>liubo.read());
      assert.equal(state.originError,false);
      assert.ok(state.buttons.selectOrigin2);
      if(offline)assert.deepEqual(row.requests,[]);
      else assert.ok(row.aborts.some(u=>u.endsWith('/youxia.glb')));
      console.log(edition,row.label??'embedded',row.aborts);
    }finally{await page.close()}
  }
  assert.deepEqual(errors,[]);
}finally{
  await browser?.close();await host.close();
  await writeFile(join(out,'transfer.json'),JSON.stringify({runs,errors},null,2));
}
