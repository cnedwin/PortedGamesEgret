import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, deserialize, serialize, sleep, chat, finishChapter } from '../src/sim.mjs';
import { bond, respond, thread, unread, remember } from '../src/bonds.mjs';
import { threadScript } from '../src/story/after-class.mjs';
import { HEROINE_IDS } from '../src/data/cast.mjs';

test('A shared invitation survives a save, falls overdue and can be repaired once', ()=>{
  const id='linxia', s=newGame();
  assert.equal(thread(s,id),'meet');
  finishChapter(s,id,1);
  assert.deepEqual(unread(s),[id]);
  assert.equal(respond(s,id,'post',0),true);
  assert.equal(respond(s,id,'post',0),false);
  sleep(s);
  const t=deserialize(serialize(s));
  assert.equal(thread(t,id),'promised');
  sleep(t);
  assert.equal(thread(t,id),'missed');
  assert.equal(respond(t,id,'missed',0),true);
  assert.equal(respond(t,id,'missed',0),false);
  assert.equal(thread(t,id),'call');
  assert.equal(thread(s,id),'promised');
});

test('Every route supports a promise, call, confidence, anniversary and a private repair',()=>{
  for(const id of HEROINE_IDS) {
    const s=newGame();
    finishChapter(s,id,1);
    const step=type=>{
      assert.equal(thread(s,id),type);
      assert.equal(threadScript(s,id,type).at(-1)[1].length,2);
      assert.ok(respond(s,id,type,0));
    };
    step('post');
    remember(s,id,'excursion');
    step('call');
    step('secret');
    assert.equal(bond(s,id).nickname,true);
    remember(s,id,'jealous');
    step('jealous');
    for(let i=0;i<7;i++)sleep(s);
    step('week');
    assert.equal(thread(deserialize(serialize(s)),id),'quiet');
    assert.equal(s.girls[id].aff,0);
  }
});

test('No forced romantic commitment and no new fields in untouched legacy saves',()=>{
  const s=newGame(),id='bailu';
  assert.equal(deserialize(serialize(s)).girls[id].bond,undefined);
  finishChapter(s,id,1);
  chat(s,id,'steady');
  respond(s,id,'post',1);
  sleep(s);
  assert.equal(thread(s,id),'call');
  respond(s,id,'call',1);
  assert.equal(thread(s,id),'secret');
  respond(s,id,'secret',1);
  assert.equal(bond(s,id).nickname,false);
  assert.ok(bond(s,id).ease>bond(s,id).spark);
});
