import '../vendor/node-register.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { openHostedStore } from '../tools/hosted-store.mjs';
import { decodeBattlefield } from '../browser/pack-data.mjs';
import { readIndexedGroup } from '../src/kys-formats.mjs';

const { Scene3D, InstancedMesh3D, createBoxGeometry3D, createLambertMaterial3D, createCustomShader3D } =
  await import('@egret/engine/world3d');
const { dressBattlefield } = await import('../web/jyx2/scene/battle-season.mjs');
const { plantWindVertex } = await import('../web/jyx2/scene/native-plant-wind.mjs');

async function battlefields() {
  const store=await openHostedStore();
  const fields=readIndexedGroup(await store.read('resource/warfld.idx'),await store.read('resource/warfld.grp'));
  return fields.map((bytes,battlefieldId)=>({...decodeBattlefield(bytes),battlefieldId}));
}

function dress(spec,check) {
  const scene=new Scene3D(), owned=new Set();
  try {
    const dressing=dressBattlefield(scene,spec,resource=>{owned.add(resource);return resource;});
    dressing.tick(1.75);
    for(const mesh of scene.children) {
      const g=mesh.geometry;
      assert.ok(owned.has(g)&&owned.has(mesh.material),'unowned battle resource');
      assert.equal(mesh.pickable,false);
      assert.ok(g.drawCount>0 && g.drawCount%3===0);
      assert.ok(g.index.data.every(i=>i<g.vertexCount));
      assert.ok(g.getAttribute('position').data.every(Number.isFinite));
      assert.ok(g.getAttribute('normal').data.every(Number.isFinite));
    }
    return check(scene,dressing);
  } finally {
    for(const resource of owned) resource.dispose();
  }
}

test('all 26 original combat fields have distinct deterministic landmarks, with at most four scenery batches each',async()=>{
  const fields=await battlefields(), signatures=new Set();
  assert.equal(fields.length,26);
  for(const spec of fields) {
    const layers=structuredClone(spec.layers);
    const id=spec.battlefieldId;
    const signature=dress(spec,scene=>{
      assert.ok(scene.children.length<=4,'batch overflow on '+id);
      const feature=scene.getObjectByName('Battle landmark '+id);
      assert.ok(feature,'missing landmark '+id);
      const digest=createHash('sha256');
      for(const mesh of scene.children) digest.update(mesh.geometry.getAttribute('position').data);
      return digest.digest('hex');
    });
    assert.deepEqual(layers,spec.layers,'tile data changed on '+id);
    signatures.add(signature);
  }
  assert.equal(signatures.size,26);
  const geometry=scene=>scene.children.map(m=>m.geometry.getAttribute('position').data);
  assert.deepEqual(dress(fields[11],geometry),dress(fields[11],geometry));
});

test('the hall inlay stays below targeting, the pass yields to unblocked terrain and the blooms stop in reduced motion',async t=>{
  const fields=await battlefields();
  dress(fields[14],scene=>{
    const p=scene.getObjectByName('Scattered leaves, thatch and inlay').geometry.getAttribute('position').data;
    for(let i=1;i<p.length;i+=3) assert.ok(p[i]>0&&p[i]<.021);
  });
  const bare=fields[0];
  bare.layers.building.fill(0);
  dress(bare,scene=>assert.equal(scene.getObjectByName('Battle landmark 0'),undefined));
  const pref={matches:true}, previous=globalThis.matchMedia;
  globalThis.matchMedia=()=>pref;
  t.after(()=>{if(previous)globalThis.matchMedia=previous;else delete globalThis.matchMedia;});
  dress(fields[11],(scene,dressing)=>{
    const blossom=scene.getObjectByName('Peach blossom clusters');
    const air=scene.getObjectByName('Light and drift over the arena');
    assert.ok(blossom&&air);
    assert.equal(air.material.depthWrite,false);
    assert.equal(blossom.material.depthTest,true);
    const uniforms=air.material.shader.uniforms;
    assert.deepEqual(Array.from(uniforms.slice(0,2)),[0,0]);
    pref.matches=false;
    dressing.tick(3.5);
    assert.deepEqual(Array.from(uniforms.slice(0,2)),[3.5,1]);
  });
});

test('frosted pine and its shadow keep sampling the original wind values',async()=>{
  const scene=new Scene3D(), owned=new Set();
  const own=resource=>{owned.add(resource);return resource;};
  try {
    const material=own(createLambertMaterial3D());
    const wind=createCustomShader3D({key:'test-breeze',glslVertex:plantWindVertex,uniforms:[0,.082,.02,.2,3.85,0,0]});
    material.shader=wind;
    const tree=scene.addChild(new InstancedMesh3D(own(createBoxGeometry3D()),material,3));
    tree.name='Pine';
    const dressing=dressBattlefield(scene,(await battlefields())[0],own);
    wind.uniforms[0]=3.25;
    wind.uniforms[5]=1;
    dressing.tick(3.25);
    assert.notEqual(material.shader,wind);
    assert.equal(material.shader.glslVertex,wind.glslVertex);
    assert.deepEqual(material.shader.uniforms,wind.uniforms);
  } finally {
    for(const resource of owned) resource.dispose();
  }
});
