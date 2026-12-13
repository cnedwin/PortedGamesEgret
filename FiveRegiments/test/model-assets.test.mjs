import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import '../vendor/node-register.mjs';
const { createPropCache, decodeModel } = await import('../src/view/model-assets.mjs');
const glb = await readFile(new URL('../assets/props/gate-high.glb', import.meta.url));
const pixel = close => ({ data: new Uint8Array(4), width: 1, height: 1, close });

test('overlapping scenes share a real GLB and retire its three source bitmaps once after the final user', async () => {
  const take = createPropCache();
  let decoded = 0, closed = 0, loads = 0;
  const load = async () => {
    loads++;
    const asset = await decodeModel(glb, async (blob, options) => {
      assert.equal(blob.type, 'image/jpeg');
      assert.deepEqual(options, {colorSpaceConversion: 'none', premultiplyAlpha: 'none'});
      decoded++;
      return pixel(() => closed++);
    });
    return {asset};
  };
  const a = take('gate:high', load, true), b = take('gate:high', load, true);
  assert.equal(a.promise, b.promise);
  const {asset} = await a.promise;
  assert.equal(decoded, 3);
  a.dispose(); a.dispose(); await Promise.resolve();
  assert.equal(closed, 0);
  b.dispose(); await Promise.resolve();
  assert.equal(closed, 3);
  asset.dispose();
  assert.equal(closed, 3);
  const c = take('gate:high', load, true);
  c.dispose(); await c.promise;
  assert.equal(loads, 2);
  assert.equal(closed, 6);
});

test('failed GLB decode releases late bitmaps and does not poison the prop cache', async () => {
  const take = createPropCache();
  let closed = 0;
  const pending = [];
  const decode = () => new Promise((resolve, reject) => pending.push({ resolve, reject }));
  const a = take('gate', () => decodeModel(glb, decode), true);
  const failed = assert.rejects(a.promise);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(pending.length, 3);
  pending[0].reject(new Error('decode'));
  await failed;
  pending.slice(1).forEach(job => job.resolve(pixel(() => closed++)));
  await Promise.resolve();
  assert.equal(closed, 2);
  const retry = take('gate', async () => ({asset:{dispose(){}}}), true);
  a.dispose();
  await retry.promise;
  retry.dispose();
});

test('the county rear gate keeps its real geometry before any colour maps are decoded', async () => {
  const bytes = await readFile(new URL('../assets/props/gatehouse-high.glb', import.meta.url));
  let decoded = 0, closed = 0, uploads = 0;
  const asset = await decodeModel(bytes, async () => {
    decoded++;
    return pixel(() => closed++);
  }, { upload() { uploads++; return false; } }, true);
  let mesh;
  asset.scene.traverse(node => { if (node.geometry) mesh = node; });
  assert.ok(mesh.geometry.drawCount > 0);
  const geometry = mesh.geometry;
  assert.equal(mesh.material.alphaMode, 'opaque');
  assert.equal(decoded, 0);
  await asset.prepare();
  assert.equal(mesh.geometry, geometry);
  assert.equal(decoded, 3);
  assert.equal(uploads, 3);
  assert.equal(closed, 0, 'keep the sources when the upload cannot be confirmed');
  for (const slot of ['map', 'normalMap', 'metallicRoughnessMap']) {
    assert.equal(typeof mesh.material[slot].source.close, 'function');
  }
  asset.dispose();
  assert.equal(closed, 3);
});

test('mobile WebGL only releases a confirmed full mip chain, restores from JPEG and forgets retired textures',async()=>{
  const { Texture3D } = await import('@egret/engine/world3d');
  const { createMobileTextures } = await import('../src/view/mobile-textures.mjs');
  const memory = { residentBytes: 0 };
  let add = 32, draws = 0, decoded = 0, closed = 0;
  const renderer = {
    info: { textureResidency: memory },
    render(scene, camera, target) {
      assert.equal(target.width, 1);
      assert.equal(target.height, 1);
      assert.equal(scene.children[0].material.map.source.width, 4);
      assert.equal(scene.children[0].material.map.source.height, 2);
      memory.residentBytes += add;
      draws++;
      return true;
    }
  };
  const uploader = createMobileTextures(renderer);
  const image = () => ({ data: new Uint8Array(32), width: 4, height: 2, close() {closed++;} });
  const texture = new Texture3D(image(), {mipmaps:true});
  const blob = new Blob([new Uint8Array(3)],{type:'image/jpeg'});
  const prior = globalThis.createImageBitmap;
  try {
    assert.equal(uploader.upload(texture,texture.source,blob), false);
    assert.equal(closed, 0);
    add = 4*(4*2+2*1+1);
    assert.equal(uploader.upload(texture,texture.source,blob), true);
    assert.equal(closed, 1);
    globalThis.createImageBitmap = async (input,options) => {
      assert.equal(input,blob);
      assert.equal(options.colorSpaceConversion,'none');
      decoded++;
      return image();
    };
    const original = texture.source;
    memory.residentBytes = 0;
    await uploader.restore();
    assert.notEqual(texture.source,original);
    assert.equal(memory.residentBytes,44);
    assert.equal(closed,2);
    texture.dispose();
    await uploader.restore();
    assert.equal(decoded,1);
    assert.equal(draws,3);
  } finally {
    uploader.dispose();
    if (prior === undefined) delete globalThis.createImageBitmap;
    else globalThis.createImageBitmap = prior;
  }
});
