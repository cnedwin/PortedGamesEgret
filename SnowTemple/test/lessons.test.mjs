import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createLessons } from '../src/lessons.mjs';

test('combat tips are contextual and only shown once per run', () => {
  const lesson = createLessons();
  assert.equal(lesson({ type: 'pickup' }), null);
  assert.match(lesson({ type: 'stage', stage: 'yard' }), /格挡/);
  assert.equal(lesson({ type: 'stage', stage: 'yard' }), null);
  assert.match(lesson({ type: 'parry' }), /回马枪/);
  assert.equal(lesson({ type: 'block' }), null);
  assert.equal(lesson({ type: 'parry' }), null);
});

test('successful counters suppress obsolete counter instructions', () => {
  const lesson = createLessons();
  lesson({ type: 'riposte' });
  assert.equal(lesson({ type: 'block' }), null);
  assert.match(lesson({ type: 'guardBreak' }), /气力/);
  assert.equal(lesson({ type: 'guardBreak' }), null);
  assert.match(lesson({ type: 'stage', stage: 'boss' }), /闪避/);
});

test('a guard-breaking block does not teach an unavailable counter or consume its reminder', () => {
  const lesson = createLessons();
  assert.equal(lesson({ type: 'block' }, false), null);
  assert.match(lesson({ type: 'guardBreak' }, false), /气力/);
  assert.match(lesson({ type: 'block' }, true), /回马枪/);
});

test('on-screen combat hints identify their action and stay short enough for touch play', () => {
  const lesson = createLessons({ structured: true });
  const hints = [
    lesson({ type: 'stage', stage: 'yard' }),
    lesson({ type: 'parry' }),
    lesson({ type: 'guardBreak' }),
    lesson({ type: 'stage', stage: 'boss' })
  ];
  assert.deepEqual(hints.map(({ action }) => action), ['guard', 'attack', null, 'dodge']);
  assert.ok(hints.every(({ text }) => text.length <= 24));
  assert.match(hints[3].text, /斜纹/);
});

import { createCounterCoach } from '../src/lessons.mjs';
import { HERO } from '../src/rules/tune.mjs';

test('Only two missed distinct windows earn one demonstration, followed by one button cue',()=>{
  const c=createCounterCoach(),game={time:0,hero:{counter:0,state:'guard'},foes:[],shots:[]};
  const block=type=>{c.event({type},true);game.hero.counter=type==='block'?HERO.guard.counter:HERO.guard.counterParry;c.step(game,false);};
  const expire=()=>{game.hero.counter=0;c.step(game,false);};
  block('block');block('parry');expire();assert.equal(c.misses,1);
  c.event({type:'block'},false);c.event({type:'guardBreak'});expire();
  assert.equal(c.misses,1);
  game.foes=[{state:'windup'}];block('parry');expire();
  assert.equal(c.phase,'waiting');game.foes=[];assert.equal(c.step(game,true),'waiting');
  assert.equal(c.step(game,false),'show');
  game.time=4;assert.equal(c.step(game,false),'armed');
  block('block');assert.equal(c.phase,'key');
  expire();block('block');expire();assert.equal(c.phase,'done');
  assert.equal(HERO.guard.counter,.85);
});
test('Success and voluntary skip silence follow-up coaching',()=>{
  for(const action of ['riposte','skip']){
    const c=createCounterCoach();
    if(action==='skip')c.skip();else c.event({type:action},false);
    for(let i=0;i<4;i++) {
      c.event({type:'parry'},true);
      assert.equal(c.step({hero:{counter:0}}),action==='skip'?'done':'mastered');
    }
  }
});
