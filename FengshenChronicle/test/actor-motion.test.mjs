import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { PROFESSIONS } from '../src/sim/arsenal.mjs';
import { actionSample, advanceStride, footTrack, point, skeleton, weaponPose } from '../src/art/motion.mjs';
import { strideLayers, strideSource } from '../src/art/stride.mjs';

const { bindSkin } = await import('../src/art/skin.mjs');
const motion = () => ({attackAt:-Infinity, hurtAt:-Infinity, step:0});
const step = (m,profile,ratio,t,dt=1/60) => {
  const speed=PROFESSIONS[profile].speed;
  return advanceStride(m,{dx:speed*ratio*dt,dy:0,facing:0,walking:true,profile,speed,time:t,dt});
};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-4, `${a} != ${b}`);

for (const profile of ['guard','ranger','ritualist']) {
  test(profile+' boot contacts are symmetric in every direction, including the planted part of each step',()=>{
    for (const ratio of [.5,1]) for(let octant=0;octant<8;octant++){
      const a=Math.PI*octant/4, x=Math.cos(a), y=Math.sin(a);
      const speed=PROFESSIONS[profile].speed, d=speed*ratio/60;
      const m=advanceStride(motion(),{dx:x*d,dy:y*d,time:0,dt:1/60,walking:true,profile,speed,facing:a});
      const kind=(profile==='guard'?'hero':profile)+(m.back?'Back':'');
      const frame=strideLayers([{key:kind+':0',pivotY:128}])[0];
      const pose=actionSample(m,0,profile);
      const sole=(leg,travel)=>{
        m.step=travel*2*Math.PI/m.stride;
        const bones=skeleton(m,pose,profile,frame,0);
        const source=frame.legs[strideSource(frame.legs,leg,m.frontal)];
        const p=point(bones['foot'+leg],source.boot[0],source.boot[1]);
        return {x:travel*x+p.x*m.mirror,y:travel*y+p.y};
      };
      const land=[];
      for(let i=0;i<3;i++){
        const mark=i*m.stride/2+.1;
        const hit=sole(i%2,mark), loaded=sole(i%2,mark+3);
        near(hit.x,loaded.x);
        near(hit.y,loaded.y);
        land.push(hit.x*x+hit.y*y);
      }
      near(land[1]-land[0],m.stride/2);
      near(land[2]-land[1],m.stride/2);
    }
  });

  test(profile+' half-speed stays a walk when the render clock straddles fixed steps',()=>{
    for (const hz of [45,60,90,120,144]) {
      const m=motion(), speed=PROFESSIONS[profile].speed;
      let prev=0;
      for(let f=0;f<=hz;f++){
        const t=Math.floor(f*60/hz)/60;
        advanceStride(m,{dx:(t-prev)*speed*.5,dy:0,dt:1/hz,time:f/hz,simulationTime:t,profile,
          speed,walking:true,facing:0});
        near(m.run,0);
        prev=t;
      }
      near(m.step,Math.PI*speed/m.stride);
    }
  });

  test(profile+' stride follows displacement, preserves planted motion and separates walk from run',()=>{
    const walk=step(motion(),profile,.5,0),run=step(motion(),profile,1,0);
    assert.ok(walk.run<.1 && run.run>.9);
    assert.ok(walk.stride<run.stride && walk.lift<run.lift);
    assert.equal(run.contact,true);
    const heel=footTrack(run,0);
    assert.equal(heel.grounded,true);
    step(run,profile,1,1/60);
    const next=footTrack(run,0);
    near(heel.x-next.x,PROFESSIONS[profile].speed/60);
    assert.equal(run.contact,false);
    const old=run.step;
    step(run,profile,0,1/60,0);
    assert.equal(run.step,old);
    assert.equal(run.contact,false);
    step(run,profile,0,.14);
    assert.equal(run.walking,false);
    assert.equal(run.step,0);
  });

  test(profile+' weapon follows charge, actual release, recovery and directional recoil',()=>{
    const m=motion(), duration=PROFESSIONS[profile].attackWindup;
    m.attackAt=0;
    const before=actionSample(m,duration*.5,profile);
    assert.equal(before.phase,'windup');
    assert.ok(before.charge>.2);
    m.releasedAt=duration-.012;
    const fired=actionSample(m,m.releasedAt,profile);
    assert.equal(fired.phase,'release');
    assert.equal(fired.key,'attack');
    assert.equal(fired.release,1);
    const anchor={x:32,y:-74,tipX:49,tipY:-81,length:Math.hypot(34,14)};
    const frame={pivotY:128,weaponAnchor:anchor};
    const bones=skeleton(m,fired,profile,frame,duration);
    const blade=weaponPose(anchor,bones);
    const grip=point(bones.hand,15,-67);
    near(Math.hypot(grip.x-blade.tipX,grip.y-blade.tipY),anchor.length);
    near((grip.x+blade.tipX)/2,blade.x);
    assert.equal(actionSample(m,duration+.12,profile).phase,'recover');
    assert.equal(actionSample(m,duration+.32,profile).phase,'idle');
    m.hurtAt=duration;
    assert.equal(actionSample(m,duration+.05,profile).key,'hurt');
    assert.ok(actionSample(m,duration+.06,profile).recoil>.95);
  });
}

test('all bipeds have two isolated leg contours, shared geometry preserves UVs and snapshots',()=>{
  const names=['hero','heroSteel','heroElite','heroEliteSteel','ranger','ritualist'];
  const keys=[...names,...names.map(key=>key+'Back'),'raider','shaman','boss','sentinel','channeler','riverLord','warMarshal'];
  const entries=strideLayers(keys.map(key=>({key:key+':0',w:156,h:146,pivotY:128})));
  assert.equal(entries.length,keys.length*3);
  const frames={};
  for (const entry of entries) frames[entry.key]={...entry,x:0,y:0,width:entry.w*2,height:entry.h*2,page:0};
  const art={frames,atlasSizes:[{width:1024,height:1024}]};
  const key='stride:hero:0', skin=bindSkin(art,key,'guard');
  const m=step(motion(),'guard',1,0);
  const pose=actionSample(m,0,'guard');
  const bind=()=>skeleton(m,pose,'guard',frames[key],0);
  const a=skin(bind()), copy=[...a.positions];
  m.step=4.6;
  const b=skin(bind(),'wind-boots');
  assert.deepEqual(a.uvs,b.uvs);
  assert.deepEqual(a.indices,b.indices);
  assert.deepEqual(a.positions,copy);
  assert.notDeepEqual(a.positions,b.positions);
  assert.notDeepEqual(a.lightColors,b.lightColors);
  assert.ok(b.positions.every(Number.isFinite));
  assert.ok(footTrack(m,0,true).height<footTrack(m,0).height);
});

test('painted boots never fold over at the ankle during the lift, pass or landing',()=>{
  for (const profile of ['guard','ranger','ritualist']) for(const ratio of [.5,1]) {
    for (const a of [0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2]){
      const speed=PROFESSIONS[profile].speed, d=speed*ratio/60;
      const m=advanceStride(motion(),{dx:Math.cos(a)*d,dy:Math.sin(a)*d,time:0,dt:1/60,walking:true,profile,speed,facing:a});
      const key=(profile==='guard'?'hero':profile)+(m.back?'Back':'')+':0';
      const frames={};
      for(const e of strideLayers([{key,w:156,h:146,pivotY:128}])){
        frames[e.key]={...e,x:0,y:0,width:e.w*2,height:e.h*2,page:0};
      }
      const bind=bindSkin({frames,atlasSizes:[{width:1024,height:1024}]},'stride:'+key,profile,m.frontal);
      // Both leg grids precede the torso in the shared skin.
      const legs=2*3*9*6;
      for(let sample=0;sample<36;sample++){
        m.step=sample*Math.PI/18;
        const pose=skeleton(m,actionSample(m,0,profile),profile,frames['stride:'+key],0);
        const {positions:v,indices}=bind(pose);
        for(let k=0;k<legs;k+=3){
          const u=2*indices[k], b=2*indices[k+1], c=2*indices[k+2];
          const area=(v[b]-v[u])*(v[c+1]-v[u+1])-(v[c]-v[u])*(v[b+1]-v[u+1]);
          if(!(area>0))assert.fail(key+' inverted triangle '+k/3+' at sample '+sample);
        }
      }
    }
  }
});

test('close combat fades only the covered part of the mesh and clears it for the next foe',()=>{
  const key='boss:0', frame={x:0,y:0,w:156,h:166,pivotY:148,width:312,height:332,page:0};
  const bind=bindSkin({frames:{[key]:frame},atlasSizes:[{width:512,height:512}]},key,'heavy');
  const m=motion(), bones=skeleton(m,actionSample(m,0,'heavy'),'heavy',frame,0);
  const covered=bind(bones,null,{x:-20,y:-92,weight:1});
  const clear=bind(bones);
  let dim=0;
  for(let i=0;i<covered.positions.length;i+=2){
    const alpha=covered.lightColors[i*2+3];
    if(alpha<.16) dim++;
    if(covered.positions[i]>36 || covered.positions[i+1]>-5) assert.equal(alpha,1);
    assert.equal(clear.lightColors[i*2+3],1);
  }
  assert.ok(dim>5);
  assert.deepEqual(covered.positions,clear.positions);
});

test('wolf gait has separate paw and head transforms, residents nod once when approached',()=>{
  const m={...motion(),walking:true,run:1,step:.8},frame={pivotY:110};
  const pose=actionSample(m,0,'wolf');
  const wolf=skeleton(m,pose,'wolf',frame,0);
  assert.notDeepEqual(wolf.paw0,wolf.paw1);
  assert.notDeepEqual(wolf.muzzle,wolf.tail);
  const rest=skeleton(m,pose,'resident',frame,0);
  const greeting=skeleton({...m,greeting:1},pose,'resident',frame,0);
  assert.notDeepEqual(rest.head,greeting.head);
  assert.deepEqual(rest.root,greeting.root);
});
