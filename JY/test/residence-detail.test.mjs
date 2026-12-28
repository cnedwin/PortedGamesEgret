import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { Scene3D, Object3D } = await import('@egret/engine/world3d');
const { createResidence } = await import('../web/jyx2/scene/dream-residence.mjs');
const { createInterior } = await import('../web/jyx2/scene/dream-interior.mjs');

test('study ink, plum blossoms and hills stay on their own silk, in the original batch', t => {
  const scene = new Scene3D();
  const study = createResidence(scene,70);
  t.after(() => study.dispose());
  const {geometry} = scene.children[0];
  const positions = geometry.getAttribute('position').data;
  const colors = geometry.getAttribute('color').data;
  const ink = new Set([0x203837,0x365951,0x749184]);
  const plum = new Set([0x9d1e29,0xffae69]);
  let leaves=0, blossoms=0, peaks=0;
  for (let i=0;i<positions.length;i+=3) {
    const [x,y,z] = positions.subarray(i,i+3);
    const rgb = colors.subarray(i,i+3).reduce((v,c)=>256*v+Math.round(255*c**(1/2.2)),0);
    if (ink.has(rgb) && x<16) {
      assert.ok(x>15.12 && x<15.14 && y>.83 && y<1.94 && Math.abs(z-21.4)<.67);
      leaves++;
    }
    if (plum.has(rgb)) {
      assert.ok(z>17.16 && z<17.18 && y>1.20 && y<1.99 && Math.abs(x-23.015)<.53);
      blossoms++;
    }
    if (rgb===0x204a51) {
      assert.ok(Math.abs(x-18.99)<.54 && y>1.33 && y<1.96);
      peaks++;
    }
  }
  assert.ok(leaves && blossoms && peaks);
  assert.ok(geometry.index.data.length/3 <= 3652);
});

test('river sign moves as one cloth, preserving the pole, counter, rest pose and buffers', t => {
  const scene = new Scene3D();
  const interior = createInterior(scene,1,new Object3D());
  t.after(() => interior.dispose());
  const [{geometry,material}] = scene.children;
  const {uniforms} = material.shader;
  const [x,top,z] = uniforms;
  const vertices = geometry.getAttribute('position').data;
  const before = vertices.slice();
  const indices = geometry.index.data;
  let cloth = 0;
  for (let i=0;i<indices.length;i+=3) {
    const flags = Array.from(indices.subarray(i,i+3), k => {
      const [u,y,v] = vertices.subarray(3*k,3*k+3);
      const inside = Math.abs(u-x)<=.481 && v-z>=.009 && v-z<=.025;
      if (inside) assert.ok(y>.81 && y<=top);
      return inside;
    });
    assert.ok(flags.every(f => f===flags[0]),'no triangle straddles the rail or the bottles');
    if (flags[0]) cloth++;
  }
  // Cloth, four strips of trim, thirteen calligraphic strokes and eleven tassels.
  assert.equal(cloth,2*(1+4+13+11));
  let left=false, right=false;
  for (let ms=0;ms<10000;ms+=83) {
    interior.update(ms,false);
    left ||= uniforms[3]<-.04;
    right ||= uniforms[3]>.04;
    assert.ok(Math.hypot(uniforms[3],uniforms[4])<.09);
    // The masonry is directly behind the banner. Even the longest
    // tassel must stay in front of it and clear of the largest jar.
    assert.ok(uniforms[4]>=0 && z+.024+(top-.81)*uniforms[4]<16.01-.211*1.301);
  }
  assert.ok(left && right);
  interior.update(11000,true);
  assert.deepEqual([...uniforms.slice(3,5)],[0,0]);
  assert.equal(vertices,geometry.getAttribute('position').data);
  assert.deepEqual(vertices,before);
});
