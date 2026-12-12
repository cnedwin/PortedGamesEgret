import test from 'node:test';
import assert from 'node:assert/strict';
import {framing} from '../src/camera.mjs';
import {createHunt,routes} from '../src/sim/hunt.mjs';

function arena(route=0,aspect=16/9){
  const s=createHunt(3,0,route),camera={aspect,setPosition(){},lookAt(){}};
  const eye=framing(camera),boss=s.enemies[0],p=s.player;
  const move=(finale=-1,reduced=false)=>eye.move(s,1/60,false,reduced,false,false,null,finale);
  return {s,eye,boss,p,move};
}
test('ten skyline entrances frame both fighters and hand control back before the earliest tell',()=>{
  for(const i of routes.keys()){
    const {s,eye,boss,p,move}=arena(i);
    let last;
    for(let tick=0;tick<=70;tick++){
      s.time=tick/60;
      const target=move(),foot=eye.project(p.x,p.z);
      const crown=eye.project(boss.x,boss.z,s.chapter>=9?6.1:4.8);
      const east=eye.project(p.x+1,p.z);
      assert.ok(foot&&foot.v<.87&&crown&&crown.v>.10,s.chapter+' at '+tick);
      assert.ok(east.u>foot.u&&Math.abs(east.v-foot.v)<.001);
      if(!tick)assert.ok(target.scenic&&eye.position[1]<6);
      if(last)assert.ok(Math.abs(foot.v-last.v)<.012);
      last=foot;
    }
    assert.ok(eye.position[1]>14);
  }
});

test('ripostes press in and settle, yielding to a tell or persistent manual zoom',()=>{
  for(const mode of ['impact','ring','line','manual','reduced','portrait','normal blow']){
    const {s,eye,boss,move}=arena(0,mode==='portrait'?.55:16/9);
    s.time=3;
    if(mode==='manual')eye.magnify(.78);
    for(let i=0;i<180;i++)move();
    const base=eye.framing.distance;
    if(mode==='ring'||mode==='line')s.hazards.push({
      kind:mode,source:boss.id,t:.4,x:boss.x,z:boss.z,r:10,length:2
    });
    eye.impact({major:true,riposte:mode!=='normal blow',combo:1});
    for(let i=0;i<5;i++)move(-1,mode==='reduced');
    const near=eye.framing.distance;
    if(mode==='impact')assert.ok(base-near>.95);
    else assert.ok(near>=base-.0001,mode);
    s.hazards=[];
    for(let i=0;i<240;i++)move();
    assert.ok(Math.abs(eye.framing.distance-base)<.001);
  }
});

test('the resolved hunt orbits from the precise impact frame and holds through the results panel',()=>{
  for(const i of routes.keys())for(const aspect of [.46,2.16]){
    const {s,boss,eye,p,move}=arena(i,aspect);
    s.time=7;
    p.x+=2;
    move();
    const start=eye.position;
    s.victory=true;boss.hp=0;
    move(0);
    assert.deepEqual(eye.position,start);
    for(let j=1;j<=42;j++){
      move(j/42);
      assert.ok(eye.project(p.x,p.z)&&eye.project(boss.x,boss.z,4.8));
    }
    const end=eye.position;
    assert.ok(end[1]<start[1]);
    move();
    assert.deepEqual(eye.position,end);
    move(-1,true);
    assert.deepEqual(eye.position[0],p.x+eye.framing.leadX);
  }
});
