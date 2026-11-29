import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import '../vendor/node-register.mjs';
const {Scene3D,loadGltf3D}=await import('@egret/engine/world3d');
const {createFigure}=await import('../src/view/figure.mjs');
const {createHorse}=await import('../src/view/horse.mjs');
const {createMotion}=await import('../src/view/motion.mjs');
const {createFight,step}=await import('../src/sim/fight.mjs');
const {SKILLS,loadout}=await import('../src/sim/regiments.mjs');
const {createStylizedCuePlayer,combineMotionLibraries,skillDisplayClip,reactionDisplayClip,riderDisplayClip}=await import('../src/view/stylized-cues.mjs');
const assets=new URL('../assets/',import.meta.url);
const roles=['yulin','tiger','vanguard','plume','archer'];
const load=(path)=>{const b=readFileSync(new URL(path+'.bin',assets));return createMotion(JSON.parse(readFileSync(new URL(path+'.json',assets))),b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));};
const catalog=id=>combineMotionLibraries(...['stylized','independent','reaction-art','seated'].map(dir=>load('motion/'+dir+'/'+id)));
const body=id=>loadGltf3D(readFileSync(new URL(`characters/${id}-low.glb`,assets)),{decodeImage:async()=>({data:new Uint8Array(4),width:1,height:1})});
const angle=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a.reduce((s,x,i)=>s+x*b[i],0)/(Math.hypot(...a)*Math.hypot(...b)))))*180/Math.PI;
const group=(motion,p,q,regex)=>Math.max(...motion.bones.map((n,i)=>regex.test(n)?angle(p.slice(4*i,4*i+4),q.slice(4*i,4*i+4)):0));

test('all 23 art cue slots sample imported full-body clips on every game motion index',t=>{
  for(const id of roles){
    const base=load('motion/'+id),library=catalog(id);
    const player=createStylizedCuePlayer(base,library);
    const signatures=new Set();
    for(const cue of Object.keys(skillDisplayClip)){
      const a=base.pose(),b=base.pose();base.sample('idle',.3,a);b.set(a);
      assert(player.apply(a,{kind:'skill',id:cue,age:.36,span:.72}));
      const up=group(base,a,b,/spine|upperarm|lowerarm|hand/),lo=group(base,a,b,/thigh|calf|foot|ball/);
      assert(up>1&&lo>1,`${id}/${cue}: ${up} ${lo}`);
      assert.deepEqual(a.slice(-3),b.slice(-3));
      const name=skillDisplayClip[cue],hash=createHash('sha256'),clipPose=base.pose();
      for(const phase of [.2,.5,.8]){
        library.sample(name,phase*library.duration(name),clipPose);
        hash.update(Buffer.from(clipPose.buffer,0,(base.bones.length*4)*4));
      }
      signatures.add(hash.digest('hex'));
      assert(library.has('seat:'+name));
    }
    assert.equal(signatures.size,23,'distinct content, not merely renamed clips');
    t.diagnostic(`${id}: 23 unique clip contents, both body regions changed, no root offset`);
  }
});

const poseState=game=>JSON.stringify({time:game.time,x:game.hero.x,z:game.hero.z,hp:game.hero.hp,act:game.hero.act,mounted:game.hero.mounted});

test('each of the 23 existing game skill slots plays its own full art clip on the real model in an ordinary rules fixture',async t=>{
  for(const [cue,skill] of Object.entries(SKILLS)){
    const id=skill.owner,game=createFight({hero:loadout(id,{skills:[cue]},{player:true}),foes:[loadout('tiger')],seed:3});
    if(game.hero.mounted){
      // Normal in-game input and normal rule progression. No position, health,
      // availability, timing or contact states are overridden for this fixture.
      step(game,{[game.hero.id]:{mount:true}});
      for(let i=0;i<240&&(game.hero.mounted||game.hero.act);i++)step(game,{});
      assert(!game.hero.mounted&&!game.hero.act);
    }
    const motion=load('motion/'+id),library=catalog(id),expected=skillDisplayClip[cue];
    let minPhase=1,maxPhase=0,samples=0;
    const sample=library.sample;
    library.sample=(name,time,out)=>{
      if(name===expected){const phase=time/library.duration(name);minPhase=Math.min(minPhase,phase);maxPhase=Math.max(maxPhase,phase);samples++;}
      return sample(name,time,out);
    };
    const a=createFigure({regiment:id,world:new Scene3D(),body:await body(id),motion});
    const b=createFigure({regiment:id,world:new Scene3D(),body:await body(id),motion,stylizedMotion:library});
    try{
      const man=game.hero;
      let up=0,lo=0;
      step(game,{[man.id]:{skill:0}});
      assert.equal(man.act?.kind,'skill',cue);
      assert.equal(man.act?.id,cue);
      for(let i=0;i<360&&man.act?.kind==='skill'&&man.act.id===cue;i++){
        const before=poseState(game);
        a.update(man,game,1/60);b.update(man,game,1/60);
        assert.equal(poseState(game),before);
        for(const name of ['pelvis','spine_03','upperarm_l','upperarm_r'])up=Math.max(up,angle(a.rig.world(name).r,b.rig.world(name).r));
        for(const name of ['thigh_l','thigh_r','calf_l','calf_r'])lo=Math.max(lo,angle(a.rig.world(name).r,b.rig.world(name).r));
        step(game,{});
      }
      assert(samples>0&&minPhase<.15&&maxPhase>.9,`${cue}: incomplete art playback`);
      assert(up>.5&&lo>.5,`${cue}: whole-body visible fixture regions`);
      t.diagnostic(`${cue}: independent art sampled from early through late play, both body regions verified`);
    }finally{a.dispose();b.dispose();}
  }
});
test('actual model skeleton displays imported cartoon reaction on multiple body regions without editing simulation state',async t=>{
  for(const id of roles){
    const motion=load('motion/'+id),library=catalog(id);
    let samples=0;const names=new Set();
    const sample=library.sample;
    library.sample=(...args)=>{samples++;names.add(args[0]);return sample(...args);};
    const a=createFigure({regiment:id,world:new Scene3D(),body:await body(id),motion});
    const b=createFigure({regiment:id,world:new Scene3D(),body:await body(id),motion,stylizedMotion:library});
    try{
      const game=createFight({hero:{regiment:id},foes:[{regiment:'yulin'}]});
      const man=game.hero;
      Object.assign(man,{mounted:false,guard:false,draw:false,act:null,stun:0,face:0,vx:0,vz:0});
      const before=JSON.stringify({x:man.x,z:man.z,hp:man.hp,act:man.act,time:game.time});
      a.update(man,game,1/60);b.update(man,game,1/60);
      assert.equal(samples,0);
      for(const kind of ['hit','block','deflect']){
        names.clear();
        a.struck(0,undefined,kind);b.struck(0,undefined,kind);
        let up=0,lo=0;
        for(let i=0;i<30;i++){
          a.update(man,game,1/60);b.update(man,game,1/60);
          for(const bone of ['pelvis','spine_03','upperarm_l','upperarm_r'])up=Math.max(up,angle(a.rig.world(bone).r,b.rig.world(bone).r));
          for(const bone of ['thigh_l','thigh_r','calf_l','calf_r'])lo=Math.max(lo,angle(a.rig.world(bone).r,b.rig.world(bone).r));
        }
        assert(names.has(reactionDisplayClip(kind)),`${id}/${kind}`);
        assert(up>.5&&lo>.5,`${id}/${kind} actual skeleton regions`);
      }
      assert(samples>0);
      assert.equal(JSON.stringify({x:man.x,z:man.z,hp:man.hp,act:man.act,time:game.time}),before);
      const prior=samples;b.update(man,game,1/60,{reducedMotion:true});assert.equal(samples,prior);
      t.diagnostic(`${id}: all 3 distinct cartoon response clips sampled on the actual model`);
    }finally{a.dispose();b.dispose();}
  }
});

test('both noninteractive cartoon defeat clip variants render on the existing model',async()=>{
  for(const id of ['yulin','tiger']){
    const motion=load('motion/'+id),library=catalog(id),names=new Set();
    const sample=library.sample;library.sample=(name,time,out)=>{names.add(name);return sample(name,time,out);};
    const game=createFight({hero:loadout(id),foes:[loadout('archer')],seed:3});
    const a=createFigure({regiment:id,world:new Scene3D(),body:await body(id),motion});
    const b=createFigure({regiment:id,world:new Scene3D(),body:await body(id),motion,stylizedMotion:library});
    try{
      // A detached render-state fixture, not a game-state or injury simulation.
      const shown={...game.hero,alive:false,mounted:false,act:null,guard:false,draw:false};
      const before=poseState(game);let up=0,lo=0;
      for(let i=0;i<40;i++){
        a.update(shown,game,1/60);b.update(shown,game,1/60);
        for(const name of ['spine_03','upperarm_l','upperarm_r'])up=Math.max(up,angle(a.rig.world(name).r,b.rig.world(name).r));
        for(const name of ['thigh_l','thigh_r','calf_l','calf_r'])lo=Math.max(lo,angle(a.rig.world(name).r,b.rig.world(name).r));
      }
      assert(names.has(id==='tiger'?'Death_B':'Death_A'));
      assert(up>.5&&lo>.5);assert.equal(poseState(game),before);
    }finally{a.dispose();b.dispose();}
  }
});

test('actual rider model plays independent seated idle, entry, exit and reaction art while original saddle placement and state remain unchanged',async t=>{
  const id='plume',game=createFight({hero:loadout(id),foes:[loadout('tiger')],seed:3}),man=game.hero;
  const motion=load('motion/'+id),library=catalog(id),names=new Set();
  const sample=library.sample;library.sample=(name,time,out)=>{names.add(name);return sample(name,time,out);};
  const world=new Scene3D(),horseBody=await body('horse'),horse=createHorse({body:horseBody,world});
  const a=createFigure({regiment:id,world:new Scene3D(),body:await body(id),motion});
  const b=createFigure({regiment:id,world:new Scene3D(),body:await body(id),motion,stylizedMotion:library});
  const frame=()=>{
    horse.update(man.horse,1/60);
    const before=poseState(game),seat=horse.seat();
    a.update(man,game,1/60,{seat});b.update(man,game,1/60,{seat});
    assert.equal(poseState(game),before);
    if(man.mounted&&!man.act){
      const p=a.holder.getWorldPosition(),q=b.holder.getWorldPosition();
      assert(Math.hypot(...p.map((v,i)=>v-q[i]))<1e-5,'saddle anchor unchanged');
    }
  };
  try{
    let lower=0;
    for(let i=0;i<80;i++){
      step(game,{});frame();
      for(const name of ['thigh_l','thigh_r','calf_l','calf_r'])lower=Math.max(lower,angle(a.rig.world(name).r,b.rig.world(name).r));
    }
    assert(names.has(riderDisplayClip.idle));assert(lower>.2,'seated lower display changes on the actual model');
    for(const kind of ['hit','block','deflect']){
      a.struck(0,undefined,kind);b.struck(0,undefined,kind);
      for(let i=0;i<30;i++){step(game,{});frame();}
      assert(names.has('seat:'+reactionDisplayClip(kind)));
    }
    step(game,{[man.id]:{mount:true}});
    for(let i=0;i<240&&(man.mounted||man.act);i++){frame();step(game,{});}
    assert(!man.mounted&&!man.act);assert(names.has(riderDisplayClip.dismount));
    step(game,{[man.id]:{mount:true}});
    for(let i=0;i<240&&(!man.mounted||man.act);i++){frame();step(game,{});}
    assert(man.mounted&&!man.act);assert(names.has(riderDisplayClip.mount));
    t.diagnostic('actual model: seat idle, three seated reactions, entry/exit all sampled; game state and stable saddle anchor unchanged');
  }finally{a.dispose();b.dispose();horse.dispose();horseBody.dispose();}
});
