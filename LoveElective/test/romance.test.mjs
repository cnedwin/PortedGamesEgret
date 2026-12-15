import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.mjs';
import { HEROINE_IDS } from '../src/data/cast.mjs';
import { closeness, confession, decide } from '../src/romance.mjs';
import { respond, remember } from '../src/bonds.mjs';
import { meetingAction, offerMeeting } from '../src/life.mjs';

function seed(id) {
  const s=sim.newGame();
  sim.finishChapter(s,id,1);
  sim.finishChapter(s,id,2);
  s.girls[id].aff=60;
  respond(s,id,'post',0);
  offerMeeting(s,id);
  meetingAction(s,id,'yes');
  sim.sleep(s);
  meetingAction(s,id,'meet',1);
  respond(s,id,'call',1);
  respond(s,id,'secret',0);
  return s;
}
test('Qingge can ask first. Accept, defer and reconnect branch from exactly the same term',()=>{
  const base=seed('qingge');
  const copy=sim.deserialize(sim.serialize(base));
  assert.equal(closeness(base,'qingge').action,'answer');
  assert.match(JSON.stringify(confession('qingge','answer',base)),/星期三/);
  assert.ok(decide(base,'qingge','answer',0));
  assert.ok(decide(base,'qingge','confirm',0));
  assert.equal(sim.deserialize(sim.serialize(base)).partner,'qingge');
  assert.equal(closeness(base,'qingge').stage,6);
  assert.ok(decide(copy,'qingge','answer',1));
  assert.equal(closeness(copy,'qingge').action,'pause');
  sim.sleep(copy);
  assert.ok(decide(copy,'qingge','reconnect',1));
  assert.equal(closeness(copy,'qingge').action,'tell');
  assert.equal(copy.partner,undefined);
});
test('All seven seniors have a distinct confession. Jealousy requires a conversation',()=>{
  const distinct=new Set();
  for(const id of HEROINE_IDS) {
    const s=seed(id);
    distinct.add(confession(id,'answer',s).find(r=>r[0]===id&&r[1]==='shy')[2]);
    remember(s,id,'jealous');
    assert.equal(decide(s,id,'answer',0),false);
    assert.ok(respond(s,id,'jealous',0));
    assert.ok(decide(s,id,'answer',0));
    assert.equal(decide(s,id,'confirm',1),false);
    assert.ok(decide(s,id,'confirm',0));
    assert.equal(closeness(s,id).stage,6);
    assert.ok(!decide(s,id,'confirm',0));
  }
  assert.equal(distinct.size,7);
});
test('An early confession can be turned down, without locking the existing ending',()=>{
  const s=sim.newGame(),id='qingge';
  Object.assign(s.girls[id],{met:true,chapter:4,aff:95});
  assert.equal(closeness(s,id).action,'tell');
  assert.ok(decide(s,id,'tell',0));
  assert.equal(closeness(s,id).action,'pause');
  assert.equal(sim.confess(s,id),'love');
});
