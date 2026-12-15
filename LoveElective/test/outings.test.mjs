import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, serialize, deserialize, sleep, finishChapter, closet } from '../src/sim.mjs';
import { stops,trips } from '../src/data/trips.mjs';
import { forecast, chanceMeeting, finishTrip, obstacle, outingStory } from '../src/outings.mjs';
import { respond, thread } from '../src/bonds.mjs';
import { HEROINE_IDS } from '../src/data/cast.mjs';

test('A new acquaintance can visit all eight locations with no progress or paid boost',()=>{
  for(const id of HEROINE_IDS) {
    let s=newGame();
    finishChapter(s,id,0);
    assert.ok(respond(s,id,'post',0));
    assert.ok(obstacle(s,id,'wheel'));
    for(const key of stops){
      const before=serialize(s);
      assert.equal(obstacle(s,id,key),null);
      assert.ok(outingStory(s,id,key).script.some(([op])=>op==='pick'));
      assert.equal(finishTrip(s,id,key,undefined),null);
      assert.equal(serialize(s),before);
      const t=trips[key];
      assert.equal(finishTrip(s,id,key,1).first,true);
      assert.equal(obstacle(s,id,key).length,2);
      assert.ok(closet(s,id).includes(t.motif+'-rosette'));
      assert.ok(closet(s,'hero').includes(t.motif+'-wrap'));
      assert.ok(finishTrip(s,id,key,0)===null);
      if (key==='lanterns') assert.equal(thread(s,id),'call');
      sleep(s);
      s=deserialize(serialize(s));
    }
    const same=s.girls[id].aff;
    assert.equal(finishTrip(s,id,'lanterns',0,3).extra,true);
    assert.equal(s.girls[id].aff,same);
    assert.equal(Object.keys(s.girls[id].trips).length,8);
    assert.equal(s.girls[id].gifted.length,8);
  }
});
test('Weather, paired clothing, cost and the rain shelter route are persistent',()=>{
  const id='linxia',s=newGame({seed:100});
  finishChapter(s,id,0);respond(s,id,'post',1);
  s.money=0;
  assert.ok(obstacle(s,id,'lanterns'));
  assert.equal(obstacle(s,id,'arcade'),null);
  s.girls[id].wear.acc=[{id:'iris-rosette'}];
  s.hero.wear.acc=[{id:'iris-wrap'}];
  assert.equal(outingStory(s,id,'arcade').extra,true);
  const place={clear:'field',rain:'gate',cloud:'cafe'}[forecast(s)];
  assert.deepEqual(chanceMeeting(s,place),chanceMeeting(deserialize(serialize(s)),place));
  assert.ok(chanceMeeting(s,place));
  s.encounterDay=s.day;
  assert.equal(chanceMeeting(s,place),undefined);
});
