import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPointerTimeline} from '../src/pointer-timeline.mjs';

function harness(){
 const log=[];
 const bridge={begin(sample,claim){claim();const session={pointerId:sample.pointerId};log.push(['begin',sample]);return session;}};
 const input={move(s,p){log.push(['move',p]);},end(s,p){log.push(['end',p]);}};
 const timeline=createPointerTimeline(input,bridge);
 const sample=(timestamp,globalX=0)=>({globalX,globalY:10,buttons:1,timestamp,width:2,height:1,pressure:.25});
 const begin=(pointerId,time)=>timeline.begin({...sample(time),pointerId,pointerType:'touch'},()=>{});
 return {timeline,log,sample,begin};
}
test('a stale drag does not rewind its joystick or lose the matching pointerup',()=>{
 const {timeline,log,sample,begin}=harness(),s=begin(-2147483648,100);
 timeline.move(s,sample(130,30));timeline.move(s,sample(120,20));
 timeline.end(s,{...sample(125,21),buttons:0,pressure:0});
 assert.deepEqual(log.map(([k,p])=>[k,p.timestamp,p.globalX,p.buttons]),[['begin',100,0,1],['move',130,30,1],['end',130,30,0]]);
});
test('each finger can advance independently of a newer event from the other finger',()=>{
 const {timeline,log,sample,begin}=harness(),a=begin(3,11),b=begin(-7,10);
 timeline.move(a,sample(19,9));timeline.move(b,sample(12,2));timeline.move(b,sample(12,3));
 timeline.end(a,sample(18));timeline.end(b,sample(24));
 assert.deepEqual(log.map(([k,p])=>p.timestamp),[11,11,19,19,19,19,24]);
 assert.deepEqual(log.map(([k,p])=>p.globalX),[0,0,9,2,3,9,0]);
 const c=begin(-7,20);timeline.move(c,sample(21,5));
 assert.equal(log.at(-1)[1].globalX,5);assert.equal(log.at(-1)[1].timestamp,24);
});
test('the timeline is per surface, and canonical samples are passed through unchanged',()=>{
 const {timeline,log,begin,sample}=harness(),s=begin(2,6);
 const x=Object.freeze(sample(7));timeline.move(s,x);
 assert.equal(log.at(-1)[1],x);
 const other=harness();other.begin(4,1);assert.equal(other.log[0][1].timestamp,1);
});
