import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import '../vendor/node-register.mjs';
const {Scene3D,loadGltf3D}=await import('@egret/engine/world3d');
const {createFigure}=await import('../src/view/figure.mjs');
const {createMotion}=await import('../src/view/motion.mjs');
const {createFight}=await import('../src/sim/fight.mjs');
const {createStylizedCuePlayer,skillDisplayClip}=await import('../src/view/stylized-cues.mjs');
const assets=new URL('../assets/',import.meta.url);
const roles=['yulin','tiger','vanguard','plume','archer'];
const load=(path)=>{const b=readFileSync(new URL(path+'.bin',assets));return createMotion(JSON.parse(readFileSync(new URL(path+'.json',assets))),b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));};
const body=id=>loadGltf3D(readFileSync(new URL(`characters/${id}-low.glb`,assets)),{decodeImage:async()=>({data:new Uint8Array(4),width:1,height:1})});
const angle=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a.reduce((s,x,i)=>s+x*b[i],0)/(Math.hypot(...a)*Math.hypot(...b)))))*180/Math.PI;
const group=(motion,p,q,regex)=>Math.max(...motion.bones.map((n,i)=>regex.test(n)?angle(p.slice(4*i,4*i+4),q.slice(4*i,4*i+4)):0));

test('all 23 art cue slots sample imported full-body clips on every game motion index',t=>{
  for(const id of roles){
    const base=load('motion/'+id),library=load('motion/stylized/'+id);
    const player=createStylizedCuePlayer(base,library);
    let upper=0,lower=0;
    for(const cue of Object.keys(skillDisplayClip)){
      const a=base.pose(),b=base.pose();base.sample('idle',.3,a);b.set(a);
      assert(player.apply(a,{kind:'skill',id:cue,age:.36,span:.72}));
      const up=group(base,a,b,/spine|upperarm|lowerarm|hand/),lo=group(base,a,b,/thigh|calf|foot|ball/);
      assert(up>1&&lo>1,`${id}/${cue}: ${up} ${lo}`);
      upper=Math.max(upper,up);lower=Math.max(lower,lo);
      assert.deepEqual(a.slice(-3),b.slice(-3));
    }
    t.diagnostic(`${id}: 23 clip slots, both body regions changed, no root offset`);
  }
});
test('actual model skeleton displays imported cartoon reaction on multiple body regions without editing simulation state',async t=>{
  for(const id of roles){
    const motion=load('motion/'+id),library=load('motion/stylized/'+id);
    let samples=0;
    const sample=library.sample;
    library.sample=(...args)=>{samples++;return sample(...args);};
    const a=createFigure({regiment:id,world:new Scene3D(),body:await body(id),motion});
    const b=createFigure({regiment:id,world:new Scene3D(),body:await body(id),motion,stylizedMotion:library});
    try{
      const game=createFight({hero:{regiment:id},foes:[{regiment:'yulin'}]});
      const man=game.hero;
      Object.assign(man,{mounted:false,guard:false,draw:false,act:null,stun:0,face:0,vx:0,vz:0});
      const before=JSON.stringify({x:man.x,z:man.z,hp:man.hp,act:man.act,time:game.time});
      a.update(man,game,1/60);b.update(man,game,1/60);
      assert.equal(samples,0);
      a.struck(0);b.struck(0);
      let up=0,lo=0;
      for(let i=0;i<14;i++){
        a.update(man,game,1/60);b.update(man,game,1/60);
        for(const bone of ['pelvis','spine_03','upperarm_l','upperarm_r'])up=Math.max(up,angle(a.rig.world(bone).r,b.rig.world(bone).r));
        for(const bone of ['thigh_l','thigh_r','calf_l','calf_r'])lo=Math.max(lo,angle(a.rig.world(bone).r,b.rig.world(bone).r));
      }
      assert(samples>0);assert(up>1&&lo>1,`${id} actual skeleton regions upper ${up} lower ${lo}`);
      assert.equal(JSON.stringify({x:man.x,z:man.z,hp:man.hp,act:man.act,time:game.time}),before);
      const prior=samples;b.update(man,game,1/60,{reducedMotion:true});assert.equal(samples,prior);
      t.diagnostic(`${id}: imported reaction sampled ${samples} times, visible body-chain variation`);
    }finally{a.dispose();b.dispose();}
  }
});
