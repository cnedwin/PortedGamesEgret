import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newLog, offer, settle, validLog } from '../src/sim/career.mjs';
import { createVoyage, stepVoyage } from '../src/sim/naval.mjs';
import { muster } from '../src/sim/strait.mjs';
import { liftCrew, outfit, rescueTarget, signOrders, commissionSilver } from '../src/sim/commissions.mjs';

function start(style) {
  const v = createVoyage([{kind:'sloop'}]);
  muster(v,'zh',style);
  return v;
}

test('a rescue requires 75 consecutive ticks at half sail within the marked radius',()=>{
  const v=start(1), q=v.ships[0], h=rescueTarget(v);
  Object.assign(q,{x:h.x,z:h.z+12,sail:0.5});
  const step=()=>liftCrew(v,1/60);
  for(let i=0;i<74;i++) step();
  assert.ok(!h.saved);
  q.sail=1;
  step();
  assert.equal(h.progress,0);
  q.sail=0.5;
  for(let i=0;i<76;i++) step();
  assert.equal(rescueTarget(v),null);
  assert.equal(v.events.filter(e=>e.type==='rescue').length,1);
});

test('a rescue cannot skip to port but a blockade can sail past three intact ships',()=>{
  for (const style of [0,1,2]) {
    const v=start(style);
    Object.assign(v.ships[0],{x:v.goal.x,z:v.goal.z});
    stepVoyage(v,{dock:true});
    assert.equal(v.status,style===2?'won':'sailing');
    if(style===1){
      v.strait.rescue.saved=true;
      stepVoyage(v,{dock:true});
      assert.equal(v.status,'won');
    }
  }
});

test('fitting orders have distinct costs and do not leak into another ship or voyage',()=>{
  const v=start(0),q=v.ships[0], fresh=start(0).ships[0];
  outfit(v,1);
  assert.ok(q.mods.includes('heavy') && !fresh.mods.includes('heavy'));
  assert.ok(q.helm<fresh.helm && !v.ships[1].mods.includes('heavy'));
  const p=start(0);
  outfit(p,2);
  const g=p.ships[0];
  assert.ok(g.grapnels && g.reload>fresh.reload && g.topSpeed>fresh.topSpeed);
});

test('port pays at most one signed objective and credits manual fire rather than companion kills',()=>{
  for(const [style,seconds,captured,manual,extra] of [
    [0,77,false,0,0], [0,77,false,1,36], [0,77,true,1,68], [1,72,false,0,62],
    [2,68,false,0,54],[2,68.1,false,0,0],
  ]){
    const c=newLog(), v=start(style), gold=c.gold;
    const o={...offer(c,3,2),strait:true,kills:captured?2:3,prizes:captured?1:0};
    v.strait.manualHits=manual;
    v.strait.capturedLeader=captured;
    if(style===1) v.strait.rescue.saved=true;
    signOrders(v,o);
    assert.equal(commissionSilver(o),0);
    v.t=seconds;
    v.status='won';
    signOrders(v,o);
    assert.equal(commissionSilver(o),extra);
    const result=settle(c,o,0);
    assert.equal(result.purse,87+extra+(captured?90:0));
    assert.equal(c.gold,gold+result.purse);
    assert.ok(!settle(c,o,0) && validLog(c));
  }
});
