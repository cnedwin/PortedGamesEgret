import assert from 'node:assert/strict';
import test from 'node:test';
import {SKILLS} from '../src/sim/regiments.mjs';
import {createOptionalMotionLoader, createStylizedCuePlayer, selectStylizedCue, skillDisplayClip, reactionDisplayClip} from '../src/view/stylized-cues.mjs';

test('all existing game skill display IDs have a licensed abstract fantasy clip binding',()=>{
  const valid=new Set(['Spellcast_Long','Spellcast_Raise','Spellcast_Shoot','Spellcasting','Cheer']);
  assert.deepEqual(Object.keys(skillDisplayClip).sort(),Object.keys(SKILLS).sort());
  for(const clip of Object.values(skillDisplayClip))assert(valid.has(clip));
  assert(Object.values(skillDisplayClip).length===23);
  assert(new Set(Object.values(skillDisplayClip)).size>=3);
  assert.equal(reactionDisplayClip('defeat'),'Death_A');
  assert.equal(reactionDisplayClip('defeatAlternate'),'Death_B');
  assert.equal(reactionDisplayClip('hit'),'Hit_A');
  assert.equal(reactionDisplayClip('block'),'Hit_B');
  assert.equal(reactionDisplayClip('deflect'),'Hit_B');
});

test('the art player samples whole nonlooping clip against a bounded display span, without root translation or state writes',()=>{
  const base=new Float32Array(11);base.set([0,0,0,1,0,0,0,1,3,4,5]);
  const motion={bones:['top','bottom'],size:11,pose:()=>new Float32Array(11),
    blend:(out,pose,w)=>{for(let i=0;i<8;i++)out[i]+=(pose[i]-out[i])*w;for(let i=8;i<11;i++)out[i]+=(pose[i]-out[i])*w;}};
  const sampled=[];
  const library={bones:motion.bones,has:()=>true,duration:()=>2,pose:()=>new Float32Array(11),
    sample:(name,time,out)=>{sampled.push([name,time]);out.set([.2,.3,.1,.9,.1,.3,.2,.9,99,99,99]);return out;}};
  const player=createStylizedCuePlayer(motion,library);
  const request=Object.freeze({kind:'skill',id:'mist',age:.25,span:.5});
  assert(player.apply(base,request));
  assert.equal(sampled[0][1],1);
  assert.notEqual(base[0],0);assert.notEqual(base[4],0);
  assert.deepEqual([...base.slice(8)],[3,4,5]);
  const before=[...base];
  assert(!player.apply(base,{...request,enabled:false}));
  assert(!player.apply(base,{...request,id:'not-a-display-slot'}));
  assert(!player.apply(base,{...request,age:.5}));
  assert.deepEqual([...base],before);
});

test('library mismatch safely leaves the authored pose intact; no guesses at names or rig calibration',()=>{
  const motion={bones:['a','b'],size:11,pose:()=>new Float32Array(11)};
  const library={bones:['a','c'],pose:()=>new Float32Array(11)};
  const base=new Float32Array(11);
  const player=createStylizedCuePlayer(motion,library);
  assert.equal(player.apply(base,{kind:'skill',id:'mist',age:.1,span:.8}),false);
  assert(base.every(v=>v===0));
});

test('display-only cue selection follows already active events, never changes state and bypasses unsupported presentations',()=>{
  const actor=Object.freeze({alive:true,act:Object.freeze({kind:'skill',id:'mist',t:.22}),mounted:false});
  const status=Object.freeze({impactAge:Infinity,impactKind:'hit',ride:0,fall:0});
  assert.equal(selectStylizedCue(actor,status,true).kind,'skill');
  assert.equal(selectStylizedCue(actor,{...status,impactAge:.1},true).kind,'reaction');
  assert.equal(selectStylizedCue(actor,status,false),null);
  assert.equal(selectStylizedCue({...actor,mounted:true},status,true),null);
  assert.equal(selectStylizedCue({...actor,mounted:true},{...status,ride:1},true).seated,true);
  assert.equal(selectStylizedCue(actor,{...status,ride:.5},true),null);
  assert.equal(selectStylizedCue({...actor,alive:false},{...status,fall:.3},true).id,'defeat');
  assert.equal(selectStylizedCue({...actor,act:null},status,true),null);
  assert.equal(actor.act.t,.22);
});

test('seated art retains the authored seat and leg channels unchanged',()=>{
  const motion={bones:['pelvis','spine_01','upperarm_l','thigh_l'],pose:()=>new Float32Array(19),
    blend(out,top,w,mask){for(let i=0;i<16;i++)out[i]+=(top[i]-out[i])*w*(mask?.[Math.floor(i/4)]??1);}};
  const library={bones:motion.bones,has:()=>true,duration:()=>1,pose:motion.pose,
    sample(_name,_time,out){out.fill(1);return out;}};
  const original=motion.pose(),base=motion.pose();
  const player=createStylizedCuePlayer(motion,library);
  assert(player.apply(base,{kind:'skill',id:'mist',age:.25,span:.5,seated:true}));
  assert.deepEqual(base.slice(0,4),original.slice(0,4));
  assert.deepEqual(base.slice(12),original.slice(12));
  assert.notEqual(base[4],0);assert.notEqual(base[8],0);
});

test('the optional art library is shared while in flight and failed downloads do not block entering play',async()=>{
  let attempts=0,errors=0;
  const loader=createOptionalMotionLoader(async id=>{
    attempts++;
    if(attempts===1)throw Error('fixture unavailable');
    return {id};
  },()=>{errors++;});
  const a=loader('test'),b=loader('test');
  assert.strictEqual(a,b);
  assert.equal(await a,null);assert.equal(errors,1);
  const value=await loader('test');
  assert.deepEqual(value,{id:'test'});assert.strictEqual(await loader('test'),value);
  assert.equal(attempts,2);
});
