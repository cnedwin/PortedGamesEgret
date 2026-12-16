import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { FOOTPRINTS, landAt } from '../src/sim/land.mjs';
import { HEX_H, HEX_W } from '../src/sim/hexgrid.mjs';
const { Scene3D } = await import('@egret/engine/world3d');
const { cityIdentity, cityScenery, landmarkLayout } = await import('../src/view3d/city-landmarks.mjs');
const { freeFrontages } = await import('../src/view3d/city-wards.mjs');
const { createPlaces } = await import('../src/view3d/cities.mjs');
const cities = Object.values(FOOTPRINTS).filter((f) => f.kind === 'city');

test('every miniature has a bilingual caption and reserves its enclosures in both ward layouts', () => {
  assert.equal(cities.length, 76);
  for (const language of ['zh', 'en']) {
    const titles = cities.map((f) => cityScenery(f.id)[language]);
    assert(titles.every((t) => t && t !== '城楼街巷' && t !== 'Gatehouses and Lanes'));
    assert.equal(new Set(titles).size, cities.length);
  }
  for (const f of cities) {
    const layout = landmarkLayout(f),
      hx = (f.a - 0.25) * HEX_W,
      hz = f.b * HEX_H;
    assert(layout.length, f.id);
    for (const p of layout) {
      assert(Math.abs(p.x) + p.w / 2 < hx - 0.5, f.id);
      assert(Math.abs(p.z) + p.d / 2 < hz - 0.5, f.id);
    }
    for (const rows of [2, f.b === 3 ? 4 : 2]) {
      const depth = (hz - 1.79) / rows;
      for (let i = 0; i < rows; i++)
        for (const sign of [-1, 1]) {
          const z = sign * (0.94 + depth * (i + 0.5));
          for (const [a, b] of freeFrontages(layout, -hx + 0.86, hx - 0.86, z, depth * 0.9)) {
            assert(a < b);
            for (const p of layout) {
              assert(Math.abs(z - p.z) >= p.d / 2 + depth * 0.45 || b <= p.x - p.w / 2 || a >= p.x + p.w / 2, f.id + ' / ' + p.kind);
            }
          }
        }
    }
  }
});

test('a low-quality portrait visit upgrades only its target, preserving the proxy and reclaiming flags when it leaves', () => {
  const scene = new Scene3D();
  let colour = 0xff0000;
  const places = createPlaces(scene, { quality: 'low', colourOf: () => colour });
  const flags = scene.children.find((c) => c.isInstanced);
  const f = FOOTPRINTS.luoyang;
  const draw = (id) => places.update(f.x, f.z, 180, 155, false, id);
  try {
    for (let i = 0; i < 12; i++) draw(null);
    const proxy = scene.children.find((m) => m.userData?.place === f.id);
    assert(proxy.visible && places.stats.proxy > 1);
    assert.equal(places.stats.detailed, 0);
    draw(f.id);
    assert.equal(places.stats.detailed, 1);
    assert(!proxy.visible);
    assert(flags.visible && flags.count > 0);
    assert.deepEqual(Array.from(flags.instanceColors.subarray(0, 3)), [1, 0, 0]);
    colour = 0x0000ff;
    places.recolour();
    assert.deepEqual(Array.from(flags.instanceColors.subarray(0, 3)), [0, 0, 1]);
    const version = flags.instanceVersion;
    draw(f.id);
    assert.equal(flags.instanceVersion, version);
    draw(null);
    assert(proxy.visible);
    assert.equal(flags.count, 0);
    assert(!flags.visible);
  } finally {
    places.dispose();
  }
  assert.equal(scene.children.length, 0);
  assert(flags.geometry.isDisposed);
});

test('a cold tour jump admits its subject before distant places without increasing frame build counts', () => {
  const scene = new Scene3D();
  const places = createPlaces(scene, { quality: 'low', colourOf: () => null });
  const f = FOOTPRINTS.jiaozhi;
  try {
    places.update(f.x, f.z, 6000, 145, false, f.id);
    assert.deepEqual([...places.meshes.keys()], [f.id]);
    assert.equal(places.stats.detailed, 1);
    assert.equal(places.stats.proxy, 2);
  } finally {
    places.dispose();
  }
});

test('all 76 cities fit the LOD budgets with unchanged anchors and a finite, three-material detailed skyline', () => {
  // landAt memoizes the elevation when a footprint is first sampled.
  for (const f of Object.values(FOOTPRINTS)) landAt(f.x, f.z, {});
  const anchors = structuredClone(FOOTPRINTS);
  const scene = new Scene3D(),
    places = createPlaces(scene, { quality: 'low', colourOf: () => null });
  try {
    for (const f of cities) {
      places.update(f.x, f.z, 0, 180, false, f.id);
      const detail = places.meshes.get(f.id);
      assert.equal(detail?.length, 3, f.id);
      // Merging even one component without UVs drops this attribute for the
      // entire batch, silently turning the windows back into solid walls.
      const joinery = detail.find((m) => m.material.shader?.key === 'nine-joinery');
      const uv = joinery?.geometry.getAttribute('uv');
      assert(uv && uv.count === joinery.geometry.vertexCount && uv.data.some((value) => value < 0), f.id);
      assert.deepEqual(
        detail.map((m) => m.material.shader.key),
        ['nine-masonry', 'nine-roof', 'nine-joinery']
      );
      for (const { material } of detail) {
        assert.equal(material.alphaMode, 'opaque');
        assert.match(material.shader.glsl, /vec4 customFragment/);
        assert.match(material.shader.wgsl, /fn customFragment/);
        assert.doesNotMatch(material.shader.wgsl, /dFdx|dFdy|\bfloat\b/);
      }
      assert(
        detail.every((m) => m.visible && m.userData.cityIdentity === cityIdentity(f.id).id),
        f.id
      );
      assert(detail.reduce((n, m) => n + m.geometry.drawCount / 3, 0) < 20000, f.id);
      const proxy = scene.children.find((m) => m.userData?.place === f.id && m.userData.lod === 'proxy');
      assert(!proxy.visible && proxy.geometry.drawCount / 3 < 900, f.id);
      for (const mesh of [...detail, proxy]) {
        const bounds = mesh.geometry.boundingSphere;
        assert(bounds.every(Number.isFinite) && bounds[3] > 0, f.id);
      }
      places.update(f.x, f.z, 0, 180);
      assert(proxy.visible && detail.every((m) => !m.visible), f.id);
    }
  } finally {
    places.dispose();
  }
  assert.deepEqual(FOOTPRINTS, anchors);
  assert.equal(scene.children.length, 0);
});
