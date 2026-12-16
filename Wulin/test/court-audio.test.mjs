import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {SECTS} from '../src/data/sects.mjs';
import {schoolPhrase,weatherBed} from '../src/ui/court-score.mjs';
import {createSoundtrack} from '../src/ui/soundtrack.mjs';
import {createWorldAmbience} from '../src/ui/world-audio.mjs';
import {createFeedbackAudio} from '../src/ui/feedback-audio.mjs';

function createBuffer(channels,length,rate) {
  assert.equal(channels,1);
  const samples=new Float32Array(length);
  return {duration:length/rate,getChannelData:()=>samples};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));

function setup(){
  const sources=[],buses=[];
  const param=()=>({setValueAtTime(){},cancelScheduledValues(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}});
  const node={connect:other=>other,disconnect(){}};
  const source=()=>({...node,frequency:param(),start(){sources.push(this)},stop(at){this.stopAt=at}});
  const context={currentTime:1,createBuffer,createGain:()=>({...node,gain:param()}),createBufferSource:source,createOscillator:source};
  const clips={context,ready:true,load:async url=>url.pathname,createInput(bus){
    buses.push(bus);
    return {input:node,setVolume(){},setDuck(){}};
  }};
  return {clips,sources,buses,context};
}

test('twelve distinct entrances and four weather loops have headroom and silent boundaries',()=>{
  const signatures=new Set();
  function inspect(buffer){
    const pcm=buffer.getChannelData(0);
    assert.ok(pcm.every(v=>Math.abs(v)<.55));
    assert.ok(pcm.some(v=>Math.abs(v)>.01));
    assert.ok(Math.abs(pcm[0])+Math.abs(pcm.at(-1))<.0001);
    signatures.add(createHash('sha256').update(pcm).digest('hex'));
  }
  for(const {id} of SECTS)inspect(schoolPhrase({createBuffer},id));
  for(const kind of ['rain','mist','snow','after'])inspect(weatherBed({createBuffer},kind));
  assert.equal(signatures.size,16);
});

test('one musical phrase per arrival, same bus, no delayed theme after leaving or hiding',async()=>{
  const {clips,sources,buses,context}=setup();
  const music=createSoundtrack(null,clips);
  music.school('wudang');
  music.select('explore');
  await flush();
  assert.equal(sources.length,2);
  assert.deepEqual(buses,['music']);
  sources[1].onended();
  context.currentTime+=65;
  music.refresh();
  await flush();
  assert.equal(sources.length,2);
  music.school('emei');
  music.school(undefined);
  await flush();
  assert.equal(sources.length,2);
  music.school('emei');
  await flush();
  assert.equal(sources.length,3);
  music.setHidden(true);
  assert.equal(sources[2].stopAt,context.currentTime);
});

test('changing sky cancels stale requests and releases rain on mute or world view',async()=>{
  const {clips,sources,buses,context}=setup();
  const audio=createWorldAmbience(null,clips);
  audio.select('courtyard');
  audio.weather('mist');
  audio.weather('rain');
  await flush();
  assert.equal(sources.length,2);
  assert.equal(sources[1].loop,true);
  assert.deepEqual(buses,['ambience','ambience']);
  audio.set({on:false});
  assert.equal(sources[1].stopAt,context.currentTime);
  audio.set({on:true});
  await flush();
  const rain=sources.at(-1);
  audio.select('realm');
  assert.equal(rain.stopAt,context.currentTime+.58);
  audio.setHidden(true);
  assert.equal(rain.stopAt,context.currentTime);
});

test('lesson and completion cues take priority over routine touches and respect effects mute',()=>{
  const {clips,buses,sources}=setup();
  const audio=createFeedbackAudio(null,clips);
  assert.ok(audio.play('lesson'));
  assert.ok(!audio.play('pick'));
  assert.ok(audio.play('mastery'));
  assert.deepEqual(buses,['effects']);
  audio.setHidden(true);
  assert.ok(sources.every(s=>s.stopAt===1));
  audio.setHidden(false);
  audio.set({on:false});
  assert.ok(!audio.play('lesson'));
});

test('failed replacements retire the previous scene, but late errors cannot silence a return',async()=>{
  const {clips,context,sources}=setup();
  const music=createSoundtrack(null,clips), ambience=createWorldAmbience(null,clips);
  music.select('explore');
  ambience.select('courtyard');
  await flush();
  const [score,yard]=sources;
  const failures=[];
  clips.load=url=>/battle|realm/.test(url.pathname)
    ?new Promise((_,reject)=>failures.push(reject)):Promise.resolve(url.pathname);
  function switchToMap(){
    music.select('battle');
    ambience.select('realm');
  }
  function rejectAll(){
    for(const reject of failures.splice(0))reject(new Error('offline'));
  }
  switchToMap();
  music.select('explore');
  ambience.select('courtyard');
  rejectAll();
  await flush();
  assert.equal(score.stopAt,undefined);
  assert.equal(yard.stopAt,undefined);
  switchToMap();
  rejectAll();
  await flush();
  assert.equal(score.stopAt,context.currentTime+.24);
  assert.equal(yard.stopAt,context.currentTime+.85);
});

test('echo trials play the three displayed notes on the effects bus in order',()=>{
  const {context,clips,buses}=setup(),heard=[];
  const oscillator=context.createOscillator;
  context.createOscillator=()=>{
    const n=oscillator();n.frequency.setValueAtTime=(hz,at)=>heard.push({hz,at});return n;
  };
  const audio=createFeedbackAudio(null,clips);
  assert.ok(!audio.play('echo',{pattern:[0,5,2]}));
  assert.ok(audio.play('echo',{pattern:[1,1,0]}));
  assert.deepEqual(buses,['effects']);
  assert.deepEqual(heard.filter(n=>n.hz<=588).map(n=>n.hz).filter(n=>[293.66,587.33].includes(n)),[293.66,293.66,587.33]);
  assert.ok(heard[0].at<heard[3].at&&heard[3].at<heard[6].at);
});
