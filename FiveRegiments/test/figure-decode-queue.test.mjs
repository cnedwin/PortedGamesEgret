import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createFigureDecodeQueue} from '../src/view/figure-decode-queue.mjs';

function controlledTurns(){
  const turns=[];
  return {
    yieldTask:()=>new Promise(resolve=>turns.push(resolve)),
    async next(){
      assert.equal(turns.length,1,'one scheduled task may launch one asset');
      turns.shift()();
      for(let i=0;i<4;i++)await Promise.resolve();
    }
  };
}
test('resolved figure bytes start in distinct FIFO task turns while asynchronous image work overlaps',async()=>{
  const turn=controlledTurns(),launch=createFigureDecodeQueue(turn),started=[],complete=[];
  const decode=name=>launch(()=>{
    started.push(name);
    return new Promise(resolve=>complete.push(()=>resolve(name)));
  });
  const a=decode('a'),b=decode('b'),c=decode('c');
  assert.deepEqual(started,[]);
  await turn.next();assert.deepEqual(started,['a']);
  await turn.next();assert.deepEqual(started,['a','b']);
  // The first asynchronous image decode is not finished, yet a second GLB
  // has started in another real task. Completion order is independent.
  complete[1]();assert.equal(await b,'b');
  await turn.next();assert.deepEqual(started,['a','b','c']);
  complete[0]();complete[2]();
  assert.deepEqual(await Promise.all([a,c]),['a','c']);
});

test('both synchronous and asynchronous decoder failures reject only their own item and allow a fresh retry',async()=>{
  const turn=controlledTurns(),launch=createFigureDecodeQueue(turn),started=[];
  const first=launch(()=>{started.push(1);throw Error('first');});
  const second=launch(()=>{started.push(2);return Promise.reject(Error('second'));});
  const third=launch(()=>{started.push(3);return 'third';});
  const results=Promise.allSettled([first,second,third]);
  await turn.next();assert.deepEqual(started,[1]);
  await turn.next();assert.deepEqual(started,[1,2]);
  await turn.next();assert.deepEqual(started,[1,2,3]);
  const settled=await results;
  assert.deepEqual(settled.map(x=>x.status),['rejected','rejected','fulfilled']);
  assert.equal(settled[0].reason.message,'first');assert.equal(settled[1].reason.message,'second');
  const retry=launch(()=>42);
  await turn.next();assert.equal(await retry,42);
});

test('an independent stage owns its queue and does not wait for the preceding stage image promise',async()=>{
  const previous=controlledTurns(),next=controlledTurns();
  const oldLaunch=createFigureDecodeQueue(previous),newLaunch=createFigureDecodeQueue(next);
  let finish;const pending=oldLaunch(()=>new Promise(resolve=>{finish=resolve;}));
  await previous.next();
  const newer=newLaunch(()=>7);
  await next.next();assert.equal(await newer,7);
  finish(4);assert.equal(await pending,4);
});

test('the mobile queue holds the next prop or character until every image of the current GLB settles',async()=>{
  const turn=controlledTurns(),launch=createFigureDecodeQueue({...turn,serial:true});
  const events=[];
  let done,fail;
  const wall=launch(()=>{events.push('wall');return new Promise(resolve=>{done=resolve;});});
  const horse=launch(()=>{events.push('horse');return new Promise((_,reject)=>{fail=reject;});});
  const banner=launch(()=>{events.push('banner');return 3;});
  const result=Promise.allSettled([wall,horse,banner]);
  await turn.next();
  assert.deepEqual(events,['wall']);
  done(1);await wall;
  await turn.next();
  assert.deepEqual(events,['wall','horse']);
  fail(new Error('decode'));await assert.rejects(horse,/decode/);
  await turn.next();
  assert.deepEqual(events,['wall','horse','banner']);
  assert.deepEqual((await result).map(x=>x.status),['fulfilled','rejected','fulfilled']);
});
