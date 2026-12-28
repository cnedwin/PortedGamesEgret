import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
import baseline from './baseline/dream-cast.json' with { type: 'json' };

const { createActorLoader, dreamActorKey, loadDreamActor } = await import('../web/jyx2/actors/dream-loader.mjs');
const { cloneNativeSceneActor } = await import('../web/jyx2/scene/native-scene-actor.mjs');
const { createBattleCharacterArt } = await import('../web/jyx2/scene/native-battle-character-art.mjs');
const { dreamRole } = await import('../web/jyx2/actors/dream-roles.mjs');
const { weaponDesign } = await import('../web/jyx2/actors/dream-weapons.mjs');
const { AnimationMixer3D } = await import('@egret/engine/world3d');
function skin(scene) {
  let result;
  scene.traverse(node => { if (node.skeleton) result = node; });
  assert.ok(result);
  return result;
}

test('the two hero routes share buffers and actions but release independent rigs', async t => {
  const [a,b] = await Promise.all([loadDreamActor('home3d-actors/0'),loadDreamActor('/jyx2/inn3d-actors/0.glb')]);
  t.after(() => { a.dispose(); b.dispose(); });
  const original=skin(a.scene), copy=skin(b.scene);
  assert.equal(original.geometry,copy.geometry);
  assert.equal(original.material[0],copy.material[0]);
  assert.equal(a.animations,b.animations);
  assert.notEqual(original.skeleton,copy.skeleton);
  const vertex = original.geometry.getAttribute('color'), before = vertex.data.slice();
  const actor = cloneNativeSceneActor(a);
  assert.equal(actor.skins,1);
  assert.equal(actor.bones,27);
  for (const clip of a.animations) {
    const action = actor.actions.get(clip.name);
    assert.equal(action,actor.actions.get(clip.name));
    action.reset().play();
    actor.mixer.update(clip.duration/3);
    action.stop();
  }
  assert.equal(actor.actions.get('missing'),undefined);
  assert.deepEqual(vertex.data,before);
  assert.ok(copy.skeleton.bones.every(bone => bone.quaternion[3] === 1));
  a.dispose(); a.dispose();
  assert.ok(!copy.geometry.isDisposed);
  b.dispose();
  assert.ok(copy.geometry.isDisposed && copy.material.every(m => m.isDisposed));
});

test('inn tints only dye cloth, preserving the skin and hair under the same light', async t => {
  const variants = new Map();
  t.after(() => { for (const group of variants.values()) for (const m of group.values()) m.dispose(); });
  for (const id of ['53','weixiaobao','guest','staff']) {
    const asset = await loadDreamActor('inn3d-actors/'+id);
    t.after(() => asset.dispose());
    const copy = () => skin(cloneNativeSceneActor(asset,0xb1a484,variants).cloned);
    const a=copy(), b=copy(), source=skin(asset.scene);
    assert.ok(a.skeleton !== b.skeleton);
    for (const [i,m] of a.material.entries()) {
      assert.equal(m,b.material[i]);
      assert.equal(m === source.material[i],m.name !== 'dream.cloth');
      assert.equal(m.map,source.material[i].map);
    }
  }
});

test('all legacy URL and stable keys have a rigged offline reserve with the historical clips', async () => {
  let warnings=0, attempts=0, total=0;
  const load=createActorLoader(() => { attempts++; throw Error('offline'); },() => warnings++);
  for (const [key,original] of Object.entries(baseline.models)) {
    const path='/JY/web/jyx2/'+key+'.glb?old=1#legacy';
    assert.equal(dreamActorKey(path),key);
    assert.equal(dreamActorKey(key),key);
    const asset = await load(path);
    try {
      assert.ok(asset.reserve);
      const mesh=skin(asset.scene);
      assert.ok(mesh.geometry.getAttribute('position').data.every(Number.isFinite));
      const actor=cloneNativeSceneActor(asset);
      for (const name of Object.keys(original.clips)) assert.ok(actor.actions.has(name),key+' '+name);
      for (const clip of asset.animations) {
        const action=actor.actions.get(clip.name).reset().play();
        actor.mixer.update(clip.duration*.46);
        actor.cloned.updateWorldMatrices();
        skin(actor.cloned).skeleton.update(++total);
        assert.ok(skin(actor.cloned).skeleton.boneMatrices.every(Number.isFinite));
        action.stop();
      }
    } finally { asset.dispose(); }
  }
  assert.equal(total,804);
  assert.equal(attempts,100);
  assert.equal(warnings,100);
  await assert.rejects(load('/jyx2/actors/story-777.glb'),TypeError);
  await assert.rejects(load('/jyx2/scene/inn.glb'),TypeError);
  assert.equal(attempts,100);
});

test('a failed construction retries, an incomplete template is retired and stale releases stay local', async () => {
  let attempts=0, retired=0;
  const load=createActorLoader(key=>++attempts===1?{dispose(){ retired++; }}:loadDreamActor(key),()=>{});
  const a=await load('actors/story-2'), b=await load('actors/story-2');
  assert.ok(a.reserve && !b.reserve);
  assert.equal(retired,1);
  a.dispose();
  const c=await load('actors/story-2');
  assert.equal(attempts,2);
  assert.equal(skin(c.scene).geometry,skin(b.scene).geometry);
  b.dispose(); c.dispose();
});

test('all swords, curved sabres and the left-hand heavy blade clear the ground throughout their motion', async t => {
  const arms=createBattleCharacterArt();
  t.after(()=>arms.dispose());
  let equipped=0;
  for (const key of Object.keys(baseline.models)) {
    const role = dreamRole(key);
    const design = weaponDesign(role);
    if (!design) continue;
    const asset=await loadDreamActor(key);
    try {
      const {socket,blade,tip}=arms.equip(asset.scene,role);
      assert.equal(socket.parent.name,role.id===58?'LeftHand':'RightHand');
      assert.deepEqual(blade.material.map(m=>m.name),['dream.steel','dream.bronze','dream.wood']);
      const mixer=new AnimationMixer3D(asset.scene);
      for(const clip of asset.animations) {
        const action=mixer.clipAction(clip).play();
        action.paused=true;
        for(let i=0;i<=100;i++) {
          action.time=clip.duration*i/100;
          mixer.update(0);
          const [x,y,z]=tip.getWorldPosition();
          assert.ok(Number.isFinite(x+y+z) && y>.01,key+' '+clip.name+' '+i);
          if (i===46 && clip.name.startsWith('attack')) assert.ok(z>1.25 && y>1 && y<1.6,key);
        }
        mixer.stopAll();
      }
      equipped++;
    } finally { asset.dispose(); }
  }
  assert.equal(equipped,26);
});
