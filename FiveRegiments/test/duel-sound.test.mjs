import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registerHooks } from 'node:module';
import '../vendor/node-register.mjs';
import { RATE, SOUNDS, TRACKS } from '../src/audio-synthesis.mjs';
import * as feedback from '../src/view/battle-feedback.mjs';

const audioHook = registerHooks({ resolve(name, ctx, next) {
  if (name === '@egret/engine/web/audio') return {
    url:'data:text/javascript,export const createBrowserAudio=()=>globalThis.duelTestAudio', shortCircuit:true
  };
  return next(name,ctx);
} });
const { createSound } = await import('../src/audio.mjs');
audioHook.deregister();

function capture(e, name, yaw=0, x=-2, regiment='yulin') {
  const hero={id:'hero',x:0,z:0,regiment};
  const game={hero,men:[hero,{id:'foe',x,z:0,regiment:'tiger'}]};
  let result;
  feedback.eventSound({play(cue,opts){result={cue,...opts};}}, e, game, yaw)(name, {volume:.8, rate:1.07});
  return result;
}

test('a nearby rival pans with camera yaw, strikes on the player indicate the source and distant fights fall away',()=>{
  const hit={type:'hit', who:'hero', by:'foe'};
  const right=capture(hit,'hit'), left=capture(hit,'hit',Math.PI);
  assert.ok(right.pan>.22 && right.pan<.8 && left.pan<-.22);
  // A central attacker can still catch the player's left arm.
  const caught=capture({...hit,point:[.36,1.3,.15]},'hit',0,0);
  assert.ok(caught.pan<-.19 && caught.pan>-.6);
  assert.equal(right.volume,.8);
  assert.equal(right.rate,1.07);
  const ranged=capture({type:'hit', who:'hero', by:'foe', arrow:true},'arrowHit',0,-20);
  assert.equal(ranged.volume,.8);
  const far=capture({type:'swingRelease',who:'foe'},'swing',0,-20);
  assert.ok(far.volume<right.volume*.55);
  assert.equal(capture({type:'skillBeat',who:'hero'},'swing').pan,0);
  assert.doesNotThrow(()=>feedback.eventSound(null,hit,null,0)('hit'));
});

const rms=(samples,from=0,to=samples.length/RATE)=>{
  const slice=samples.subarray(Math.floor(from*RATE),Math.floor(to*RATE));
  return Math.sqrt(slice.reduce((s,x)=>s+x*x,0)/slice.length);
};

test('five distinct swing envelopes and two cadences, while a mounted cut and phase gong retain their own cues',()=>{
  const e={type:'swingRelease',who:'hero'};
  const voices=['yulin','tiger','vanguard','plume','archer'].map(id=>capture(e,'swing',0,0,id).cue);
  assert.equal(new Set(voices).size,5);
  const sounds=voices.map(name=>SOUNDS[name]());
  for(const s of sounds) {
    assert.ok(rms(s,0,.025)>.023 && rms(s,0,.07)>rms(s,s.length/RATE-.028)*3);
    assert.ok(s.length<.36*RATE);
  }
  assert.ok(sounds[2].length>sounds[1].length && sounds[3].length>sounds[4].length);
  const win=capture({type:'won'},'gong'), loss=capture({type:'lost'},'gong');
  assert.notEqual(win.cue,loss.cue);
  for(const result of [win,loss]) {
    const s=SOUNDS[result.cue]();
    assert.ok(s.length/RATE<=2.4 && rms(s,.34,.64)>.018);
    assert.equal(result.pan,0);
  }
  assert.equal(capture({type:'bossPhase'},'gong').cue,'gong');
  assert.equal(capture(e,'mountedCut').cue,'mountedCut');
});

test('scene scores are seamless, deterministic and maintain headroom and midrange sustain between beats',()=>{
  for (const [name,make] of Object.entries(TRACKS)) {
    const score=make();
    assert.deepEqual(score,make(),name);
    assert.ok(score.every(v=>Math.abs(v)<=.76),name);
    assert.ok(Math.abs(score[0]-score.at(-1))<.018,name+' loop join');
    assert.ok(rms(score)>.032 && rms(score)<.115,name+' level');
    const bars=[];
    for(let i=0;i<score.length;i+=RATE/2)bars.push(rms(score,i/RATE+.25,i/RATE+.48));
    assert.ok(bars.filter(v=>v>.008).length>=bars.length*.8,name+' gaps');
  }
});

test('the mixer passes stereo placements and restores a ducked score without overriding pause or mute',async t=>{
  const effects=[], gain=[];
  const music={setVolume(value,{fade}){gain.push({value,fade})}, setMuted(){}};
  let closed=false;
  const resources=[];
  globalThis.duelTestAudio={mixer:{
    get state(){return closed?'closed':'running';},
    bus:id=>id==='music'?music:{setMuted(){}},
    decode:async()=>({}),
    play:(_,options)=>effects.push(options),
    playMusic(){},stopAll(){}
  }};
  try {
    const sound=createSound({use(item){resources.push(item);return item}});
    await sound.music('court');
    sound.play('deflect',{pan:.34});
    for(let n=0;n<30&&!effects.length;n++)await new Promise(resolve=>setTimeout(resolve,5));
    assert.equal(effects.at(-1).pan,.34);
    assert.ok(gain.at(-1).value<.34 && gain.at(-1).fade>0);
    t.mock.timers.enable({apis:['setTimeout']});
    sound.play('deflect');
    t.mock.timers.tick(800);
    assert.equal(gain.at(-1).value,.38);
    sound.play('deflect');
    sound.setPaused(true);
    t.mock.timers.tick(1000);
    assert.ok(gain.at(-1).value<.2);
    sound.setPaused(false);
    sound.play('deflect');
    sound.setOn(false);
    t.mock.timers.tick(1000);
    sound.setOn(true);
    assert.equal(gain.at(-1).value,.38);
    sound.play('deflect');
    closed=true;
    for(const r of resources.reverse())r.dispose?.();
    const count=gain.length;
    t.mock.timers.tick(1000);
    assert.equal(gain.length,count);
  } finally { closed=true;delete globalThis.duelTestAudio; }
});

test('parries have a quieter, wider ringing tail than ordinary blocks, and successive contacts vary without rolling game dice',()=>{
  const parry=SOUNDS.deflect(), block=SOUNDS.clash(), body=SOUNDS.hit();
  const attack=rms(parry,0,.045), tail=rms(parry,.15,.22);
  assert.ok(attack<.189 && attack>.075 && tail<attack*.34);
  assert.ok(tail>.012 && tail>rms(block,.15,.22)*2 && tail>rms(body,.15,.22)*3);
  const voices=[1,2,3,4].map(actionId=>capture({type:'deflect',who:'hero',by:'foe',actionId},'deflect'));
  assert.equal(new Set(voices.map(x=>x.rate)).size,4);
  const same=capture({type:'deflect',who:'hero',by:'foe',actionId:3},'deflect');
  assert.equal(voices[2].rate,same.rate);
  for(const v of voices)assert.ok(Math.abs(v.rate-1.07)<.08);
});

test('a workerless score yields to effects and stops rendering when disposed',async()=>{
  const seconds=[];
  let closed=false;
  const resources=[];
  globalThis.duelTestAudio={mixer:{
    get state(){return closed?'closed':'running';},
    bus:()=>({}), decode:async bytes=>{
      const duration=(bytes.byteLength-44)/(RATE*2);
      seconds.push(duration);
      if (duration===.19)closed=true;
      return {};
    }, playMusic(){},play(){}
  }};
  try {
    const sound=createSound({use(item){resources.push(item);return item}});
    const score=sound.music('court');
    sound.play('bowLoose');
    await score;
    assert.ok(seconds.includes(.19));
    assert.ok(!seconds.includes(24),'do not finish encoding a score for a closed session');
  } finally {
    closed=true;
    for(const item of resources.reverse())item.dispose?.();
    delete globalThis.duelTestAudio;
  }
});
