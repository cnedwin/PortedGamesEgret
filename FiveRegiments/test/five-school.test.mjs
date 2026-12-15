import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ORDER, REGIMENTS, playerLoadout } from '../src/sim/regiments.mjs';
import { createFight, step, TICK } from '../src/sim/fight.mjs';
import { practiceStage } from '../src/sim/school.mjs';
import { createReplay } from '../src/sim/sparring.mjs';
import { planRoad } from '../src/sim/road.mjs';
import { selectTarget } from '../src/sim/targeting.mjs';
import { issueSupplies } from '../src/sim/expedition.mjs';
import { contactFeedback, impactWeight } from '../src/view/battle-feedback.mjs';
import { SKILL_PREPARATION } from '../src/view/effect-profiles.mjs';

const match=(hero='archer',enemy='plume',options={})=>createFight({
  hero:{...playerLoadout(hero)},foes:[{regiment:enemy}],precision:true,sparring:true,seed:42,...options
});

test('25 training pairings support mirror matches, same rules and reversed starts',()=>{
  for(const role of ORDER) for(const vs of ORDER){
    const opts={vs,place:'snow',fullKit:true,level:.74,seed:4242};
    const st=practiceStage(role,opts);
    const reverse=practiceStage(vs,{...st,vs:role});
    assert.equal(st.foes[0],vs);
    assert.equal(reverse.foes[0],role);
    assert.equal(st.gap,reverse.gap);
    assert.ok(reverse.fullKit && reverse.seed===4242 && reverse.level===.74);
    const g=match(role,vs);
    assert.ok(g.tracked);
    for(const a of g.men) {
      assert.equal(Boolean(a.horse),a.regiment==='plume');
      if(a.mounted)assert.equal(a.face,a.horse.face);
    }
  }
  assert.deepEqual(practiceStage('bad',{vs:'bad',place:'bad',level:1}),practiceStage('yulin'));
});

test('the archer cannot acquire a horse on either side even with obsolete or forced options',()=>{
  const a={regiment:'archer',mounted:true,riding:true,horse:true};
  const g=match('archer','archer',{hero:a,foes:[a]});
  const input={mount:true,call:true,arm:1};
  for(let i=0;i<120;i++)step(g,{hero:input,foe0:input});
  for(const m of g.men){
    assert.ok(m.knife);
    assert.equal(m.horse,null);
    assert.equal(m.mounted,false);
  }
});

test('a stance request waits through a flinch, with cancellation by the latest selection',()=>{
  for (const revert of [false,true]) {
    const g=match(),h=g.hero;
    h.stun=.3;
    step(g,{hero:{arm:1}});
    assert.ok(!h.knife);
    if(revert)step(g,{hero:{arm:0}});
    for(let i=0;i<36;i++)step(g,{});
    assert.equal(h.knife,!revert);
    assert.equal(h.pendingArm,null);
  }
  const g=match();g.hero.stun=1;
  step(g,{hero:{arm:1}});
  for(let i=0;i<90;i++)step(g,{});
  assert.ok(!g.hero.knife);
});

test('charge cancellation leaves no projectile, and mounted jumps cannot be repeated in the air',()=>{
  const bow=match();
  step(bow,{hero:{attack:true}});
  assert.ok(bow.hero.draw);
  step(bow,{hero:{meleeCancel:true,manualCancel:true}});
  assert.ok(!bow.hero.draw && !bow.shots.length);
  const g=match('plume','archer');
  let top=0,land=0;
  for(let i=0;i<60;i++){
    const events=step(g,{hero:{step:i===0||i===12,mount:i===19}});
    land+=events.filter(e=>e.mounted&&e.type==='land').length;
    top=Math.max(top,g.hero.horse.air);
  }
  assert.ok(top>.55 && g.hero.mounted);
  assert.equal(g.hero.horse.air,0);
  assert.equal(land,1);
});

test('replay retains independent mount, charge and projectile snapshots',()=>{
  const g=match(),r=createReplay();
  step(g,{hero:{attack:true},foe0:{step:true}});
  r.capture(g,0,0);
  for(let i=0;i<20;i++)step(g,{hero:{attack:true}});
  step(g,{});
  r.capture(g,0,0);
  const first=r.at(0),last=r.at(1);
  assert.equal(first.men[0].draw.t,0);
  assert.notEqual(first.men[1].horse.air,g.men[1].horse.air);
  assert.equal(last.shots.length,1);
  const z=last.shots[0].z;
  step(g,{});
  assert.notEqual(g.shots[0].z,z);
  assert.equal(last.shots[0].z,z);
});

test('cycle stays with the selected foe through a crossing and skips reserves and fallen rivals',()=>{
  const g=match('yulin','tiger',{foes:[{regiment:'archer'},{regiment:'tiger'},{regiment:'plume',wakeZ:-2}]});
  const [,a,b]=g.men;
  assert.equal(selectTarget(g,a.id,true),b);
  a.z=g.hero.z;
  assert.equal(selectTarget(g,b.id),b);
  assert.equal(selectTarget(g,b.id,true),a);
  b.alive=false;
  assert.equal(selectTarget(g,b.id),a);
  a.alive=false;
  assert.equal(selectTarget(g,a.id),null);
});

test('supplies are scoped to one pass and first casts cannot keep their discount',()=>{
  const g=match('yulin','archer',{exit:{x:0,z:-5,r:1}});
  const h=g.hero;
  issueSupplies(g,'tempo');
  issueSupplies(g,'spirit');
  assert.equal(h.rage,0);
  step(g,{hero:{skill:0}});
  assert.deepEqual(h.quickSkills,[false,true]);
  assert.ok(h.cool[0]>TICK);
  const ordinary=match();
  issueSupplies(ordinary,'spirit');
  assert.equal(ordinary.hero.rage,0);
});

test('every selectable profession skill has a distinct preparation and exchanges coalesce only their own chip',()=>{
  const ids=ORDER.flatMap(r=>REGIMENTS[r].skills);
  assert.equal(new Set(ids.map(id=>SKILL_PREPARATION[id]?.shape).filter(Boolean)).size,ids.length);
  const hit={type:'hit',by:'hero',who:'foe0',line:'R',graze:true,actionId:2};
  const shield={...hit,type:'block'};
  assert.ok(!contactFeedback(hit,[hit,shield]));
  assert.ok(contactFeedback(hit,[hit,{...shield,actionId:1}]));
  assert.ok(impactWeight('vanguard',{}).hold>impactWeight('tiger',{}).hold);
});

test('all road loadouts match the card, with fresh mission data each time',()=>{
  for(const r of ORDER){
    const road=planRoad(r);
    for(const st of road.slice(0,4)) assert.deepEqual(st.units.map(m=>m.regiment),st.foes);
    road[0].units[0].skills.length=0;
    assert.equal(planRoad(r)[0].units[0].skills.length,2);
  }
});
