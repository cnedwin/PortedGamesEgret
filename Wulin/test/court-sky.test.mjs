import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
import { SECTS } from '../src/data/sects.mjs';
const {skyAt}=await import('../src/view/court-sky.mjs');
const {fixedMarkerChanges}=await import('../src/view/scene-markers.mjs');

test('season and court climate are restored after a preview',()=>{
  for(const s of SECTS){
    for(const day of [0,27,150,321,853]){
      const sky=skyAt(s.id,day);
      assert.deepEqual([1,2,3,4,5,0].map(mode=>skyAt(s.id,day,mode)),['mist','rain','after','snow','clear',sky]);
    }
  }
  assert.equal(skyAt('kunlun',0),'snow');
  assert.equal(skyAt('wudang',0),'mist');
  assert.equal(skyAt('mingjiao',0),'clear');
});
test('static labels only reproject on changes, including drag, scaling, inset, text and owner',()=>{
  const rect={left:0,top:0,width:852,height:393};
  const canvas={getBoundingClientRect:()=>rect},screen={width:1704,height:786,safeArea:{x:30}};
  const stage={canvas,game:{canvas,browser:{screen}},orbit:{position:[1,2,3],target:[0,0,0]},translate:x=>x};
  const camera={aspect:2};
  const changed=fixedMarkerChanges(stage,camera);
  for(const update of [()=>{},()=>stage.orbit.target[0]++,()=>stage.orbit.position[1]++,()=>camera.aspect=1,
    ()=>rect.width--,()=>screen.width++,()=>screen.safeArea.x++,()=>stage.translate=()=>'Vacant']){
    update();
    assert.ok(changed('a',1));
    assert.ok(!changed('a',1));
  }
  assert.ok(changed('b',1));
  assert.ok(changed('b',2));
});
