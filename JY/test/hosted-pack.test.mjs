import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { findHostedPack, downloadHostedPack } from '../browser/hosted-pack.mjs';

function pendingFetch(t) {
  let observed;
  t.mock.method(globalThis, 'fetch', (_url, options) => {
    observed=options.signal;
    return new Promise((_,reject)=>{
      if(observed.aborted)reject(observed.reason);
      else observed.addEventListener('abort',()=>reject(observed.reason),{once:true});
    });
  });
  return()=>observed;
}

test('manifest request cancels through a retained controller without AbortSignal.any or timeout',async t=>{
  t.mock.method(AbortSignal,'any',()=>{throw new Error('composite signals unavailable');});
  t.mock.method(AbortSignal,'timeout',()=>{throw new Error('static timeouts unavailable');});
  const parent=new AbortController(),observed=pendingFetch(t),reason=Error('cancelled by test');
  const pending=findHostedPack(parent.signal);
  void pending.catch(()=>{});
  // The promise is active before the caller cancels; exactly one native fetch sees a real signal.
  assert.ok(observed() instanceof AbortSignal);
  parent.abort(reason);
  await assert.rejects(pending,error=>error===reason);
  assert.equal(observed().aborted,true);
  assert.equal(getEventListeners(parent.signal,'abort').length,0);
});

test('successful empty manifest clears its timeout and parent abort subscription',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  let observed;
  const parent=new AbortController();
  t.mock.method(globalThis,'fetch',async(_url,options)=>{
    observed=options.signal;
    return {status:200,ok:true,json:async()=>({version:1,enabled:false})};
  });
  assert.equal(await findHostedPack(parent.signal),undefined);
  assert.equal(getEventListeners(parent.signal,'abort').length,0);
  t.mock.timers.tick(8000);
  parent.abort();
  assert.equal(observed.aborted,false);
});

test('manifest deadline explicitly aborts its own fetch and removes parent subscription',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const parent=new AbortController(),observed=pendingFetch(t);
  const pending=findHostedPack(parent.signal);
  const rejected=assert.rejects(pending,error=>error?.name==='TimeoutError');
  t.mock.timers.tick(8000);
  await rejected;
  assert.equal(observed().aborted,true);
  assert.equal(parent.signal.aborted,false);
  assert.equal(getEventListeners(parent.signal,'abort').length,0);
});

test('already cancelled caller cannot start a new manifest fetch',async t=>{
  const parent=new AbortController(),reason=Error('already cancelled');parent.abort(reason);
  let calls=0;t.mock.method(globalThis,'fetch',()=>{calls++;throw Error('unexpected native fetch');});
  await assert.rejects(findHostedPack(parent.signal),error=>error===reason);
  assert.equal(calls,0);
});


test('archive progress tracks visible percentage and still verifies every byte', async t => {
  const previous = globalThis.fetch;
  t.after(() => { globalThis.fetch = previous; });
  globalThis.fetch = async () => new Response(new ReadableStream({
    start(stream) {
      for (let i=0; i<1000; i++) stream.enqueue(Uint8Array.of(i % 256));
      stream.close();
    }
  }));
  const events=[];
  const options={onProgress: ({done})=>events.push(done)};
  const pack=await downloadHostedPack({bytes:1000}, options);
  assert.equal(pack.size,1000);
  assert.equal(events.length,101);
  assert.equal(events[0],0);
  assert.equal(events.at(-1),1000);
  assert.equal(new Uint8Array(await pack.arrayBuffer())[999],999%256);
  await assert.rejects(downloadHostedPack({bytes:1001},options),/不完整/);
  await assert.rejects(downloadHostedPack({bytes:999},options),/不符/);
});

const archive = { url:new URL('https://egret.com/Demo/JY/data/jy-original.7z'), bytes:37440245 };
const mirror = 'https://cnedwin.github.io/PortedGamesEgret/JY/data/jy-original.7z';
const flush = () => new Promise(resolve => setImmediate(resolve));

function officialSite(t, serve) {
  for (const [key, value] of Object.entries({
    location:new URL('https://egret.com/Demo/JY/?lang=zh'),
    navigator:{connection:{saveData:false}},
  })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {configurable:true,value});
    t.after(() => previous ? Object.defineProperty(globalThis,key,previous) : delete globalThis[key]);
  }
  const calls = [], original = fetch;
  t.mock.method(globalThis,'fetch',async (url, options) => {
    calls.push([String(url), options]);
    return serve(String(url), options, original);
  });
  return calls;
}

test('a healthy official transfer uses a single connection even after the initial window',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  let writer;
  const calls = officialSite(t,()=>new Response(new ReadableStream({start(c){writer=c;}})));
  const pending = downloadHostedPack(archive,{onProgress(){}});
  const chunk = 2 * 1024 * 1024;
  writer.enqueue(new Uint8Array(chunk));
  await flush();
  t.mock.timers.tick(6500);
  await flush();
  writer.enqueue(new Uint8Array(archive.bytes-chunk));
  writer.close();
  assert.equal((await pending).size,archive.bytes);
  t.mock.timers.tick(100000);
  assert.equal(calls.length,1);
});

test('a broken official stream fails over once and native fetch verifies the published archive', async t => {
  const source = new Blob([readFileSync(new URL('../data/jy-original.7z',import.meta.url))]);
  const local = URL.createObjectURL(source);
  t.after(() => URL.revokeObjectURL(local));
  const calls = officialSite(t,(url,options,original) => {
    if (url === archive.url.href) return new Response(new Uint8Array(1024*1024));
    // Use the native Fetch integrity check, without contacting either site.
    return original(local,options);
  });
  const progress = [];
  const result = await downloadHostedPack(archive,{onProgress:({done})=>progress.push(done)});
  assert.equal(result.size,source.size);
  assert.deepEqual(progress,[0,1024*1024,source.size]);
  assert.deepEqual(calls.map(([url])=>url),[archive.url.href,mirror]);
  const [, options] = calls[1];
  assert.match(options.integrity,/^sha256-/);
  assert.equal(options.referrerPolicy,'no-referrer');
  assert.equal(options.credentials,'omit');
  assert.equal(options.redirect,'error');
  assert.equal(options.headers,undefined);
});

test('a slow primary remains active when the backup has a bad digest', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  let writer, rejected = false;
  const calls = officialSite(t,async (url,options,original)=>{
    if (url === archive.url.href) return new Response(new ReadableStream({start(c){writer=c;}}));
    try { return await original('data:application/octet-stream,wrong',options); }
    catch (error) { rejected=true; throw error; }
  });
  const result = downloadHostedPack(archive,{onProgress(){}});
  t.mock.timers.tick(6001);
  await flush();
  assert.equal(rejected,true);
  assert.equal(calls[0][1].signal.aborted,false);
  writer.enqueue(new Uint8Array(archive.bytes));
  writer.close();
  assert.equal((await result).size,archive.bytes);
  assert.equal(calls.length,2);
});

test('user cancellation releases both connections, while a stall has a bounded deadline', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const calls = officialSite(t,(_url,{signal})=>new Promise((_,reject)=>{
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
  }));
  const request = new AbortController();
  const result = downloadHostedPack(archive,{signal:request.signal,onProgress(){}});
  t.mock.timers.tick(6000);
  await flush();
  assert.equal(calls.length,2);
  request.abort();
  await assert.rejects(result,error=>error===request.signal.reason);
  assert.ok(calls.every(([,options])=>options.signal.aborted));
  assert.equal(getEventListeners(request.signal,'abort').length,0);
  const stalled = downloadHostedPack(archive,{onProgress(){}});
  const check = assert.rejects(stalled,error=>error.name==='TimeoutError');
  t.mock.timers.tick(6000);
  await flush();
  t.mock.timers.tick(90001);
  await check;
  assert.equal(calls.length,4);
});

test('Save-Data, custom packs and Pages cannot trigger a cross-site retry',async t=>{
  const calls = officialSite(t,()=>{throw Error('offline');});
  const load = opts=>assert.rejects(downloadHostedPack(opts,{onProgress(){}}),/offline/);
  navigator.connection.saveData=true;
  await load(archive);
  navigator.connection.saveData=false;
  await load({...archive,bytes:archive.bytes-1});
  await load({...archive,url:new URL('?v=other',archive.url)});
  location.href='https://cnedwin.github.io/PortedGamesEgret/JY/';
  await load({...archive,url:new URL(mirror)});
  assert.equal(calls.length,4);
});
