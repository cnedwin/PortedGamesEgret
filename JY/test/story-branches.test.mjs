import assert from 'node:assert/strict';
import {test} from 'node:test';
import {openStory} from '../tools/verify-story-runtime.mjs';
import {verifyCases} from '../tools/verify-story-cases.mjs';

test('original event slots and rewards survive paired gates, interruption, native roundtrip and staged battle outcomes',async()=>{
  const ctx=await openStory();
  assert.equal(ctx.programs.size,994);
  await verifyCases(ctx);
});

test('original manuals check ten slots, ownership, MP type and the inverse IQ threshold',async()=>{
  const {data,canUseGear}=await openStory();
  const eligible={...data.roles[0],attack:80,maxMp:300,iq:75,mpType:1};
  assert.equal(canUseGear(eligible,data.items[43]),true);
  assert.equal(canUseGear({...eligible,mpType:0},data.items[43]),false);
  assert.equal(canUseGear({...eligible,mpType:2},data.items[43]),true);
  assert.equal(canUseGear(eligible,data.items[66]),false);
  assert.equal(canUseGear({...eligible,id:53},data.items[66]),true);
  assert.equal(canUseGear({...eligible,iq:46},data.items[91]),false);
  assert.equal(canUseGear({...eligible,iq:45},data.items[91]),true);
  const learnedMagics=Array.from({length:10},(_,slot)=>({slot,id:slot+1,level:0}));
  assert.equal(canUseGear({...eligible,learnedMagics},data.items[58]),false);
  assert.equal(canUseGear({...eligible,learnedMagics:learnedMagics.slice(1)},data.items[58]),true);
});
