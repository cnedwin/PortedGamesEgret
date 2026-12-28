// node test/hosted-offline-browser.mjs /path/to/evidence [packed-pages-root]
// Each run uses a new Playwright context, loopback origin and throwaway DB.
// A frozen slot writer creates the old-format fixture. The game still reads
// the slot and the scene through its ordinary startup and service worker.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer, request } from 'node:http';
import { join, resolve } from 'node:path';
import { launch, serve } from '../../tools/lib/browser.mjs';
import { groupFile } from '../browser/group-store.mjs';

const revision = '824fa1c8a1944153644c6c0b9b93bdcccb80211f';
const oldWriter = execFileSync('git', ['show',revision+':JY/web/save-slot.mjs'], { cwd:new URL('../',import.meta.url), encoding:'utf8' });
const index = JSON.parse(await readFile(new URL('../data/full-game.json', import.meta.url)));
const files = new Map(Object.entries(index.groups).map(([name, group]) => [groupFile(name, group), name]));
const out = resolve(process.argv[2] || 'test/baseline/diff/offline');
await mkdir(out, { recursive:true });
const result = { revision, identity:index.saveIdentity, checks:[], groups:[], errors:[], warnings:[], cleanup:{} };
const check = (condition, label, evidence) => {
  result.checks.push({ label, ok:Boolean(condition), evidence });
  console.log(condition?'ok':'FAIL',label,evidence??'');
  assert(condition,label);
};
let server, proxy, browser, context, page, offline = false;
async function newPage() {
  if (context) await context.close();
  context = await browser.newContext({ viewport:{width:960,height:600}, reducedMotion:'reduce', serviceWorkers:'allow' });
  page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror', error => result.errors.push(error.message));
  page.on('console', message => {
    if (message.type()==='warning' && !/GPU stall/.test(message.text())) result.warnings.push(message.text());
    if (message.type()==='error' && !message.location().url?.includes('favicon.ico')) result.errors.push(message.text()+' '+message.location().url);
  });
}
async function scene(id) {
  await page.waitForFunction(() => ['failed','ready'].includes(document.querySelector('#game')?.dataset.phase),null,{timeout:90000});
  const view = await page.evaluate(() => {
    const d = document.querySelector('#game').dataset;
    return { scene:d.scene, phase:d.phase, opening:d.opening, home:d.homeView, inn:d.innView, revision:d.saveRevision };
  });
  check(view.phase==='ready' && view.scene===String(id) && (id===70?view.home:view.inn)==='3d', '3D scene '+id+' is interactive',view);
}
async function tap(name) {
  const at = await page.waitForFunction(label => {
    const qa=globalThis.__jyNativeQa;
    if (!qa?.semantics || !qa.game?.canvas) return;
    qa.semantics.publish();
    const button=qa.semantics.snapshot.nodes.find(node=>node.name===label && node.role==='button' && node.bounds && !node.inert && !node.hidden && !node.disabled);
    if (!button) return;
    const rect=qa.game.canvas.getBoundingClientRect(),frame=qa.game.browser.frame,b=button.bounds;
    const x=rect.x+(b.x+b.width/2)*rect.width/frame.width, y=rect.y+(b.y+b.height/2)*rect.height/frame.height;
    if (document.elementFromPoint(x,y)===qa.game.canvas) return [x,y];
  },name);
  const [x,y] = await at.jsonValue();
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  console.log('tap',name,x,y);
  await page.mouse.click(x,y,{delay:75});
}
async function offlineReload(base) {
  offline = true;
  await context.setOffline(true);
  try {
    await page.goto(base+'?lang=en&play=1&qa=1',{waitUntil:'domcontentloaded'});
    await page.waitForURL(url=>url.pathname.endsWith('/play/'));
  } catch(error) {
    console.error('Offline navigation failed',error);
    throw error;
  }
}
try {
  server = await serve(process.argv[3] ? { root:resolve(process.argv[3]) } : {});
  proxy = createServer((req,res) => {
    if (offline) { res.destroy(); return; }
    const url = new URL(req.url,server.url);
    if (url.origin!==new URL(server.url).origin) return res.writeHead(400).end();
    if (url.pathname==='/fixture') return res.writeHead(200,{'Content-Type':'text/html'}).end('<link rel="icon" href="data:,">');
    if (url.pathname==='/old-slot.mjs') return res.writeHead(200,{'Content-Type':'text/javascript'}).end(
      oldWriter.replace("'./idb-keyval.mjs'","'/JY/third-party/idb-keyval/index.mjs'"));
    if (url.pathname.startsWith('/JY/data/groups/')) {
      const name=files.get(url.pathname.split('/').pop());
      if(result.groups.length<20) console.log('request',name);
      result.groups.push(name);
    }
    if (/\.7z$|^\/(?:api|art|audio)\//.test(url.pathname)) {
      result.errors.push('Unexpected public request '+url.pathname);
      return res.writeHead(410).end();
    }
    const upstream=request(url,{method:req.method,headers:req.headers},response=>{
      res.writeHead(response.statusCode,response.headers);
      response.pipe(res);
    });
    upstream.on('error',()=>res.destroy());
    res.on('close',()=>upstream.destroy());
    req.pipe(upstream);
  });
  await new Promise(resolve=>proxy.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+proxy.address().port, base=origin+'/JY/';
  browser=await launch();
  result.browser=browser.version();
  result.host=process.platform+' '+process.arch+' Chromium SwiftShader';
  await newPage();
  await page.goto(base+'?qa=1&lang=en&create=1',{waitUntil:'domcontentloaded'});
  await page.waitForURL(url=>url.pathname.endsWith('/play/'));
  await page.waitForFunction(()=>document.querySelector('#title-screen')?.classList.contains('preparing')===false);
  await tap('Set out');
  await page.waitForFunction(()=>document.querySelector('#game')?.dataset.phase!=='title',null,{timeout:5000});
  await scene(70);
  await page.waitForFunction(()=>document.querySelector('#game')?.dataset.opening==='talk');
  await page.screenshot({ path:join(out,'first-dialogue.png') });
  const first = await page.evaluate(()=>document.querySelector('#game').dataset.talkPage);
  await tap('Continue');
  await page.waitForFunction(before=>{
    const d=document.querySelector('#game')?.dataset;
    return d?.talkPage!==before || d?.opening!=='talk';
  },first);
  const startGroups=result.groups.slice();
  const total = startGroups.reduce((sum,name)=>sum+index.groups[name].bytes,0);
  check(startGroups.includes('study') && startGroups.includes('core') && total<650000,
    'real opening advances without the full archive or deferred battle assets',{startGroups,total});
  await page.screenshot({ path:join(out,'after-continue.png') });
  await offlineReload(base);
  await scene(70);
  check(await page.evaluate(()=>Number(document.querySelector('#game').dataset.saveRevision)>=1),
    'a cold-start character can resume from its automatic slot with the server disconnected');
  await page.screenshot({ path:join(out,'offline-study.png') });
  await context.setOffline(false);
  offline=false;

  // Independent origin storage for the frozen legacy fixture. The first scene
  // requested should be the saved inn, without fetching the study-only tiles.
  await newPage();
  await page.goto(origin+'/fixture');
  await page.evaluate(async identity=>{
    const {createSaveSlot}=await import('/old-slot.mjs');
    const save={location:{id:61,x:23,y:49,facing:2},mainX:357,mainY:235,inventory:[[174,20]],party:[0],
      roleState:[],scenePatches:[],openingDone:true,openingEvents:[]};
    for(let n=1;n<=11;n++)await createSaveSlot(identity,n).write(save);
  },index.saveIdentity);
  const offset=result.groups.length;
  await page.goto(base+'?qa=1&lang=en&play=1',{waitUntil:'domcontentloaded'});
  await page.waitForURL(url=>url.pathname.endsWith('/play/'));
  await scene(61);
  const inn=result.groups.slice(offset);
  check(inn.includes('inns') && !inn.includes('study'), 'legacy automatic slot loads the inn directly',inn);
  await page.screenshot({ path:join(out,'legacy-inn.png') });
  const slots = await page.evaluate(async identity=>{
    const {createSaveSlot}=await import('./save-slot.mjs');
    const {saveIdentity}=await (await fetch('/api/start')).json();
    const all=await Promise.all(Array.from({length:11},(_,i)=>createSaveSlot(identity,i+1).read()));
    return { saveIdentity, readable:all.filter((value,i)=>value?.format===1 && value.slot===i+1 && value.location.id===61 && value.revision===1).length };
  },index.saveIdentity);
  check(slots.readable===11 && slots.saveIdentity===index.saveIdentity, 'all ten legacy manual slots and the automatic slot retain their identity and revision',slots);

  const other=await context.newPage();
  await other.goto(origin+'/fixture');
  await other.evaluate(async identity=>{
    const {createSaveSlot}=await import('/old-slot.mjs');
    globalThis.stale=createSaveSlot(identity,10);
    globalThis.old=await stale.read();
  },index.saveIdentity);
  await page.evaluate(async identity=>{
    const {createSaveSlot}=await import('./save-slot.mjs');
    const slot=createSaveSlot(identity,10);
    await slot.write(await slot.read());
  },index.saveIdentity);
  check(await other.evaluate(async()=>{
    try { await stale.write(old); return false; }
    catch(error){return /另一個頁面/.test(error.message) && (await stale.read()).revision===2}
  }), 'a stale legacy tab cannot overwrite a newer slot');
  await other.close();

  const native=await page.evaluate(async identity=>{
    const {createSaveSlot}=await import('./save-slot.mjs');
    const record=await createSaveSlot(identity).read();
    const archive=await fetch('/api/native-save/export',{method:'POST',body:JSON.stringify(record)});
    if(!archive.ok)throw Error(await archive.text());
    const body=await archive.arrayBuffer();
    const back=await fetch('/api/native-save/import',{method:'POST',body});
    if(!back.ok)throw Error(await back.text());
    const restored=await back.json();
    return { bytes:body.byteLength, scene:restored.location.id, money:new Map(restored.inventory).get(174) };
  },index.saveIdentity);
  check(native.scene===61 && native.money===20, 'native save export/import preserves inn and inventory',native);
  await page.goto(base+'?qa=1&lang=en&offline=1&play=1',{waitUntil:'domcontentloaded'});
  await page.waitForURL(url=>url.pathname.endsWith('/play/'),{timeout:120000});
  await scene(61);
  check(new Set(result.groups.slice(offset)).size===files.size,'explicit offline preparation obtains all validated groups',files.size);
  await offlineReload(base);
  await scene(61);
  const endpoints=await page.evaluate(async()=>{
    const urls=['/api/event/476','/api/battle/48','/api/world','/api/art/mmap','/art/smap/2501.png','/audio/wave/24.wav'];
    const results={};
    for (const url of urls) {
      const response=await fetch(url);
      results[url]=[response.status,(await response.arrayBuffer()).byteLength];
    }
    return results;
  });
  check(Object.values(endpoints).every(([status,bytes])=>status===200&&bytes>0),'previously unvisited content is available offline',endpoints);
  await page.screenshot({ path:join(out,'offline-inn.png') });
  check(result.errors.length===0,'no unexpected browser or public data requests',result.errors);
} catch(error) {
  result.failure=error.stack;
  await page?.screenshot({path:join(out,'failure.png'),timeout:5000}).catch(()=>{});
  throw error;
} finally {
  await context?.close();
  result.cleanup.contextClosed=!browser?.contexts().length;
  await browser?.close();
  result.cleanup.browserDisconnected=!browser?.isConnected();
  if(proxy){proxy.closeAllConnections();await new Promise(resolve=>proxy.close(resolve));}
  await server?.close();
  result.cleanup.serversClosed=!proxy?.listening;
  await writeFile(join(out,'receipt.json'),JSON.stringify(result,null,2)+'\n');
}
