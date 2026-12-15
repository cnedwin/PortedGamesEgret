import test from 'node:test';
import assert from 'node:assert/strict';
import { togetherCount } from '../src/life.mjs';
import { newGame, relationshipLabel, advance, sleep, serialize, deserialize, newMemories } from '../src/sim.mjs';
import { HEROINE_IDS } from '../src/data/cast.mjs';
import { TOGETHER } from '../src/data/together.mjs';
import { celebrate, pageDay, nextDate, restoreDiary, chapterScript, direction, comingHome } from '../src/partners.mjs';
import { createMemoryScenes } from '../src/memory-scenes.mjs';
import { futureScript } from '../src/story/future.mjs';
import { finishTerm } from '../src/term-receipt.mjs';

function start(id) {
  const s=newGame();s.partner=id;
  Object.assign(s.girls[id],{met:true,heart:{step:'partners',day:1}});
  return s;
}

test('six days and 64 combinations per senior lead to three homes, including overnight and reload',()=>{
  for(const id of HEROINE_IDS) {
    const rooms=new Set();
    for(let mask=0;mask<64;mask++){
      let s=start(id);
      for(let i=0;i<6;i++){
        const answer=mask>>i&1;
        const log=s.girls[id].heart.diary??[];
        const script=chapterScript(TOGETHER[id][i],id,log);
        if(i)assert.notDeepEqual(script[3],TOGETHER[id][i].script[3]);
        while(nextDate(s,id)==='waiting'&&!s.finale)sleep(s);
        assert.equal(nextDate(s,id),i);
        assert.equal(celebrate(s,id,i,answer,advance),true);
        assert.equal(celebrate(s,id,i,answer,advance),false);
        assert.equal(nextDate(s,id),i<5?'waiting':'complete');
        sleep(s);
      }
      s=deserialize(serialize(s));
      assert.equal(nextDate(s,id),'complete');
      const room=direction(s.girls[id].heart.diary);
      assert.ok(futureScript(s,id).some(([op,arg])=>op==='bg'&&arg==='room-'+room));
      rooms.add(room);
    }
    assert.equal(rooms.size,3);
  }
});

test('shared outings advance the diary and a late start still fits six dates',()=>{
  const s=start('linxia');
  celebrate(s,'linxia',0,0,advance);
  assert.equal(pageDay(s,'linxia'),3);
  s.girls.linxia.trips={coast:{}};
  assert.equal(pageDay(s,'linxia'),2);
  const late=start('wanqing');
  late.day=late.girls.wanqing.heart.day=25;
  for(let i=0;i<6;i++){
    assert.ok(celebrate(late,'wanqing',i,0,advance));
    sleep(late);
  }
  assert.ok(late.finale);
});

test('old terms and corrupt diaries cannot borrow a partner or skip an episode',()=>{
  const s=start('qingge');
  assert.equal(nextDate(s,'bailu'),'locked');
  assert.equal(celebrate(s,'qingge',1,0,advance),false);
  assert.equal(celebrate(s,'qingge',0,-1,advance),false);
  s.girls.qingge.heart.diary=[{day:1,answer:0},{day:1,answer:1},{}];
  restoreDiary(s);
  assert.deepEqual(s.girls.qingge.heart.diary,[{day:1,answer:0}]);
  assert.deepEqual(comingHome(s,'qingge'),[]);
  delete s.partner;
  assert.equal(nextDate(deserialize(serialize(s)),'qingge'),'locked');
});

test('last evening retains its letter across the term receipt and leaves the next term clean',()=>{
  const s=start('linxia');
  for(let i=0;i<5;i++){
    while(nextDate(s,'linxia')==='waiting'&&!s.finale)sleep(s);
    assert.ok(celebrate(s,'linxia',i,i%2,advance));
  }
  s.day=30;s.slot=3;
  assert.equal(celebrate(s,'linxia',5,1,advance),true);
  assert.equal(s.finale,true);
  const db=new Map(),create=()=>createMemoryScenes(k=>db.get(k),(k,v)=>!!db.set(k,v));
  const game={state:s,memories:newMemories(),save:()=>true,saveMemories:()=>true,memoryScenes:create(),clearSave(){}};
  assert.ok(finishTerm(game,'linxia','love',['future-linxia','highlight-linxia-7']));
  assert.equal(game.memories.postcard.id,'linxia');
  assert.equal(game.memories.postcard.room,3);
  assert.equal(togetherCount(s),6);
  assert.deepEqual(relationshipLabel(s,s.girls.linxia),['戀人','Partners']);
  const old=create().read('future-linxia');
  assert.deepEqual(comingHome(old,'linxia'),comingHome(s,'linxia'));
  assert.equal(comingHome(newGame(),'linxia').length,0);
  assert.ok(create().read('highlight-linxia-7'));
});
