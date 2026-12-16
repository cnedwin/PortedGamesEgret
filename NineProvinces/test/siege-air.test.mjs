import '../vendor/node-register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { Scene3D, Texture3D } = await import('@egret/engine/world3d');
const { createSiegeAir } = await import('../src/view3d/siege-air.mjs');

const gate = Object.freeze({ x: 70, y: 1.5, z: 80, yaw: Math.PI / 2 });
const company = Object.freeze({ x: 82, y: 1.4, z: 84, portrait: Object.freeze({ x: 82.3, y: 1.4, z: 85 }) });
const camera = { quaternion: [0, 0, 0, 1], position: [82, 2.5, 89] };
function field(low) {
  const scene = new Scene3D();
  const dot = new Texture3D({ width: 1, height: 1, data: new Uint8Array([255, 255, 255, 255]) });
  const air = createSiegeAir(scene, dot, 3, low, gate, 3);
  const meshes = ['dust', 'haze', 'embers'].map((name) => scene.getObjectByName('battle-sunset-' + name));
  return { scene, dot, air, meshes };
}
const snapshot = (meshes) =>
  meshes.map((m) => ({
    count: m.count,
    matrices: m.instanceMatrices.slice(0, m.count * 16),
    colours: m.instanceColors?.slice(0, m.count * 4)
  }));

test('Nanpi advects windborne layers independently of the camera and scales them with real gate damage', () => {
  for (const low of [false, true]) {
    const { air, meshes, dot } = field(low);
    const [, haze, embers] = meshes;
    air.frame(0.12, camera, false);
    const wall = snapshot(meshes);
    assert.equal(meshes[0].count, 0);
    assert.ok(haze.count > 0 && embers.count > 0);
    // Gate faces east, so the lanterns must sit on opposite sides of its Z centre.
    assert.ok(embers.instanceMatrices[12] > gate.x);
    assert.ok(embers.instanceMatrices[14] > gate.z);
    const width = Math.hypot(haze.instanceMatrices[0], haze.instanceMatrices[1]);
    air.frame(0, camera, false, null, 1);
    assert.ok(Math.hypot(haze.instanceMatrices[0], haze.instanceMatrices[1]) > width);
    air.frame(0, camera, false, company);
    assert.ok(haze.count > wall[1].count && embers.count > wall[2].count);
    const near = snapshot(meshes);
    air.frame(0.23, camera, false, company);
    assert.notDeepEqual(snapshot(meshes), near);
    assert.equal(embers.instanceMatrices[12], near[2].matrices[12]);
    assert.notEqual(haze.instanceMatrices[13], near[1].matrices[13]);
    air.dispose();
    dot.dispose();
  }
});

test('march, breach and clash remain bounded, freeze without uploads, and neither leak nor reappear after reduced motion', () => {
  for (const low of [true, false]) {
    const { air, scene, dot, meshes } = field(low);
    const [dust, haze, embers] = meshes;
    assert.equal(dust.material.map, haze.material.map);
    assert.equal(embers.material.map, dot);
    assert.equal(scene.children.length, 3);
    assert.equal(
      meshes.reduce((total, m) => total + m.capacity, 0),
      low ? 148 : 296
    );
    for (let i = 0; i < 80; i++) {
      air.trail(82, 1, 84, 0.6, true);
      air.impact(gate, true);
      air.contact(81, 2, 82);
    }
    air.frame(0.08, camera, false);
    const frozen = snapshot(meshes);
    const versions = meshes.map((m) => m.instanceVersion);
    for (let i = 0; i < 4; i++) air.frame(0, camera, false);
    assert.deepEqual(snapshot(meshes), frozen);
    assert.deepEqual(
      meshes.map((m) => m.instanceVersion),
      versions
    );
    air.frame(0, { ...camera, quaternion: [0, 1, 0, 0] }, false);
    assert.notDeepEqual(snapshot(meshes), frozen, 'billboards turn without advancing');
    assert.equal(embers.instanceMatrices[12], frozen[2].matrices[12]);
    air.frame(0.04, camera, false, company);
    for (const m of meshes) {
      assert(m.visible && m.count > 0 && m.count <= m.capacity);
      assert(!m.pickable && !m.castShadow && !m.material.depthWrite && m.material.depthTest);
      assert(m.instanceMatrices.every(Number.isFinite));
      assert(m.instanceColors.every(Number.isFinite));
    }
    air.frame(0, camera, true, company);
    assert(meshes.every((m) => !m.visible && !m.count));
    air.frame(0, camera, false);
    assert.equal(dust.count, 0);
    assert(embers.count < frozen[2].count);
    air.dispose();
    assert.equal(scene.children.length, 0);
    assert(meshes.every((m) => m.geometry.isDisposed && m.material.isDisposed));
    assert(haze.material.map.isDisposed);
    assert(!dot.isDisposed, 'shared fire texture remains owned by the battle');
    dot.dispose();
  }
});

test('low drifting dust keeps its transparent edge above level ground through a full wind cycle', () => {
  for(const low of [true,false]){
    const {air,meshes,dot}=field(low);
    const haze=meshes[1];
    let patches=0;
    try{
      for(let step=0;step<92;step++){
        air.frame(.087,camera,false,company);
        for(let i=0;i<haze.count;i++){
          if(haze.instanceColors[4*i]<1)continue; // exclude distant tower smoke
          const m=haze.instanceMatrices,j=16*i;
          const lower=m[j+13]-.5*(Math.abs(m[j+1])+Math.abs(m[j+5]));
          assert.ok(lower>company.y);
          patches++;
        }
      }
      assert.ok(patches>250);
    }finally{air.dispose();dot.dispose();}
  }
});
