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
const source = readFileSync(new URL('../data/jy-original.7z', import.meta.url));
const flush = () => new Promise(resolve => setImmediate(resolve));

function officialSite(t, serve) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'location');
  Object.defineProperty(globalThis, 'location', { configurable: true, value: new URL('https://egret.com/Demo/JY/?lang=zh') });
  t.after(() => previous ? Object.defineProperty(globalThis, 'location', previous) : delete globalThis.location);
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push([String(url), options]);
    return serve(options, calls.length);
  });
  return calls;
}

function suffix(offset, data = source.subarray(offset)) {
  return new Response(data, {
    status: 206,
    headers: { 'Content-Range': 'bytes ' + offset + '-' + (archive.bytes - 1) + '/' + archive.bytes },
  });
}

function checkOfficial(calls, ranges) {
  assert.deepEqual(calls.map(([, options]) => options.headers?.Range), ranges);
  for (const [url, options] of calls) {
    assert.equal(url, archive.url.href);
    assert.equal(options.mode, 'same-origin');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.redirect, 'error');
    assert.equal(options.cache, 'no-store');
  }
}

test('the official site rejects foreign or out-of-game manifest targets and follows no redirects', async t => {
  let target;
  const calls = officialSite(t, () => Response.json({ version:1, bytes:archive.bytes, archive:target }));
  for (target of ['https://other.example/data/file.7z', 'https://egret.com/Demo/other/file.7z',
    'https://egret.com/Demo/JY/data/../other.7z', 'https://egret.com/Demo/JY/data/jy-original.7z?u=1']) {
    await assert.rejects(findHostedPack(), /配置/);
  }
  target = archive.url.href;
  assert.equal((await findHostedPack()).url.href, target);
  assert.equal(calls.length, 5);
  assert.ok(calls.every(([, options]) => options.redirect === 'error' && options.credentials === 'omit'));
});

test('a slow official stream stays on one connection and validates the complete published pack', async t => {
  t.mock.timers.enable({ apis:['setTimeout'] });
  let writer;
  const calls = officialSite(t, () => new Response(new ReadableStream({start(c){writer=c;}})));
  const request = new AbortController();
  const pending = downloadHostedPack(archive, {signal:request.signal, onProgress(){}});
  writer.enqueue(source.subarray(0, 50000));
  await flush();
  t.mock.timers.tick(10000);
  writer.enqueue(source.subarray(50000, 100000));
  await flush();
  t.mock.timers.tick(10000);
  writer.enqueue(source.subarray(100000));
  writer.close();
  assert.equal((await pending).size, archive.bytes);
  t.mock.timers.tick(100000);
  checkOfficial(calls, [undefined]);
  assert.equal(getEventListeners(request.signal, 'abort').length, 0);
});

test('an interrupted transfer resumes from the last good byte, including a second partial response', async t => {
  const pos = 1024 * 1024;
  const calls = officialSite(t, (_, attempt) => {
    if (attempt === 1) return new Response(source.subarray(0, pos));
    if (attempt === 2) return suffix(pos, source.subarray(pos, pos * 2));
    return suffix(pos * 2);
  });
  const progress = [];
  const result = await downloadHostedPack(archive, {onProgress:({done}) => progress.push(done)});
  assert.equal(result.size, source.length);
  assert.deepEqual(Buffer.from(await result.arrayBuffer()), source);
  assert.deepEqual(progress, [0, pos, 2 * pos, archive.bytes]);
  checkOfficial(calls, [undefined, 'bytes=' + pos + '-', 'bytes=' + pos * 2 + '-']);
});

test('a same-origin 200 after a network interruption starts over without regressing progress', async t => {
  let writer;
  const calls = officialSite(t, (_, attempt) => new Response(new ReadableStream({
    start(c) {
      if (attempt === 1) { writer = c; c.enqueue(source.subarray(0,2000000)); }
      else { c.enqueue(source.subarray(0,1000000)); c.enqueue(source.subarray(1000000)); c.close(); }
    }
  })));
  const progress = [];
  const pending = downloadHostedPack(archive, {onProgress:({done})=>progress.push(done)});
  await flush();
  writer.error(new TypeError('transfer dropped'));
  assert.equal((await pending).size, archive.bytes);
  assert.deepEqual(progress, [0,2000000,archive.bytes]);
  checkOfficial(calls, [undefined, 'bytes=2000000-']);
});

test('a stalled reader is cancelled before the same-origin range retry', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  let cancelled = false;
  const calls = officialSite(t, (_, attempt) => attempt === 1 ?
    new Response(new ReadableStream({
      start(c){ c.enqueue(source.subarray(0,12345)); },
      cancel(){cancelled = true;}
    })) : suffix(12345));
  const pending = downloadHostedPack(archive,{onProgress(){}});
  await flush();
  t.mock.timers.tick(15001);
  assert.equal((await pending).size, archive.bytes);
  assert.equal(cancelled,true);
  checkOfficial(calls, [undefined, 'bytes=12345-']);
});

test('a shifted range is rejected before appending bytes', async t => {
  const calls = officialSite(t, (_, n) => n===1 ? new Response(source.subarray(0, 1024)) : suffix(1023, Uint8Array.of(0)));
  await assert.rejects(downloadHostedPack(archive,{onProgress(){}}), /续传/);
  checkOfficial(calls, [undefined, 'bytes=1024-']);
});

test('mixed same-length data fails the pinned hash before 100 percent or import', async t => {
  const part = source.subarray(0, archive.bytes - 1);
  const calls = officialSite(t, (_, n) => n===1 ? new Response(part) : suffix(part.length, Uint8Array.of(source.at(-1)^1)));
  const progress = [];
  await assert.rejects(downloadHostedPack(archive,{onProgress:({done}) => progress.push(done)}), /校验失败/);
  assert.deepEqual(progress,[0,part.length]);
  checkOfficial(calls, [undefined, 'bytes=' + part.length + '-']);
});

test('cancelling a range read preserves the caller reason and does not start another attempt', async t => {
  let cancelled = false;
  const calls = officialSite(t, (_, n) => n===1 ? new Response(source.subarray(0, 1024)) :
    new Response(new ReadableStream({cancel(){cancelled=true;}}), suffix(1024, Uint8Array.of(1))));
  const request = new AbortController();
  const pending = downloadHostedPack(archive,{signal:request.signal,onProgress(){}});
  await flush();
  request.abort(Error('cancel transfer'));
  await assert.rejects(pending,error=>error===request.signal.reason);
  assert.equal(cancelled,true);
  assert.equal(getEventListeners(request.signal,'abort').length,0);
  checkOfficial(calls, [undefined, 'bytes=1024-']);
});

test('connection stalls have bounded deadlines and release parent subscriptions', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const calls = officialSite(t, ({signal}) => new Promise((_,reject) => {
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
  }));
  const request = new AbortController();
  const pending = downloadHostedPack(archive,{signal:request.signal,onProgress(){}});
  const check = assert.rejects(pending,error=>error.name==='TimeoutError');
  for(let attempt=0;attempt<3;attempt++){t.mock.timers.tick(15001);await flush();}
  await check;
  assert.equal(getEventListeners(request.signal,'abort').length,0);
  checkOfficial(calls, [undefined, undefined, undefined]);
});

test('the official manifest cannot redirect downloads, while other hosts retain their normal route', async t => {
  const calls = officialSite(t, () => {throw Error('offline');});
  const pages = new URL('https://cnedwin.github.io/PortedGamesEgret/JY/data/jy-original.7z');
  for (const input of [{...archive,url:pages},{...archive,bytes:archive.bytes-1},{...archive,url:new URL('?other',archive.url)}]) {
    await assert.rejects(downloadHostedPack(input,{onProgress(){}}),/配置/);
  }
  assert.equal(calls.length,0);
  location.href='https://cnedwin.github.io/PortedGamesEgret/JY/';
  await assert.rejects(downloadHostedPack({...archive,url:pages},{onProgress(){}}),/offline/);
  assert.equal(calls.length,1);
  assert.equal(calls[0][0],pages.href);
});
