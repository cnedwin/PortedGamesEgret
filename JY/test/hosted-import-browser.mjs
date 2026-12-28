// node test/hosted-import-browser.mjs /local/original.7z /local/game /path/to/evidence
// The caller supplies the authorized local 4in1 archive and matching game
// folder. Never posts their bytes or uses an existing browser profile.
import assert from 'node:assert/strict';
import { resolve, join } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { launch, serve } from '../../tools/lib/browser.mjs';

const [, ,archive,folder,directory] = process.argv;
if (!archive || !folder || !directory) throw Error('Expected a local 4in1 archive, a game folder and an evidence directory.');
const out=resolve(directory);
await mkdir(out,{recursive:true});
const result={ checks:[],errors:[],warnings:[],cleanup:{} };
function check(condition,label,detail) {
  result.checks.push({ok:Boolean(condition),label,detail});
  console.log(condition?'ok':'FAIL',label,detail??'');
  assert(condition,label);
}
let server,browser,context;
try {
  server=await serve();
  browser=await launch();
  result.browser=browser.version();
  context=await browser.newContext();
  const page=await context.newPage();
  page.on('console', message=>{
    if (message.type()==='warning') result.warnings.push(message.text());
    if (message.type()==='error') result.errors.push(message.text());
  });
  page.on('pageerror',error=>result.errors.push(error.message));
  page.on('request',req=>{
    if(req.method()!=='GET' || !req.url().startsWith(server.url)) result.errors.push('Unexpected request '+req.method());
  });
  await page.route(server.url+'fixture',route=>route.fulfill({contentType:'text/html',
    body:'<link rel="icon" href="data:,"><input type="file" id="archive"><input type="file" id="folder" webkitdirectory>'}));
  await page.goto(server.url+'fixture');
  await page.evaluate(async()=>{
    const { importGamePack,openPackStore,prepareHostedStore }=await import('/JY/browser/pack-import.mjs');
    const { createPackData }=await import('/JY/browser/pack-data.mjs');
    const { findHostedPack }=await import('/JY/browser/hosted-pack.mjs');
    const { createStore,set,get }=await import('/JY/third-party/idb-keyval/index.mjs');
    const saves=createStore('kys-egret-port','saves');
    const sentinel='test-sentinel:11';
    await set(sentinel,'isolated-old-record',saves);
    const getSentinel=()=>get(sentinel,saves);
    async function source(kind) {
      const input=document.getElementById(kind);
      const source=kind==='archive'?input.files[0]:Array.from(input.files);
      const pack=await importGamePack(source,{ validate:store=>createPackData(store) });
      const active=await openPackStore();
      if(active.id!==pack.id)throw Error('Import did not activate');
      const data=await createPackData(active);
      return { kind:active.kind,files:active.paths.length,bytes:active.size,identity:data.saveIdentity,
        scenes:data.scenes.length,battles:data.count,untouched:await getSentinel()==='isolated-old-record' };
    }
    globalThis.session={source,openPackStore,prepareHostedStore,findHostedPack,getSentinel};
  });
  await page.setInputFiles('#archive',resolve(archive));
  const zip=await page.evaluate(()=>session.source('archive'));
  check(zip.kind==='7z' && zip.untouched && zip.scenes===84 && zip.battles===140,'legacy archive imports intact',zip);
  await page.setInputFiles('#folder',resolve(folder));
  const extracted=await page.evaluate(()=>session.source('folder'));
  check(extracted.kind==='folder' && extracted.untouched && extracted.identity===zip.identity &&
    extracted.files===zip.files && extracted.bytes===zip.bytes,'legacy folder imports intact',extracted);

  const evidence=await page.evaluate(async()=>{
    const { openPackStore,prepareHostedStore,findHostedPack,getSentinel }=session;
    const options={onProgress(){}};
    const original=await openPackStore();
    const hosted=await findHostedPack();
    const put=IDBObjectStore.prototype.put;
    let failure;
    try {
      IDBObjectStore.prototype.put=function(...args){
        if(this.name==='files')throw new DOMException('Injected quota failure','QuotaExceededError');
        return put.apply(this,args);
      };
      await prepareHostedStore(hosted,options);
    } catch(error) {failure=error.name;}
    finally { IDBObjectStore.prototype.put=put; }
    const unchanged=(await openPackStore()).id===original.id;
    const active=await prepareHostedStore(hosted,options);
    const db=await new Promise((resolve,reject)=>{
      const req=indexedDB.open('ported-games-egret:jy:original-packs');
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
    });
    async function damage(name,key,fn) {
      const tx=db.transaction(name,'readwrite'),store=tx.objectStore(name),request=store.get(key);
      request.onsuccess=()=>{
        const row=request.result;
        fn(row);
        if(name==='metadata')store.put(row,key);else store.put(row);
      };
      return new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);});
    }
    try {
      await damage('files',[active.id,'core'],row=>{new Uint8Array(row.bytes)[0]^=1;});
      const reopened=await openPackStore();
      await reopened.warm('core');
      const {sha256}=await import('/JY/browser/group-store.mjs');
      const repaired=await sha256(await reopened.read('save/0.zip'))===active.saveIdentity;
      await damage('metadata','active',row=>{row.generation='previous-version';});
      const stale=await openPackStore();
      return { failure, unchanged, repaired, staleRejected:!stale, identity:active.saveIdentity,
        untouched:await getSentinel()==='isolated-old-record' };
    } finally { db.close(); }
  });
  check(evidence.failure==='QuotaExceededError' && evidence.unchanged,'quota failure preserves the prior active import',evidence);
  check(evidence.repaired && evidence.staleRejected,'damaged core is fetched anew and an obsolete generation is declined');
  check(evidence.identity===zip.identity && evidence.untouched,'same hosted identity, independent user saves');
  check(!result.errors.length,'no unexpected browser errors',result.errors);
} catch(error) {
  result.failure=error.stack;
  throw error;
} finally {
  await context?.close();
  result.cleanup.contextClosed=!browser?.contexts().length;
  await browser?.close();
  result.cleanup.browserDisconnected=!browser?.isConnected();
  await server?.close();
  result.cleanup.serverClosed=true;
  await writeFile(join(out,'receipt.json'),JSON.stringify(result,null,2)+'\n');
}
