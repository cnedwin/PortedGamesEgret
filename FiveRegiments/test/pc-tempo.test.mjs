import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFight, step, TICK } from '../src/sim/fight.mjs';
import { createCameraRig } from '../src/view/camera.mjs';

function rig(role='yulin') {
  const g = createFight({hero:{regiment:role,at:[0,0]}, foes:[{regiment:'tiger',at:[0,7]}],
    precision:true,buffered:true,buffer:.1});
  const send = (keys={}) => step(g,{hero:{...keys,skillGuardCancel:true,recoveryHandoff:true}});
  const h=g.hero;
  if(role==='plume'){
    send({mount:true});
    for(let i=0;i<65;i++)send();
  }
  if(role==='archer')send({arm:1});
  return {send,h,g};
}

function nearEnd(role, ticks) {
  const {send,h,g}=rig(role);
  send({meleeDown:true,meleeUp:true,meleeRelease:true,meleeDirection:'R',meleeLine:'R'});
  for(let i=0;i<90;i++){
    const a=h.act;
    if(a?.struck && a.recover - (a.t - a.strikeAt) <= TICK*ticks+1e-6)return {send,h,g};
    send();
  }
  throw Error('recovery window not reached');
}

for(const role of ['yulin','tiger','vanguard','plume','archer']){
  test(role+' accepts one late skill press at the first free tick without truncating recovery',()=>{
    const {send,h}=nearEnd(role,4);
    const ended=h.act.strikeAt+h.act.recover,act=h.act;
    const events=send({skill:0});
    assert.equal(h.act,act);
    for(let i=0;i<14;i++)events.push(...send());
    assert.ok(act.t>=ended);
    assert.equal(events.filter(e=>e.type==='skill'&&e.who==='hero').length,1);
    assert.equal(h.act?.slot,0);
  });
}

test('the pending step expires, yields to new input and is dropped when control is lost',()=>{
  for(const scenario of ['inside','outside','cancel','guard','stun','upgrade']){
    const {send,h}=nearEnd('tiger',scenario==='outside'?10:5);
    const events=send({step:true});
    if(scenario==='stun')h.stun=.02;
    events.push(...send(({cancel:{meleeCancel:true},guard:{guard:true},upgrade:{skill:0}})[scenario]));
    for(let i=0;i<18;i++)events.push(...send());
    assert.equal(events.filter(x=>x.type==='step').length,scenario==='inside'?1:0,scenario);
    assert.equal(events.filter(x=>x.type==='skill').length,scenario==='upgrade'?1:0,scenario);
  }
});

test('direct third-person tracking keeps the full orbit radius and limits lock acquisition',()=>{
  const c=createCameraRig({setPosition(){},lookAt(){}});
  const opts={hero:{x:0,z:0},pitch:0,place:{posts:[]},direct:true};
  c.update(TICK,{...opts,yaw:0});
  c.update(TICK,{...opts,yaw:Math.PI});
  assert.ok(c.at[2]>3);
  let yaw=0;
  for(let i=0;i<45;i++){
    const next=c.update(TICK,{...opts,yaw,target:{x:0,z:-4}});
    assert.ok(next>=yaw&&next-yaw<.14);
    yaw=next;
  }
  assert.ok(Math.abs(yaw-Math.PI)<.02);
});

import { createExertion, accentVoice, groundVoice, visualContact } from '../src/view/battle-feedback.mjs';

test('a guard break has one physical burst and one local resonance',()=>{
  const events=['block','break','hit'].map(type=>({type,actionId:71,by:'hero',who:'foe0',broke:type==='hit'}));
  const other={type:'block',by:'hero',who:'foe1',actionId:71};
  assert.deepEqual(events.filter(e=>visualContact(e,events)),[events[1]]);
  assert.ok(visualContact(other,events));
  assert.deepEqual(events.map(e=>accentVoice(e,'county','hero')?.cue).filter(Boolean),['resonanceCourt']);
  assert.equal(accentVoice(events[1],'county','other'),undefined);
});

test('foot surfaces and fatigue voices vary without firing every frame or while on horseback',()=>{
  assert.deepEqual(['palace','snow','peach','county'].map(groundVoice),['stoneStep','snowStep','leafStep',undefined]);
  const breath=createExertion(),{h}=rig();
  assert.equal(breath(h,0),undefined);
  h.st = h.maxSt*.1;
  assert.equal(breath(h,.1).cue,'breathOut');
  assert.equal(breath(h,.2),undefined);
  assert.equal(breath(h,1.5).cue,'breathIn');
  assert.equal(breath({...h,mounted:true},3),undefined);
});

test('manual braking stops drift, with the same top speed and no extra stamina cost',()=>{
  for (const role of ['yulin','tiger']) {
    const manual=rig(role), other=rig(role);
    const run={move:[0,1],face:0,sprint:true};
    for(let i=0;i<40;i++){
      manual.send(run);
      step(other.g,{hero:run});
      if (i===1) assert.ok(manual.h.vz>other.h.vz);
    }
    assert.ok(Math.abs(manual.h.vz-other.h.vz)<.001);
    assert.equal(manual.h.st,other.h.st);
    const z=manual.h.z;
    for(let i=0;i<8;i++) manual.send();
    assert.equal(manual.h.vz,0);
    assert.ok(manual.h.z-z<.12);
  }
});
