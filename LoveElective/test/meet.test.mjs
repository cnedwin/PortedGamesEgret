import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.mjs';
import { HEROINE_IDS } from '../src/data/cast.mjs';
import { nextMeeting, plan, meetingAction, moment, offerMeeting, togetherCount } from '../src/life.mjs';
import { finishTrip, outingStory } from '../src/outings.mjs';
import { stops } from '../src/data/trips.mjs';

test('Qingge initiates the seven-minute meeting. Arriving early remembers her last call',()=>{
  const s=sim.newGame(),id='qingge';
  sim.finishChapter(s,id,1);
  sim.sleep(s);
  assert.equal(nextMeeting(s),id);
  assert.equal(meetingAction(s,id,'yes'),true);
  assert.equal(meetingAction(s,id,'meet'),false);
  sim.sleep(s);
  const t=sim.deserialize(sim.serialize(s));
  t.girls[id].bond={called:2,callReply:1};
  assert.match(JSON.stringify(moment(t,id)),/講稿/);
  assert.ok(meetingAction(t,id,'meet'));
  assert.equal(plan(t,id).early,true);
  assert.equal(togetherCount(t),1);
  assert.equal(meetingAction(t,id,'meet'),false);
});

test('Only an accepted, elapsed plan needs repair. Silent declines do not',()=>{
  for(const id of HEROINE_IDS){
    const s=sim.newGame();
    sim.finishChapter(s,id,1);
    assert.ok(offerMeeting(s,id));
    const other=sim.deserialize(sim.serialize(s));
    assert.ok(meetingAction(s,id,'yes'));
    sim.sleep(s);sim.sleep(s);sim.sleep(other);sim.sleep(other);
    assert.equal(plan(s,id).status,'missed');
    assert.equal(plan(other,id).status,'later');
    assert.ok(meetingAction(s,id,'mend'));
    assert.ok(offerMeeting(s,id,'gate'));
    sim.sleep(s);
    assert.equal(plan(s,id).place,'gate');
    assert.ok(meetingAction(s,id,'meet'));
  }
});
test('All outings, including repeat visits, count once in the term review',()=>{
  const s=sim.newGame(),id='qingge';
  sim.finishChapter(s,id,1);
  for(const key of [...stops,stops[0]]){
    assert.ok(finishTrip(s,id,key,1));
    sim.sleep(s);
  }
  assert.equal(togetherCount(s),9);
  delete s.counters.outing;
  assert.equal(togetherCount(s),8);
  assert.ok(!JSON.stringify(outingStory(s,id,'lanterns',0)).includes('撈到的可以'));
});
