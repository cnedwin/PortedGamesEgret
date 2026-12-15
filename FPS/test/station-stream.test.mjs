import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import '../vendor/node-register.mjs';
const {createArtTransport}=await import('../src/art-transport.mjs');
const fixture=new Uint8Array([12,63,14,52]);
const hash=createHash('sha256').update(fixture).digest('hex');
const files={'one.glb':{size:4,sha:hash}};
const url=new URL('https://demo.invalid/assets/one.glb?v=23');
const opts={maxBytes:12,signal:new AbortController().signal};
const decode=async blob=>new Uint8Array(await (await fetch(blob)).arrayBuffer());

test('streamed bytes are verified before decoding, cached and reused with no second download', async()=>{
  const entries=new Map(),progress=[];
  let calls=0;
  const cache={match:async k=>entries.get(k),put:async(k,v)=>entries.set(k,v),prune:async keep=>assert.deepEqual(keep,[hash])};
  const send=createArtTransport({files,decode,cache,progress:(...e)=>progress.push(e),request:async()=>{
    calls++;
    return new Response(new ReadableStream({start(s){s.enqueue(fixture.subarray(0,2));s.enqueue(fixture.subarray(2));s.close();}}));
  }});
  assert.deepEqual(await send(url,opts),fixture);
  assert.deepEqual(progress.slice(0,2),[['one.glb',2],['one.glb',4]]);
  assert.deepEqual(await send(url,opts),fixture);
  assert.equal(calls,1);
  assert.equal(send.stats.hits,1);
  entries.set(hash,new Uint8Array(4));
  assert.deepEqual(await send(url,opts),fixture);
  assert.equal(calls,2);
});

test('unavailable cache permits play, corrupt or oversized downloads never reach the renderer',async()=>{
  let fail=false;
  const bad=async()=>{throw Error('cache denied');};
  let decoded=0;
  const send=createArtTransport({files,decode:async()=>++decoded,cache:{match:bad,put:bad,prune:bad},
    request:async()=>new Response(fail?new Uint8Array(fail):fixture)});
  assert.equal(await send(url,opts),1);
  for(fail of [2,4,8])await assert.rejects(send(url,opts),/length|digest/);
  await assert.rejects(send(url,{...opts,maxBytes:1}),/limit/);
  await assert.rejects(send(new URL('https://demo.invalid/unlisted.glb'),opts),/Unknown/);
  await assert.rejects(send(url,{...opts,signal:AbortSignal.abort()}),{name:'AbortError'});
  assert.equal(decoded,1);
});

test('blob lifetime ends on both success and failed engine decode',async()=>{
  for(const fail of [false,true]){
    let objectUrl;
    const load=createArtTransport({files,decode:async u=>{objectUrl=u;if(fail)throw Error('decode error');return decode(u);},
      request:async()=>new Response(fixture)});
    if(fail)await assert.rejects(load(url,opts),/decode error/);
    else assert.deepEqual(await load(url,opts),fixture);
    await assert.rejects(fetch(objectUrl));
  }
});

test('a transient 503 retries the affected GLB once while a missing file fails directly',async()=>{
  let calls=0;
  const send=createArtTransport({files,decode,request:async()=>++calls===1?
    new Response(null,{status:503,headers:{'Retry-After':'0'}}):new Response(fixture)});
  assert.deepEqual(await send(url,opts),fixture);
  assert.equal(calls,2);
  for (const code of [404,503]){
    calls=0;
    const fail=createArtTransport({files,decode,request:async()=>{calls++;return new Response(null,{status:code,headers:{'Retry-After':'0'}});}});
    await assert.rejects(fail(url,opts),new RegExp('HTTP '+code));
    assert.equal(calls,code===404?1:2);
  }
});
