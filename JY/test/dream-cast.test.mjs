import '../vendor/node-register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import baseline from './baseline/dream-cast.json' with { type: 'json' };
import { createHash } from 'node:crypto';

const { AnimationClip3D, AnimationMixer3D, Bone3D, Mesh3D, Skeleton3D } = await import('@egret/engine/world3d');
const { createDreamActor } = await import('../web/jyx2/actors/dream-cast.mjs');
const { cloneNativeSceneActor } = await import('../web/jyx2/scene/native-scene-actor.mjs');
const doll = 'home3d-actors/doll';
const animals = new Set([98,99,100,101,102].map(n => 'actors/troop-' + n));

function onlyMesh(root) {
  const meshes = [];
  root.traverse(node => { if (node instanceof Mesh3D) meshes.push(node); });
  assert.equal(meshes.length, 1);
  return meshes[0];
}

function checkMesh(key, mesh) {
  const { geometry: g, material, skeleton } = mesh;
  assert.ok(skeleton instanceof Skeleton3D);
  const surfaces = [material].flat();
  assert.ok(surfaces.every(surface => surface.vertexColors && surface.alphaMode === 'opaque'));
  assert.ok(surfaces.length <= 5);
  if (key !== doll) {
    const names = new Set(surfaces.map(m => m.name));
    for (const kind of ['cloth','skin','leather','bronze']) assert.ok(names.has('dream.'+kind),key+' '+kind);
    assert.equal(g.groups.length,surfaces.length);
    let count=0;
    for (const [i,group] of g.groups.entries()) {
      assert.equal(group.start,count);
      assert.equal(group.materialIndex,i);
      count+=group.count;
    }
    assert.equal(count,g.drawCount);
  }
  const cloth=surfaces.find(m => m.name==='dream.cloth');
  assert.equal(cloth.map.colorSpace,'srgb');
  assert.equal(cloth.normalMap.colorSpace,'linear');
  assert.ok(skeleton.bones.every(bone => bone instanceof Bone3D));
  assert.ok(g.vertexCount > (key === doll ? 1000 : 8000) && g.vertexCount < 20000, key);
  assert.ok(g.drawCount > g.vertexCount * 4 && g.index.data.every(i => i < g.vertexCount));
  const [minX,minY,minZ,maxX,maxY,maxZ] = g.boundingBox;
  assert.ok(Math.abs(minY) < .001 && minX < 0 && maxX > 0 && minZ < 0 && maxZ > 0);
  assert.ok(key === doll ? maxY > .82 && maxY < .87 : maxY > 1.5 && maxY < 1.93, key);
  for (const [name,size] of Object.entries({position:3,normal:3,uv:2,color:3,joints:4,weights:4})) {
    const attr = g.getAttribute(name);
    assert.equal(attr.itemSize,size);
    assert.equal(attr.count,g.vertexCount);
    assert.ok(attr.data.every(Number.isFinite));
  }
  const normals=g.getAttribute('normal').data;
  for (let i=0; i<normals.length; i+=3) {
    assert.ok(Math.abs(normals[i]**2+normals[i+1]**2+normals[i+2]**2-1)<1e-5,key);
  }
  const weights = g.getAttribute('weights').data, joints = g.getAttribute('joints').data;
  assert.ok(joints.every(i => i < skeleton.bones.length));
  assert.ok(g.getAttribute('weights').normalized && weights instanceof Uint8Array);
  assert.ok(g.getAttribute('color').normalized && g.getAttribute('color').data instanceof Uint16Array);
  let blended = 0;
  for (let i=0; i<weights.length; i+=4) {
    assert.ok(weights[i]+weights[i+1]+weights[i+2]+weights[i+3]===255);
    if (weights[i+1] > 2 && weights[i] > 2 && joints[i] !== joints[i+1]) blended++;
  }
  assert.ok(blended > 100, key);
  assert.ok(skeleton.inverseBindMatrices.every(Number.isFinite));
}

// Exercise indexed linear blend skinning on the CPU too. Merely checking
// mixer times would miss broken inverse binds, weights or joints on a clone.
function skinBounds(mesh,frame) {
  const {geometry:g,skeleton} = mesh;
  skeleton.update(frame);
  const matrices = skeleton.boneMatrices;
  assert.ok(matrices.every(Number.isFinite));
  const pos=g.getAttribute('position').data, ids=g.getAttribute('joints').data, weights=g.getAttribute('weights').data;
  let bottom=Infinity, top=-Infinity, extent=0, moved=0;
  for (let i=0,v=0; i<pos.length; i+=3,v+=4) {
    const x=pos[i],y=pos[i+1],z=pos[i+2];
    let X=0,Y=0,Z=0;
    for (let j=v; j<v+4; j++) {
      const w=weights[j]/255;
      if (!w) continue;
      const n=ids[j]*16;
      X+=w*(matrices[n]*x+matrices[n+4]*y+matrices[n+8]*z+matrices[n+12]);
      Y+=w*(matrices[n+1]*x+matrices[n+5]*y+matrices[n+9]*z+matrices[n+13]);
      Z+=w*(matrices[n+2]*x+matrices[n+6]*y+matrices[n+10]*z+matrices[n+14]);
    }
    bottom=Math.min(bottom,Y);
    top=Math.max(top,Y);
    extent=Math.max(extent,Math.abs(X),Math.abs(Z));
    moved=Math.max(moved,Math.abs(X-x),Math.abs(Y-y),Math.abs(Z-z));
  }
  return { bottom, top, extent, moved };
}

function playAll(key,asset) {
  const actor=cloneNativeSceneActor(asset), mesh=onlyMesh(actor.cloned);
  const source=onlyMesh(asset.scene), bones=new Map(mesh.skeleton.bones.map(bone=>[bone.name,bone]));
  assert.equal(actor.skins,1);
  assert.equal(bones.size,actor.bones);
  assert.equal(mesh.geometry,source.geometry);
  assert.notEqual(mesh.skeleton,source.skeleton);
  assert.ok(mesh.skeleton.bones.every((bone,i)=>bone!==source.skeleton.bones[i]));
  let frame=1;
  for (const clip of asset.animations) {
    const label=key+' '+clip.name;
    assert.ok(clip instanceof AnimationClip3D && clip.duration>0 && clip.tracks.length>0,label);
    for (const track of clip.tracks) {
      assert.ok(bones.has(track.targetName) && track.values.every(Number.isFinite),label);
      assert.ok(track.times.length>=3 && track.times.at(-1)>0,label);
      if (['idle','walk','guard','sit','injured'].includes(clip.name)) {
        const {values,size} = track;
        for (let i=0; i<size; i++)
          assert.ok(Math.abs(values[i]-values[values.length-size+i])<1e-5,label+' '+track.targetName);
      }
    }
    const action=actor.actions.get(clip.name).reset().play();
    actor.mixer.update(clip.duration*.13);
    assert.ok(action.time>0);
    action.paused=true;
    const sample=t=>{
      action.time=clip.duration*t;
      actor.mixer.update(0);
      actor.cloned.updateWorldMatrices();
    };
    const strike=clip.name.startsWith('attack');
    if (strike) {
      const hand=key==='actors/story-58'?'LeftHand':'RightHand';
      const track=clip.tracks.find(track=>track.targetName===hand);
      assert.ok(track.times.some(t=>Math.abs(t/clip.duration-.46)<1e-6),label);
      const reach=Array.from({length:101},(_,i)=>{
        sample(i/100);
        return bones.get(hand).getWorldPosition()[2];
      });
      assert.ok(reach[46]>.56,label);
      assert.equal(reach.indexOf(Math.max(...reach)),46,label);
    }
    const times=clip.name==='walk'?[0,.125,.25,.5,.75]:[.21,.46,.73,1];
    let changed=false, first;
    for (const t of times) {
      sample(t);
      const {bottom,top,extent,moved}=skinBounds(mesh,frame++);
      const info=label+' at '+t+' ['+bottom+', '+top+']';
      assert.ok(extent<1.25 && top<2.25 && top-bottom>.38,info);
      if (clip.name==='appear') {
        if (t===.46) assert.ok(bottom>1.28 && top>2.13,info);
      } else {
        assert.ok(bottom>-.015 && bottom<.025,info);
        if (clip.name==='idle' && key!==doll) assert.ok(top>1.47 && top<1.93,info);
        if (clip.name==='sit' || clip.name==='injured') assert.ok(top>1.08 && top<1.49,info);
        if (clip.name==='defeat' && t===1) assert.ok(top<1.19,info);
      }
      if (first) changed ||= mesh.skeleton.boneMatrices.some((v,i)=>Math.abs(v-first[i])>.001);
      else first=mesh.skeleton.boneMatrices.slice();
      assert.ok(moved>.001,info);
    }
    assert.ok(changed,label);
    action.stop();
  }
  actor.mixer.stopAll();
  assert.ok(source.skeleton.bones.every(b=>b.quaternion[3]===1),key);
}

test('the native cast covers all 95 supplied keys, source clips, posed geometry and independent skins', async () => {
  let files=0, models=0;
  const appearances=new Map();
  for (const [key,original] of Object.entries(baseline.models)) {
    files++;
    const asset=await createDreamActor(key);
    if (animals.has(key)) {
      assert.equal(asset,undefined);
      continue;
    }
    assert.ok(asset,key);
    const mesh=onlyMesh(asset.scene);
    try {
      const names=new Set(asset.animations.map(clip=>clip.name));
      assert.equal(asset.animations.length,names.size);
      for (const name of Object.keys(original.clips)) assert.ok(names.has(name),key+' '+name);
      if (key!==doll) for (const name of ['idle','walk','hit','attack','guard','dodge','defeat','sit'])
        assert.ok(names.has(name),key+' '+name);
      checkMesh(key,mesh);
      playAll(key,asset);
      const digest=createHash('sha256').update(mesh.geometry.getAttribute('position').data)
        .update(mesh.geometry.getAttribute('color').data).digest('hex');
      appearances.set(key,digest);
      models++;
    } finally {
      asset.dispose();
      asset.dispose();
      assert.ok(mesh.geometry.isDisposed && [mesh.material].flat().every(m => m.isDisposed));
    }
  }
  assert.equal(files,100);
  assert.equal(models,95);
  assert.equal(appearances.get('home3d-actors/0'),appearances.get('inn3d-actors/0'));
  assert.equal(appearances.get('actors/battle-76'),appearances.get('actors/story-76'));
  assert.equal(new Set(appearances.values()).size,93);
});

test('battle-style explicit rebind, action cross-fade and template ownership', async t => {
  const key='actors/story-58';
  const a=await createDreamActor(key), b=await createDreamActor(key);
  t.after(()=>{ a.dispose(); b.dispose(); });
  const cloned=a.scene.clone(), original=onlyMesh(a.scene), mesh=onlyMesh(cloned);
  const nodes=new Map();
  cloned.traverse(node=>nodes.set(node.name,node));
  const joints=original.skeleton.bones.map(bone=>nodes.get(bone.name));
  mesh.bind(new Skeleton3D(joints,original.skeleton.inverseBindMatrices),original.bindMatrix);
  const mixer=new AnimationMixer3D(cloned);
  const action=name=>mixer.clipAction(a.animations.find(clip=>clip.name===name));
  action('idle').play().crossFadeTo(action('attack'),.12);
  mixer.update(.06);
  assert.ok(action('idle').effectiveWeight>0 && action('attack').effectiveWeight>0);
  mixer.update(.46*action('attack').clip.duration-.06);
  assert.ok(nodes.get('LeftHand').getWorldPosition()[2]>.6);
  assert.ok(nodes.get('RightHand').getWorldPosition()[2]<.45);
  mixer.stopAll();
  a.dispose();
  assert.ok(!onlyMesh(b.scene).geometry.isDisposed && onlyMesh(b.scene).material.every(m=>!m.isDisposed));
});
