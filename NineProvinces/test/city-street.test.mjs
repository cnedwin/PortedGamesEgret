import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
import { FOOTPRINTS, landAt } from '../src/sim/land.mjs';
import { HEX_H } from '../src/sim/hexgrid.mjs';

const { Scene3D } = await import('@egret/engine/world3d');
const { createPlaces } = await import('../src/view3d/cities.mjs');
const { marketStreet } = await import('../src/view3d/city-street.mjs');
const { cityIdentity } = await import('../src/view3d/city-landmarks.mjs');

test('each forecourt stays at the gate threshold and rises just enough to clear the road', () => {
  for (const f of Object.values(FOOTPRINTS)) {
    if (f.kind !== 'city') continue;
    const y = landAt(f.x, f.z, {}).height + 0.02;
    const z = f.z + f.b * HEX_H;
    const width = f.a >= 3 ? 9.4 : 7.04;
    const street = marketStreet(f.x, y, z, width, cityIdentity(f.id));
    try {
      assert.equal(street.top(1.67), 0.101);
      assert(street.pitch <= 0 && street.pitch > -0.18, f.id);
      for (let i = -10; i <= 10; i++) {
        const h = landAt(f.x + (width * i) / 20, z + 3.32, {}).height;
        assert(y + street.top(3.32) > h + 0.075, f.id);
      }
    } finally {
      street.geometry.dispose();
    }
  }
});

test('wheel hubs follow the inclined axle through a complete market circuit', () => {
  const scene = new Scene3D();
  const places = createPlaces(scene, { quality: 'low', colourOf: () => 0x767676 });
  const f = FOOTPRINTS.dunhuang;
  const frame = { kind: 'tour', id: f.id, frame: 3, light: 0, motion: true };
  const part = (id) => scene.children.find((m) => m.userData?.part === id);
  try {
    places.update(f.x, f.z, 0, 180, false, f.id);
    let slope = 0;
    for (let i = 0; i < 400; i++) {
      places.visit(frame, { day: 30 }, 0.08, false);
      const wheels = part('wheels').instanceMatrices,
        cart = part('handcart').instanceMatrices;
      slope = Math.max(slope, Math.abs(wheels[13] - wheels[29]));
      for (let k = 0; k < 3; k++) {
        const hubMidpoint = (wheels[12 + k] + wheels[28 + k]) * 0.5;
        assert(Math.abs(hubMidpoint - cart[12 + k] - 0.151 * cart[4 + k]) < 0.0003);
        assert(Math.abs(wheels[28 + k] - wheels[12 + k] - 0.416 * cart[k]) < 0.0003);
      }
    }
    assert(slope > 0.03);
    const surface = part('paving').material;
    assert.equal(surface, part('stalls').material);
    assert.equal(surface.occlusionMap, places.meshes.get(f.id)[0].material.occlusionMap);
    assert.doesNotMatch(surface.shader.wgsl, /dFdx|dFdy|\bfloat\b/);
    places.visit(null, {}, 0, true);
    assert(surface.isDisposed && !surface.occlusionMap?.isDisposed);
  } finally {
    places.dispose();
  }
});
