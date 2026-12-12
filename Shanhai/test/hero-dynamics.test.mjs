import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import '../vendor/node-register.mjs';
import {createGame,step} from '../src/sim/game.mjs';
import {DT} from '../src/sim/combat.mjs';
import {HERO_FILES} from '../src/origins.mjs';

const {Scene3D,loadGltf3D}=await import('@egret/engine/world3d');
const {bindHero}=await import('../src/actors/wuzu.mjs');
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);

for(const [origin,file] of HERO_FILES.entries()){
  test(file+' releases on the simulation tick, carries through on planted feet and freezes cleanly',async t=>{
    const asset=await loadGltf3D(await readFile(new URL('../'+file,import.meta.url)),{
      decodeImage:async()=>({width:1,height:1,data:new Uint8Array([255,255,255,255])})
    });
    const hero=bindHero(new Scene3D(),asset);
    t.after(()=>hero.dispose());
    const s=createGame(722,{origin}),p=s.player;
    s.enemies=[];p.angle=0;
    const pose=dt=>hero.update(p,dt,{profile:s.profile});
    const joint=name=>hero.root.getObjectByName('mixamorig:'+name).getWorldPosition();
    const uniform=asset.materials[0].shader.uniforms;
    // Determine the physical sides without trusting the exporter labels.
    const left=joint('LeftArm')[0]>joint('RightArm')[0]?'Left':'Right';
    const right=left==='Left'?'Right':'Left';
    pose(0);
    const feet=()=>[joint('LeftFoot'),joint('RightFoot')];
    const hold={attack:true,aimZ:1};
    function advanceUntilClear(key,input){
      for(let tick=0;p[key]&&tick<60;tick++){step(s,input);pose(DT)}
      assert.equal(p[key],0,key+' should finish within one second');
    }
    for(let i=1;i<=4;i++){
      if(i===4)p.counter=.4;
      step(s,hold);
      assert.equal(p.combo,Math.min(i,3));
      assert.equal(!!p.riposte,i===4);
      pose(DT);
      // A short shot used to begin midway through Wu Zu's wind-up, and
      // a long cast would run well past the simulation's contact tick.
      assert.equal(uniform[3]+uniform[7],0);
      advanceUntilClear('contact',hold);
      const lead=origin===1||i===2?left:right;
      const other=lead===left?right:left;
      const hand=joint(lead+'Hand'),rear=joint(other+'Hand');
      const offset=p.riposte?4:0;
      assert.ok(uniform[offset+3]>.95);
      assert.ok(distance(uniform.subarray(offset,offset+3),hand)<.001,'light must follow the physical hand');
      assert.ok(hand[2]-p.z>.42);
      if(origin===1)assert.ok(distance(rear,joint('Head'))<.34,'draw to cheek');
      if(origin===3)assert.ok(Math.abs(hand[0]-rear[0])>.72&&rear[2]>p.z+.14,'two-handed release');
      const planted=feet();
      for(let j=0;j<3;j++){
        pose(0);
        assert.deepEqual(feet(),planted);
        assert.deepEqual(joint(lead+'Hand'),hand);
      }
      for(let j=0;j<3;j++){step(s,{});pose(DT)}
      for(const [index,foot] of feet().entries())assert.ok(distance(planted[index],foot)<.001);
      assert.ok(distance(hand,joint(lead+'Hand'))>.005,'the upper body continues after release');
      advanceUntilClear('attack',{});
      assert.equal(uniform[3]+uniform[7],0);
    }
    // Test both directions in character space. This isolates the gait from
    // world turning and covers the ranger's unusually narrow bind pose.
    p.moving=true;
    for(const dx of [5.7,-5.7]){
      for(let tick=0;tick<50;tick++){
        p.x+=dx*DT;
        pose(DT);
        const a=joint(left+'Foot'),b=joint(right+'Foot');
        assert.ok(a[0]-b[0]>.11,'feet must not cross during a sidestep');
        assert.ok(Math.min(a[1],b[1])<.19,'one boot remains grounded');
      }
    }
  });
}
