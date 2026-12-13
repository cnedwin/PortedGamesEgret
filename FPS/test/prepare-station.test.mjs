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
