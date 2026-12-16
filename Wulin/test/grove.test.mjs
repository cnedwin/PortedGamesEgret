import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';

register('../tools/egret-resolve.mjs', import.meta.url);
const { Object3D } = await import('@egret/engine/world3d');
const { FLORA_FILES, floraGeometry, hasFlora } = await import('../src/view/flora.mjs');
const { mountainForest } = await import('../src/view/seat-garden.mjs');

test('all courtyard trees are rooted, indexed, shared and available before the model requests',()=>{
  const shapes=new Set();
  for (const kind of ['common','pine']) for (let i=1;i<=3;i++){
    const name=kind+'_tree_'+i;
    assert.ok(!FLORA_FILES.includes(name));
    assert.ok(hasFlora(name));
    const geometry=floraGeometry(name);
    assert.equal(geometry,floraGeometry(name));
    const points=geometry.getAttribute('position').data;
    shapes.add(points.join());
    for(const attr of ['position','normal','color','uv']){
      assert.ok(geometry.getAttribute(attr).data.every(Number.isFinite),name+' '+attr);
    }
    assert.ok(geometry.index.data.every(index=>index<points.length/3));
    assert.ok(geometry.index.data.length/3<=2500);
    assert.equal(geometry.boundingBox[1],0);
    assert.equal(geometry.boundingBox[4],1);
  }
  assert.equal(shapes.size,6);
});

test('ridge forest stays clear of the yard and road and shares two bounded instanced batches',()=>{
  for(const low of [true,false]){
    const node=new Object3D();
    mountainForest(node,()=>0,low);
    assert.equal(node.children.length,2);
    let triangles=0;
    for(const batch of node.children){
      triangles+=batch.count*batch.geometry.index.data.length/3;
      assert.equal(batch.pickable,false);
      assert.equal(batch.castShadow,false);
      assert.ok(batch.instanceMatrices.every(Number.isFinite));
      for(let i=0;i<batch.count;i++){
        const x=batch.instanceMatrices[i*16+12],z=batch.instanceMatrices[i*16+14];
        assert.ok(Math.max(Math.abs(x),Math.abs(z))>40);
        assert.ok(z<=35||Math.abs(x)>=8);
      }
    }
    assert.ok(triangles>0 && triangles<=(low?350:520)*128);
  }
});
