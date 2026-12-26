import test from 'node:test';
import assert from 'node:assert/strict';
import { planHaul, chooseHaul, driveHaul, receipt, haulLine } from '../src/play/haul.mjs';
import { newStage, settle } from '../src/play/dispatch.mjs';

function at(order,s,kmh=25,offset=0,seconds=.1,slip=0) {
  return driveHaul(order,seconds,{s,kmh,offset,slip});
}
function offered(station=0,seed=80) {
  const o=planHaul(station,seed);
  at(o,o.open+1);
  assert.equal(o.phase,'offer');
  return o;
}
function accepted(mode,station,seed) {
  const o=offered(station,seed);
  assert.equal(chooseHaul(o,mode),true);
  assert.equal(chooseHaul(o,'rush'),false);
  at(o,o.start);
  assert.equal(o.phase,'running');
  return o;
}
function cross(o,from,to,kmh,offset=0,slip=0) {
  for(let m=from;m<=to;m++) at(o,m,kmh,offset,3.6/kmh,slip);
}

test('the journey seed selects a local customer and a safe dispatch window on all three legs',()=>{
  for(let station=0;station<3;station++){
    const cases=Array.from({length:50},(_,seed)=>planHaul(station,seed));
    assert.ok(new Set(cases.map(x=>x.kind)).size>=2);
    assert.ok(new Set(cases.map(x=>x.open)).size>5);
    assert.ok(new Set(cases.map(x=>x.end)).size>5);
    for(const o of cases){
      assert.deepEqual(planHaul(station,o.seed),o);
      assert.ok(o.open>=[270,2060,3150][station]&&o.end<[755,2760,3640][station]);
      assert.ok(o.start-o.open>=120);
      assert.ok(o.end>o.start+270);
    }
  }
  assert.deepEqual(planHaul(0),planHaul(0,0));
  assert.equal(planHaul(3,80),null);
});

test('an unanswered offer expires on progress, and a reversal or a late click cannot claim anything',()=>{
  const o=planHaul(0,80);
  assert.equal(chooseHaul(o,'rush'),false);
  at(o,o.open);
  assert.equal(chooseHaul(o,'invented'),false);
  at(o,o.start);
  assert.equal(o.phase,'skipped');
  at(o,o.open+1);
  assert.equal(chooseHaul(o,'gentle'),false);
  assert.equal(receipt(o).reward,0);
  const s=newStage(0,30);
  assert.equal(settle(s,72,0,o).reward,settle(s,72).reward);
});

test('steady delivery measures fresh metres, tolerates a short overshoot and pays at the post only',()=>{
  const o=accepted('gentle');
  cross(o,o.start,o.start+25,58);
  cross(o,o.start+26,o.start+88,24);
  const good=o.good;
  cross(o,o.start+26,o.start+88,24);
  assert.equal(o.good,good);
  assert.equal(receipt(o).reward,0);
  cross(o,o.start+89,o.end,24);
  assert.equal(o.phase,'won');
  const s=newStage(0,30), bill=settle(s,72,0,o);
  assert.equal(bill.haul.reward,10);
  assert.equal(bill.reward,78);
  assert.deepEqual(settle(s,72,0,o),bill);
  assert.equal(settle(s,0,0,o).haul.reward,0);
  assert.match(haulLine(bill.haul,false),/10/);
  assert.doesNotMatch(haulLine(bill.haul,true),/[\u3400-\u9fff]/);
});

test('leaving the road, sliding, speeding and skipping checkpoints all lose the careful premium',()=>{
  for (const [kmh,lateral,slip] of [[48,0,0],[28,40,0],[28,0,.8],[0,0,0]]) {
    const o=accepted('gentle');
    if(!kmh)at(o,o.end,0);
    else cross(o,o.start,o.end,kmh,lateral,slip);
    assert.equal(o.phase,'missed');
    assert.equal(receipt(o).reward,0);
  }
});

test('express needs a timely slow handoff on the road, not a full-speed pass or a reverse',()=>{
  for(let station=0;station<3;station++){
    const o=accepted('rush',station);
    cross(o,o.start,o.end-30,48);
    assert.equal(o.phase,'running');
    at(o,o.end-28,25,12);
    assert.equal(o.phase,'running');
    at(o,o.end-29,20);
    assert.equal(o.phase,'running');
    at(o,o.end-27,25);
    assert.equal(o.phase,'running','a single good sample cannot carry the drop');
    cross(o,o.end-26,o.end-19,24);
    assert.equal(o.phase,'won');
    assert.equal(receipt(o).reward,16);
    const frozen=receipt(o);
    at(o,o.end+10,12,0,100);
    assert.deepEqual(receipt(o),frozen);
  }
  const late=accepted('rush');
  at(late,late.start+2,0,0,late.limit+1);
  assert.equal(late.reason,'late');
  const passed=accepted('rush');
  cross(passed,passed.start,passed.end,55);
  assert.equal(passed.reason,'overshot');
  assert.equal(receipt(passed).reward,0);
});

test('a tea trail detour is valid and an express drop never asks for braking on the bridge',async()=>{
  const {spurOffset}=await import('../src/world/geography.mjs');
  const tea=accepted('gentle');
  for(let s=tea.start;s<=tea.end;s++)at(tea,s,25,spurOffset(s),3.6/25);
  assert.equal(tea.phase,'won');
  await import('../vendor/node-register.mjs');
  const {BRIDGE}=await import('../src/world/route.mjs');
  const bridge=accepted('rush',1);
  at(bridge,BRIDGE.to,38);
  assert.equal(bridge.cue,'race');
  at(bridge,bridge.end-60,38);
  assert.equal(bridge.cue,'brake');
});

test('a version-one checkpoint without haul fields keeps its seed, cargo and next pickup on reload',async()=>{
  await import('../vendor/node-register.mjs');
  const {SAVE_KEY, freshSave, freshJourney, openSave}=await import('../src/saves.mjs');
  const journey={...freshJourney([24,23,22]),station:1,startedAt:1767225600023};
  const map=new Map([[SAVE_KEY,JSON.stringify({version:1,data:{...freshSave(),journey}})]]);
  const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  const save=openSave(storage), a=save.data.journey;
  assert.deepEqual(a,journey);
  const planned=planHaul(a.station,a.haulSeed??a.startedAt);
  const done=accepted('gentle',1,a.startedAt);
  cross(done,done.start,done.end,24);
  const r=receipt(done);
  save.update(d=>{ d.journey.hauls=[r]; });
  const b=openSave(storage).data.journey;
  assert.deepEqual(b.cargo,journey.cargo);
  assert.deepEqual(b.hauls,[r]);
  assert.deepEqual(planHaul(b.station,b.haulSeed??b.startedAt),planned);
});

test('horn, seal and pickup premiums stack once without changing the primary contract',()=>{
  const o=accepted('rush');
  cross(o,o.start,o.end-33,44);
  cross(o,o.end-32,o.end-23,27);
  const stage={...newStage(0,30),calls:7,seals:['初行'],contract:'rush',seconds:145};
  const billed=settle(stage,72,0,o);
  assert.equal(billed.bonus,0);
  assert.equal(billed.reward,50+10+12+16);
  assert.equal(billed.reward-settle(stage,72).reward,16);
  assert.equal(haulLine({mode:'rush',station:-1},true),'');
});

test('express requires a sustained handoff and a real change of pace on each route',()=>{
  for(let station=0;station<3;station++)for(let seed=0;seed<24;seed++) {
    const o=accepted('rush',station,seed);
    cross(o,o.start+1,o.end,28);
    assert.equal(o.reason,'late','coasting at 28 for the entire trip cannot win');
  }
  for (const fault of ['speed','slip','reverse','stop','ditch']) {
    const o=accepted('rush');
    cross(o,o.start+1,o.end-37,48);
    cross(o,o.end-36,o.end-31,21);
    assert.equal(o.phase,'running');
    at(o,o.end-(fault==='reverse'?32:30),fault==='speed'?39:fault==='stop'?0:21,
      fault==='ditch'?15:0,.1,fault==='slip'?.9:0);
    assert.equal(o.coast,0);
    cross(o,o.end-29,o.end-26,21);
    assert.equal(o.phase,'running');
    cross(o,o.end-25,o.end-21,21);
    assert.equal(o.phase,'won');
  }
});
