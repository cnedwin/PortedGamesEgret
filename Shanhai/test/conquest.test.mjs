import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../src/sim/game.mjs';
import {marks,markCount,earned,bonus} from '../src/sim/conquest.mjs';
import {capacity} from '../src/sim/forge.mjs';
import {laterKeys} from '../src/sim/realms.mjs';
import {save,load,KEY} from '../src/saves.mjs';
import {campaigns} from '../src/origins.mjs';
import {botInput} from './sim-bot.mjs';

function storage(){
  const data=new Map();
  return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
}
const veteran={clears:10,...Object.fromEntries(laterKeys.map(k=>[k,1]))};
function clear(s,depth=3){
  for(let i=0;i<60*250&&s.mode!=='won';i++){
    const input=botInput(s,1,'all');
    step(s,s.mode==='altar'&&depth?{choice:2,depth}:input);
  }
  assert.equal(s.mode,'won','chapter '+(s.chapter??1));
  return s;
}

test('conquest previews use the current run and do not mutate old saves',()=>{
  const run={profile:{nightClears:1},keys:3,power:2,depth:3,deaths:0,ripostes:3};
  assert.equal(earned(run),7);
  assert.equal(earned({...run,keys:1}),6);
  assert.equal(earned({...run,deaths:1}),3);
  assert.equal(earned({...run,ripostes:2}),3);
  assert.equal(earned({...run,power:1}),1);
  assert.equal(earned({...run,depth:2}),1);
  assert.equal(earned({...run,profile:{}}),0);
  assert.equal(earned({...run,trial:true}),0);
  assert.equal(markCount(run.profile),0);
  assert.deepEqual(run.profile,{nightClears:1});
  assert.deepEqual([0,1,2,3,4,5,6,7].map(bonus),[0,1,2,3,3,4,5,6]);
});

test('all 30 marks are attainable from a new save and survive a full rack, chapter travel and reload',()=>{
  const slots=campaigns(storage()),slot=slots.slots[0];
  for(let n=1;n<=10;n++){
    const s=clear(createGame(722,load(slot).profile,n),n===10?3:0);
    assert.equal(s.profile.conquest,undefined);
    assert.equal(s.lastReward.conquest,undefined);
    assert.equal(earned(s),0);
    assert.ok(save(slot,s,{}));
  }
  const original=load(slot).profile;
  assert.equal(original.dust,12);
  for(let n=1;n<=10;n++){
    const s=createGame(722,load(slot).profile,n);
    assert.equal(marks(s.profile,n),0);
    clear(s);
    assert.equal(s.depth,3);
    assert.equal(s.lastReward.conquest,7,'chapter '+n);
    assert.equal(s.lastReward.dust,6+(n<3?0:n===3?3:1));
    assert.equal(marks(s.profile,n),7);
    assert.equal(markCount(s.profile),3*n);
    assert.ok(save(slot,s,{}));
    const restored=load(slot).state;
    assert.deepEqual(restored.lastReward,s.lastReward);
    step(restored,{interact:true});
    assert.deepEqual(restored.profile,s.profile);
  }
  const complete=load(slot).profile;
  assert.equal(complete.conquest,2**30-1);
  assert.equal(complete.forge.items.length,capacity);
  assert.equal(complete.dust,112); // 12 from the story, 40 from replay, 60 from marks.
  assert.ok(save(slot,null,{},complete));
  assert.equal(markCount(slots.read(0).profile),30);
  for(const i of [1,2,3])assert.equal(markCount(slots.read(i).profile),0);
  const repeat=clear(createGame(722,slots.read(0).profile,10));
  assert.equal(repeat.lastReward.conquest,undefined);
  assert.equal(repeat.lastReward.dust,1);
  assert.equal(repeat.profile.dust,116);
  assert.equal(markCount(repeat.profile),30);
  assert.ok(save(slot,repeat,{}));
});

test('partial clears pay only the missing marks and reject invalid save records',()=>{
  const slot=storage();
  const first=clear(createGame(722,veteran),0);
  assert.equal(first.lastReward.conquest,1);
  assert.equal(first.lastReward.dust,1);
  assert.ok(save(slot,first,{}));
  const second=clear(createGame(722,load(slot).profile));
  assert.equal(second.lastReward.conquest,6);
  assert.equal(second.lastReward.dust,5);
  assert.equal(second.profile.dust,6);
  assert.ok(save(slot,second,{}));
  const p=second.profile;
  for(const conquest of [-1,2**30,1.1,'7',null,4,5]){
    assert.equal(save(slot,null,{},{...p,conquest}),false);
  }
  assert.equal(save(slot,null,{},{gold:0,items:[],clears:2,conquest:1}),false);
  for(const change of [{conquest:0},{conquest:8},{dust:6},{final:false}]){
    assert.equal(save(slot,{...second,lastReward:{...second.lastReward,...change}},{}),false);
  }
  assert.equal(save(slot,{...second,deaths:1},{}),false);
  assert.equal(save(slot,first,{}),false);
  assert.deepEqual(load(slot).profile,p);
});

test('a saved boss defeat only pays after opening the chest, even across an interrupted write',()=>{
  const slot=storage(),s=createGame(722,veteran);
  for(let i=0;i<60*250&&!s.victory;i++){
    step(s,s.mode==='altar'?{choice:2,depth:3}:botInput(s,1,'all'));
  }
  assert.ok(s.victory);
  assert.equal(earned(s),7);
  assert.equal(markCount(s.profile),0);
  assert.ok(save(slot,s,{}));
  const won=load(slot).state,chest=won.objects.find(o=>o.id==='kuiChest');
  for(let i=0;i<480&&won.mode!=='won';i++){
    const x=chest.x-won.player.x,z=chest.z-won.player.z;
    step(won,Math.hypot(x,z)<2.2?{interact:true}:{x,z});
  }
  assert.equal(won.mode,'won');
  const write=slot.setItem;
  slot.setItem=()=>{throw Error('storage full')};
  assert.equal(save(slot,won,{}),false);
  slot.setItem=write;
  assert.deepEqual(load(slot).profile,s.profile);
  assert.ok(save(slot,won,{}));
  assert.equal(save(slot,s,{}),false);
  assert.equal(load(slot).profile.dust,6);
  // A corrupt run cannot block recovery of the intact profile mirror.
  const record=JSON.parse(slot.getItem(KEY));
  record.state.profile.conquest=2**30-1;
  slot.setItem(KEY,JSON.stringify(record));
  const fallback=load(slot);
  assert.equal(fallback.state,null);
  assert.deepEqual(fallback.profile,won.profile);
  assert.ok(save(slot,createGame(722,fallback.profile),{}));
});
