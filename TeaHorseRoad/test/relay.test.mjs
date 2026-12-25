import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newStage, settle, driveLeg, loadStageData } from '../src/play/dispatch.mjs';
import { answerCall, relayCue, relayReward, relayPrompt, CALLS } from '../src/play/relay.mjs';

function drive(stage, s, speed=36) {
  driveLeg(stage, .1, {s, kmh: speed, offset: 0, slip: 0, depth: 0});
}

test('three optional calls require changing pace and pay a single combo at the next post', () => {
  const stage = newStage(0,30);
  assert.equal(answerCall(stage, 30, 30, 0), 0);
  for (const [i, speed] of [28, 41, 29].entries()) {
    const s=CALLS[i].s;
    drive(stage,s,speed);
    assert.equal(relayCue(stage,s,speed,1).state, 'honk');
    assert.equal(answerCall(stage,s,speed,1), i===2?6:2);
    assert.equal(answerCall(stage,s,speed,1), 0);
  }
  assert.equal(relayReward(stage),10);
  assert.equal(relayCue(stage,250,29,0),null);
  assert.deepEqual(settle(stage,72),{relay:10,reward:78,bonus:18,seals:0,earned:78});
  const next=newStage(1,1646,stage);
  assert.equal(relayReward(next),0);
  assert.equal(settle(next,72).reward,68);
});

test('old saves, reversals, missed signs and leaving the road do not grant extra vouchers', () => {
  const old = loadStageData(newStage(0,30),0,30);
  for (const [speed, distance, reason] of [[-25,0,'slow'],[14,0,'slow'],[46,0,'fast'],[32,7,'road']]) {
    assert.equal(relayCue(old,100,speed,distance).state,reason);
    assert.equal(answerCall(old,100,speed,distance),0);
  }
  drive(old,116);
  assert.equal(answerCall(old,100,33,0),0);
  drive(old,170);
  assert.equal(answerCall(old,170,35,1),2);
  drive(old,261);
  assert.equal(answerCall(old,240,27,0),0);
  assert.equal(settle(old,72).relay,2);
});

test('the prompt teaches the correct input and uses the exact physical limits', () => {
  for (const {s,min,max} of CALLS) {
    const stage = newStage(0,s-20);
    const approach=relayCue(stage,s-20,max,0);
    assert.match(relayPrompt(approach,false,false),new RegExp(min+'–'+max));
    for (const speed of [min,max]) {
      const active=relayCue(stage,s-19,speed,0);
      assert.match(relayPrompt(active,false,true),/点喇叭/);
      assert.match(relayPrompt(active,true,false),/H or Y/);
    }
  }
});
