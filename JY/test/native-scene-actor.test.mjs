import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import '../vendor/node-register.mjs';

const { loadGltf3D, Mesh3D } = await import('@egret/engine/world3d');
const { cloneNativeSceneActor } = await import('../web/jyx2/scene/native-scene-actor.mjs');

// Only these embedded PNGs were verified fully opaque. An atlas change must
// trigger a new check before relying on the cheaper opaque shadow pass.
const hero = '26f33215528c879a289cb9dd346d7e0d2a2d0ca8e573c86d1b73c3a67cc2cd33';
const opaque = {
  'home3d-actors/0': hero, 'inn3d-actors/0': hero,
  'inn3d-actors/53': '60167f2515a655e2e06022c6c7e1704754a4c31751b97868073343b89b87e252',
  'inn3d-actors/weixiaobao': '2fe7858054b92c90585220ab5daf2c6823c35634730da45b29d4471822b7b3e7',
};

async function load(t, name) {
  const data = await readFile(new URL('../web/jyx2/' + name + '.glb', import.meta.url));
  const asset = await loadGltf3D(data, { decodeImage({ bytes }) {
    if (opaque[name]) assert.equal(createHash('sha256').update(bytes).digest('hex'), opaque[name]);
    return { width: 1, height: 1, data: new Uint8Array([255, 255, 255, 255]) };
  } });
  const tints = new Map();
  t.after(() => {
    for (const variants of tints.values()) for (const material of variants.values()) material.dispose();
    asset.dispose();
  });
  const meshes = [];
  asset.scene.traverse(node => { if (node instanceof Mesh3D) meshes.push(node); });
  return { asset, meshes, copy(tint) {
    const actor = cloneNativeSceneActor(asset, tint, tints), copies = [];
    actor.cloned.traverse(node => { if (node instanceof Mesh3D) copies.push(node); });
    assert.equal(copies.length, meshes.length);
    for (const [i, mesh] of copies.entries()) {
      assert.equal(mesh.geometry, meshes[i].geometry);
      assert.equal(mesh.material.map, meshes[i].material.map);
      assert.notEqual(mesh.skeleton, meshes[i].skeleton);
      assert.equal(mesh.material.alphaMode, opaque[name] ? 'opaque' : meshes[i].material.alphaMode);
    }
    return { ...actor, copies };
  } };
}

test('both hero rigs reuse vertex colors and geometry, with independent bones and reusable actions', async t => {
  for (const name of ['home3d-actors/0', 'inn3d-actors/0']) {
    const { asset, meshes, copy } = await load(t, name);
    const geometry = meshes[0].geometry, color = geometry.getAttribute('color');
    const before = color.data.slice(), version = color.version, layout = geometry.layoutVersion;
    const a = copy(), b = copy();
    assert.equal(color.version, version + 1);
    assert.equal(geometry.layoutVersion, layout);
    assert.ok(color.data.every(Number.isFinite));
    assert.ok(color.data.some((value, i) => value > before[i]));
    assert.ok(color.data.some((value, i) => value < before[i]));
    assert.equal(a.bones, 51);
    assert.equal(a.skins, 1);
    assert.equal(a.copies[0].material, b.copies[0].material);
    const aBones = a.copies[0].skeleton.bones, bBones = b.copies[0].skeleton.bones;
    assert.ok(aBones.every((bone, index) => bone !== bBones[index]));
    const pose = bBones.map(bone => bone.quaternion.slice());
    for (const clip of asset.animations) {
      const action = a.actions.get(clip.name);
      assert.equal(action, a.actions.get(clip.name));
      action.reset().play();
      a.mixer.update(clip.duration / 3);
      action.stop();
    }
    assert.ok(aBones.some((bone, i) => bone.quaternion.some((value, j) => value !== pose[i][j])));
    assert.deepEqual(bBones.map(bone => bone.quaternion), pose);
    assert.equal(a.actions.get('missing'), undefined);
  }
});

test('inn cutouts retain alpha, palette variants share maps, and all original NPC skins remain animated', async t => {
  for (const name of ['53', 'weixiaobao', 'guest', 'staff']) {
    const { copy } = await load(t, 'inn3d-actors/' + name);
    const actor = copy();
    assert.ok(actor.bones > 0 && actor.actions.has('idle'));
    if (name === 'guest' || name === 'staff') {
      const visitor = copy(0xb1a484).copies[0];
      assert.equal(visitor.material.alphaMode, 'mask');
      assert.notEqual(visitor.material, actor.copies[0].material);
      assert.equal(visitor.material, copy(0xb1a484).copies[0].material);
    }
  }
});
