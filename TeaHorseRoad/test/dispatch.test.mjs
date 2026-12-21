import test from 'node:test';
import assert from 'node:assert/strict';
import { canChange, canRepair, driveLeg, loadStageData, newStage, settle, statusFor } from '../src/play/dispatch.mjs';
import { spurOffset } from '../src/world/geography.mjs';

function cross(stage, start, length, speed, spur = false) {
  let event;
  for (let m = 0; m <= length; m++) {
    const s = start + m;
    const e = driveLeg(stage, 3.6 / speed, {s, kmh: speed, offset: spur ? spurOffset(s) : 0, slip: 0, depth: 0});
    if (e) event = e;
  }
  return event;
}
test('a gentle drive earns a seal only once, reversing cannot farm it', () => {
  const stage = newStage(0,30);
  assert.ok(canChange(stage));
  assert.equal(cross(stage,30,230,36).won,true);
  assert.ok(!canChange(stage));
  assert.equal(cross(stage,80,220,36),undefined);
  assert.deepEqual(stage.seals,['初行']);
  assert.deepEqual(settle(stage,72),{reward:80,bonus:18,seals:1,earned:80});
});
test('the marked trail and main path rejoin, only sustained trail driving earns the optional seal', () => {
  const trail = newStage(0,460), road = newStage(0,460);
  assert.equal(spurOffset(430),0); assert.equal(spurOffset(580),15); assert.equal(spurOffset(730),0);
  assert.equal(cross(trail,460,220,30,true).won,true);
  assert.equal(cross(road,460,220,30),undefined);
  assert.equal(trail.condition,100);
  assert.deepEqual(road.seals,[]);
});
test('rush expires gracefully and rough driving costs the porcelain premium', () => {
  const stage = newStage(1,1646);
  stage.contract = 'rush';
  assert.equal(statusFor(stage).timeLeft,153);
  assert.equal(settle(stage,72).bonus,38);
  stage.seconds = 154;
  assert.equal(settle(stage,72).bonus,0);
  stage.contract = 'silk';
  assert.equal(settle(stage,72).bonus,44);
  for (let i=0;i<120;i++) driveLeg(stage,1/30,{s:1650,kmh:56,offset:12,slip:.67,depth:0});
  assert.ok(stage.condition < 94);
  assert.equal(settle(stage,72).bonus,0);
});
test('checkpoint snapshot is independent of the active journey and compatible with old saves', () => {
  const old = loadStageData(null,1,1646);
  assert.equal(old.station,1);
  const copy = loadStageData(old,1,1646);
  copy.seals.push('穿峡');
  assert.equal(old.seals.length,0);
  assert.equal(loadStageData({...old,contract:'missing'},1,1646).contract,'tea');
});

test('the post never offers a repair for displayed 100% or an insufficient balance', () => {
  const stage = newStage(1,1650);
  stage.condition = 99.998;
  assert.equal(statusFor(stage).condition,100);
  assert.equal(canRepair(stage,70),false);
  stage.condition = 98.99;
  assert.equal(canRepair(stage,15),false);
  assert.equal(canRepair(stage,16),true);
});

test('only a driver who took the fork receives a forward-only strip at the post',()=>{
  for(const [speed,on,reason] of [[38,false,null],[56,true,2],[20,true,0],[8,true,3]]){
    const s=newStage(0,460);
    cross(s,460,150,speed,on);
    const before=s.metres;
    cross(s,495,104,32,true);
    assert.equal(s.metres,before);
    cross(s,610,60,speed,on);
    const bill=settle(s,72);
    if(reason===null){assert.ok(!bill.trail);continue;}
    assert.equal(bill.trail.reason,reason);
    assert.equal(bill.trail.won,reason===0);
    assert.equal(bill.trail.strip.length,17);
    assert.equal(bill.trail.metres,reason===0?170:0);
  }
  const stage=newStage(0,460);
  cross(stage,460,59,36,true);
  cross(stage,519,155,36,false);
  assert.equal(stage.receipt.reason,1);
  assert.equal(stage.receipt.at,515);
});
