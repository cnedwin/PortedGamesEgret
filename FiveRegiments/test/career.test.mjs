import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
import { ORDER, playerLoadout } from '../src/sim/regiments.mjs';
const {openSave,freshSave,recordRun}=await import('../src/saves.mjs');
import { startTour, checkpoint, resumeList, archive, award, readKit, rememberKit, progress, badge, wear, observe, tallyForBout } from '../src/career.mjs';
import { applyRing, settleRing, pickRing } from '../src/sim/ring.mjs';
import { createFight } from '../src/sim/fight.mjs';

const stats = {score:1800,time:30,healthLeft:.68,deflects:1,broken:1,taken:3};
const start=(type='road',regiment='tiger',extra={})=>startTour(type,playerLoadout(regiment),{seed:734,...extra});
const reload = data => resumeList(JSON.parse(JSON.stringify(data)));
test('legacy records and optional talent choices survive career writes and reopening',()=>{
  const memory=new Map(), storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
  const save=openSave(storage);
  const kit=playerLoadout('tiger',{skills:['mist','spin'],talents:[]});
  save.update(d=>{recordRun(d,'tiger','yi');rememberKit(d,kit);checkpoint(d,startTour('road',kit,{seed:33}));});
  kit.skills.pop();
  const data=openSave(storage).data;
  assert.deepEqual(data.marks,{tiger:'yi'});
  assert.deepEqual(readKit(data,'tiger').skills,['mist','spin']);
  assert.deepEqual(reload(data)[0].loadout.talents,[]);
  assert.equal(readKit(data,'vanguard'),undefined);
  assert.equal(progress(data,'tiger').merit,0);
});
test('road, expedition difficulty and series coexist, retaining seed, tally and supplies',()=>{
  const d=freshSave(), r=start(), x=start('expedition'), s=start('series','archer',{place:'bamboo',foe:'plume'});
  r.at=2;r.scores=[1000,930];
  checkpoint(d,r);
  x.scores=[2300];x.at=1;x.stages[1].supplies='spirit';checkpoint(d,x);
  s.series.wins=1;s.at=1;checkpoint(d,s);
  const [series,camp,road]=reload(d);
  assert.equal(series.stages[1].place,'snow');assert.equal(series.series.wins,1);
  assert.equal(camp.stages[1].supplies,'spirit');assert.deepEqual(road.scores,[1000,930]);
  assert.deepEqual(road.stages,r.stages);
  checkpoint(d,start('expedition','tiger',{veteran:true}));
  assert.equal(reload(d).length,4);
  archive(d,road);
  assert.deepEqual(reload(d).map(o=>o.type),['expedition','series','expedition']);
});
test('pending supplies survive refresh without replaying victory or double-counting merit',()=>{
  const d=freshSave(), x=start('expedition');x.scores.push(stats.score);
  const receipt=award(d,x,stats,{},true,false);
  checkpoint(d,x,{stats,receipt});
  const [resumed]=reload(d);
  assert.equal(resumed.pending.stats.score,stats.score);
  assert.equal(resumed.pending.receipt.gain,receipt.gain);
  resumed.at++;resumed.stages[1].supplies='tempo';checkpoint(d,resumed);
  assert.equal(reload(d)[0].pending,undefined);
  assert.equal(progress(d,'tiger').wins,1);
  assert.equal(progress(d,'tiger').merit,receipt.gain);
});
test('a ring interrupted between win and reward rebuilds its private bout identity',()=>{
  const d=freshSave(), r=start('ring','yulin'), ring=r.ring;
  const fight=x=>createFight({hero:x.loadout,foes:x.stages[x.at].units});
  const g=fight(r); assert.ok(applyRing(ring,g));g.over='won';g.hero.hp=g.hero.maxHp*.15;
  assert.ok(settleRing(ring,g,1111));
  checkpoint(d,r,{stats});
  const [again]=reload(d);assert.equal(again.ring.hp,.5);assert.equal(again.ring.score,1111);
  assert.ok(pickRing(again.ring,'tempo'));again.at++;checkpoint(d,again);
  const [next]=reload(d); assert.deepEqual(next.ring.perks,['tempo']);assert.equal(next.ring.choosing,false);
  assert.deepEqual(next.stages,r.stages);
  const testFight=fight(next), base=testFight.hero.maxSt;
  assert.ok(applyRing(next.ring,testFight));assert.equal(testFight.hero.maxSt,Math.round(base*1.12));
  assert.equal(settleRing(next.ring,g),false);
});
test('corrupt optional slots are isolated, units are always rebuilt from rules',()=>{
  const d=freshSave();checkpoint(d,start());checkpoint(d,start('ring'));
  d.tours[0].ring.perks=['nope'];d.tours[1].stages=[{health:100}];
  assert.equal(reload(d).length,1);assert.equal(reload(d)[0].stages[0].health,1);
  for(const value of [null,{},-1,[],{type:'road',regiment:'constructor'}, {loadout:{skills:5}}]){
    assert.deepEqual(reload({...d,tours:[value]}),[]);
  }
});
test('the five signature challenges unlock different wearable seals without changing combat stats',()=>{
  for(const id of ORDER){
    const d=freshSave(),run=start('road',id),before=structuredClone(run.loadout);
    const t=tallyForBout(), hero={id:'hero',mounted:true};
    for(let i=0;i<3;i++){
      observe(t,{type:'hit',who:'foe',by:'hero',damage:100,skill:'down',arrow:true},hero,i*.4);
      observe(t,{type:'block',who:'hero'},hero,i*.4);
    }
    assert.equal(wear(d,id,'signature'),false);
    assert.equal(award(d,run,stats,t,false,false),null);
    const receipt=award(d,run,stats,t,true,false);
    assert.ok(receipt.unlocked.includes('signature'),id);
    assert.ok(wear(d,id,'signature'));assert.equal(badge(d,id),'title_'+id);
    const second=award(d,run,stats,t,true,false);
    assert.equal(second.unlocked.length,0);assert.ok(second.gain<receipt.gain);
    assert.deepEqual(run.loadout,before);
  }
});
test('practice, unranked direct links and a failed round cannot grant anything',()=>{
  const d=freshSave();
  for(const run of [{free:true,regiment:'tiger'}, {type:'practice',regiment:'tiger'}]){
    assert.equal(award(d,run,stats,{},true,true),null);
  }
  assert.deepEqual(d,freshSave());
});

test('series rolls each field independently while keeping a reloaded bout reproducible',()=>{
  const d=freshSave(),s=start('series','tiger',{place:'county',foe:'yulin'});
  const seeds=s.stages.map(st=>st.seed);
  assert.equal(new Set(seeds).size,3);
  assert.equal(seeds[0],s.seed);
  s.series.wins=1;s.at=1;checkpoint(d,s);
  assert.deepEqual(reload(d)[0].stages.map(st=>st.seed),seeds);
});

test('other tabs can edit preferences but cannot overwrite a victory or reclaim a paid round',async()=>{
  const {campaignSave}=await import('../src/saves.mjs');
  const {guardTour,commitTour}=await import('../src/career.mjs');
  const m=new Map(), storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
  const a=campaignSave(storage),b=campaignSave(storage);
  const r=start('frontier');guardTour(a.data,r);
  commitTour(a,r,d=>{checkpoint(d,r);});
  b.refresh();const [duplicate]=resumeList(b.data);
  r.scores.push(stats.score);
  const pay=d=>{const receipt=award(d,r,stats,{},true,false);checkpoint(d,r,{stats,receipt});};
  assert.equal(commitTour(a,r,pay),true);
  b.update(d=>{d.settings.language='en';});
  assert.equal(commitTour(b,duplicate,pay),false);
  assert.equal(progress(openSave(storage).data,'tiger').wins,1);
  assert.ok(resumeList(b.data)[0].pending);
  assert.equal(commitTour(a,r,d=>{archive(d,r);}),true);
  assert.equal(a.data.settings.language,'en');
  assert.equal(commitTour(b,duplicate,pay),false);
  assert.equal(openSave(storage).data.tours.length,0);
});

test('a failed storage write keeps the next update in memory',async()=>{
  const {campaignSave}=await import('../src/saves.mjs');
  const s=campaignSave({getItem:()=>null,setItem:()=>{throw Error('quota');}});
  s.update(d=>{d.plays++;});s.update(d=>{d.plays++;});
  assert.equal(s.data.plays,2);
});

test('the battalion trial only counts a class skill, not an equipment art',()=>{
  const d=freshSave(),r=start('road','vanguard'),t=tallyForBout();
  const hit=skill=>observe(t,{type:'hit',by:'hero',damage:14,skill},{id:'hero'},1);
  hit('axeSmash');
  assert.equal(award(d,r,stats,t,true,false).trial,false);
  hit('wave');
  assert.equal(award(d,r,stats,t,true,false).trial,true);
});
