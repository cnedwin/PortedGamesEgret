import assert from 'node:assert/strict';
import { test } from 'node:test';

await import('../vendor/node-register.mjs');
const { SKINS } = await import('../src/data.mjs');
const { createPanda } = await import('../src/panda.mjs');

const idle = {
  x: 0, y: 0, z: 0, facing: 0, speedNow: 0, grounded: true,
  rolling: false, slamming: false, charge: 0, down: false, hurtFlash: 0, iframe: 0,
};

test('eight festival costumes reuse geometry and live deformation across quality changes', () => {
  const ornaments = new Set();
  for (const skin of SKINS) {
    const panda = createPanda(skin);
    const second = createPanda(skin, false);
    let triangles = 0;
    for (const [i, mesh] of panda.jelly.meshes.entries()) {
      const other = second.jelly.meshes[i];
      assert.equal(other.geometry, mesh.geometry, 'a quality change can reuse each GPU vertex buffer');
      assert.ok(mesh.geometry.getAttribute('position').data.every(Number.isFinite));
      assert.ok(mesh.geometry.getAttribute('normal').data.every(Number.isFinite));
      assert.equal(mesh.material.shader.uniforms, panda.jelly.shader.uniforms, 'same spring drives all gel and trim');
      assert.notEqual(mesh.material.shader.uniforms, other.material.shader.uniforms);
      triangles += mesh.geometry.index.data.length / 3;
    }
    assert.ok(triangles <= 12000, skin.key + ' triangle count ' + triangles);
    const rightEar = panda.jelly.meshes.find(mesh => mesh.position[0] > .4 && mesh.position[1] > .3);
    const coordinates = rightEar.geometry.getAttribute('position').data;
    ornaments.add(coordinates.join(','));
    const gel = second.jelly.meshes.filter(mesh => mesh.material.shader.glsl && mesh.material.shader.wgsl);
    assert.equal(gel.length, 9, 'three cores, four paws and two ears keep the sheen without refraction');
    assert.ok(gel.every(mesh => mesh.material.transmission === 0));
  }
  assert.equal(ornaments.size, SKINS.length);
});

test('a blink hides highlights and comes back to the same eye geometry; a turn leads both pupils', () => {
  const panda = createPanda(SKINS[0], true);
  const eyes = panda.jelly.meshes.filter(mesh => mesh.parent.children.length === 3 && mesh.parent.children[1] === mesh);
  assert.equal(eyes.length, 2);
  panda.blink = .01;
  panda.update(0, idle, 0);
  const x = eyes.map(eye => eye.position[0]);
  const iris = eyes[0].geometry;
  panda.update(.02, idle, .02);
  for (const eye of eyes) {
    assert.notEqual(eye.geometry, iris);
    assert.equal(eye.parent.children[2].visible, false);
  }
  for (let i = 0; i < 12; i++) panda.update(1/60, idle, i/60);
  panda.update(1/60, { ...idle, facing: .82 }, .21);
  for (const [i, eye] of eyes.entries()) {
    assert.equal(eye.geometry, iris);
    assert.equal(eye.parent.children[2].visible, true);
    assert.ok(eye.position[0] > x[i]);
  }
});

test('a disposed costume or belly map never gets handed to the next preview', () => {
  const skin = { ...SKINS[1] };
  const rig = createPanda(skin, false);
  const ear = rig.jelly.meshes.find(mesh => mesh.position[0] > .4 && mesh.position[1] > .3);
  const stamp = rig.jelly.meshes.find(mesh => mesh.material.map).material.map;
  ear.geometry.dispose();
  stamp.dispose();
  const preview = createPanda(skin, true);
  assert.ok(preview.jelly.meshes.every(mesh => !mesh.geometry.isDisposed && !mesh.material.map?.isDisposed));
});

test('the two tails stay in the shoulder mesh while the panda jumps and lands', () => {
  const panda = createPanda(SKINS[0]);
  const scarf = panda.node.getObjectByName('Festival scarf tails');
  const geometry = scarf.geometry;
  const [xMin,yMin,zMin,,yMax] = geometry.boundingBox;
  assert.ok(xMin < -.67 && yMin < -.17 && yMax > .17 && zMin < -.16);
  panda.update(0, idle, 0);
  const neutral = [...scarf.quaternion];
  panda.update(.04, { ...idle, grounded:false, speedNow:5, vy:3 }, .04);
  assert.notDeepEqual([...scarf.quaternion], neutral);
  panda.update(.04, idle, .08);
  assert.equal(scarf.geometry, geometry);
  assert.equal(scarf.material.shader.uniforms, panda.jelly.shader.uniforms);
});
