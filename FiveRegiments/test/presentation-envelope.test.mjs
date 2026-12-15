// Test numeric presentation envelopes without a GPU or a game simulation.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createVisualPulse,noticeOpacity,decorativeEnergyEnvelope} from '../src/view/presentation-envelope.mjs';

test('one visual pulse starts immediately, decays smoothly and ends inside its original window',()=>{
  const pulse=createVisualPulse();
  const peak=2.5,duration=.12;
  assert.equal(pulse.begin(peak,duration),peak);
  let last=peak;
  for(let i=0;i<12;i++){
    const next=pulse.advance(.01);
    assert.ok(next<=last&&next>=0&&next<=peak);
    last=next;
  }
  assert.equal(last,0);
  assert.equal(pulse.advance(.1),0);
  const a=createVisualPulse(),b=createVisualPulse();
  a.begin(peak,duration);b.begin(peak,duration);
  assert.ok(Math.abs(a.advance(.07)-(b.advance(.03),b.advance(.04)))<1e-12);
});

test('new visual accents replace rather than add to one bounded light; clear leaves no afterglow',()=>{
  const pulse=createVisualPulse();
  pulse.begin(4,.10);pulse.advance(.045);
  assert.equal(pulse.begin(1.5,.15),1.5);
  assert.ok(pulse.advance(.02)<1.5);
  pulse.clear();assert.equal(pulse.advance(.001),0);
});

test('notification opacity preserves the immediate display and only eases the original short tail',()=>{
  for(const remaining of [.9,.5,.2,.18])assert.equal(noticeOpacity(remaining),1);
  const values=[.18,.135,.09,.045,0].map(noticeOpacity);
  assert.equal(values[0],1);assert.equal(values.at(-1),0);
  assert.ok(values[1]<1&&values[1]>values[2]&&values[2]>values[3]&&values[3]>0);
  assert.equal(noticeOpacity(-.1),0);
  assert.equal(noticeOpacity(.9),1,'a refreshed message is legible immediately');
});

test('abstract energy unfurls and rotates within the original scale, opacity and lifetime envelope',()=>{
  for(const shape of ['halo','flare']){
    const out={},start={...decorativeEnergyEnvelope(0,.3,shape,out)};
    assert.equal(decorativeEnergyEnvelope(0,.3,shape,out),out,'reuse the same sample storage');
    assert.equal(start.yaw,0);assert.equal(start.opacity,1);
    const mid={...decorativeEnergyEnvelope(.14,.3,shape,out)};
    const end={...decorativeEnergyEnvelope(.3,.3,shape,out)};
    assert(Math.abs(mid.yaw)>.12,'a distinctly visible rotation during the animation');
    assert(Math.abs(end.yaw-mid.yaw)>.04,'rotation continues smoothly before settling');
    const axis=shape==='halo'?'scaleX':'scaleY';
    assert(start[axis]/start.scale<mid[axis]/mid.scale);
    assert.equal(end[axis],end.scale);
    assert.equal(end.opacity,0);
    for(let i=0;i<=60;i++){
      const t=i/60,s=decorativeEnergyEnvelope(t*.3,.3,shape,out),q=1-t;
      assert(Math.abs(s.opacity-q*q*(3-2*q))<1e-12,'do not increase opacity');
      for(const k of ['scaleX','scaleY','scaleZ'])assert(s[k]>0&&s[k]<=s.scale+1e-12);
      assert(s.scale<=1.14+1e-12,'do not increase the existing radius limit');
    }
    const last=decorativeEnergyEnvelope(.299,.3,shape,{});
    assert(Math.abs(end.yaw-last.yaw)<.001,'the ornamental rotation settles at its end');
  }
});
