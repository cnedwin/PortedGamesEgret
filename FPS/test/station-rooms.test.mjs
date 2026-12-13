import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import '../vendor/node-register.mjs';

const { Scene3D, loadGltf3D } = await import('@egret/engine/world3d');
const { ROOM_ROLES } = await import('../src/station-rooms.mjs');
const { describeModel } = await import('../src/asset-models.mjs');
const { createSurfaces } = await import('../src/textures.mjs');
const { scenerySteps } = await import('../src/scenery.mjs');
const { BOXES } = await import('../src/level.mjs');

const directory = new URL('../assets/models/', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('index.json', directory)));
const surfaces = createSurfaces();
function build(models, rooms) {
  const scene = new Scene3D();
  const steps = scenerySteps(scene, surfaces, models, rooms);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return { scene, ...step.value };
}

test('room downloads are disjoint from first-view GLBs, including shared files', () => {
  const files = new Set(ROOM_ROLES.map(role => manifest[role].file));
  assert.equal(files.size, 7);
  assert.equal(manifest.console.file, manifest.desk.file);
  for (const [role, spec] of Object.entries(manifest))
    assert.equal(files.has(spec.file), ROOM_ROLES.includes(role), role);
  for (const role of ['cabinet', 'server', 'bunk-bed', 'generator'])
    assert.ok(!ROOM_ROLES.includes(role), role + ' is visible through openings or shares a visible asset');
});

test('deferred rooms keep temporary furniture until each batch can replace it exactly once', async t => {
  const assets = new Map(), models = {};
  t.after(() => { for (const asset of assets.values()) asset.dispose(); });
  for (const role of ROOM_ROLES) {
    const spec = manifest[role];
    if (!assets.has(spec.file)) {
      assets.set(spec.file, await loadGltf3D(await readFile(new URL(spec.file, directory)), {
        decodeImage: async () => ({ width: 1, height: 1, data: new Uint8Array([255, 255, 255, 255]) }),
      }));
    }
    models[role] = { ...describeModel(assets.get(spec.file).scene, spec), name: role };
  }
  const boxes = JSON.stringify(BOXES);
  const eager = build(models), rooms = [], staged = build({}, rooms);
  assert.deepEqual(rooms.map(r => r.role).sort(), [...ROOM_ROLES].sort());
  const previews = staged.scene.children.filter(n => n.name.startsWith('Room preview / '));
  assert.equal(previews.length, rooms.length);
  for (const [name, mesh] of Object.entries(eager.meshes)) {
    // No fallback geometry is baked into the permanent station surfaces.
    assert.equal(staged.meshes[name].geometry.drawCount, mesh.geometry.drawCount, name);
  }
  for (const job of rooms.reverse()) {
    const preview = previews.find(m => m.name === 'Room preview / ' + job.role);
    assert.ok(preview.geometry.drawCount > 0 && preview.castShadow && preview.cullDistance >= 24);
    assert.equal(preview.material, staged.meshes.plain.material);
    assert.deepEqual(job.mount(undefined), []);
    assert.deepEqual(job.mount({ ...models[job.role], name: 'wrong' }), []);
    assert.equal(preview.parent, staged.scene);
    const mounted = job.mount(models[job.role]);
    const original = eager.scene.children.filter(m => m.name === job.role);
    assert.equal(mounted.length, original.length);
    assert.ok(mounted.length > 0);
    for (const [i, mesh] of mounted.entries()) {
      assert.equal(mesh.parent, staged.scene);
      assert.equal(mesh.geometry, original[i].geometry);
      assert.equal(mesh.material, original[i].material);
      assert.deepEqual(mesh.instanceMatrices, original[i].instanceMatrices);
    }
    assert.equal(preview.parent, undefined);
    assert.ok(preview.geometry.isDisposed);
    assert.deepEqual(job.mount(models[job.role]), []);
    job.dispose();
    assert.ok(!mounted[0].geometry.isDisposed);
    assert.ok(!preview.material.isDisposed);
  }
  assert.equal(eager.scene.children.length, staged.scene.children.length);
  assert.equal(JSON.stringify(BOXES), boxes);
});

test('a partial or interrupted stream releases temporary geometry without touching shared materials', () => {
  const rooms = [], { scene, meshes } = build({}, rooms);
  const previews = scene.children.filter(n => n.name.startsWith('Room preview / '));
  const [first, ...rest] = rooms;
  const preview = previews.find(p => p.name === 'Room preview / ' + first.role);
  assert.throws(() => first.mount({ name: first.role, meshes: [null], bounds: [-1, 0, -1, 1, 1, 1] }));
  assert.equal(preview.parent, scene);
  assert.ok(!preview.geometry.isDisposed);
  first.dispose();
  assert.equal(preview.parent, undefined);
  assert.deepEqual(first.mount({ name: first.role, meshes: [null] }), []);
  for (const job of rest) job.dispose();
  assert.ok(previews.every(n => n.geometry.isDisposed && !n.parent));
  assert.ok(!meshes.plain.material.isDisposed);
});
