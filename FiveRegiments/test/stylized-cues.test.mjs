import assert from 'node:assert/strict';
import test from 'node:test';
import {SKILLS} from '../src/sim/regiments.mjs';
import {combineMotionLibraries,createOptionalMotionLoader, createStylizedCuePlayer, selectStylizedCue, skillDisplayClip, reactionDisplayClip, riderDisplayClip} from '../src/view/stylized-cues.mjs';

test('all existing game skill display IDs have a licensed abstract fantasy clip binding',()=>{
  const valid=new Set(['Spellcast_Long','Spellcast_Raise','Spellcast_Shoot','Spellcasting','Cheer',
    'absorb_energy','activate_rune_stomp','cast_area_explosion','cast_dark_summon','cast_fireball','cast_heal_self',
    'cast_ice_spike','cast_levitate_rising','cast_lightning_bolt','cast_shield_barrier','cast_teleport_vanish','cast_wind_blast',
    'float_idle','glide_forward','power_charge_buildup','raise_dead_gesture','ritual_dance_summon','time_stop_pose']);
  assert.deepEqual(Object.keys(skillDisplayClip).sort(),Object.keys(SKILLS).sort());
  for(const clip of Object.values(skillDisplayClip))assert(valid.has(clip));
  assert(Object.values(skillDisplayClip).length===23);
  assert.equal(new Set(Object.values(skillDisplayClip)).size,23);
  assert.equal(reactionDisplayClip('defeat'),'Death_A');
  assert.equal(reactionDisplayClip('defeatAlternate'),'Death_B');
  assert.equal(reactionDisplayClip('hit'),'Hit_A');
  assert.equal(reactionDisplayClip('block'),'Hit_B');
  assert.equal(reactionDisplayClip('deflect'),'Dizzy');
  assert.equal(new Set(['hit','block','deflect','defeat','defeatAlternate'].map(reactionDisplayClip)).size,5);
});

test('the art player samples whole nonlooping clip against a bounded display span, without root translation or state writes',()=>{
  const base=new Float32Array(11);base.set([0,0,0,1,0,0,0,1,3,4,5]);
  const motion={bones:['top','bottom'],size:11,pose:()=>new Float32Array(11),
    blend:(out,pose,w)=>{for(let i=0;i<8;i++)out[i]+=(pose[i]-out[i])*w;for(let i=8;i<11;i++)out[i]+=(pose[i]-out[i])*w;}};
  const sampled=[];
  const library={bones:motion.bones,has:()=>true,duration:()=>2,pose:()=>new Float32Array(11),
    sample:(name,time,out)=>{sampled.push([name,time]);out.set([.2,.3,.1,.9,.1,.3,.2,.9,99,99,99]);return out;}};
  const audit=[];
  const player=createStylizedCuePlayer(motion,library,(name,phase)=>audit.push([name,phase]));
  const request=Object.freeze({kind:'skill',id:'mist',age:.25,span:.5});
  assert(player.apply(base,request));
  assert.equal(sampled[0][1],1);
  assert.deepEqual(audit,[[skillDisplayClip.mist,.5]]);
  assert.notEqual(base[0],0);assert.notEqual(base[4],0);
  assert.deepEqual([...base.slice(8)],[3,4,5]);
  const before=[...base];
  assert(!player.apply(base,{...request,enabled:false}));
  assert(!player.apply(base,{...request,id:'not-a-display-slot'}));
  assert(!player.apply(base,{...request,age:.5}));
  assert.deepEqual([...base],before);
  assert.equal(audit.length,1,'disabled or invalid cues are not reported as played');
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

test('seated art selects dedicated full-body data, including the lower region, with unchanged root',()=>{
  const motion={bones:['pelvis','spine_01','upperarm_l','thigh_l'],pose:()=>new Float32Array(19),
    blend(out,top,w,mask){for(let i=0;i<16;i++)out[i]+=(top[i]-out[i])*w*(mask?.[Math.floor(i/4)]??1);}};
  let sampled;
  const library={bones:motion.bones,has:()=>true,duration:()=>1,pose:motion.pose,
    sample(name,_time,out){sampled=name;out.fill(1);return out;}};
  const original=motion.pose(),base=motion.pose();
  const player=createStylizedCuePlayer(motion,library);
  assert(player.apply(base,{kind:'skill',id:'mist',age:.25,span:.5,seated:true}));
  assert.equal(sampled,'seat:'+skillDisplayClip.mist);
  assert.notEqual(base[12],0,'actual dedicated seated data affects lower region');
  assert.deepEqual(base.slice(16),original.slice(16));
  assert.notEqual(base[4],0);assert.notEqual(base[8],0);
});

test('ride art uses independent entry/idle/exit clips and the existing display progress only',()=>{
  const state={impactAge:Infinity,ride:.3,dismount:.7,fall:0};
  const actor={alive:true,mounted:false,act:{kind:'mount',t:.1}};
  assert.deepEqual(selectStylizedCue(actor,state,true),{kind:'ride',id:'mount',age:.3,span:1});
  assert.deepEqual(selectStylizedCue({...actor,act:{kind:'dismount'},mounted:true},state,true),{kind:'ride',id:'dismount',age:.7,span:1});
  assert.equal(selectStylizedCue({...actor,act:null,mounted:true},{...state,ride:1},true,1).id,'idle');
  assert.equal(new Set(Object.values(riderDisplayClip)).size,3);
  assert.equal(selectStylizedCue(actor,state,false),null);
});

test('compatible optional libraries combine by unique clip name; missing assets leave original fallback',()=>{
  const make=(bones,name)=>({bones,clips:[{name}],pose:()=>new Float32Array(11),
    has:n=>n===name,duration:()=>1,sample:(_n,_t,out)=>out});
  const a=make(['a','b'],'one'),b=make(['a','b'],'two'),wrong=make(['a','c'],'wrong');
  const combined=combineMotionLibraries(a,null,b,wrong);
  assert(combined.has('one'));assert(combined.has('two'));assert(!combined.has('wrong'));assert(!combined.has('none'));
  assert.equal(combineMotionLibraries(null),null);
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
