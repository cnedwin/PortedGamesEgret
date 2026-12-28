// Exercise both the Pages GLB transport and the full opt-in offline client.
// Raw GLB requests are refused. First visits to Heluo and the cast are made
// only after the HTTP server and the browser network have been disconnected.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer, request } from 'node:http';
import { join, resolve } from 'node:path';
import { launch, serve } from '../../tools/lib/browser.mjs';
import { adaptWorker, packAsset } from '../../tools/pages-assets.mjs';

const out=resolve(process.argv[2] || 'test/baseline/diff/client');
await mkdir(out,{recursive:true});
const root=new URL('../',import.meta.url);
const files=JSON.parse(await readFile(new URL('data/offline-client.json',root)));
const result={planned:files.length,packed:[],errors:[],warnings:[],cleanup:{}};
let server,proxy,browser,context,page,offline=false;
try {
  const packs=new Map(),table={};
  for (const [path] of files) if (/\.(?:glb|bin)$/.test(path)) {
    const {entry,packed}=packAsset(await readFile(new URL(path,root)));
    table[path.slice(4)]=entry;
    packs.set('/JY/'+path+'.pack',packed);
  }
  const worker=adaptWorker(await readFile(new URL('browser-sw.mjs',root),'utf8'),table);
  server=await serve();
  proxy=createServer((req,res)=>{
    if(offline){ res.destroy();return; }
    const url=new URL(req.url,server.url);
    if(url.origin!==new URL(server.url).origin)return res.writeHead(400).end();
    if(url.pathname==='/JY/browser-sw.mjs')return res.writeHead(200,{'Content-Type':'text/javascript'}).end(worker);
    if(packs.has(url.pathname)) {
      result.packed.push(url.pathname);
      return res.writeHead(200,{'Content-Type':'application/octet-stream'}).end(packs.get(url.pathname));
    }
    if(url.pathname.endsWith('.glb') || url.pathname.endsWith('.7z')) {
      result.errors.push('Unexpected raw asset '+url.pathname);
      return res.writeHead(404).end();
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
  const base='http://127.0.0.1:'+proxy.address().port+'/JY/';
  browser=await launch();
  result.browser=browser.version();
  context=await browser.newContext({viewport:{width:840,height:540},reducedMotion:'reduce'});
  page=await context.newPage();
  page.on('pageerror',error=>result.errors.push(error.message));
  page.on('console',message=>{
    if(message.type()==='warning' && !/GPU stall/.test(message.text()))result.warnings.push(message.text());
    if(message.type()==='error' && !message.location().url?.includes('favicon.ico'))result.errors.push(message.text()+' '+message.location().url);
  });
  await page.goto(base+'?offline=1&qa=1&lang=en',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>location.pathname.endsWith('/play/') ||
    globalThis.__jyNativeQa?.preparation?.()?.phase==='error',null,{timeout:160000});
  if(!page.url().includes('/play/'))throw Error(await page.evaluate(()=>globalThis.__jyNativeQa.preparation().error));
  result.cached=await page.evaluate(async paths=>{
    const names=await caches.keys();
    const cache=await caches.open(names.find(name=>name.startsWith('jy-client:760:')));
    const keys=await cache.keys();
    const allowed = new Set(paths.map(path=>new URL('/JY/'+path,location.origin).href));
    return {count:keys.length,unexpected:keys.filter(key=>!allowed.has(key.url)).map(key=>key.url)};
  },files.map(([path])=>path));
  console.log(result.cached,'packed',result.packed);
  assert.equal(result.cached.count,files.length);
  assert.deepEqual(result.cached.unexpected,[]);
  assert.equal(new Set(result.packed).size,packs.size);
  await page.waitForFunction(()=>globalThis.__jyNativeQa?.front?.stack?.snapshot()?.active==='front-title');
  offline=true;
  await context.setOffline(true);
  await page.goto(base+'?qa=1&preview=heluo&lang=en',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>['ready','failed'].includes(document.querySelector('#game')?.dataset.phase),null,{timeout:90000});
  result.heluo=await page.evaluate(()=>{
    const {scene,phase,heluoView}=document.querySelector('#game').dataset;
    return {scene,phase,heluoView};
  });
  assert.deepEqual(result.heluo,{scene:'1',phase:'ready',heluoView:'3d'});
  await page.screenshot({path:join(out,'offline-heluo.png')});
  result.native=await page.evaluate(async()=>{
    const data=await (await fetch('/api/start')).json();
    const response=await fetch('/api/native-save/export',{method:'POST',body:JSON.stringify({
      location:{id:1,x:23,y:53,facing:0},mainX:data.base.mainX,mainY:data.base.mainY,openingEvents:[],
      inventory:[],party:[0],scenePatches:[],roleState:[],openingDone:true
    })});
    if(!response.ok)throw Error(await response.text());
    return (await response.arrayBuffer()).byteLength;
  });
  assert(result.native>0);
  await page.goto(base+'cast.html?lang=en',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#actor')?.options?.length>0 && document.querySelector('#clip')?.options?.length>0,null,{timeout:30000});
  result.gallery=await page.evaluate(()=>({actors:document.querySelector('#actor').options.length,clips:document.querySelector('#clip').options.length}));
  await page.screenshot({path:join(out,'offline-cast.png')});
  assert.deepEqual(result.errors,[]);
  console.log('offline',result.heluo,result.gallery,'native bytes',result.native);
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
