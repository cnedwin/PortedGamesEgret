import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import '../vendor/node-register.mjs';
import {createGame,step} from '../src/sim/game.mjs';
import {DT} from '../src/sim/combat.mjs';
const {createActors}=await import('../src/actors.mjs');

async function loadWarrior(){
  const {Scene3D,loadGltf3D}=await import('@egret/engine/world3d');
  const {bindHero}=await import('../src/actors/wuzu.mjs');
  const bytes=await readFile(new URL('../assets/wuzu.glb',import.meta.url));
  const asset=await loadGltf3D(bytes,{
    decodeImage:async()=>({width:1,height:1,data:new Uint8Array([255,255,255,255])})
  });
  const scene=new Scene3D();
  return {scene,asset,hero:bindHero(scene,asset)};
}

test('one portrait shares the armour rig without retaining the old head',async()=>{
  const {asset,hero}=await loadWarrior();
  try{
    const meshes=[];
    asset.scene.traverse(n=>{if(n.geometry)meshes.push(n)});
    assert.equal(meshes.length,2);
    const body=meshes.find(n=>n.material.name==='Armour');
    const head=meshes.find(n=>n.material.name==='Jade Crown');
    assert.equal(body.skeleton,head.skeleton);
    assert.equal(body.material.shader.uniforms[13],0);
    assert.equal(head.material.shader.uniforms[13],1);
    for(const {geometry:g} of meshes){
      assert.equal(new Set(g.index.data).size,g.vertexCount);
    }
    // In normalized bind space the original garment ends at the nape.
    const nape=body.geometry.boundingBox[4],g=head.geometry;
    assert.ok(nape<.85&&g.boundingBox[1]<nape&&g.boundingBox[4]>.98);
    const skull=head.skeleton.bones.findIndex(b=>b.name==='mixamorig:Head');
    const positions=g.getAttribute('position').data;
    const joints=g.getAttribute('joints').data,weights=g.getAttribute('weights').data;
    for(let i=0;i<g.vertexCount;i++){
      if(positions[i*3+1]<=nape)continue;
      assert.equal(joints[i*4],skull);
      assert.equal(weights[i*4],1);
    }
  }finally{
    hero.dispose();
  }
});

test('the packed warrior braces and strikes on the damage tick, then recovers',async()=>{
  const {scene,asset,hero}=await loadWarrior();
  const s=createGame(7), p=s.player;
  const position=name=>asset.scene.getObjectByName('mixamorig:'+name).getWorldPosition();
  const reach=()=>{
    const hand=position('RightHand');
    return (hand[0]-p.x)*Math.sin(p.angle)+(hand[2]-p.z)*Math.cos(p.angle);
  };
  const left=new Float32Array(3), right=new Float32Array(3);
  try{
    hero.update(p,DT);
    const idle=reach(),hip=position('Hips')[1];
    step(s,{skill:true});
    assert.ok(s.events.some(e=>e.type==='hit'));
    hero.update(p,DT);
    const impact=reach();
    assert.ok(impact-idle>.45);
    assert.ok(position('Hips')[1]<hip-.045);
    hero.boots(left,right);
    assert.deepEqual(left,position('LeftFoot'));
    assert.deepEqual(right,position('RightFoot'));
    assert.ok(Math.min(left[1],right[1])>.08&&Math.min(left[1],right[1])<.2);
    hero.update(p,0);
    assert.equal(reach(),impact);
    for(let i=0;i<34;i++){
      step(s,{});
      hero.update(p,DT);
      assert.ok(reach()<=impact+.02);
    }
    assert.ok(Math.abs(reach()-idle)<.1);
  }finally{
    hero.dispose();
  }
  assert.equal(scene.children.length,0);
  assert.ok(asset.materials.every(m=>m.isDisposed));
});

test('a single rig can change its insignia without tinting the portrait or leaking charge into the title',async()=>{
  const {scene,asset,hero}=await loadWarrior(),actors=createActors(scene);
  actors.setHero(hero);
  const cloth=asset.materials.find(m=>m.name==='Armour').shader.uniforms;
  const head=asset.materials.find(m=>m.name==='Jade Crown').shader.uniforms;
  const original=head.slice();
  try{
    for(const job of [1,2,3,4,5,6,0]){
      const s=createGame(1,{job,xp:4400});
      s.player.valor=100;
      actors.update(s,DT,{title:true});
      assert.equal(cloth[14],job);
      assert.equal(cloth[15],0);
      actors.update(s,DT);
      assert.equal(cloth[15]>0,job>=3);
      assert.deepEqual(head,original);
    }
    const legacy=createGame(1,{gold:30,items:[]});
    delete legacy.player.valor;
    delete legacy.player.ultimate;
    actors.update(legacy,DT);
    assert.equal(cloth[14],0);
    assert.equal(cloth[15],0);
  }finally{
    actors.dispose();
  }
});

test('ultimate poses hold through impact freeze and match the four Whirlwind contacts',async()=>{
  const {scene,asset,hero}=await loadWarrior(),actors=createActors(scene);
  actors.setHero(hero);
  const joint=name=>Array.from(asset.scene.getObjectByName('mixamorig:'+name).getWorldPosition());
  const arms=()=>[...joint('LeftHand'),...joint('RightHand')];
  const glow=asset.materials.find(m=>m.name==='Armour').shader.uniforms;
  const feet=[new Float32Array(3),new Float32Array(3)];
  try{
    for(const job of [3,4,5,6]){
      const s=createGame(17,{job,xp:4400}),p=s.player;
      const foe=s.enemies.find(e=>!e.major);
      Object.assign(foe,{x:p.x,z:p.z-2,hp:1500,maxHp:1500,stun:3});
      p.valor=100;
      actors.update(s,DT);
      step(s,{ultimate:true});
      assert.ok(s.events.some(e=>e.type==='ultimate'&&e.job===job));
      actors.update(s,DT);
      const first=arms();
      assert.ok(glow[15]>1);
      if(job===3)assert.ok(Math.max(first[1],first[4])<.44,'both fists strike low');
      if(job===4)assert.ok(Math.abs(first[0]-first[3])<.16&&first[1]>1.3,'palms meet at chest height');
      if(job===5)assert.ok(Math.abs(first[0]-first[3])>1,'arms spread to reap');
      let hits=0,frozen=0;
      for(let frame=0;p.ultimate&&frame<70;frame++){
        const pose=arms(),tick=s.actionTick;
        if(s.events.some(e=>e.type==='hit'&&e.ultimate===job)){
          if(job===6){
            const forward=hits%2?pose[5]-pose[2]:pose[2]-pose[5];
            assert.ok(forward>.58,'alternate the leading hand on each impact');
          }
          hits++;
        }
        hero.boots(...feet);
        assert.ok(Math.min(feet[0][1],feet[1][1])>.08&&Math.min(feet[0][1],feet[1][1])<.23);
        step(s);
        actors.update(s,DT);
        if(s.actionTick===tick){
          frozen++;
          assert.deepEqual(arms(),pose);
        }
      }
      assert.ok(frozen>0);
      assert.equal(hits,job===6?4:1);
      assert.equal(glow[15],0);
      assert.equal(p.ultimate,0);
    }
  }finally{
    actors.dispose();
  }
});

test('stride follows actual travel, not wall pressure, title resets and hit stop',async()=>{
  const {asset,hero}=await loadWarrior(),p=createGame(722).player;
  const ankle=name=>asset.scene.getObjectByName('mixamorig:'+name+'Foot').getWorldPosition();
  const boots=()=>[...ankle('Left'),...ankle('Right')];
  try{
    p.angle=0;p.moving=true;
    hero.update(p,DT);
    const start=boots();
    for(let i=0;i<23;i++)hero.update(p,DT);
    assert.ok(Math.abs(boots()[2]-start[2])<.015,'no running cycle at a wall');
    const initial=p.z,fast=[],supports=[];
    // Running has a suspension interval between footfalls. Follow an
    // entire second, including takeoff, heel recovery and both landings.
    let air=0,reach=0;
    for(let frame=0;frame<60;frame++){
      p.z+=7.5*DT;
      hero.update(p,DT);
      const pair=boots();
      fast.push(pair);
      const low=Math.min(pair[1],pair[4]);
      assert.ok(low>.13&&low<.47,'boots stay above the floor and within the running arc');
      if(low>.29)air++;
      reach=Math.max(reach,Math.abs(pair[2]-pair[5]));
      if(frame<6||low>=.16)continue;
      const foot=pair[1]<pair[4]?0:3;
      if(supports.at(-1)?.foot!==foot)supports.push({foot,z:pair[foot+2],frames:0});
      const support=supports.at(-1);
      support.frames++;
      assert.ok(Math.abs(pair[foot+2]-support.z)<.065,'loaded foot holds its place on the ground');
    }
    assert.deepEqual(supports.map(s=>s.foot),[3,0,3,0],'alternate the supporting boot');
    assert.ok(supports.every(s=>s.frames>=3),'each footfall has a loaded phase');
    assert.ok(air>=12&&air<=24,'brief suspension between steps');
    assert.ok(reach>1,'the legs separate in a full stride');
    hero.update(p,0);
    assert.deepEqual(boots(),fast.at(-1));
    hero.update(p,0,{title:true});
    p.z=initial;
    hero.update(p,DT);
    for(let frame=1;frame<fast.length;frame+=2){
      p.z+=15*DT;
      hero.update(p,2*DT);
      const slow=boots();
      for(let i=0;i<6;i++)assert.ok(Math.abs(slow[i]-fast[frame][i])<.01,'same travel at 30 and 60 FPS');
    }
  }finally{hero.dispose()}
});

test('each strike leads with its corresponding hand, plants a foot and recovers',async()=>{
  const {asset,hero}=await loadWarrior(),s=createGame(722),p=s.player;
  s.enemies=[];
  p.angle=0;
  const joint=name=>asset.scene.getObjectByName('mixamorig:'+name).getWorldPosition();
  const lead=['Right','Left','Right'];
  try{
    for(let tick=0;tick<78;tick++){
      const before=p.contact;
      step(s,{attack:tick<45,aimZ:1});
      hero.update(p,DT);
      if(before&&!p.contact){
        const hand=lead.shift();
        assert.ok(hand);
        const other=hand==='Left'?'Right':'Left';
        assert.ok(joint(hand+'Hand')[2]-joint(other+'Hand')[2]>.58,'contact leads');
        assert.ok(joint(hand+'Foot')[2]>joint(other+'Foot')[2],'step follows strike');
        assert.ok(Math.min(joint('LeftFoot')[1],joint('RightFoot')[1])<.19);
      }
    }
    assert.equal(lead.length,0);
    assert.ok(Math.abs(joint('RightHand')[2]-joint('LeftHand')[2])<.15);
  }finally{hero.dispose()}
});

test('strafe keeps boots apart and recoil follows the incoming side through hit stop',async()=>{
  const {scene,asset,hero}=await loadWarrior(),actors=createActors(scene);
  const s=createGame(722),p=s.player;
  actors.setHero(hero);
  const pos=name=>asset.scene.getObjectByName('mixamorig:'+name).getWorldPosition();
  try{
    p.moving=true;p.angle=0;
    for(let i=0;i<90;i++){
      p.x+=(i<45?1:-1)*DT*5.7;
      s.actionTick++;
      actors.update(s,DT);
      const a=pos('LeftFoot'),b=pos('RightFoot');
      assert.ok(a[0]-b[0]>.14&&Math.min(a[1],b[1])<.20);
    }
    p.moving=false;p.hit=.17;
    const strike=angle=>{
      actors.emit({type:'hurt',angle});
      actors.update(s,0);
      const head=pos('Head');
      actors.update(s,DT);
      assert.deepEqual(pos('Head'),head);
      return head[0];
    };
    assert.ok(strike(Math.PI/2)-strike(-Math.PI/2)>.16);
  }finally{actors.dispose()}
});
