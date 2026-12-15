import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../src/sim/game.mjs';
import {dropGear,forgeOffer,itemById} from '../src/sim/forge.mjs';
import {forgeSaved,load,save} from '../src/saves.mjs';
import {trackCache,objective} from '../src/sim/chapter.mjs';
import {pact,sealCount,unlocked,cleared,bindPact,realms} from '../src/sim/realms.mjs';
import {stats} from '../src/sim/forge.mjs';
import {route,terrain,walkable} from '../src/sim/level.mjs';
import {botInput} from './sim-bot.mjs';

const settings={en:false,muted:true};
function slot(raw=null){
  return {raw,getItem(){return this.raw},setItem(key,value){this.raw=value}};
}

test('seed 722 resumes ten chapters every 90 steps including the 40th codex bit',()=>{
  const storage=slot();
  for(let chapter=1;chapter<=realms.length;chapter++){
    const p=load(storage).profile;
    assert.equal(unlocked(p),chapter);
    if(chapter<realms.length)assert.throws(()=>createGame(722,p,chapter+1));
    const s=createGame(722,p,chapter);
    if(chapter===3){
      assert.equal(s.player.potions,4);
      assert.equal(s.player.energy,70);
    }
    for(let frame=1;frame<=60*220&&s.mode!=='won';frame++){
      step(s,botInput(s,1,'all'));
      if(frame%90&&s.mode!=='won')continue;
      const where=JSON.stringify({chapter,frame,room:s.room,mode:s.mode,phase:s.phase});
      assert.equal(save(storage,s,settings),true,where);
      const restored=load(storage);
      assert.ok(restored.state,where);
      assert.deepEqual(restored.settings,settings);
      assert.deepEqual(restored.profile,s.profile,where);
      assert.deepEqual(restored.state,JSON.parse(JSON.stringify({...s,events:[]})),where);
      // Keep the controller's WeakMap route, but resume from deserialized data.
      Object.assign(s,restored.state);
    }
    assert.equal(s.mode,'won');
    assert.equal(s.profile.codex,16**chapter-1);
    assert.equal(sealCount(s.profile),4*chapter);
    assert.equal(cleared(s.profile,chapter),1);
    if(chapter>=4){
      assert.equal(s.profile.fragments,8**(chapter-3)-1);
      assert.equal(pact(s.profile,chapter).count,3);
    }
    // A fresh all-routes profile must still have room for the final reward.
    const prize=itemById(s.profile.forge,s.lastReward.gearId);
    assert.ok(prize,'chapter '+chapter+' boss reward was converted to gold');
    if(chapter>=2)assert.ok(prize.tier>=Math.min(4,chapter+1));
  }
  const p=load(slot(storage.raw)).profile;
  assert.equal(p.codex,2**40-1);
  assert.equal(p.forge.items.length,88);
  assert.equal(p.pact,4);
  const s=createGame(722,p,10);
  assert.ok(bindPact(s,4));
  const initial=stats(s);
  for(let n=4;n<=10;n++){
    assert.ok(bindPact(s,n));
    const mark=pact(s.profile,n);
    assert.deepEqual(stats(s),{...initial,[mark.stat]:initial[mark.stat]+mark.bonus});
    assert.ok(save(storage,s,settings));
    assert.equal(load(storage).profile.pact,n);
  }
  assert.equal(bindPact(s,11),false);
  for(const fields of [{codex:2**40},{fragments:2**21},{pact:11},{gorgeClears:0},{slayerOrder:111,nightClears:-1}]){
    assert.equal(save(storage,null,settings,{...s.profile,...fields}),false);
  }
  assert.deepEqual([p.clears,p.caveClears,p.mirrorClears,p.pearls,p.dust],[10,1,1,7,12]);
});

test('invalid realm progress is rejected while an intact profile survives a corrupt world',()=>{
  const s=createGame(722,{clears:2,caveClears:1,codex:255,pearls:7,dust:2},3);
  const storage=slot();
  assert.ok(save(storage,s,settings));
  const original=storage.raw;
  for(const fields of [{codex:-1},{codex:4096},{codex:1.2},{pearls:8},{dust:-1},{dust:.5},
    {clears:1},{mirrorClears:1},{caveClears:0},{items:[6]}]){
    const bad={...s.profile,...fields};
    assert.equal(save(storage,null,settings,bad),false,JSON.stringify(fields));
    assert.equal(load(slot(JSON.stringify({version:1,profile:bad}))).profile,null,JSON.stringify(fields));
    assert.equal(storage.raw,original);
  }
  // A guardian may be recorded before the current realm is cleared, but
  // never before that realm has been unlocked by its predecessor.
  for(const [clears,codex] of [[0,0x010],[1,0x100]]){
    assert.equal(save(storage,null,settings,{gold:0,items:[],clears,codex}),false,'locked page '+codex);
  }
  for(const damage of [s=>s.chapter=4,s=>s.enemies[0].chapter=2,s=>s.objects.find(o=>o.id==='well').x+=1]){
    const record=JSON.parse(original);
    damage(record.state);
    assert.deepEqual(load(slot(JSON.stringify(record))),{profile:s.profile,state:null,settings});
  }
});

test('glass etching previews survive reload and storage failure, then commit exactly once',()=>{
  const s=createGame(722,{clears:2,caveClears:1,dust:2,gold:90},3);
  const storage=slot();
  const gear=dropGear(s,5),spare=dropGear(s,5);
  assert.ok(save(storage,s,settings));
  const before=structuredClone(s.profile),raw=storage.raw;
  const quote=forgeOffer(s,'etch',gear.id);
  assert.ok(quote.allowed&&quote.dust===1&&quote.next!==gear.extra&&quote.next!==gear.trait);
  assert.equal(forgeOffer(s,'etch',spare.id).allowed,false);
  const empty=load(storage).state;
  empty.profile.dust=0;
  assert.equal(forgeOffer(empty,'etch',gear.id).allowed,false);
  assert.deepEqual(forgeOffer(load(storage).state,'etch',gear.id),quote);
  assert.deepEqual(s.profile,before);
  for(const invalid of [{...quote,dust:0},{...quote,next:gear.trait},{...quote,next:gear.extra}]){
    assert.equal(forgeSaved(storage,s,settings,invalid),false);
  }
  const write=storage.setItem;
  storage.setItem=()=>{throw Error('interrupted write')};
  assert.equal(forgeSaved(storage,s,settings,quote),false);
  storage.setItem=write;
  assert.deepEqual(s.profile,before);
  assert.equal(storage.raw,raw);
  const stale=load(slot(storage.raw)).state;
  assert.ok(forgeSaved(storage,s,settings,quote));
  const committed=storage.raw;
  assert.equal(forgeSaved(storage,s,settings,quote),false);
  assert.equal(forgeSaved(storage,stale,settings,quote),false);
  assert.equal(storage.raw,committed);
  const expected=structuredClone(before);
  expected.dust--;
  expected.forge.rev++;
  itemById(expected.forge,gear.id).extra=quote.next;
  assert.deepEqual(s.profile,expected);
  const after=load(slot(committed));
  assert.deepEqual(after.profile,expected);
  assert.deepEqual(after.state.profile,expected);
});

test('a waypoint survives saves, guides to the vault guardian first, and clears on pickup or commitment',()=>{
  for(const chapter of [1,2,3]){
    const s=createGame(722,{clears:2,caveClears:1},chapter),storage=slot();
    const seen=[...s.seen];
    assert.equal(trackCache(s,10),false);
    assert.ok(trackCache(s,1));
    assert.equal(s.target,13);
    assert.match(objective(s),/解封/);
    assert.equal(s.nextRoom,route(0,13,s)[1]);
    assert.deepEqual(s.seen,seen);
    assert.ok(save(storage,s,settings));
    const resumed=load(storage).state;
    assert.equal(resumed.trail,'vault');
    assert.ok(trackCache(resumed,1));
    assert.equal(resumed.trail,undefined);
    let open=false,looted=false;
    for(let n=0;n<60*220&&s.power<0;n++){
      step(s,botInput(s,1,'fish'));
      const site=s.objects.find(o=>o.id==='vault');
      if(site.active&&!site.used&&s.target===15)open=true;
      if(site.used&&!looted){
        assert.equal(s.trail,undefined);
        assert.equal(s.target,3);
        assert.equal(trackCache(s,1),false);
        assert.ok(trackCache(s,2));
        looted=true;
      }
    }
    assert.ok(open&&looted&&s.power===1);
    assert.equal(s.trail,undefined);
    assert.equal(trackCache(s,0),false);
  }
});

test('none of the mirror spans can be crossed or chosen by the compass',()=>{
  const s={chapter:3},{phantoms,rooms}=terrain(s);
  assert.equal(phantoms.length,3);
  for(const [a,b] of phantoms){
    assert.ok(route(a,b,s).length>2);
    assert.equal(walkable((rooms[a].x+rooms[b].x)/2,(rooms[a].z+rooms[b].z)/2,.48,s),false);
  }
});
