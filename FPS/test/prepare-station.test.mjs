import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
const {assemble,prepareSurfaces}=await import('../src/prepare-station.mjs');

test('station build batches cheap steps and yields progress across long steps',async()=>{
  const events=[];
  let time=0,inside=false;
  function* station(){
    for(const ms of [3,4,13,14,30,2]){
      assert.ok(inside);
      time+=ms;
      yield time;
    }
    return 'ready';
  }
  const result=await assemble(station(),next=>{
    try{inside=true;return next();}finally{inside=false;}
  },step=>events.push(step),()=>time,async()=>{
    assert.equal(inside,false);
    events.push('frame');
    time+=100;
  });
  assert.equal(result,'ready');
  assert.deepEqual(events,[20,'frame',164,'frame']);
});

test('a cancelled station build stops before the next CPU step',async()=>{
  let time=0;
  function* station(){time+=50;yield .5;assert.fail('should not run');}
  await assert.rejects(assemble(station(),next=>next(),()=>{throw Error('closed');},()=>time),/closed/);
});

test('development mode and already closed jobs use synchronous surface fallback',async()=>{
  const job=new AbortController();
  assert.equal(await prepareSurfaces(job.signal),undefined);
  job.abort();
  assert.equal(await prepareSurfaces(job.signal),undefined);
});

test('station survives backgrounding and page cache, then cancels work and closes Play on final exit',async()=>{
  const {bindStationLifetime}=await import('../src/prepare-station.mjs');
  const target=new EventTarget(),job=new AbortController(),events=[];
  const game={dispose:async()=>{events.push('dispose');}};
  job.signal.addEventListener('abort',()=>events.push('abort'));
  bindStationLifetime(target,game,job);
  const hide=persisted=>target.dispatchEvent(Object.assign(new Event('pagehide'),{persisted}));
  target.dispatchEvent(new Event('visibilitychange'));
  hide(true);
  target.dispatchEvent(new Event('pageshow'));
  assert.deepEqual(events,[]);
  hide(false);
  hide(false);
  assert.deepEqual(events,['abort','dispose']);
});

test('final exit retires scene arrays only after Play closes, even when meshes share storage',async()=>{
  const {bindStationLifetime}=await import('../src/prepare-station.mjs');
  const target=new EventTarget(),job=new AbortController();
  const pos=new Float32Array(8192),idx=new Uint16Array(8192),tex=new Uint8Array(16384);
  const tiny=new Uint8Array(16),foreign=new ArrayBuffer(32768);
  const node={geometry:{attributes:new Map([['position',{data:pos}],['uv',{data:tiny}]]),index:{data:idx}},
    material:{normalMap:{source:{data:tex}}}};
  const scene={traverse:visit=>{visit(node);visit(node);}};
  let wake,lost=0;
  const game={scope:{state:'open'},dispose:()=>new Promise(resolve=>{wake=()=>{game.scope.state='closed';resolve();};})};
  const renderer={context:{getExtension:name=>name==='WEBGL_lose_context'?{loseContext:()=>lost++}:undefined}};
  bindStationLifetime(target,game,job,{scene,renderer});
  target.dispatchEvent(Object.assign(new Event('pagehide'),{persisted:true}));
  assert.equal(job.signal.aborted,false);
  target.dispatchEvent(new Event('pagehide'));
  assert(pos.length&&idx.length&&tex.length);
  assert.equal(lost,0);
  wake();await Promise.resolve();
  assert.deepEqual([pos.byteLength,idx.byteLength,tex.byteLength,lost],[0,0,0,1]);
  assert.equal(tiny.byteLength,16);
  assert.equal(foreign.byteLength,32768);
});
