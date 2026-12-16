import test from 'node:test';
import {strict as assert} from 'node:assert';
import {compare} from './perf/compare-ab.mjs';

function fixture() {
  const spans = Object.fromEntries(['demo.bones.advance','engine.frame.cpu','engine.frame.capture',
    'engine.webgl2.prepare.geometry','engine.webgl2.prepare.pack','engine.webgl2.upload',
    'engine.webgl2.draw','engine.webgl2.submit'].map(name => [name,[1,2,2]]));
  const render = {width:960,height:540,vertexBytes:156,drawCalls:1,uniformBytes:128,commands:1};
  const rows = Array.from({length:548},(_,i)=>({
    age:i<330 ? 1+i/60 : null, ruleDigest:i, rafMs:20, stage:'act1', casts:1, randomState:734,
    playing:true, paused:false, clones:100, out:100, shown:100, carried:100, made:100,
    posedClones:100, cachedClones:0, render, spans
  }));
  return {protocol:'lantern-dense-bones/1',fixedDt:1/60,status:{done:true,mode:'native-on',issues:[]},
    geometry:{backend:'webgl2',blend:'srgb',viewport:[960,540],dpr:1,canvasCss:[0,0,960,540],
      canvasBacking:[960,540],liveClones:true},rows};
}
test('driver skips affect submission rate, only shared submissions enter CPU comparison',()=>{
  const a=fixture(), b=fixture();
  b.geometry.canvasCss[0]=59;
  b.rows[7]={...b.rows[7],render:null,backpressure:{pendingFrames:2},spans:{}};
  const report=compare([a,b]);
  assert.equal(report.common,329);
  assert(report.identicalWork);
  assert.equal(report.samples[1].updateHz,50);
  assert(report.samples[1].submitHz<50);
  a.rows[8].render={...a.rows[8].render,vertexBytes:312};
  assert.equal(compare([a,b]).identicalWork,false);
});
test('different battle, missing samples, hidden atlas use and changed backing break the comparison',()=>{
  for(const mutate of [
    d=>d.rows[10].ruleDigest++,
    d=>d.rows[10].age+=.03,
    d=>d.rows[10].posedClones--,
    d=>d.geometry.liveClones=false,
    d=>d.geometry.canvasBacking[0]++,
    d=>d.status.issues.push('error')
  ]) {
    const a=fixture(),b=fixture();
    mutate(b);
    assert.throws(()=>compare([a,b]));
  }
});
