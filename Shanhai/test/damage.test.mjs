import test from 'node:test';
import assert from 'node:assert/strict';
import {damageLabels} from '../src/ui/damage.mjs';

const hit=(text,x=500,z=300,age=.1,size=20,c=0xffe3a6)=>({text,x,z,age,size,c,shift:0});
const project=(x,z)=>({x,y:z});
function clear(labels,w,h){
  for(const [i,a] of labels.entries()){
    assert.ok(a.x>=a.width/2&&a.x+a.width/2<=w);
    assert.ok(a.y>=a.height/2&&a.y+a.height/2<=h);
    assert.ok(a.alpha>0&&a.alpha<=1);
    for(const b of labels.slice(i+1)){
      assert.ok(Math.abs(a.x-b.x)>=(a.width+b.width)/2||Math.abs(a.y-b.y)>=(a.height+b.height)/2,
        'overlap '+a.text+' / '+b.text);
    }
  }
}

test('a tight group of equal hits shares one count while healing, later hits and distant targets remain distinct',()=>{
  const float=[hit('22',473),hit('22'),hit('22',529),hit('22',620),hit('+6'),hit('+6'),hit('22',500,300,.45)];
  const snapshot=structuredClone(float);
  const labels=damageLabels({project,float},1100,630);
  assert.deepEqual(labels.map(l=>l.text).sort(),['22×3','22','+6×2','22'].sort());
  assert.deepEqual(float,snapshot);
  clear(labels,1100,630);
});
test('counter and heavy hits take priority, without merging different feedback types',()=>{
  const float=[hit('+6'),hit('72'),hit('72',500,300,.1,32),hit('46',500,300,.1,26),hit('72',500,300,.1,20,0xadddee),hit('−13',500,300,.1,26)];
  const labels=damageLabels({project,float},1100,630);
  assert.equal(labels.length,6);
  assert.equal(labels[0].text,'72');
  assert.ok(labels[0].size>=32);
  assert.ok(labels[1].size>=26);
  assert.equal(labels.at(-1).text,'+6');
  clear(labels,1100,630);
});
test('twelve simultaneous values fit the playfield on phones, screen edges and moving cameras',()=>{
  for(const [w,h] of [[760,800],[760,1650],[1040,630],[1840,630]]){
    for(const [x,y] of [[w*.5,h*.55],[8,6],[w-3,14],[w-40,h-8]]){
      const float=Array.from({length:12},(_,i)=>hit(String(110+i),x,y,.05,i<3?32:i<6?26:20));
      const vm={float,project,banner:'notice'};
      for(let k=0;k<4;k++){
        const labels=damageLabels(vm,w,h);
        assert.equal(labels.length,float.length);
        clear(labels,w,h);
        for(const f of float){f.x+=2;f.z+=1;f.age+=.05}
      }
    }
  }
});
test('departing values do not snap surviving labels back; reduced motion avoids drift',()=>{
  const a=hit('72',500,300,.52,32),b=hit('22');
  const vm={project,float:[a,b],reduced:true};
  const before=damageLabels(vm,1100,630)[1];
  vm.float=[b];b.age=.26;
  const after=damageLabels(vm,1100,630)[0];
  assert.deepEqual([after.x,after.y],[before.x,before.y]);
  assert.deepEqual(damageLabels({project:()=>null,float:[a,b]},1100,630),[]);
});
test('a counter over Kui leaves the overlapping player silhouette clear',()=>{
  const vm={float:[hit('72',500,380,.1,32),hit('22',500,380)],s:{player:{x:500,z:320}},
    project:(x,z,height)=>({x,y:z-height*24})};
  const labels=damageLabels(vm,1100,630,{x:500,z:380,radius:2.3});
  assert.equal(labels.length,2);
  clear(labels,1100,630);
  for(const f of labels){
    assert.ok(Math.abs(f.x-500)>=26+f.width/2||f.y+f.height/2<=267||f.y-f.height/2>=323);
  }
});
