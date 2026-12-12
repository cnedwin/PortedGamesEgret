import {test} from 'node:test';
import assert from 'node:assert/strict';
import {framing} from '../src/camera.mjs';
import {createGame} from '../src/sim/game.mjs';

function view(zoom){
  const camera={aspect:932/320,setPosition(){},lookAt(){}};
  const eye=framing(camera);
  eye.magnify(zoom);
  const s=createGame(722),kui=s.enemies.find(e=>e.kind==='kui');
  s.power=1;
  return {s,eye,kui};
}
test('the hornless mane clears the boss bar and the hero stays visible at phone zoom',()=>{
  for(const zoom of [.78,1,1.65])for(const separation of [12.5,10,6,4,1,-4,-9]){
    const {s,eye,kui}=view(zoom);
    s.player.z=kui.z+separation;
    for(let n=0;n<90;n++)eye.move(s,1/60,false,false);
    const mane=eye.project(kui.x,kui.z,4.8);
    const feet=eye.project(s.player.x,s.player.z);
    assert.ok(mane&&mane.v>.14,'boss at '+separation);
    assert.ok(feet&&feet.v<.86,'hero at '+separation);
  }
});
test('reduced motion disables shake and a crowd does not multiply impulse amplitude',()=>{
  const {s,eye}=view(1);
  eye.move(s,0,false,true);
  const origin=()=>eye.project(s.player.x,s.player.z);
  const before=origin();
  eye.shake(.19,1.4);
  eye.move(s,0,false,true);
  assert.deepEqual(origin(),before);
  eye.move(s,0,false,false);
  const one=origin();
  assert.notDeepEqual(one,before);
  for(let i=0;i<15;i++)eye.shake(.05,.02);
  eye.move(s,0,false,false);
  assert.deepEqual(origin(),one);
});
test('the opening portrait coasts out and stays skippable throughout the reveal',()=>{
  const start=()=>{
    const {s,eye}=view(1);
    return {s,eye,face:()=>eye.project(0,56,1.79)};
  };
  const {s,eye,face}=start();
  eye.move(s,0,true,false);
  const near=face();
  assert.ok(near&&near.u>.51&&near.v>.08&&near.v<.5);
  eye.move(s,0,false,false);
  assert.deepEqual(face(),near);
  for(let i=0;i<60;i++)eye.move(s,1/60,false,false);
  assert.ok(eye.project(0,56,0));
  const wide=start();
  wide.eye.move(wide.s,0,true,true);
  const still=start();
  still.eye.move(still.s,0,true,false,true);
  assert.deepEqual(wide.face(),still.face());
  assert.ok(wide.eye.project(0,56,0)&&!eye.inView(80,80));
});

test('all four guardians stay framed without swinging the movement axes',()=>{
  for(const kind of ['kui','turtle','fish','wing']){
    const {s,eye}=view(1.65),boss=s.enemies.find(e=>e.kind===kind);
    Object.assign(s.player,{x:boss.x+3,z:boss.z+5});
    eye.move(s,1/60,false,false);
    assert.equal(eye.framing.boss,kind);
    const feet=eye.project(s.player.x,s.player.z);
    const east=eye.project(s.player.x+1,s.player.z);
    const crown=eye.project(boss.x,boss.z,kind==='kui'?4.8:2.6);
    assert.ok(feet.v<.86&&crown.v>.14);
    assert.ok(eye.framing.leadX<0&&eye.framing.leadZ<0);
    assert.ok(east.u>feet.u&&Math.abs(east.v-feet.v)<.001);
  }
});

test('ring escape space eases in and out, respecting manual zoom and reduced motion',()=>{
  const {s,eye,kui}=view(1);
  s.player.z=kui.z+5;
  const frame=(reduced=false)=>{eye.move(s,1/60,false,reduced);return eye.framing};
  const base=frame().distance;
  const ring={kind:'ring',r:8.9,t:1,source:kui.id};
  s.hazards.push(ring);
  let prev=base;
  for(let i=0;i<60;i++){
    const {distance}=frame();
    assert.ok(distance>=prev&&distance-prev<.12);
    prev=distance;
  }
  assert.ok(prev>base+1&&prev<base+1.4);
  s.hazards.length=0;
  for(let i=0;i<90;i++){
    const {distance}=frame();
    assert.ok(distance>=base&&distance<=prev);
    prev=distance;
  }
  assert.ok(prev<base+.03);
  s.hazards.push(ring);
  assert.equal(frame(true).pullback,0);
  eye.magnify(1.5);
  for(let i=0;i<120;i++)assert.equal(frame().pullback,0);
  assert.ok(eye.framing.distance<base);
  assert.ok(Math.abs(eye.zoom-1.5)<.001);
});

test('portrait and square views keep both ends of a lateral duel in frame',()=>{
  for(const aspect of [.46,.75,1])for(const zoom of [.78,1,1.65]){
    const {s,kui}=view(zoom),eye=framing({aspect,setPosition(){},lookAt(){}});
    eye.magnify(zoom);
    Object.assign(s.player,{x:kui.x+12,z:kui.z});
    for(let i=0;i<90;i++)eye.move(s,1/60,false,false);
    assert.ok(eye.project(kui.x,kui.z,4.8));
    assert.ok(eye.project(s.player.x,s.player.z));
  }
});

test('the temple approach reveals the suspended disc without moving the player or rotating the controls',()=>{
  const {s,eye,kui}=view(1);
  let visible=0,prev;
  for(let i=0;i<146;i++){
    const p=s.player;
    p.z=-17.9-.125*i;
    s.phase=p.z< -25.5?1:0;
    eye.move(s,1/60,false,false);
    const feet=eye.project(p.x,p.z);
    const east=eye.project(p.x+1,p.z);
    assert.ok(feet.v>.45&&feet.v<.86&&east.u>feet.u&&Math.abs(east.v-feet.v)<.001);
    if(prev)assert.ok(Math.abs(feet.v-prev)<.022);
    prev=feet.v;
    const disc=eye.project(kui.x,kui.z-19.7,5.31);
    if(disc?.v>.075)visible++;
    if(s.phase)assert.ok(eye.project(kui.x,kui.z,4.8).v>.14);
  }
  assert.ok(visible>18);
  for(const reduced of [true,false]){
    const {s,eye}=view(1);
    s.player.z=-24.7;
    eye.move(s,1/60,false,reduced,!reduced);
    assert.equal(eye.position[1],eye.framing.distance+.5);
  }
});

test('terrain clipping retains visible box corners and off-camera shadow casters',()=>{
  const {s,eye}=view(1);
  const target=eye.move(s,1/60,false,true);
  assert.ok(target.seesBox([-1,0,55,1,2,57]));
  assert.equal(target.seesBox([80,0,55,91,7,57]),false);
  assert.equal(target.seesBox([-1,0,77,1,9,90]),false);
  let casters=0;
  for(let x=-38;x<=38;x+=2)for(let z=20;z<=78;z+=2){
    const box=[x-1,0,z-1,x+1,8,z+1];
    const visible=target.seesBox(box);
    for(const a of [-1,1])for(const b of [-1,1])for(const y of [0,8]){
      if(eye.project(x+a,z+b,y))assert.ok(visible);
    }
    if(!visible&&eye.project(x-4,z+7)){
      assert.ok(target.seesBox(box,.5,.875));
      casters++;
    }
  }
  assert.ok(casters>0);
});
