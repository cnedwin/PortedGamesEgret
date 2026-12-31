import test from 'node:test';import assert from 'node:assert/strict';import {register} from 'node:module';
register('../tools/egret-resolve.mjs',import.meta.url);
const {nativeSlots}=await import('../src/ui/native-save.mjs');
const {createWorld}=await import('../src/core/world.mjs');
const {serialize}=await import('../src/core/save.mjs');
test('engine storage adapter keeps legacy file bytes and quarantines corrupt slots',()=>{
 const map=new Map();const storage={persistent:true,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const world=createWorld({seed:23,playerSect:'shaolin'});
 map.set('wulin-slot-1',serialize(world,'old'));
 const slots=nativeSlots(storage);assert.equal(slots.read('1').state.day,world.day);assert.equal(slots.list()[0].label,'old');
 assert(slots.write('2',world,'new'));assert.equal(map.get('wulin-slot-2'),serialize(world,'new'));
 map.set('wulin-slot-auto','broken');assert.equal(slots.read('auto').ok,false);assert.equal(map.get('wulin-slot-auto.unread'),'broken');
});

test('a full store keeps the previous season report setting and reports a recoverable write failure',()=>{
  const map=new Map(), problems=[];
  const quota=new Error('quota');
  let full=false;
  const slots=nativeSlots({
    persistent:true,
    setItem(key,value){if(full)throw quota;map.set(key,value);}
  },problem=>problems.push(problem));
  assert.equal(map.size,0);
  slots.setSeason('off');
  assert.equal(map.get('wulin-season'),'off');
  full=true;
  slots.setSeason('on');
  assert.equal(map.get('wulin-season'),'off');
  assert.deepEqual(problems,[{kind:'write-failed',key:'wulin-season',cause:quota}]);
  full=false;
  slots.setSeason('on');
  assert.equal(map.get('wulin-season'),'on');
  assert.equal(problems.length,1);
});
