import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { findHostedPack, downloadGroup } from '../browser/hosted-pack.mjs';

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
    return Response.json({version:2,enabled:false});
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


const manifest = readFileSync(new URL('../data/full-game.json', import.meta.url));
const name = 'world-art';
const group = { name, ...JSON.parse(manifest).groups[name] };
const url = new URL('../data/groups/' + name + '-' + group.hash.slice(0,16) + '.jyg', import.meta.url);
const source = readFileSync(url);
const flush = () => new Promise(resolve => setImmediate(resolve));

function officialSite(t, serve) {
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
    headers: { 'Content-Range': 'bytes ' + offset + '-' + (group.bytes - 1) + '/' + group.bytes },
  });
}

function checkOfficial(calls, ranges) {
  assert.deepEqual(calls.map(([, options]) => options.headers?.Range), ranges);
  for (const [requested, options] of calls) {
    assert.equal(requested, url.href);
    assert.equal(options.mode, 'same-origin');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.redirect, 'error');
    assert.equal(options.cache, 'no-store');
  }
}

test('all hosts require the exact pinned index and never follow manifest redirects', async t => {
  let response;
  const calls = officialSite(t, () => response);
  for (const archive of ['https://other.example/data/file.7z', '/Demo/other/file.7z']) {
    response = Response.json({version:1, bytes:group.bytes, archive});
    await assert.rejects(findHostedPack(), /索引/);
  }
  response = Response.json({...JSON.parse(manifest), bytes:1});
  await assert.rejects(findHostedPack(), /索引/);
  response = new Response(manifest);
  assert.deepEqual((await findHostedPack()).index,JSON.parse(manifest));
  assert.equal(calls.length, 4);
  assert.ok(calls.every(([, options]) => options.mode==='same-origin' && options.redirect === 'error' && options.credentials === 'omit'));
});

test('group progress follows visible percentages and rejects stale, truncated or overlong files', async t => {
  let overrun = false;
  officialSite(t, () => new Response(new ReadableStream({
    start(stream) {
      for(let i=0;i<source.length;i+=1024)stream.enqueue(source.subarray(i,i+1024));
      if(overrun)stream.enqueue(Uint8Array.of(0));
      stream.close();
    }
  })));
  const events=[];
  assert.equal((await downloadGroup(group,{onProgress:({done})=>events.push(done)})).length,source.length);
  assert.equal(events.length,101);
  assert.equal(events[0],0);
  assert.equal(events.at(-1),source.length);
  await assert.rejects(downloadGroup({...group,bytes:source.length+1}), /不完整/);
  overrun = true;
  await assert.rejects(downloadGroup(group), /不符/);
});

test('a slow official stream stays on one connection and validates the published group', async t => {
  t.mock.timers.enable({ apis:['setTimeout'] });
  let writer;
  const calls = officialSite(t, () => new Response(new ReadableStream({start(c){writer=c;}})));
  const request = new AbortController();
  const pending = downloadGroup(group, {signal:request.signal, onProgress(){}});
  writer.enqueue(source.subarray(0, 50000));
  await flush();
  t.mock.timers.tick(10000);
  writer.enqueue(source.subarray(50000, 100000));
  await flush();
  t.mock.timers.tick(10000);
  writer.enqueue(source.subarray(100000));
  writer.close();
  assert.equal((await pending).length,group.bytes);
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
  const result = await downloadGroup(group, {onProgress:({done}) => progress.push(done)});
  assert.equal(result.length, source.length);
  assert.deepEqual(Buffer.from(result), source);
  assert.deepEqual(progress, [0, pos, 2 * pos, group.bytes]);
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
  const pending = downloadGroup(group, {onProgress:({done})=>progress.push(done)});
  await flush();
  writer.error(new TypeError('transfer dropped'));
  assert.equal((await pending).length,group.bytes);
  assert.deepEqual(progress, [0,2000000,group.bytes]);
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
  const pending = downloadGroup(group,{onProgress(){}});
  await flush();
  t.mock.timers.tick(15001);
  assert.equal((await pending).length,group.bytes);
  assert.equal(cancelled,true);
  checkOfficial(calls, [undefined, 'bytes=12345-']);
});

test('a shifted range is rejected before appending bytes', async t => {
  const calls = officialSite(t, (_, n) => n===1 ? new Response(source.subarray(0, 1024)) : suffix(1023, Uint8Array.of(0)));
  await assert.rejects(downloadGroup(group,{onProgress(){}}), /续传/);
  checkOfficial(calls, [undefined, 'bytes=1024-']);
});

test('mixed same-length data fails the pinned hash before 100 percent or import', async t => {
  const part = source.subarray(0, group.bytes - 1);
  const calls = officialSite(t, (_, n) => n===1 ? new Response(part) : suffix(part.length, Uint8Array.of(source.at(-1)^1)));
  const progress = [];
  await assert.rejects(downloadGroup(group,{onProgress:({done}) => progress.push(done)}), /校验失败/);
  assert.deepEqual(progress,[0,part.length]);
  checkOfficial(calls, [undefined, 'bytes=' + part.length + '-']);
});

test('cancelling a range read preserves the caller reason and does not start another attempt', async t => {
  let cancelled = false;
  const calls = officialSite(t, (_, n) => n===1 ? new Response(source.subarray(0, 1024)) :
    new Response(new ReadableStream({cancel(){cancelled=true;}}), suffix(1024, Uint8Array.of(1))));
  const request = new AbortController();
  const pending = downloadGroup(group,{signal:request.signal,onProgress(){}});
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
  const pending = downloadGroup(group,{signal:request.signal,onProgress(){}});
  const check = assert.rejects(pending,error=>error.name==='TimeoutError');
  for(let attempt=0;attempt<3;attempt++){t.mock.timers.tick(15001);await flush();}
  await check;
  assert.equal(getEventListeners(request.signal,'abort').length,0);
  checkOfficial(calls, [undefined, undefined, undefined]);
});

test('a malformed name, digest or size cannot cause any group transfer', async t => {
  const calls = officialSite(t, () => {throw Error('unexpected request');});
  for (const input of [{...group,name:'../elsewhere'}, {...group,name:'https://example.org/data'},
    {...group,hash:'invalid'}, {...group,bytes:-1}, {...group,bytes:16*1024**2}]) {
    await assert.rejects(downloadGroup(input), /无效/);
  }
  assert.equal(calls.length,0);
});
