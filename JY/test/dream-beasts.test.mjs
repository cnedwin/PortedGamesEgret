import '../vendor/node-register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const { AnimationClip3D, AnimationMixer3D, Bone3D, Mesh3D, Skeleton3D, loadGltf3D } =
  await import('@egret/engine/world3d');
const { createDreamBeast } = await import('../web/jyx2/actors/dream-beasts.mjs');
const { cloneNativeSceneActor } = await import('../web/jyx2/scene/native-scene-actor.mjs');

const ids = [98, 99, 100, 101, 102];

function meshOf(root) {
  const meshes = [];
  root.traverse(node => { if (node instanceof Mesh3D) meshes.push(node); });
  assert.equal(meshes.length, 1);
  return meshes[0];
}

// Match the explicit source-to-copy rebind in native-battle-view, which
// cannot be imported here without a browser and a WebGL renderer.
function battleCopy(asset) {
  const cloned = asset.scene.clone(), pairs = new Map();
  function pair(original, copy) {
    pairs.set(original, copy);
    original.children.forEach((child, i) => pair(child, copy.children[i]));
  }
  pair(asset.scene, cloned);
  const source = meshOf(asset.scene), skin = source.skeleton;
  const joints = skin.bones.map(b => pairs.get(b));
  assert.ok(joints.every(j => j instanceof Bone3D));
  pairs.get(source).bind(new Skeleton3D(joints, skin.inverseBindMatrices), source.bindMatrix);
  const mixer = new AnimationMixer3D(cloned);
  const actions = new Map(asset.animations.map(c => [c.name, mixer.clipAction(c)]));
  return { cloned, mixer, actions };
}

function validateSkin(mesh) {
  const { geometry, material, skeleton } = mesh;
  assert.ok(skeleton instanceof Skeleton3D);
  assert.ok(material.vertexColors && mesh.castShadow && mesh.receiveShadow);
  assert.equal(material.alphaMode, 'opaque');
  assert.ok(geometry.index.data instanceof Uint16Array && geometry.drawCount / 3 < 15000);
  const attr = (key, size) => {
    const stream = geometry.getAttribute(key);
    assert.equal(stream.itemSize, size);
    assert.equal(stream.count, geometry.vertexCount);
    assert.ok(stream.data.every(Number.isFinite));
    return stream.data;
  };
  const normals = attr('normal', 3), color = attr('color', 3);
  assert.ok(Math.max(...color) - Math.min(...color) > .7);
  attr('position', 3);
  const joints = attr('joints', 4), weights = attr('weights', 4);
  const used = new Set();
  let blended = 0;
  for (let i = 0; i < geometry.vertexCount; i++) {
    const n = i*3;
    assert.ok(Math.abs(Math.hypot(normals[n], normals[n+1], normals[n+2]) - 1) < 1e-5);
    let sum = 0;
    for (let k = i*4; k < i*4+4; k++) {
      const j = joints[k], w = weights[k];
      assert.ok(Number.isInteger(j) && j >= 0 && j < skeleton.bones.length);
      assert.ok(w >= 0 && w <= 1);
      if (w) used.add(j);
      sum += w;
    }
    if (weights[i*4+1] > 0 && weights[i*4+1] < 1) blended++;
    assert.ok(Math.abs(sum - 1) < 1e-6);
  }
  assert.equal(used.size, skeleton.bones.length);
  assert.ok(blended > 100);
}

// Keep one explicit double-precision bounds record per scan. With six scalar
// accumulators in the mixer callback, Node 26.7 sometimes returned different
// floor/front values for identical skin matrices during optimized playback.
function measureSkin(p, joints, weights, m) {
  const box = new Float64Array([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
  for (let i = 0, v = 0; i < p.length; i += 3, v += 4) {
    let x = 0, y = 0, z = 0;
    for (let j = v; j < v+4; j++) {
      const w = weights[j];
      if (!w) continue;
      const k = 16*joints[j];
      x += w*(m[k]*p[i] + m[k+4]*p[i+1] + m[k+8]*p[i+2] + m[k+12]);
      y += w*(m[k+1]*p[i] + m[k+5]*p[i+1] + m[k+9]*p[i+2] + m[k+13]);
      z += w*(m[k+2]*p[i] + m[k+6]*p[i+1] + m[k+10]*p[i+2] + m[k+14]);
    }
    box[0] = Math.min(box[0], x);
    box[1] = Math.min(box[1], y);
    box[2] = Math.min(box[2], z);
    box[3] = Math.max(box[3], x);
    box[4] = Math.max(box[4], y);
    box[5] = Math.max(box[5], z);
  }
  const [left, floor, back, right, top, front] = box;
  return { floor, front, size: [right-left, top-floor, front-back] };
}

// Evaluate the indexed skin itself. Bone positions alone cannot detect a
// misplaced bind matrix, a trailing fang, or a toe passing through the floor.
function sampler({ cloned, mixer, actions }) {
  const { geometry, skeleton } = meshOf(cloned);
  const attr = key => geometry.getAttribute(key).data;
  const p = attr('position'), joints = attr('joints'), weights = attr('weights');
  let frame = 0;
  return (name, progress) => {
    mixer.stopAll();
    const action = actions.get(name).reset().play();
    action.paused = true;
    action.time = progress * action.clip.duration;
    mixer.update(0);
    cloned.updateWorldMatrices(true);
    skeleton.update(++frame);
    return measureSkin(p, joints, weights, skeleton.boneMatrices);
  };
}

for (const id of ids) {
  const key = 'actors/troop-' + id;
  test(key + ' retains the original scale and clips on independently cloned native skins', async t => {
    const asset = await createDreamBeast(key);
    t.after(() => asset.dispose());
    const file = await readFile(new URL('../web/jyx2/' + key + '.glb', import.meta.url));
    const original = await loadGltf3D(file, { decodeImage: () =>
      ({ width: 1, height: 1, data: new Uint8Array([255,255,255,255]) }) });
    t.after(() => original.dispose());
    const source = meshOf(asset.scene);
    validateSkin(source);
    const actor = cloneNativeSceneActor(asset), battle = battleCopy(asset);
    const a = meshOf(actor.cloned), b = meshOf(battle.cloned);
    assert.equal(actor.skins, 1);
    assert.equal(a.geometry, source.geometry);
    assert.equal(b.material, source.material);
    assert.ok(a.skeleton.bones.every((bone,i) => bone !== b.skeleton.bones[i] && bone !== source.skeleton.bones[i]));
    const names = new Set(a.skeleton.bones.map(bone => bone.name));
    assert.equal(names.size, actor.bones);
    for (const clip of original.animations) {
      const action = actor.actions.get(clip.name);
      assert.ok(action && Math.abs(action.clip.duration - clip.duration) < 1e-5, clip.name);
    }
    for (const name of ['idle', 'walk', 'attack', 'hit', 'guard', 'dodge', 'defeat']) assert.ok(actor.actions.has(name));

    const reference = sampler(cloneNativeSceneActor(original))('idle', 0);
    const sample = sampler(actor), seek = sampler(battle);
    const rest = sample('idle', 0);
    assert.ok(Math.abs(rest.floor) < .001);
    rest.size.forEach((length,i) => {
      const ratio = length / reference.size[i];
      assert.ok(ratio > .68 && ratio < 1.38, 'axis ' + i + ' ratio ' + ratio);
    });
    const baseline = a.skeleton.boneMatrices.slice();
    for (const clip of asset.animations) {
      assert.ok(clip instanceof AnimationClip3D);
      assert.ok(clip.tracks.every(track => names.has(track.targetName) && track.values.every(Number.isFinite)));
      const attack = clip.name.startsWith('attack');
      const frames = Array.from({ length: attack ? 101 : 21 }, (_, i) => seek(clip.name, i / (attack ? 100 : 20)));
      assert.ok(frames.every(f => f.floor > -.004 && f.size.every(Number.isFinite)), clip.name);
      if (attack) {
        const contact = frames[46].front;
        assert.ok(contact > frames[18].front + .08, clip.name + ' needs a forward strike');
        assert.ok(Math.max(...frames.map(f => f.front)) - contact < .0001, 'contact at 46%');
        assert.ok(clip.tracks.some(track => track.times.some(time => Math.abs(time/clip.duration-.46) < 1e-6)));
      }
      if (clip.name === 'idle' || clip.name === 'walk') {
        const start = frames[0], end = frames.at(-1);
        assert.ok(start.size.every((v,i) => Math.abs(v-end.size[i]) < 1e-5));
      }
      seek(clip.name, .46);
      assert.ok(b.skeleton.boneMatrices.some((v,i) => Math.abs(v-baseline[i]) > .001), clip.name);
      assert.deepEqual(a.skeleton.boneMatrices, baseline);
      assert.deepEqual(seek('idle', 0), rest, 'reset after ' + clip.name);
      assert.deepEqual(b.skeleton.boneMatrices, baseline, 'rest matrices after ' + clip.name);
    }
    actor.actions.get('walk').reset().play();
    actor.mixer.update(.19);
    assert.ok(a.skeleton.bones.some((bone,i) => bone.quaternion.some((v,k) =>
      Math.abs(v-source.skeleton.bones[i].quaternion[k]) > .01)));
    asset.dispose();
    assert.ok(source.geometry.isDisposed && source.material.isDisposed);
    assert.ok(!meshOf(original.scene).geometry.isDisposed);
  });
}

test('the factory accepts only exact beast keys and keeps independent loads disposable', async t => {
  for (const key of ['actors/troop-97', 'actors/troop-98.glb', 'troop-98', 'actors/story-1', 'actors/troop-103']) {
    await assert.rejects(createDreamBeast(key), RangeError);
  }
  const a = await createDreamBeast('actors/troop-102'), b = await createDreamBeast('actors/troop-102');
  t.after(() => b.dispose());
  a.dispose();
  assert.ok(!meshOf(b.scene).geometry.isDisposed && !meshOf(b.scene).material.isDisposed);
});
