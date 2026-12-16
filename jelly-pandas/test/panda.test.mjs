import assert from 'node:assert/strict';
import { test } from 'node:test';

await import('../vendor/node-register.mjs');
const { SKINS } = await import('../src/data.mjs');
const { createPanda } = await import('../src/panda.mjs');

const DT = 1 / 60;
const idle = {
  x: 0, y: 0, z: 0, facing: 0, speedNow: 0, grounded: true,
  rolling: false, slamming: false, charge: 0, down: false, hurtFlash: 0, iframe: 0,
};

test('the actual panda rig squashes, stretches on takeoff, and rebounds after a slam', () => {
  for (const jelly of [true, false]) {
    const panda = createPanda(SKINS[0], jelly);
    const pose = panda.node.children[0];
    let time = 0;
    const next = (state) => {
      time += DT;
      panda.update(DT, state, time);
      return pose.scale[1];
    };

    assert.equal(panda.jelly.meshes.length, 23);
    assert.equal(panda.jelly.meshes.filter((mesh) => mesh.castShadow).length, 11);
    for (let i = 0; i < 36; i++) next({ ...idle, charge: 0.75 });
    assert.ok(pose.scale[1] < 0.7);
    panda.launch(1);
    assert.ok(next({ ...idle, grounded: false }) > 1.1);

    panda.land(5, true);
    assert.ok(next(idle) < 0.8);
    let peak = pose.scale[1];
    for (let i = 0; i < 36; i++) peak = Math.max(peak, next(idle));
    assert.ok(peak > 1.05);
    assert.ok(Math.abs(pose.scale[1] - 1) < 0.02);
  }
});

test('the eight gummy skins keep the draw/shadow budget and use an opaque readable face', () => {
  const maps = new Set();
  for (const skin of SKINS) {
    const high = createPanda(skin, true);
    const low = createPanda(skin, false);
    for (const panda of [high, low]) {
      assert.equal(panda.jelly.meshes.length, 23);
      assert.equal(panda.jelly.meshes.filter(mesh => mesh.castShadow).length, 11);
      // All original facial and limb parts remain. The number of transparent
      // and refracting authors goes down rather than multiplying passes.
      assert.equal(panda.jelly.meshes.filter(mesh => mesh.material.transmission > 0).length, panda === high ? 3 : 0);
      assert.equal(panda.jelly.meshes.filter(mesh => mesh.castShadow && !mesh.material.transmission).length, panda === high ? 8 : 11);
      assert.equal(panda.jelly.meshes.filter(mesh => mesh.material.alphaMode === 'blend').length, 4);
    }
    const body = high.jelly.meshes.find(mesh => mesh.material.map).material;
    assert.ok(body.transmission >= 0.6 && body.transmission < 0.75);
    assert.ok(body.clearcoat >= 0.5);
    assert.ok(high.jelly.meshes.filter(mesh => mesh.castShadow && !mesh.material.transmission)
      .every(mesh => mesh.material.clearcoat > 0 && mesh.material.alphaMode === 'opaque'));
    const fallback = low.jelly.meshes.find(mesh => mesh.material.map).material;
    assert.equal(fallback.map, body.map, 'both quality tiers reuse exactly the same belly-stamp texture');
    const repeated = createPanda(skin, true);
    assert.equal(repeated.jelly.meshes.find(mesh => mesh.material.map).material.map, body.map);
    maps.add(body.map);
  }
  assert.equal(maps.size, SKINS.length, 'each of eight distinct stamp designs survives');
});

test('rolling tucks the same limbs, charge squints and release recovers without moving the simulation root', () => {
  const panda = createPanda(SKINS[0], true), pose = panda.node.children[0], pivot = pose.children[0];
  const head = pivot.children.find(child => child.children.length > 8);
  const limbs = pivot.children.filter(child => child.children.length === 1);
  const eyes = head.children.filter(child => child.children.length === 3);
  assert.equal(limbs.length, 4);
  assert.equal(eyes.length, 2);
  panda.blink = 99;
  let t = 0;
  const pos = { x: 3, y: 2, z: -1 };
  const next = (state = {}) => {
    t += DT;
    panda.update(DT, { ...idle, ...pos, ...state }, t);
    assert.deepEqual(Array.from(panda.node.position), [pos.x, pos.y, pos.z]);
    assert.ok(Math.abs(pose.scale[0] * pose.scale[1] * pose.scale[2] - 1) < 1e-5);
  };
  next();
  const neutralEye = eyes[0].scale[1], neutralArm = Math.abs(limbs[0].position[0]);
  for (let i = 0; i < 24; i++) next({ charge: 0.8 });
  assert.ok(eyes[0].scale[1] < neutralEye * 0.85);
  panda.launch(1);
  next({ grounded: false });
  assert.ok(eyes[0].scale[1] > neutralEye);
  for (let i = 0; i < 24; i++) next({ rolling: true, speedNow: 8 });
  assert.ok(Math.abs(limbs[0].position[0]) < neutralArm - 0.09);
  assert.ok(pose.scale[2] > pose.scale[0], 'roll has a directional jelly stretch');
  for (let i = 0; i < 55; i++) next();
  assert.ok(Math.abs(Math.abs(limbs[0].position[0]) - neutralArm) < 0.01);
  assert.ok(Math.abs(pose.scale[1] - 1) < 0.02);
});

test('hit flash and deformation recover instead of accumulating between blows', () => {
  const panda = createPanda(SKINS[7], true), body = panda.jelly.meshes.find(mesh => mesh.material.map);
  panda.blink = 99;
  let t = 0;
  const next = () => { t += DT; panda.update(DT, idle, t); };
  next();
  const resting = body.material.emissiveIntensity;
  panda.hurt(1, 0, 42);
  next();
  assert.ok(body.material.emissiveIntensity > resting + 0.5);
  for (let i = 0; i < 60; i++) next();
  assert.ok(Math.abs(body.material.emissiveIntensity - resting) < 1e-6);
  panda.hurt(-1, 0, 42);
  next();
  assert.ok(body.material.emissiveIntensity > resting + 0.5);
});

test('all skins keep a volume-preserving bounce and delayed ears at 20, 30 and 60 Hz, with or without refraction',()=>{
  for(const skin of SKINS)for(const glossy of [true,false])for(const hz of [20,30,60]){
    const model=createPanda(skin,glossy),pose=model.node.children[0];
    const ear=model.jelly.meshes.find(m=>m.position[0]>.4&&m.position[1]>.3);
    const original=ear.scale[1], dt=1/hz;
    let t=0;
    function frame(state){
      model.update(dt,state,t+=dt);
      const [x,y,z]=pose.scale;
      assert.ok(Math.abs(x*y*z-1)<1e-5,'a compressed panda must spread out');
      return y;
    }
    for(let i=0;i<hz;i++)frame({...idle,charge:.75});
    assert.ok(pose.scale[1]<.62);
    model.launch(1);
    assert.ok(frame({...idle,grounded:false})>1.19);
    for(let i=0;i<hz/3;i++)frame({...idle,grounded:false,slamming:true});
    model.land(9,true);
    const impact=frame(idle);
    assert.ok(impact<.64);
    let torso=0,ears=0,bodyPeak=0,earPeak=0;
    for(let i=1;i<hz;i++){
      const h=frame(idle);
      if(h>torso){torso=h;bodyPeak=i;}
      if(ear.scale[1]>ears){ears=ear.scale[1];earPeak=i;}
    }
    assert.ok(torso>1.13&&ears>original*1.035);
    assert.ok(earPeak>bodyPeak,'ear tips should rise after the body');
    assert.ok(Math.abs(pose.scale[1]-1)<.005);
    assert.ok(Math.abs(ear.scale[1]-original)<.005);
  }
});

// Evaluate the vertical component of Egret 7.2.6 Jelly3D.customVertex.
// A pose-only check misses a second squash from automatic velocity impulses.
function silhouetteHeight(model){
  let bottom=Infinity, top=-Infinity;
  model.node.traverse(mesh=>{
    if(!mesh.visible || !mesh.geometry)return;
    mesh.updateWorldMatrix();
    const m=mesh.matrixWorld,u=mesh.material.shader.uniforms;
    const points=mesh.geometry.getAttribute('position').data;
    for(let i=0;i<points.length;i+=3){
      const x=points[i],y=points[i+1],z=points[i+2];
      const dx=m[0]*x+m[4]*y+m[8]*z+m[12]-u[8];
      const dy=m[1]*x+m[5]*y+m[9]*z+m[13]-u[9];
      const dz=m[2]*x+m[6]*y+m[10]*z+m[14]-u[10];
      const dot=dx*u[0]+dy*u[1]+dz*u[2];
      const rise=Math.min(1,Math.max(0,(dx*u[12]+dy*u[13]+dz*u[14])*u[7]));
      const h=u[9]+(dy-u[1]*dot)*u[11]+u[1]*dot*u[3]+u[5]*rise*rise;
      bottom=Math.min(bottom,h);top=Math.max(top,h);
    }
  });
  return top-bottom;
}

test('vertical travel never cancels a charged launch or crushes the silhouette on contact',()=>{
  for (const high of [true,false]) for(const hz of [20,30,60]){
    const panda=createPanda(SKINS[0],high),dt=1/hz;
    let t=0;
    const frame=(state={})=>{
      panda.update(dt,{...idle,...state},t+=dt);
      return silhouetteHeight(panda);
    };
    const rest=frame();
    for(let i=0;i<hz*.8;i++)frame({charge:.75});
    assert.ok(silhouetteHeight(panda)<rest*.71);
    panda.launch(1);
    let y=0;
    for(let i=0;i<Math.round(hz*.2);i++){
      y+=dt*12;
      const h=frame({grounded:false,y});
      if(i*dt<.05)assert.ok(h>rest*1.12);
    }
    while(y>0){
      const h=frame({grounded:false,y,slamming:true});
      assert.ok(h<rest*1.59);
      y-=dt*26;
    }
    panda.land(9,true);
    let peak=0;
    for(let i=0;i<hz/2;i++){
      const h=frame()/rest;
      assert.ok(h>.43&&h<1.45,'unexpected projected height '+h);
      if(!i)assert.ok(h<.74);
      peak=Math.max(peak,h);
    }
    assert.ok(peak>1.08);
  }
});
