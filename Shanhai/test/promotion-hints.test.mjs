import assert from 'node:assert/strict';
import test from 'node:test';
import {createGame} from '../src/sim/game.mjs';
import {earnXp,promote} from '../src/sim/progression.mjs';
import {nextPromotion,promotionLabel,pathHint} from '../src/ui/paths.mjs';
import {KEY,load,save} from '../src/saves.mjs';

test('a free path appears on the correct hero at Lv.15 and again at Lv.35, never in practice',()=>{
  for(let origin=0;origin<4;origin++)for(const branch of [1,2]){
    const s=createGame(722,{origin,xp:1399,job:0});
    assert.equal(nextPromotion(s),0);
    assert.equal(promotionLabel(s,true),'');
    earnXp(s,1);
    assert.equal(nextPromotion(s),1);
    assert.equal(promotionLabel(s,false),'免费一转');
    assert.match(pathHint(s,branch,false),/免费/);
    assert.equal(nextPromotion({...s,trial:true}),0);
    assert.equal(nextPromotion({...s,hunt:{}}),0);
    assert.ok(promote(s,branch,0));
    assert.equal(nextPromotion(s),0);
    earnXp(s,1999);
    assert.equal(nextPromotion(s),0);
    earnXp(s,1);
    const child=branch*2+1;
    assert.equal(nextPromotion(s),child);
    assert.equal(promotionLabel(s,true),'Final path');
    assert.ok(promote(s,child+1,branch));
    assert.equal(promotionLabel(s,false),'');
    assert.equal(s.profile.essence,0);
  }
});

test('an old high-level save or a chest that skips levels offers the first path before a specialization',()=>{
  const s=createGame(722,{xp:1300,clears:1,essence:1});
  earnXp(s,2300);
  const slot={getItem(k){return k===KEY?this.data??null:null},setItem(k,v){this.data=v}};
  assert.ok(save(slot,s,{en:false,muted:true}));
  const {state}=load(slot);
  assert.equal(promotionLabel(state,true),'First path');
  assert.equal(nextPromotion(state),1);
  assert.ok(promote(state,2,0));
  assert.equal(nextPromotion(state),5);
  assert.equal(promotionLabel(state,false),'免费二转');
  assert.ok(promote(state,6,2));
  assert.equal(nextPromotion(state),0);
  assert.equal(state.profile.essence,1);
});
