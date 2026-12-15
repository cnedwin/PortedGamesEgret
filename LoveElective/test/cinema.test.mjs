import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from '../src/sim.mjs';
import { earned, parseFilm, filmId } from '../src/cinema.mjs';
import { createMemoryScenes } from '../src/memory-scenes.mjs';
import { HEROINE_IDS } from '../src/data/cast.mjs';

test('every memory has a unique key, earned by the matching senior only',()=>{
  const s=newGame();
  const keys=new Set();
  for(const id of HEROINE_IDS){
    for(let i=0;i<8;i++){
      keys.add(filmId(id,i));
      assert.deepEqual(parseFilm(filmId(id,i)),{girl:id,index:i});
    }
    assert.deepEqual(earned(s,id),[]);
    Object.assign(s.girls[id],{bond:{called:3,kept:4,secret:4},chapter:4});
    assert.deepEqual(earned(s,id),[0,1,2,5].map(i=>filmId(id,i)));
  }
  assert.equal(keys.size,56);
  for(const key of ['highlight-anya-0','highlight-bailu-8','qingge-0'])assert.equal(parseFilm(key),null);
});

test('films survive term change and a failed write can be retried without rewriting the active save',()=>{
  const store=new Map(),s=newGame();
  let fail=true,count=0;
  const create=()=>createMemoryScenes(k=>store.get(k),(k,v)=>{if(fail)return false;store.set(k,v);count++;return true;});
  const scenes=create(),key=filmId('qingge',5);
  s.girls.qingge.chapter=4;
  s.girls.qingge.bond={kept:1};
  assert.equal(scenes.collect(s),false);
  assert.equal(scenes.contains(key),false);
  fail=false;
  assert.equal(scenes.collect(s),true);
  scenes.collect(s);
  assert.equal(count,1);
  const copy=create().read(key);
  copy.girls.qingge.aff=99;
  assert.notEqual(s.girls.qingge.aff,99);
  assert.notEqual(create().read(key).girls.qingge.aff,99);
  assert.equal(create().read(filmId('tangmi',5)),null);
});
