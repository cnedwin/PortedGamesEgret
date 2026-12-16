import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { SECTS } from '../src/data/sects.mjs';
register('../tools/egret-resolve.mjs',import.meta.url);
const { Object3D }=await import('@egret/engine/world3d');
const { createCourtEnvoy }=await import('../src/view/court-envoy.mjs');

test('a seasonal visit stays in the south lane on each school surface with three batches',()=>{
  for(const low of [true,false]){
    const scene=new Object3D(),envoy=createCourtEnvoy(scene,low),root=scene.children[0];
    const marks=new Set();
    for(const [i,{id}] of SECTS.entries()){
      envoy.setVisit(id,SECTS[(i+1)%SECTS.length].id);
      envoy.update(12);
      assert.equal(root.children.length,3);
      assert.ok(root.children.every(node=>node.pickable===false));
      assert.ok(Math.abs(root.position[1]-(['wudang','huashan','kunlun','quanzhen','tangmen'].includes(id) ? .0795 : 0))<1e-6);
      const body=root.children[2].geometry;
      const pos=body.getAttribute('position').data;
      assert.ok(pos.every(Number.isFinite));
      assert.ok(body.getAttribute('normal').data.every(Number.isFinite));
      marks.add(createHash('sha256').update(pos).digest('hex'));
      for(let j=0;j<pos.length;j+=3){
        assert.ok(Math.abs(root.position[0]+pos[j])<2.66);
        assert.ok(pos[j+2]+root.position[2]<63.4);
      }
      envoy.update(14);
      for(let j=2;j<pos.length;j+=3)assert.ok(pos[j]+root.position[2]>38);
    }
    assert.equal(marks.size,12);
    envoy.dispose();
  }
});

test('axles roll by signed distance, rest at the gate and return down the same lane',()=>{
  const scene=new Object3D(),envoy=createCourtEnvoy(scene),root=scene.children[0];
  envoy.setVisit('wudang','emei');
  envoy.update(11.99);
  assert.ok(!root.visible&&!root.children.length);
  envoy.update(12.68);
  const [wheels]=root.children,m=wheels.instanceMatrices;
  const z=root.position[2],r=m[13],angle=(z-41)/r;
  assert.ok(Math.abs(m[5]-Math.cos(angle))<.00001);
  assert.ok(Math.abs(m[6]-Math.sin(angle))<.00001);
  assert.equal(wheels.count,4);
  const rolling=m.slice();
  envoy.update(14);
  assert.equal(root.position[2],41);
  const version=wheels.instanceVersion;
  envoy.update(15);
  assert.equal(wheels.instanceVersion,version);
  envoy.update(16.32);
  assert.deepEqual(m,rolling);
  envoy.update(16.32,true);
  assert.equal(root.position[2],41);
  envoy.update(17);
  assert.equal(root.visible,false);
  envoy.dispose();
});

test('replies replace cargo without replacing shared shadows or axles, cleanup is idempotent',()=>{
  const scene=new Object3D(),envoy=createCourtEnvoy(scene,true),root=scene.children[0];
  const loads=new Set();
  let old;
  for(const reply of [undefined,'aid','explore']){
    envoy.setVisit('emei','wudang',reply);
    envoy.update(14);
    if(old)assert.ok(old.isDisposed);
    old=root.children[2].geometry;
    loads.add(old.getAttribute('position').data.length);
    envoy.setVisit('emei','wudang',reply);
    assert.equal(root.children[2].geometry,old);
  }
  assert.equal(loads.size,3);
  const [wheels,shade]=root.children;
  envoy.dispose();
  envoy.dispose();
  envoy.update(14);
  assert.ok(old.isDisposed&&wheels.geometry.isDisposed&&!shade.geometry.isDisposed);
  assert.equal(scene.children.length,0);
});
