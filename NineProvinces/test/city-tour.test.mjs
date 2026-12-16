import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
const {NODES}=await import('../src/data/map.mjs');
const {FOOTPRINTS}=await import('../src/sim/land.mjs');
const {cityScenery}=await import('../src/view3d/city-scenery.mjs');
const {atlasOrder}=await import('../src/ui/city-tour.mjs');
const {vista,vistaReach,campaignPitch,STUDY_DISTANCE}=await import('../src/view3d/city-camera.mjs');
const {studyRoster}=await import('../src/ui/battle-study.mjs');

test('Gazetteer covers each actual city exactly once, including both scripts and every framing',()=>{
  const cities=Object.keys(NODES).filter(k=>NODES[k].kind==='city');
  assert.equal(cities.length,76);
  assert.deepEqual([...atlasOrder].sort(),cities.sort());
  for(const lang of ['zh','en']){
    const titles=atlasOrder.map(id=>cityScenery(id)[lang]);
    assert.ok(titles.every(Boolean));
    assert.equal(new Set(titles).size,cities.length);
  }
  for(const city of cities)for(const ratio of [.46,1,1.78,2.91]){
    const [gate,close,overview]=[0,1,2].map(i=>vista(FOOTPRINTS[city],ratio,'tour',i));
    for(const v of [gate,close,overview,vista(FOOTPRINTS[city],ratio,'title')])
      assert.ok(Object.values(v).every(Number.isFinite),city);
    assert.ok(close.d<gate.d&&overview.d>gate.d,city);
  }
});

test('Camera tilt stays continuous at the normal campaign zoom limit',()=>{
  const r=Math.PI/180;
  assert.equal(campaignPitch(STUDY_DISTANCE),30*r);
  assert.ok(Math.abs(campaignPitch(20-.0001)-campaignPitch(20))<.00001);
  assert.equal(campaignPitch(20),42*r);
});

test('Inspection skips inactive and opposing units without writing to an army',()=>{
  const army=[{side:0,pos:20},{side:1,pos:23},{side:0,pos:-1},{side:0,pos:13,gone:true},{side:0,pos:12},{side:0,pos:36}].map((u,id)=>Object.freeze({...u,id}));
  const list=studyRoster(Object.freeze(army),0,4);
  assert.deepEqual([list.current,list.step(1),list.step(1),list.step(-1)],[4,5,0,5]);
  assert.equal(studyRoster([],1,null).step(1),undefined);
});

test('The locked camera covers its fog plane even on an ultrawide display',()=>{
  for(const id of atlasOrder)for(const aspect of [.46,1.6,2.913]){
    const frame=vista(FOOTPRINTS[id],aspect,'title');
    const reach=vistaReach(frame,aspect);
    const pitch=frame.pitch*Math.PI/180;
    for(const z of [0,frame.d,frame.d*1.82+36])for(const h of [-1,1])for(const v of [-1,1]){
      const half=z*Math.tan(19*Math.PI/180);
      const x=frame.lateral*frame.d+half*aspect*h;
      const y=(frame.d-z)*Math.cos(pitch)+half*v*Math.sin(pitch);
      assert.ok(Math.hypot(x,y)<reach);
    }
  }
});

test('Painted title retains the eye line across wide, tablet and tall screens',async()=>{
  const {titleCrop}=await import('../src/ui/title-tableau.mjs');
  for(const [w,h] of [[1440,900],[932,320],[1024,768],[768,1024],[430,932],[320,690]]){
    const {width,height,x,y}=titleCrop(w,h);
    assert.ok(Math.abs(width/height-1672/941)<1e-5);
    assert.ok(x<=0&&y<=0&&width+x>=w-.01&&height+y>=(h>w?h*.67:h)-.01);
    const eyeX=(x+width*.66)/w,eyeY=(y+height*.27)/h;
    assert.ok(eyeX>.54&&eyeX<.77&&eyeY>.14&&eyeY<.42);
  }
});

test('Street cameras stay above the terrain around all south gates, even at the ends of the orbit',async()=>{
  const {streetApproach}=await import('../src/view3d/city-camera.mjs');
  const {landAt}=await import('../src/sim/land.mjs');
  const {HEX_H}=await import('../src/sim/hexgrid.mjs');
  const sample={},height=(x,z)=>landAt(x,z,sample).height;
  for(const id of atlasOrder)for(const aspect of [.46,1,1.78,2.913]){
    const f=FOOTPRINTS[id],x=f.x,z=f.z+f.b*HEX_H+.69;
    const frame=vista(f,aspect,'tour',3),s=streetApproach(frame,x,z,height);
    assert.ok(s.street&&s.d>=6.3&&s.d<=frame.d&&s.pitch>=frame.pitch&&s.pitch<70,id);
    assert.ok(Math.abs(frame.rise*frame.d-s.rise*s.d)<1e-6);
    const pitch=s.pitch*Math.PI/180,r=s.d*Math.cos(pitch);
    for(const pan of [-.06,0,.06]){
      const yaw=s.bearing+pan,eye=height(x,z)+s.d*(s.rise+Math.sin(pitch));
      const floor=height(x+r*Math.sin(yaw),z+r*Math.cos(yaw));
      assert.ok(eye-floor>.42,id+' '+aspect+' '+(eye-floor));
    }
  }
});

test('Inspection has three distinct distances for leaders, vehicles and ordinary groups. Calm shots hold still',async()=>{
  const {inspectionShot,clearBearing}=await import('../src/view3d/city-camera.mjs');
  const leader=Object.freeze({x:2,y:1,z:0,heading:0});
  const subject=Object.freeze({...leader,portrait:leader});
  for(const aspect of [.46,1,1.778,2.912])for(const vehicle of [null,'tower','catapult','ram','']){
    const spec={vehicle,subject,quiet:true,short:aspect>2,group:vehicle!==null};
    const [normal,close,wide]=[0,1,2].map(shot=>{
      const settings=Object.freeze({...spec,shot});
      const start=inspectionShot(settings,aspect,0);
      assert.deepEqual(inspectionShot(settings,aspect,60),start);
      return start;
    });
    assert.ok(close.d<normal.d&&normal.d<wide.d,vehicle+' '+aspect);
  }
  const spec={subject,quiet:true,shot:0},shot=inspectionShot(spec,1,0);
  const wall={x:shot.x+Math.sin(shot.yaw)*2,z:shot.z+Math.cos(shot.yaw)*2,r:1,wall:true};
  assert.notEqual(clearBearing(spec,1,[wall],()=>0),shot.yaw);
});

test('One retained roadside mesh stays off the market and waits for all four terrain corners',async()=>{
  const {Scene3D}=await import('@egret/engine/world3d');
  const {createRoadside}=await import('../src/view3d/roadside.mjs');
  const scene=new Scene3D(),view={x:21,z:37};
  let ready=false;
  const land={heightAt:()=>1,ready:(x,z)=>x<21||z<37||ready};
  const patch=createRoadside(scene,land,{vergeAt:()=>()=>2},true);
  patch.update(view,true,true);assert.equal(scene.children.length,0);
  ready=true;patch.update(view,true,true);
  assert.equal(scene.children.length,1);
  const mesh=scene.children[0],pos=mesh.geometry.getAttribute('position').data;
  for(let i=0;i<pos.length;i+=3)assert.ok(Math.abs(pos[i])>=4.76||pos[i+2]<-.04||pos[i+2]>2.63);
  patch.update(view,true,true);assert.equal(scene.children[0],mesh);
  patch.update(view,false);assert.equal(scene.children.length,0);
  assert.ok(mesh.material.isDisposed&&mesh.geometry.isDisposed);patch.dispose();
});
