import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';

register('../tools/egret-resolve.mjs', import.meta.url);
const { InstancedMesh3D,Object3D }=await import('@egret/engine/world3d');
const { floraGeometry }=await import('../src/view/flora.mjs');
const { canopyBreeze }=await import('../src/view/grove.mjs');
const { pondWater }=await import('../src/view/seat-garden.mjs');
const { FOLIAGE }=await import('../src/view/shapes.mjs');

test('a breeze bends visible tree crowns without moving the roots or changing shared geometry',()=>{
  const root=new Object3D(),tree=floraGeometry('common_tree_2','willow');
  assert.ok(tree.index.data.length/3<=2500);
  const trees=new InstancedMesh3D(tree,FOLIAGE,2);
  root.addChild(trees);
  trees.setTransformAt(0,[1,0,3],undefined,6);
  trees.setTransformAt(1,[5,0,8],undefined,7);
  const update=canopyBreeze(root,true);
  const version=tree.getAttribute('position').version;
  const a=trees.instanceMatrices.slice();
  trees.count=1;
  update(.55);
  assert.notEqual(trees.instanceMatrices[4],a[4]);
  assert.deepEqual(trees.instanceMatrices.slice(12),a.slice(12));
  assert.equal(tree.getAttribute('position').version,version);
  trees.count=2;
  update(1);
  assert.notEqual(trees.instanceMatrices[20],a[20]);
  const tick=trees.instanceVersion;
  update(1);
  assert.equal(trees.instanceVersion,tick);
});

test('both pond views use a moving normal map and a view-dependent near field in two draws',()=>{
  for(const dock of [false,true]){
    const root=new Object3D();
    const pond=dock?{x:24,z:-29,rx:7.45,rz:4.8}:{x:-22,z:29,rx:7.5,rz:3.6};
    const update=pondWater(root,pond,dock?null:'kunlun');
    assert.equal(root.children.length,2);
    const [water,ripples]=root.children;
    assert.ok(!water.pickable&&!water.castShadow);
    assert.ok(water.material.normalMap);
    assert.equal(water.material.map.wrapS,'repeat');
    assert.equal(water.material.map.wrapT,'repeat');
    const color=water.geometry.getAttribute('color');
    const original=color.data.slice();
    const eye={position:[pond.x,8,pond.z+12]};
    update(.2,21,eye);
    const offset=water.material.map.offset.slice();
    const first=color.data.slice();
    assert.notDeepEqual(first,original);
    eye.position[0]+=8;
    update(1,21,eye);
    assert.notDeepEqual(first,color.data);
    assert.notDeepEqual(water.material.map.offset,offset);
    assert.ok(ripples.instanceMatrices.every(Number.isFinite));
    update(2,12,{position:[0,50,20]});
    assert.deepEqual(color.data,original);
    const version=color.version;
    update(3,12,{position:[0,50,20]});
    assert.equal(color.version,version);
  }
});
