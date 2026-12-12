import {test} from 'node:test';
import assert from 'node:assert/strict';
import {vista} from '../src/vista.mjs';

await import('../vendor/node-register.mjs');
const {Scene3D,createSolidTexture3D}=await import('@egret/engine/world3d');
const {skyline}=await import('../src/land/skyline.mjs');

test('a cancelled negative-id pinch, a third finger and release cannot hide controls',()=>{
  const v=vista();
  v.open(true);
  const before={...v.lens};
  const send=(type,id,x,y=180)=>v.touch(type,id,x,y,900,450);
  send('begin',-4,300);send('begin',-16,400);send('begin',22,690);
  send('move',-16,500);
  assert.equal(v.lens.zoom,2);
  send('cancel',-16,500);send('end',22,690);send('end',-4,300);
  assert.equal(v.lens.clean,false);
  send('begin',-4,330);send('move',-4,2300,-3000);send('end',-4,2300,-3000);
  assert.equal(v.lens.angle,-.98);
  assert.equal(v.lens.pitch,.092);
  v.move({pressed:k=>k==='f',axis:()=>({}),down:()=>false},0,0);
  assert.deepEqual(v.lens,before);
  send('begin',-4,350);v.close();v.open();send('end',-4,350);
  assert.equal(v.lens.clean,false);
  send('begin',-4,350);send('end',-4,350);
  assert.equal(v.lens.clean,true);
});

const scene=()=>Object.assign(new Scene3D(),{background:[.15,.24,.35]});
const target={x:0,z:-36,scenic:true};
test('one optional horizon, loaded only after the coast, is culled and released',async()=>{
  const stage=scene(),map=createSolidTexture3D(20,30,40);
  let requests=0;
  const sky=skyline(stage,{load:async()=>{requests++;return map}});
  const tick=(chapter,view=target)=>sky.update({chapter},1/60,view);
  tick(9,{...target,title:true});tick(1);
  assert.equal(requests,0);
  tick(2);tick(3);
  await sky.pending;
  assert.ok(sky.ready);
  let mesh;stage.traverse(m=>{if(m.geometry)mesh=m});
  assert.equal(mesh.geometry.index.data.length,72);
  const slots=new Set();
  for(let i=2;i<=10;i++){
    tick(i);
    assert.ok(mesh.visible);
    const u=mesh.material.shader.uniforms;
    slots.add(u[4]+' '+u[5]);
  }
  assert.equal(slots.size,9);assert.equal(requests,1);
  tick(2,{...target,seesBox:()=>false});
  assert.equal(mesh.visible,false);
  tick(10);tick(1);assert.equal(mesh.visible,false);
  sky.dispose();assert.ok(map.isDisposed&&mesh.geometry.isDisposed);
});

test('a failed horizon stays optional, then a late retry releases its bitmap after teardown',async()=>{
  let signal,resolve,calls=0;
  const stage=scene(),sky=skyline(stage,{load:s=>{
    signal=s;
    if(++calls===1)throw Error('offline');
    return new Promise(r=>{resolve=r});
  }});
  sky.update({chapter:2},0,target);
  await sky.pending;
  assert.equal(sky.ready,false);
  sky.update({chapter:2},0,target);
  assert.equal(calls,1);
  sky.update({chapter:3},0,target);
  assert.equal(calls,2);
  sky.dispose();assert.ok(signal.aborted);
  const map=createSolidTexture3D(1,2,3);
  resolve(map);await sky.pending;
  assert.ok(map.isDisposed);assert.equal(sky.ready,false);
});
