import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { Scene3D, createBoxGeometry3D } = await import('@egret/engine/world3d');
const { buildScenery } = await import('../src/view/scenery.mjs');
const { loadModels } = await import('../src/view/models.mjs');
const { PLACES, edge } = await import('../src/rules/arena.mjs');

const scene = new Scene3D(), stock = createBoxGeometry3D({});
const built = buildScenery(scene, new Proxy({}, { get: () => stock }), { density: 0.001 });
const batches = scene.children.filter(node => node.geometry && node.geometry !== stock);
const ground = batches.find(mesh => mesh.material.shader?.key === 'snow-ground');
const paving = batches.filter(mesh => mesh.material.shader?.key === 'snow-flagstone');
const matte = paving.find(mesh => mesh.material !== built.paving.material);

function samples(mesh, inside) {
  const position = mesh.geometry.getAttribute('position').data;
  const color = mesh.geometry.getAttribute('color').data;
  const normal = mesh.geometry.getAttribute('normal').data;
  const result = [];
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i], y = position[i + 1], z = position[i + 2];
    if (inside(x, z)) result.push({ x, y, z, up: normal[i + 1], r: color[i], g: color[i + 1], b: color[i + 2] });
  }
  return result;
}

test('the walkable snow road stays below the footprint plane and retains a bright shoulder', () => {
  for (const mesh of [ground, ...paving]) {
    const road = samples(mesh, (x, z) => z >= 17 && z <= 37 && edge(x, z) < 0);
    assert.ok(road.length > 0);
    assert.ok(road.every(p => p.y < 0.03), 'boot hollows remain visible on snow, flags and ice');
  }
  const band = (lo, hi) => samples(ground, (x, z) =>
    z >= 21 && z <= 35 && Math.abs(x) >= lo && Math.abs(x) <= hi);
  const mean = points => points.reduce((sum, p) => sum + p.g, 0) / points.length;
  const shoulder = mean(band(2.5, 3));
  assert.ok(shoulder > mean(band(0, 0.5)) * 1.3, 'the packed centre reads against fresh snow');
  assert.ok(shoulder > mean(band(5.5, 6)) * 1.25, 'the far bank falls back into shade');
});

test('the court centre has inset stonework below the impact marks and enemy warnings', () => {
  const { x, z } = PLACES.court;
  const middle = samples(matte, (px, pz) => Math.hypot(px - x, pz - z) < 1.3);
  assert.ok(middle.length >= 32 && middle.some(p => p.x === x && p.z === z));
  assert.ok(middle.every(p => p.up > 0.99), 'the entire central face and its inlay face up');
  const terrace = samples(matte, (px, pz) => Math.hypot(px - x, pz - z) < 4.25);
  assert.ok(terrace.every(p => p.y >= 0 && p.y < 0.05));
  assert.ok(matte.geometry.drawCount / 3 <= 11376, 'stay within the former stone batch');
});

test('snowbanks retain the original mesh and light counts with shorter, frosted tufts', () => {
  assert.equal(batches.length, 9, 'no additional procedural mesh at the smallest grass population');
  assert.equal(built.lights.length, 10);
  const grass = batches.find(mesh => mesh.material.shader?.key === 'snow-reeds');
  const blades = samples(grass, () => true);
  assert.ok(Math.max(...blades.map(p => p.y)) <= 0.4);
  assert.ok(blades.some(p => p.y > 0.2 && p.g > 0.6));
});

test('real pine crowns stay outside the road on each tier and straw keeps a dim reflected tint', async () => {
  const asset = name => readFile(new URL('../assets/' + name, import.meta.url));
  const assets = {
    readJson: async name => ({ status: 200, value: JSON.parse(await asset(name)) }),
    readBytes: async name => ({ status: 200, bytes: Uint8Array.from(await asset(name)).buffer })
  };
  for (const [level, density, population] of [['low', 0.35, 66], ['mid', 0.7, 72], ['high', 1, 71]]) {
    const world = new Scene3D(), models = await loadModels(assets, level);
    buildScenery(world, models, { density });
    const pines = world.children.filter(mesh => mesh.geometry === models.pine);
    assert.equal(pines.length, population);
    const roadside = pines.filter(mesh => mesh.name === 'snow-road-pine');
    assert.equal(roadside.length, 3);
    const vertices = models.pine.getAttribute('position').data;
    for (const pine of roadside) {
      assert.equal(pine.material, roadside[0].material);
      let closest = Infinity;
      for (let i = 0; i < vertices.length; i += 3) {
        const p = [vertices[i], vertices[i + 1], vertices[i + 2]];
        pine.localToWorld(p, p);
        closest = Math.min(closest, edge(p[0], p[2]));
      }
      assert.ok(closest > 1, level + ' branches clear the walking surface');
    }
    const stacks = world.children.filter(mesh => mesh.geometry === models.stack);
    assert.equal(stacks.length, 2);
    for (const { material } of stacks) {
      assert.equal(material.metallic, 0);
      assert.ok(material.emissive[0] < 0.06 && material.emissive[1] > 0.01);
    }
  }
});
