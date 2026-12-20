import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import '../vendor/node-register.mjs';
import {HERO_FILES} from '../src/origins.mjs';
import {DT} from '../src/sim/combat.mjs';
import {createGame,step} from '../src/sim/game.mjs';

const {Scene3D,loadGltf3D}=await import('@egret/engine/world3d');
const {bindHero}=await import('../src/actors/wuzu.mjs');

async function rig(t,origin){
  const asset=await loadGltf3D(await readFile(new URL('../'+HERO_FILES[origin],import.meta.url)),{
    decodeImage:async()=>({width:1,height:1,data:new Uint8Array([255,255,255,255])})
  });
  const hero=bindHero(new Scene3D(),asset);
  t.after(()=>hero.dispose());
  const s=createGame(722,{origin}),p=s.player;
  s.enemies=[];
  const pose=(dt=DT)=>hero.update(p,dt,{profile:s.profile});
  const joint=name=>hero.root.getObjectByName('mixamorig:'+name).getWorldPosition();
  const next=input=>{step(s,input);pose()};
  return {hero,s,p,pose,joint,next};
}

for(const [origin,file] of HERO_FILES.entries()){
  test(file+' runs through toe-off, suspension and opposite arm drive',async t=>{
    const {p,pose,joint}=await rig(t,origin);
    p.x=p.z=p.angle=0;
    pose(0);
    p.moving=true;
    let flight=0,contact=0,lead=0,trail=0;
    for(let tick=1;tick<=72;tick++){
      p.z+=7.5*DT;
      pose();
      if(tick<15)continue;
      const l=joint('LeftFoot'),r=joint('RightFoot');
      const left=joint('LeftHand'),right=joint('RightHand');
      if(Math.min(l[1],r[1])>.29)flight++;
      if(Math.min(l[1],r[1])<.16)contact++;
      if(l[1]>.48&&r[1]<.18&&left[2]>right[2]+.32)lead++;
      if(r[1]>.48&&l[1]<.18&&right[2]>left[2]+.32)trail++;
    }
    assert.ok(flight>=8&&contact>=16,'both suspension and supported phases');
    assert.ok(lead>=4&&trail>=4,'both arms carry through on the opposite footfall');
    // Pushing a blocked stick must not keep the legs cycling.
    for(let i=0;i<28;i++)pose();
    assert.ok(Math.max(joint('LeftFoot')[1],joint('RightFoot')[1])<.2);
  });

  test(file+' rolls through the actual dodge, with no drift on restart or hit stop',async t=>{
    const {hero,p,pose,joint,next}=await rig(t,origin);
    const dir=origin%2?1:-1;
    const start=p.x;
    pose(0);
    next({dodge:true,dodgeX:dir});
    assert.ok(dir*(joint('Head')[0]-joint('Hips')[0])>.1,'first tick leans toward the dodge');
    let ticks=0,inverted=0;
    while(p.dodge&&ticks<20){
      const head=joint('Head'),hips=joint('Hips');
      assert.ok(Math.abs(hero.root.position[0]-p.x)<.0001&&Math.abs(hero.root.position[2]-p.z)<.0001);
      assert.ok(head[1]>.13&&joint('HeadTop_End')[1]>.04);
      for(const side of ['Left','Right']){
        for(const name of ['HandMiddle3','Leg','Foot'])assert.ok(joint(side+name)[1]>.024);
      }
      if(head[1]+.25<hips[1])inverted++;
      if(ticks===7){
        const hand=joint('LeftHand');
        pose(0);
        assert.deepEqual(joint('LeftHand'),hand);
        const restored=await rig(t,origin);
        Object.assign(restored.p,p);
        restored.pose(0);
        assert.deepEqual(restored.joint('Head'),head);
        assert.deepEqual(restored.joint('LeftHand'),hand);
      }
      next({});
      ticks++;
    }
    assert.equal(ticks,17);
    assert.ok(inverted>=3,'the head passes underneath the hips');
    assert.ok(Math.abs(p.x-start)>4.3&&joint('Head')[1]>1.6);
  });
}

test('a perfect counter takes the pose back on its first accepted tick',async t=>{
  const {p,joint,next}=await rig(t,0);
  next({dodge:true,z:-1});
  for(let i=0;i<7;i++)next({});
  assert.ok(joint('Head')[1]<.4);
  p.counter=.4;
  next({attack:true,aimX:1});
  assert.equal(p.dodge,0);
  assert.ok(p.riposte&&p.attack>0);
  assert.ok(joint('Head')[1]>1.5);
});
