import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, sleep, applyEffect, advance, serialize, deserialize } from '../src/sim.mjs';
import { COURSES } from '../src/data/electives.mjs';
import { HEROINE_IDS, HEROINES } from '../src/data/cast.mjs';
import { enroll, attend, classNotice, lessonStatus, normalizeElectives, hasProject, project, section,
  courseIds, evaluate, rules, recipes, cuts, frames, predictions, relayX, beatX, tempos, melodies } from '../src/electives.mjs';

const semester={applyEffect,advance};
const signup=(a='qingge',b='linxia')=>{
  const s=newGame();
  assert.ok(enroll(s,[a,b]));
  return s;
};
test('seven course partners, three bilingual assignments and responses per subject',()=>{
  assert.deepEqual(courseIds,HEROINE_IDS);
  for(const course of Object.values(COURSES)){
    assert.equal(course.lessons.length,3);
    for(const l of course.lessons){
      for(const txt of [l.name,l.question,...l.answers,...l.replies,...course.project]){
        assert.equal(txt.length,2);
        assert.match(txt[0],/\p{Script=Han}/u);
        assert.doesNotMatch(txt[1],/\p{Script=Han}/u);
      }
    }
  }
});
test('two distinct choices for the whole term, alternate sections for conflicts',()=>{
  const s=newGame();
  assert.equal(classNotice(s),null);
  for(const bad of [[],['zhiwei','zhiwei'],['qingge'],['bad','linxia'],['qingge','linxia','bailu']])assert.equal(enroll(s,bad),false);
  assert.ok(enroll(s,['qingge','zhiwei']));
  assert.equal(enroll(s,['qingge','linxia']),false);
  assert.equal(section(s,'qingge'),0);
  assert.equal(section(s,'zhiwei'),1);
  assert.ok(classNotice(s)[0].includes('電影'));
  assert.ok(attend(s,'qingge',0,3,0,semester));
  assert.ok(classNotice(s)[1].includes('AI'));
  assert.equal(lessonStatus(s,'qingge'),'tomorrow');
  assert.equal(lessonStatus(s,'zhiwei'),'now');
});
test('normal class, make-up, fatigue and end-of-term limits',()=>{
  const s=signup(),second=signup();
  const base=s.energy;
  assert.equal(attend(s,'bailu',0,1,0,semester),null);
  assert.equal(attend(s,'qingge',2,1,1,semester),null);
  assert.equal(attend(s,'qingge',0,1,5,semester),null);
  assert.equal(s.energy,base);
  const a=attend(s,'qingge',0,3,0,semester);
  second.slot=2;
  const b=attend(second,'qingge',0,3,0,semester);
  assert.equal(a.aff,b.aff+1);
  assert.equal(s.energy,base-15);
  assert.equal(s.slot,1);
  assert.equal(s.counters.lecture,1);
  assert.equal(s.firstEvening.invited,true);
  assert.equal(attend(s,'qingge',1,1,1,semester),null);
  s.energy=14;
  assert.equal(lessonStatus(s,'linxia'),'tired');
  assert.equal(attend(s,'linxia',0,3,0,semester),null);
  Object.assign(s,{day:30,slot:3,energy:20});
  assert.ok(attend(s,'linxia',0,3,0,semester));
  assert.ok(s.finale);
  assert.equal(classNotice(s),null);
  assert.equal(attend(s,'linxia',1,3,0,semester),null);
});
test('both portfolios survive saves, classmates remember answers, no replay farming',()=>{
  for(const id of courseIds){
    for(const answer of [0,1]){
      let s=signup(id,id==='linxia'?'qingge':'linxia');
      const steps=[],stat=HEROINES[id].stat,base=s.stats[stat];
      for(let i=0;i<3;i++){
        if(i)sleep(s);
        assert.equal(hasProject(s,id),false);
        s.slot=section(s,id);
        const day=s.day,slot=s.slot;
        const r=attend(s,id,i,i+1,answer,semester);
        assert.equal(s.day*4+s.slot,day*4+slot+1);
        assert.equal(r.stat,stat);
        assert.equal(!!r.project,i===2);
        steps.push({day,slot,score:i+1,answer});
        s=deserialize(serialize(s));
        normalizeElectives(s);
        assert.deepEqual(s.electives[0].log,steps);
      }
      assert.equal(s.stats[stat]-base,9);
      assert.ok(s.girls[id].aff>0);
      assert.equal(s.girls[id].bond.spark,answer===0?6:0);
      assert.equal(s.girls[id].bond.trust,answer===0?0:3);
      assert.ok(hasProject(s,id));
      assert.deepEqual(project(s,id),{title:COURSES[id].project[answer],stars:6});
      const before=serialize(s);
      assert.equal(attend(s,id,2,3,0,semester),null);
      assert.equal(serialize(s),before);
    }
  }
});
test('legacy terms do not gain fictional classes, duplicate or future lessons are refused',()=>{
  const s=newGame();
  normalizeElectives(s);
  assert.equal(s.electives,undefined);
  s.electives=[null,{id:'qingge'}];
  normalizeElectives(s);
  assert.equal(s.electives,undefined);
  assert.ok(enroll(s,['qingge','linxia']));
  const day={day:1,slot:0,score:3,answer:0};
  s.slot=1;
  s.electives[0].log=[day,day,day];
  s.electives[1].log=[day];
  normalizeElectives(s);
  assert.equal(s.electives[0].log.length,1);
  assert.equal(s.electives[1].log.length,0);
  s.electives[1].log=[{...day,day:5}];
  normalizeElectives(s);
  assert.equal(s.electives[1].log.length,0);
  assert.equal(hasProject(s,'qingge'),false);
});
test('each exercise has a valid solution and gives feedback for a missed target',()=>{
  for(let i=0;i<3;i++){
    const best=[cuts[i],[.49,.5,.56],frames[i],melodies[i].map((key,j)=>({key,x:beatX(i,(j+.5)*tempos[i])})),rules[i],recipes[i],i];
    const missed=[[0,1,2],[0,1,.22],[1,1],[],0,[4,0,0],(i+1)%3];
    courseIds.forEach((id,k)=>{
      assert.equal(evaluate(id,i,best[k]),3,id);
      assert.ok(evaluate(id,i,missed[k])<3,id);
    });
    assert.equal(relayX(i,0),0);
    assert.ok(Math.abs(relayX(i,(1.7-i*.16)/2)-.5)<.001);
    assert.equal(new Set(predictions(i,rules[i])).size,2);
  }
});
