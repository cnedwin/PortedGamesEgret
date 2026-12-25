// OUT=/tmp/tea-test node test/asset-network.mjs
// Production bundle + actual public Pages transport, without a deployment.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { chromium } from 'playwright';
import { adaptPage, packAsset } from '../../tools/pages-assets.mjs';
import { identifyGpu, serve } from '../../tools/lib/browser.mjs';
import { tapControl, holdThrottle } from './play.mjs';

const out = process.env.OUT || await mkdtemp(join(tmpdir(),'tea-network-'));
await mkdir(out, {recursive:true});
const read = name => readFile(new URL('../'+name,import.meta.url));
const manifest = JSON.parse(await read('bundle/manifest.json'));
const files = {}, bodies = new Map();
for (const dir of ['models','terrain']) {
  for (const name of Object.keys(manifest[dir])) {
    const path = 'assets/'+dir+'/'+name, bytes = await read(path);
    if (name.endsWith('.webp')) bodies.set(path,bytes);
    else {
      const {packed,entry} = packAsset(bytes);
      files[path] = entry;
      bodies.set(path+'.pack',packed);
    }
  }
}
const html = adaptPage(String(await read('index.html')),'index.html',files,false,'TeaHorseRoad');
const server = await serve(), base = server.url+'TeaHorseRoad/';
const report = {entry:manifest.entry, tests:[]};
let browser;
async function check(mode) {
  const page = await browser.newPage({viewport:{width:932,height:430},hasTouch:true,locale:'zh-CN'});
  const test = {mode, requests:{}, warnings:[], errors:[]};
  report.tests.push(test);
  const slow = mode==='slow', missing = mode==='missing';
  const failures = new Set(['assets/models/creek-station-hall.glb.pack','assets/terrain/lush.webp','assets/terrain/relief.bin.pack']);
  try {
    page.on('pageerror', e=>test.errors.push(String(e)));
    page.on('console', msg=>{if(msg.type()==='warning'&&/unavailable|unexpected|failed/i.test(msg.text()))test.warnings.push(msg.text());});
    await page.route(base,route=>route.fulfill({contentType:'text/html',body:html}));
    await page.route(base+'assets/**',async route=>{
      const key = route.request().url().slice(base.length).split('?')[0];
      if (!bodies.has(key)) return route.continue();
      const attempt = test.requests[key]=(test.requests[key]??0)+1;
      if (missing && key.endsWith('.glb.pack')) return route.fulfill({status:404});
      if (slow && attempt===1) {
        await wait(5500); // Beyond all three old deadlines, including vegetation.
        if (failures.has(key)) return key.endsWith('.webp') ? route.fulfill({status:503}) : route.abort('connectionreset');
      }
      await route.fulfill({body:bodies.get(key),contentType:key.endsWith('.webp')?'image/webp':'application/octet-stream'});
    });
    const started=Date.now();
    await page.goto(base,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.egretGame?.ready || !document.querySelector('#road-recovery').hidden,null,{timeout:65000});
    test.ms=Date.now()-started;
    test.recovery=await page.locator('#road-recovery').isVisible();
    await page.screenshot({path:join(out,mode+'.png')});
    assert.equal(test.recovery,missing);
    for(const key of bodies.keys())assert.equal(test.requests[key],slow&&failures.has(key)?2:1,key);
    if(missing)await page.locator('#road-offline').click();
    await page.waitForFunction(()=>window.egretGame?.ready && window.teaHorseRoad?.state==='title');
    test.title=true;
    if(!missing)assert.deepEqual(test.warnings,[]);
    if(slow){
      const player={page,read:(fn,arg)=>page.evaluate(fn,arg)};
      await tapControl(player,'出发 新的旅程');
      await page.waitForFunction(()=>['opening','drive'].includes(window.teaHorseRoad.state));
      if(await player.read(()=>window.teaHorseRoad.state==='opening'))await tapControl(player,'跳过开场');
      await page.waitForFunction(()=>window.teaHorseRoad.state==='drive'&&
        window.teaHorseRoad.ui.semantics.snapshot.nodes.some(n=>n.id==='hud-throttle'&&!n.disabled&&!n.inert&&!n.hidden));
      test.drive=await holdThrottle(player);
      await page.screenshot({path:join(out,'drive.png')});
    }
    assert.deepEqual(test.errors,[]);
  } finally {
    await page.context().close();
    test.closed=page.isClosed();
    console.log(mode,test.ms,test.recovery,test.title,test.drive);
  }
}
try {
  browser=await chromium.launch(process.platform==='darwin'
    ? {channel:'msedge',args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']}
    : {args:['--enable-unsafe-swiftshader']});
  report.browser=browser.version();
  report.gpu=await identifyGpu(browser);
  for (const mode of ['slow','fast','missing']) await check(mode);
} finally {
  try { await browser?.close();report.browserClosed=!browser?.isConnected(); }
  finally {
    await server.close();report.serverClosed=true;
    await writeFile(join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
  }
}
