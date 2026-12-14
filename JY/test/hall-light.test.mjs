import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { Scene3D } = await import('@egret/engine/world3d');
const { courtDaylight, lightCourt } = await import('../web/jyx2/scene/hall-light.mjs');
const { submapElevation } = await import('../web/jyx2/scene/native-submap-terrain.mjs');

function room() {
  const width = 9, height = 7;
  const layers = Object.fromEntries(['earth','building','decoration','buildingHeight','decorationHeight']
    .map(key => [key,new Int16Array(width*height)]));
  layers.earth.fill(2);
  for (let z=1;z<=5;z++) {
    const i = z*width+2;
    layers.building[i] = 2*701;
    layers.buildingHeight[i] = 13;
  }
  return {width,height,layers};
}

test('court exposure distinguishes warm halls and snowy courtyards while caves share their own lighting', () => {
  assert.notDeepEqual(courtDaylight(8,false),courtDaylight(19,false));
  for (const id of [8,19,33,11,27,0]) {
    assert.deepEqual(courtDaylight(id,true),courtDaylight(0,true));
    assert.notDeepEqual(courtDaylight(id,false),courtDaylight(id,true));
    assert.ok(courtDaylight(id,false).every(Number.isFinite));
  }
});

test('a raised timber wall casts through one window and owns one lamp without changing the event layers', () => {
  const scene = new Scene3D(), map = room(), before = structuredClone(map);
  const original = Object.getOwnPropertyDescriptor(globalThis,'matchMedia');
  const preference = {matches:false};
  Object.defineProperty(globalThis,'matchMedia',{configurable:true,value:query=>{
    assert.equal(query,'(prefers-reduced-motion: reduce)');
    return preference;
  }});
  try {
    const illumination = lightCourt(scene,map,false);
    const meshes = [...scene.children];
    try {
      assert.equal(illumination.windows,1);
      assert.equal(illumination.lamps,1);
      assert.equal(meshes.length,2);
      const {glow} = illumination;
      const p = glow.geometry.getAttribute('position').data;
      assert.equal(p.length,4*4*3);
      assert.ok(p.every(Number.isFinite));
      assert.ok(Math.abs(p[1]-(submapElevation(13)+.039))<.00001);
      assert.deepEqual([glow.pickable,glow.castShadow,glow.receiveShadow],[false,false,false]);
      assert.equal(glow.material.depthTest,true);
      assert.equal(glow.material.depthWrite,false);
      assert.equal(glow.material.blending,'additive');
      illumination.update(123500);
      assert.equal(glow.material.shader.uniforms[0],3.5);
      preference.matches=true;
      illumination.update(124000);
      assert.equal(glow.material.shader.uniforms[0],0);
      assert.equal(glow.geometry.getAttribute('position').data,p);
      assert.deepEqual(map,before);
    } finally { illumination.dispose(); }
    assert.equal(scene.children.length,0);
    assert.ok(meshes.every(m=>m.material.isDisposed&&m.geometry.isDisposed));
  } finally {
    if(original)Object.defineProperty(globalThis,'matchMedia',original);
    else delete globalThis.matchMedia;
  }
});

test('sunlight stops behind an interior wall and caves only light existing lamp decorations', () => {
  const scene = new Scene3D(), map = room();
  map.layers.building[2*map.width+4]=2*701;
  const hall = lightCourt(scene,map,false);
  try {
    assert.equal(hall.windows,1);
    assert.equal(hall.glow.geometry.index.data.length,3*6);
  } finally { hall.dispose(); }
  assert.equal(lightCourt(scene,map,true),undefined);
  map.layers.decoration[4*map.width+2]=2*2426;
  for(const cave of [false,true]) {
    const lit = lightCourt(scene,map,cave);
    try {
      assert.equal(lit.lamps,1);
      assert.equal(lit.windows,cave?0:1);
      assert.equal(scene.children.length,cave?1:2);
    } finally { lit.dispose(); }
    assert.equal(scene.children.length,0);
  }
});
