import test from 'node:test';
import assert from 'node:assert/strict';
import {campaigns} from '../src/origins.mjs';
import {load,save} from '../src/saves.mjs';
import {createGame} from '../src/sim/game.mjs';
import {createTrial} from '../src/sim/trial.mjs';
import {createHunt} from '../src/sim/hunt.mjs';
import {levelOf} from '../src/sim/progression.mjs';
import {originAction,originSpeech} from '../src/ui/origins.mjs';
import {words} from '../src/i18n.mjs';

function storage(record){
  const values=new Map();
  return {getItem:k=>values.get(k)??(record?JSON.stringify(record):null),setItem:(k,v)=>values.set(k,v)};
}

test('every new hero starts at level one and the roster states the campaign level in both languages',()=>{
  const slots=campaigns(storage());
  for(const origin of [0,1,2,3]){
    const s=createGame(722,slots.read(origin).profile);
    assert.equal(levelOf(s.profile),1);
    assert.equal(s.profile.origin??0,origin);
    const vm={originPreview:origin,originSlots:slots.summaries(origin,s,false)};
    for(const en of [false,true]){
      assert.match(originSpeech(vm,origin,en),/Lv\.1\b/);
      assert.match(originAction(vm,en),en?/Story.*Lv\.1\b/:/主线.*Lv\.1\b/);
      assert.match(words('trialRules',en),en?/temporary/i:/临时/);
    }
    assert.ok(save(slots.slots[origin],s,{}));
    assert.equal(levelOf(slots.read(origin).profile),1);
    vm.originSlots[origin]={level:37,chapter:2,clears:1};
    assert.match(originAction(vm,false),/主线.*Lv\.37/);
    assert.match(originAction(vm,true),/Story.*Lv\.37/);
  }
});

test('discarding a temporary run also excludes its embedded and mirrored profile',()=>{
  const marked={...createGame(12,{origin:1,xp:4400,job:4}),hunt:{leg:1}};
  const results=['trialWin','trialLoss','huntPick','huntWin','huntLoss'].map(mode=>{
    const s=mode.startsWith('hunt')?createHunt(4,1):createTrial(3,false,1);
    delete s.trial;delete s.challenge;delete s.hunt;
    return {...s,mode};
  });
  for(const state of [createTrial(3),createTrial(5,true,1),createHunt(4,1),marked,...results]){
    if(state.challenge||state.hunt)delete state.trial; // damaged record with only one surviving flag
    assert.equal(save(storage(),state,{}),false);
    const mirror=Object.fromEntries(Object.entries(state.profile).reverse());
    for(const profile of [undefined,state.profile,mirror]){
      const saved=load(storage({version:1,state,profile,settings:{muted:true}}));
      assert.deepEqual(saved,{state:null,profile:null,settings:{muted:true}});
    }
    const own=createGame(123,{origin:state.profile.origin??0,xp:4400,job:3,gold:90}).profile;
    assert.deepEqual(load(storage({version:1,state,profile:own})).profile,own);
  }
});

test('a legitimate level 45 campaign remains playable even with a damaged or missing run',()=>{
  const state=createGame(123,{origin:1,xp:4400,job:3});
  for(const entry of [state,{...state,tick:-1},null]){
    const saved=load(storage({version:1,state:entry,profile:state.profile}));
    assert.equal(levelOf(saved.profile),45);
    assert.deepEqual(saved.profile,state.profile);
  }
  assert.deepEqual(load(storage({version:1,state:{...state,tick:-1}})).profile,state.profile);
});
