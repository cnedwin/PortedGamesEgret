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

test('the live preview opens the paws, leaves the ground and returns without advancing a match', () => {
  const rig=createPanda(SKINS[0]), twin=createPanda(SKINS[0]);
  const state=Object.freeze({...idle}), dt=1/60;
  const pivot=rig.node.children[0].children[0];
  const forelimb=pivot.children.find(m=>m.children.length===1);
  rig.update(0,state,0,true);
  const base=pivot.position[1], raised=[...forelimb.quaternion];
  rig.update(0,{...state,charge:.75},0,true);
  assert.notDeepEqual([...forelimb.quaternion],raised);
  rig.launch(1); twin.launch(1);
  let highest=0, compressed=false;
  for(let i=0; i<90; i++) {
    rig.update(dt,state,i*dt,true);
    twin.update(dt,state,i*dt,false);
    highest=Math.max(highest,pivot.position[1]);
    if(i>22 && rig.node.children[0].scale[1]<.95)compressed=true;
    assert.ok(Math.abs(twin.node.children[0].children[0].position[1]-base)<.001);
  }
  assert.ok(highest>base+.2 && highest<base+.5);
  assert.ok(compressed);
  assert.ok(Math.abs(pivot.position[1]-base)<.001);
  assert.equal(rig.node.position[1],0);
});

test('the two amber lenses have a closed contour and face out through both eyes',()=>{
  const panda=createPanda(SKINS[0]);
  const eyes=panda.jelly.meshes.filter(m=>m.parent.children.length===3&&m.parent.children[1]===m);
  assert.equal(eyes.length,2);
  const lens=eyes[0].geometry;
  assert.equal(lens,eyes[1].geometry);
  const n=lens.getAttribute('normal').data;
  for(let i=2;i<n.length;i+=3)assert.ok(n[i]>.15,'no inverted or missing lens faces');
  const pigment=lens.getAttribute('color').data;
  assert.ok(Math.max(...pigment)-Math.min(...pigment)>.18);
});

test('the still reduced-motion preview faces the viewer even with a frozen simulation', () => {
  const panda = createPanda(SKINS[7]);
  const posed = Object.freeze({ ...idle, facing: .32 });
  panda.update(0, posed, 0, true);
  assert.ok(Math.abs(panda.yaw - posed.facing) < .001);
  panda.update(0, idle, 0);
  assert.ok(Math.abs(panda.yaw - posed.facing) < .001, 'pausing play must hold the last pose');
});
