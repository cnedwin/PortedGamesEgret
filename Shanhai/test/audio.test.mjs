import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import '../vendor/node-register.mjs';
import {compose} from '../src/audio/score.mjs';

test('level, promotion and final-path cues pick one score for an entire event',async()=>{
  const {eventCue}=await import('../src/audio/sound.mjs');
  assert.equal(eventCue({type:'hit',ultimate:5}),'hit');
  assert.equal(eventCue({type:'levelup',level:19}),'levelup');
  assert.equal(eventCue({type:'levelup',fromLevel:9,level:16}),'rank15');
  assert.equal(eventCue({type:'levelup',fromLevel:34,level:48}),'rank45');
  assert.equal(eventCue({type:'levelup',level:60}),'rank60');
  for(let job=1;job<=6;job++){
    assert.equal(eventCue({type:'promotion',job}),job<3?'rank15':'rank35');
    if(job>=3)assert.equal(eventCue({type:'ultimate',job}),'ultimate'+job);
  }
});

test('ten original cues are distinct short PCM clips with a clean release',()=>{
  const unique=new Set();
  for(const cue of ['levelup','rank10','rank15','rank35','rank45','rank60',
    'ultimate3','ultimate4','ultimate5','ultimate6']){
    const wav=Buffer.from(compose(cue));
    assert.equal(wav.toString('ascii',0,4),'RIFF');
    assert.equal(wav.toString('ascii',8,12),'WAVE');
    assert.equal(wav.readUInt16LE(20),1);
    assert.equal(wav.readUInt16LE(22),1);
    assert.equal(wav.readUInt32LE(24),22050);
    assert.equal(wav.readUInt16LE(34),16);
    assert.equal(wav.readUInt32LE(40),wav.length-44);
    assert.ok(wav.length<60000);
    let peak=0;
    for(let i=44;i<wav.length;i+=2)peak=Math.max(peak,Math.abs(wav.readInt16LE(i)));
    assert.ok(peak>8000&&peak<32000,cue);
    assert.ok(wav.subarray(-128).every(v=>v===0),cue);
    unique.add(createHash('sha256').update(wav).digest('hex'));
  }
  assert.equal(unique.size,10);
});

test('impacts add weight and a counter tail while the kill accent leaves the transient clear',()=>{
  function energy(cue,start,end){
    const pcm=new Int16Array(compose(cue),44);
    let sum=0;
    for(let i=Math.ceil(start*22050);i<end*22050;i++)sum+=pcm[i]**2;
    return sum;
  }
  assert.ok(energy('heavy',0,.05)>energy('hit',0,.05)*1.5);
  assert.ok(energy('counter',.08,.24)>energy('heavy',.08,.24)*1.4);
  assert.ok(energy('dodge',.06,.1)>energy('attack',.06,.1)*2);
  assert.equal(energy('kill',0,.045),0);
  assert.ok(energy('kill',.06,.1)>0);
  assert.notDeepEqual(compose('thunder'),compose('skill'));
});

test('positioned accents duck only music, retain the deepest overlapping dip and cancel on disposal',async t=>{
  const {cuePlayer}=await import('../src/audio/sound.mjs');
  t.mock.timers.enable({apis:['setTimeout']});
  const dips=[],sounds=[];
  const music={voices:1,volume:1,setVolume(v,{fade}){dips.push([v,fade]);this.volume=v}};
  const player=cuePlayer({
    state:'running',bus(name){assert.equal(name,'music');return music},
    play(clip,options){sounds.push({clip,...options})}
  },{hit:1,counter:2,heavy:3});
  player.play('hit',1,NaN);
  assert.deepEqual(dips,[]);
  player.play('counter',3,-2);
  t.mock.timers.tick(70);
  player.play('heavy',.6,1.5);
  assert.deepEqual(sounds.map(s=>[s.bus,s.clip,s.pan]),[['cues',1,0],['cues',2,-1],['cues',3,1]]);
  assert.equal(sounds[1].volume,1);
  assert.ok(sounds[2].volume<.6);
  t.mock.timers.tick(55);
  assert.deepEqual(dips,[[.62,.017]]);
  t.mock.timers.tick(30);
  assert.deepEqual(dips,[[.62,.017],[1,.21]]);
  player.play('heavy');
  player.dispose();
  t.mock.timers.tick(250);
  assert.equal(dips.length,3);
});

test('the pool replaces the ordinary dodge bell with a distinct rising answer',async()=>{
  const {eventCue}=await import('../src/audio/sound.mjs');
  assert.equal(eventCue({type:'perfect'}),'perfect');
  assert.equal(eventCue({type:'perfect',relay:true}),'relay');
  assert.equal(eventCue({type:'thunder',relay:true}),'thunder');
  assert.notDeepEqual(compose('relay'),compose('perfect'));
});
