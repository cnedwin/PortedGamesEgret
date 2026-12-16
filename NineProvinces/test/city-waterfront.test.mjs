import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { FOOTPRINTS, LAKE_SHAPES, landAt } from '../src/sim/land.mjs';
const { Scene3D } = await import('@egret/engine/world3d');
const { cityIdentity, findCityHarbour } = await import('../src/view3d/city-landmarks.mjs');
const { createWaters } = await import('../src/view3d/water.mjs');

test('all moored hulls clear their pier, transverse deck and road crossings', () => {
  for (const f of Object.values(FOOTPRINTS)) {
    if (!cityIdentity(f.id).harbour) continue;
    const plan = findCityHarbour(f);
    if (!plan) continue;
    for (const berth of plan.berths) {
      const x = berth.x - plan.x,
        z = berth.z - plan.z;
      const depth = x * plan.dx + z * plan.dz;
      const side = Math.abs(x * plan.dz - z * plan.dx);
      assert(side > 0.625 + 0.4, f.id + ' pier clearance');
      assert(depth + 1.2 < 3.39 || depth - 1.2 > 4.21, f.id + ' transverse deck clearance');
      for (const t of [-1.25, 0, 1.25]) {
        const sample = landAt(berth.x + plan.dx * t, berth.z + plan.dz * t, {});
        assert(sample.water && sample.road > 1.12, f.id + ' berth');
      }
    }
  }
});

test('painted water retains two opaque static materials, radial lake coordinates and LOD hysteresis', () => {
  const scene = new Scene3D(),
    water = createWaters(scene, { quality: 'low' });
  const rivers = scene.children.filter((node) => node.userData?.landscape === 'river-ribbon');
  const lakes = scene.children.filter((node) => node !== water.sea && !rivers.includes(node));
  assert.equal(lakes.length, LAKE_SHAPES.length);
  const materials = new Set(scene.children.map((mesh) => mesh.material));
  assert.equal(materials.size, 2);
  for (const material of materials) {
    assert.equal(material.alphaMode, 'opaque');
    assert.equal(material.shader.key, 'nine-water-glints');
    assert(material.shader.glsl && material.shader.wgsl);
  }
  assert.equal(water.sea.material.shader.uniforms[0], 0);
  const river = rivers[0].material;
  const before = river.shader.uniforms.slice();
  assert.equal(before[0], 1);
  for (const lake of lakes) {
    const uv = lake.geometry.getAttribute('uv').data;
    assert.equal(uv[0], 0.5);
    for (let i = 2; i < uv.length; i += 2) assert.equal(uv[i], 1);
  }
  water.update(0.1, 130);
  const near = water.stats.triangles;
  water.update(0.1, 180);
  assert.equal(water.stats.detail, 'simple-far');
  assert(water.stats.triangles < near);
  water.update(0.1, 130);
  assert.equal(water.stats.detail, 'simple-far');
  water.update(0.1, 180, true);
  assert.equal(water.stats.detail, 'simple-near');
  assert.equal(water.stats.triangles, near);
  assert.deepEqual(river.shader.uniforms, before);
});

test('medium and high quality recover the original refractive materials and clock after a distant view', () => {
  for (const quality of ['medium', 'high']) {
    const scene = new Scene3D(),
      water = createWaters(scene, { quality });
    const ocean = water.sea.material;
    const river = scene.children.find((m) => m.userData?.landscape === 'river-ribbon' && m.visible).material;
    const t = river.shader.uniforms[0];
    water.update(0.25, 190);
    assert.equal(water.stats.detail, 'far');
    assert.equal(water.sea.material.shader.key, 'nine-water-glints');
    water.update(0.25, 110);
    assert.equal(water.stats.detail, 'near');
    assert.equal(water.sea.material, ocean);
    assert.equal(river.shader.uniforms[0], t + 0.5);
    assert(scene.children.some((m) => m.visible && m.material === river));
  }
});
