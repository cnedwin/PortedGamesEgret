import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate as next} from 'node:timers/promises';
import {createAcoustics} from '../web/jyx2/effects/acoustics.mjs';

test('a delayed wake never plays over combat and a return to shore stops the loop', async () => {
  const played=[], stopped=[];
  let resolveWake, time=0, disposed=0;
  const wake=new Promise(resolve=>{resolveWake=resolve;});
  const mixer={state:'running',decode:async bytes=>bytes,play(name,opts) {
    played.push([name,opts.bus,opts.loop]);
    return {stop(){stopped.push(name);}};
  }};
  const audio=createAcoustics({enabled:()=>true,now:()=>time,
    read:async key=>key==='wake'?wake:key,
    output:()=>({mixer,dispose(){disposed++;}})});
  audio.enter('world',true);
  await next();
  audio.enter('battle');
  resolveWake('wake');
  await next();
  assert.deepEqual(played,[]);
  audio.contact({type:'parry'});
  audio.contact({type:'hit'});
  await next();
  assert.deepEqual(played,[['steel','foley',false]]);
  audio.enter('world',true);
  await next();
  assert.deepEqual(played.at(-1),['wake','setting',true]);
  time+=250;
  audio.step(70,false,1);
  await next();
  assert.deepEqual(stopped,['wake']);
  assert.equal(played.at(-1)[0],'sole');
  audio.dispose();
  audio.dispose();
  assert.equal(disposed,1);
});
