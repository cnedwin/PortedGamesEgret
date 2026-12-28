import assert from 'node:assert/strict';
import test from 'node:test';
import { createOpeningReading } from '../web/opening-reading.mjs';

test('opening fast-forward uses earlier acknowledgments and stops at unread dialogue', () => {
  const store = new Map();
  const storage = { getItem: key => store.get(key), setItem: (key, value) => store.set(key, value) };
  const first = createOpeningReading('edition', storage);
  assert.equal(first.start(1), false);
  first.acknowledge(1);
  first.acknowledge(3);
  assert.equal(first.start(1), false);

  const replay = createOpeningReading('edition', storage);
  assert.equal(replay.start(1), true);
  assert.equal(replay.shouldSkip(3), true);
  assert.equal(replay.shouldSkip(4), false);
  assert.equal(replay.shouldSkip(1), false);
  assert.equal(createOpeningReading('other-edition', storage).start(1), false);
});

import {createEventReading} from '../web/opening-reading.mjs';
test('only completed, exact lines in this journey can be skipped and choices stop continuous skipping',async()=>{
  const game={},a={head:106,style:0,voice:35,text:'第一句'},b={...a,text:'第二句'};
  let seen=0;
  const present=()=>{seen++;return true;};
  const start=()=>createEventReading(game,1,1,665);
  let reading=start();
  await reading.read(a,()=>{assert.equal(reading.skip(),false);return false;});
  reading=start();
  await reading.read(a,()=>{assert.equal(reading.known(),false);return present();});
  await reading.read(b,present);
  for (const [stop,expected] of [[false,2],[true,3]]) {
    reading=start();
    await reading.read(a,()=>{assert(reading.skip());return false;});
    assert.equal(reading.known(),false);
    if(stop)reading.boundary();
    await reading.read(b,present);
    assert.equal(seen,expected);
  }
  reading=start();
  await reading.read(a,()=>{assert(reading.skip());return false;});
  await reading.read({...b,text:'這次不同'},()=>{assert(!reading.known());return present();});
  assert.equal(seen,4);
  for(const other of [createEventReading({},1,1,665),createEventReading(game,1,1,666),createEventReading(game,1,2,665)]){
    await other.read(a,()=>{assert(!other.known());return true;});
  }
});
