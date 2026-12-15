import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
import {createOrigins,heroName,originStats} from '../web/jyx2/ui/native/origins.mjs';
import {describeSaveSlot} from '../web/save-info.mjs';

const {planView}=await import('@egret/engine/web/view');
const {birthDescription}=await import('../web/jyx2/ui/native/birth-view.mjs');
const {recommendedPlay}=await import('../web/jyx2/ui/native/theme.mjs');

const hero=Object.freeze({id:0,name:'小蝦米',hp:7,mp:8,maxHp:10,maxMp:11});
const high=1-Number.EPSILON;
const values=draft=>originStats.map((_,i)=>draft.value(i));

test('fixed roll samples include both bounds of every attribute and allow immediate departure',()=>{
  assert.deepEqual(originStats,['maxHp','maxMp','attack','defence','speed','iq','fist','sword','knife',
    'unusual','hiddenWeapon','medicine','usePoison','detoxification']);
  for(const [u,hp,stat,aptitude,mpType,growth] of [[0,25,25,1,0,1],[.5,38,28,51,1,6],[high,50,30,100,1,10]]){
    const draft=createOrigins(hero,()=>u);
    assert.equal(draft.canUndo,false);
    assert.deepEqual(values(draft),[hp,hp,stat,stat,stat,aptitude,stat,stat,stat,stat,stat,stat,stat,stat]);
    const patch=draft.finish();
    assert.deepEqual([patch.id,patch.name,patch.hp,patch.mp,patch.mpType,patch.lifeGrowth],[0,hero.name,hp,hp,mpType,growth]);
    assert.deepEqual(originStats.map(key=>patch[key]),values(draft));
  }
  assert.throws(()=>createOrigins({id:1}),TypeError);
  for(const invalid of [-.01,1,Infinity,NaN])assert.throws(()=>createOrigins(hero,()=>invalid),RangeError);
});

test('each field takes its own sample and a finished hero is a detached full-health snapshot',()=>{
  const samples=[0,high,.1,.2,.4,.72,.6,.8,high,0,.2,.4,.6,.8,0,high];
  const draft=createOrigins(hero,()=>samples.shift()??.5);
  draft.name='清風';
  const first=draft.finish();
  assert.deepEqual(first,{
    id:0,name:'清風',hp:25,maxHp:25,mp:50,maxMp:50,attack:25,defence:26,speed:27,iq:73,
    fist:28,sword:29,knife:30,unusual:25,hiddenWeapon:26,medicine:27,usePoison:28,detoxification:29,
    mpType:0,lifeGrowth:10
  });
  const saved={...first};
  draft.name='青山';
  draft.roll();
  const next=draft.finish();
  assert.notEqual(first,next);
  assert.equal(next.name,'青山');
  assert.equal(next.hp,next.maxHp);
  assert.equal(next.mp,next.maxMp);
  assert.deepEqual(first,saved);
  draft.undo();
  assert.deepEqual(draft.finish(),{...saved,name:'青山'});
  assert.deepEqual(first,saved);
});

test('successive rerolls replace the entire set and undo restores exactly one previous set',()=>{
  let sample=0;
  const draft=createOrigins(hero,()=>sample);
  draft.name='江月';
  const initial=draft.finish();
  draft.undo();
  assert.deepEqual(draft.finish(),initial);
  sample=.5;
  draft.roll();
  const middle=draft.finish();
  assert.equal(draft.canUndo,true);
  assert.equal(middle.name,'江月');
  sample=high;
  draft.roll();
  const latest=draft.finish();
  assert.ok(originStats.every(key=>initial[key]!==middle[key]&&middle[key]!==latest[key]));
  assert.deepEqual([latest.iq,latest.lifeGrowth,latest.mpType],[100,10,1]);
  draft.undo();
  assert.equal(draft.canUndo,false);
  assert.deepEqual(draft.finish(),middle);
  draft.undo();
  assert.deepEqual(draft.finish(),middle);
  sample=0;
  draft.roll();
  assert.deepEqual(draft.finish(),initial);
  draft.undo();
  assert.deepEqual(draft.finish(),middle);
});

test('an invalid sample late in a reroll leaves the current and undo sets intact',()=>{
  let sample=0,remaining=Infinity;
  const draft=createOrigins(hero,()=>--remaining===0?NaN:sample);
  const before=draft.finish();
  sample=high;
  draft.roll();
  const current=draft.finish();
  sample=.5;
  remaining=originStats.length+2;
  assert.throws(()=>draft.roll(),RangeError);
  assert.deepEqual(draft.finish(),current);
  assert.equal(draft.canUndo,true);
  draft.undo();
  assert.deepEqual(draft.finish(),before);
});

test('only a valid normalized name is required and saved names override the catalogue',()=>{
  assert.equal(heroName('  雲   海  '),'雲 海');
  assert.equal(heroName('Jose\u0301'),'José');
  assert.equal(heroName('月'.repeat(12)),'月'.repeat(12));
  const draft=createOrigins(hero,()=>high);
  for(const rejected of [undefined,null,'','   ','月'.repeat(13),'\u0301林','·風','江/湖','林\n舟','俠🦋','<tag>']){
    assert.equal(heroName(rejected),'');
    draft.name=rejected;
    assert.equal(draft.finish(),undefined);
  }
  draft.name='  雲  舟  ';
  const patch=draft.finish();
  assert.equal(patch.name,'雲 舟');
  draft.name='青山';
  const save={location:{id:70},party:[0,53],roleState:[{id:53,hp:6},patch]};
  const slots=[{id:70,name:'家園'}],roles={0:hero,53:{name:'段譽'}};
  assert.equal(describeSaveSlot(save,slots,roles).detail,'2 人隊伍 · 雲 舟、段譽');
  assert.equal(describeSaveSlot({...save,roleState:undefined},slots,roles).detail,'2 人隊伍 · 小蝦米、段譽');
});

test('localized creation controls remain reachable and disjoint inside phone safe areas',()=>{
  for(const en of [false,true]){
    const description=birthDescription(en);
    for(const [width,height] of [[320,568],[393,852],[844,390],[873,325]]){
      const portrait=height>width;
      const design=portrait?recommendedPlay.portrait:recommendedPlay;
      const {min,max}=recommendedPlay.uiScale;
      const scale=Math.max(min,Math.min(max,width/design.width,height/design.height));
      const area={x:7,y:13,width:width/scale,height:height/scale};
      const plan=planView(description,{screen:area,safe:area,orientation:portrait?'portrait':'landscape',form:'phone'});
      const buttons=plan.parts.filter(({part})=>part.type==='button'||part.role==='button');
      const actions=buttons.map(({part})=>part.name).sort();
      assert.deepEqual(actions,['back','depart','hero-name','reroll','undo']);
      const shown=[0,1,2,3,4,6,7,8,9,10,11,12,13];
      for(const prefix of ['key-','value-']){
        const fields=plan.parts.map(({part})=>part.name).filter(name=>name?.startsWith(prefix));
        assert.deepEqual(fields.sort(),shown.map(i=>prefix+i).sort());
      }
      const copy=plan.parts.flatMap(({part})=>[part.text,part.label]).filter(Boolean).join(' ');
      assert.doesNotMatch(copy,/資質|资质|成長|成长|陰性|陽性|阴性|阳性|\b(?:aptitude|growth|yin|yang)\b/iu);
      for(const [index,{part,rect:r}] of buttons.entries()){
        const note=JSON.stringify({name:part.name,width,height,r});
        assert.ok(r.width*scale>=44-1e-6&&r.height*scale>=44-1e-6,note);
        assert.ok(r.x>=area.x&&r.y>=area.y&&r.x+r.width<=area.x+area.width+1e-6&&
          r.y+r.height<=area.y+area.height+1e-6,note);
        for(const {rect:b,part:other} of buttons.slice(0,index)){
          assert.ok(r.x+r.width<=b.x+1e-6||b.x+b.width<=r.x+1e-6||
            r.y+r.height<=b.y+1e-6||b.y+b.height<=r.y+1e-6,note+' overlaps '+other.name);
        }
      }
    }
  }
});
