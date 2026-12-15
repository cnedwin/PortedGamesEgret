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
const decode=async (source,{bytes})=>{assert.equal(source,url.href);return bytes;};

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
  assert.equal(await send(url,opts),entries.get(hash));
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

test('direct decode preserves the origin, verified buffer and load controls on failure',async()=>{
  const schedule=()=>{};
  const load=createArtTransport({files,cache:{prune:async()=>{},match:async()=>fixture},
    decode:async (source,options)=>{
      assert.equal(source,url.href);
      assert.equal(options.bytes,fixture);
      assert.equal(options.signal,opts.signal);
      assert.equal(options.maxBytes,opts.maxBytes);
      assert.equal(options.schedule,schedule);
      throw Error('decode error');
    }});
  await assert.rejects(load(url,{...opts,schedule}),/decode error/);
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

const {streamRooms}=await import('../src/room-stream.mjs');
const {PLACES}=await import('../src/level.mjs');

test('room focus shares cheap starts and leaves costly decodes and mounts on separate frames',async()=>{
  const jobs=['far','near'].map(file=>({file,roles:[file]}));
  const slots=new Map([['far',{center:{x:15,z:0}}],['near',{center:PLACES.spawn}]]);
  const events=[],stats={};
  let frame=0,clock=0;
  await streamRooms(jobs,async ({file},schedule)=>{
    events.push([frame,file,'load']);
    await Promise.resolve(); // model bytes arrive asynchronously
    await schedule('decode',async()=>{
      clock+=4;events.push([frame,file,'model']);
      await schedule('decode',()=>{clock+=2;events.push([frame,file,'texture']);});
    });
    await schedule('upload',()=>{clock+=3;events.push([frame,file,'mount']);});
  },new AbortController().signal,slots,stats,{
    now:()=>clock,request:tick=>setImmediate(()=>{frame++;tick();}),cancel:clearImmediate,
  });
  assert.equal(events[0][1],'near');
  assert.equal(events[1][0],events[0][0],'both network requests can start together');
  assert.equal(new Set(events.map(row=>row[0])).size,7);
  assert.equal(stats.maxLaunchMs,4);
  assert.deepEqual(stats.slowest,{file:'near',stage:'decode'});
  assert.deepEqual(stats.stages,{load:2,decode:4,upload:2});
  for(const file of ['near','far'])
    assert.deepEqual(events.filter(row=>row[1]===file).map(row=>row[2]),['load','model','texture','mount']);
});

test('leaving the station cancels an outstanding frame and queued mount',async()=>{
  let mounted=false, cancelled=false, step;
  const controller=new AbortController();
  const pending=streamRooms([{file:'desk',roles:['desk']}],async(_,schedule)=>{
    await Promise.resolve(); // fetch settles after the first pump
    step=schedule('upload',()=>{mounted=true;});
    return step;
  },controller.signal,new Map(),{},{
    request:()=>41,cancel:id=>{cancelled=id===41;},
  });
  await Promise.resolve();
  assert.ok(step);
  controller.abort();
  await pending;
  await assert.rejects(step);
  assert.ok(cancelled);
  assert.equal(mounted,false);
});

test('Egret texture allocation pressure yields one frame without starving a queued station upload', async()=>{
  const residency={residentBytes:64*1024*1024,pendingBytes:0};
  let frame=0;
  const steps=[],stats={};
  await streamRooms([{file:'desk',roles:['desk']}],async (_,schedule)=>{
    await Promise.resolve();
    await schedule('decode',()=>{steps.push(frame);});
    await schedule('upload',()=>{steps.push(frame);});
  },new AbortController().signal,new Map(),stats,{
    residency:()=>residency,
    request:tick=>setImmediate(()=>{
      frame++;
      if(frame<3)residency.residentBytes+=4*1024*1024;
      else residency.pendingBytes=4096;
      tick();
    }),cancel:clearImmediate,
  });
  assert.deepEqual(steps,[2,4]);
  assert.equal(stats.textureYields,2);
});
