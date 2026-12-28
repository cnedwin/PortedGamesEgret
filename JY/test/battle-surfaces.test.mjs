import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { Scene3D, createStandardMaterial3D } = await import('@egret/engine/world3d');
const { addBattleLighting } = await import('../web/jyx2/scene/battle-lighting.mjs');
const { seasonFor } = await import('../web/jyx2/scene/battle-season.mjs');
const { battleRelief, finishBattleSurface, finishBattleWater, roundBattleShore, insertGroundTufts } =
  await import('../web/jyx2/scene/battle-surfaces.mjs');
const { createNativeSubmapTerrain } = await import('../web/jyx2/scene/native-submap-terrain.mjs');
const { addBattleGround, battleGrid, ridgeRock } = await import('../web/jyx2/scene/native-battle-terrain.mjs');
const { createDetailBatch, releaseBatch } = await import('../web/jyx2/scene/dream-craft.mjs');

test('26 battle environments keep exactly one sun casting into the existing shadow extent', () => {
  const palettes = new Set();
  for (let field = 0; field < 26; field++) {
    const scene = new Scene3D();
    const sun = addBattleLighting(scene, field, seasonFor(field), 23);
    assert.equal(sun.shadow.extent, 23);
    assert.deepEqual(scene.children.filter(light => light.castShadow), [sun]);
    assert.equal(scene.children.length, [16,17,18,25].includes(field) ? 5 : 4);
    for (const light of scene.children) assert.ok(Number.isFinite(light.intensity) && light.intensity > 0);
    palettes.add(scene.children.map(light => [...light.color,light.intensity]).join());
  }
  assert.equal(palettes.size, 26);
});

test('dry surfaces reuse one filtered source, with independent per-arena texture ownership', () => {
  const a = battleRelief(resource => resource), b = battleRelief(resource => resource);
  assert.notEqual(a, b);
  assert.equal(a.source, b.source);
  assert.equal(a.source.data.byteLength, 65536);
  assert.ok(a.mipmaps && a.colorSpace === 'linear');
  a.dispose();
  assert.ok(a.isDisposed && !b.isDisposed);
  const variants = new Set();
  for (const [field, kind] of [[0,'snow'], [2,'grass'], [11,'dirt'], [14,'carpet'], [19,'carpet'], [21,'stone'], [25,'cave']]) {
    const m = createStandardMaterial3D();
    finishBattleSurface(m, field, kind, b);
    assert.equal(m.occlusionMap, b);
    assert.equal(m.shader.uniforms[0] > 0, true);
    assert.ok(m.shader.uniforms.every(Number.isFinite));
    assert.ok(m.shader.glslNormal && m.shader.glsl);
    const signature = [m.shader.key,...m.shader.uniforms].join();
    assert.ok(!variants.has(signature));
    variants.add(signature);
    m.dispose();
  }
  assert.equal(b.isDisposed,false);
  b.dispose();
});

test('authored relief and short grass are deterministic and preserve all logical layers', () => {
  const scene = new Scene3D(), n = 64, owned = [];
  const spec = { width:n, height:n, battlefieldId:2,
    layers:{ earth:new Int16Array(n*n).fill(70), building:new Int16Array(n*n) } };
  spec.layers.earth[26*n+32] = 0;
  spec.layers.building.fill(3044, 20*n, 21*n);
  const original = structuredClone(spec.layers);
  const count = addBattleGround(scene, battleGrid(spec), {
    baseColor:0xf5f4eb, tones:[0x70a569,0xc5bb9a], repeat:6, accent:() => false,
  }, value => { owned.push(value); return value; });
  assert.equal(count, n*n-1);
  assert.equal(scene.children.length, 1);
  const floor = scene.children[0];
  assert.equal(floor.geometry.drawCount, count*6);
  assert.equal(floor.castShadow, false);
  const tufts = () => {
    const batch = createDetailBatch();
    insertGroundTufts(batch, spec);
    const mesh = batch.finish('Short grass');
    const pos = mesh.geometry.getAttribute('position').data.slice();
    releaseBatch(mesh);
    return pos;
  };
  const grass = tufts();
  assert.deepEqual(grass, tufts());
  assert.ok(grass.length > 0 && grass.length <= 430*6*9);
  for (let i=1; i<grass.length; i+=3) assert.ok(grass[i] < .1 && grass[i] > 0);
  assert.deepEqual(spec.layers,original);
  for (const value of owned) value.dispose();
  assert.ok(owned.every(value => value.isDisposed));
});

test('shared river corners meet without a crack, stone crossings remain square and water still ticks', () => {
  const terrain = createNativeSubmapTerrain({});
  const spec = { width:3, height:2, battlefieldId:13,
    layers:{earth:Int16Array.of(358,988,1182,70,358,1182),buildingHeight:new Int16Array(6),
      building:new Int16Array(6),decoration:new Int16Array(6)} };
  const original = structuredClone(spec.layers);
  const tiles = new Map([['water', [[0,0,0,179], [1,0,0,494], [1,1,0,179]]],
    ['grass',[[0,1,0,35]]], ['stone',[[2,0,0,591],[2,1,0,591]]]]);
  const relief = battleRelief(r=>r);
  try {
    terrain.build(spec,tiles,new Map(),false);
    const [water,grass,stone] = terrain.root.children;
    const pos = mesh => mesh.geometry.getAttribute('position').data;
    const crossing = pos(stone).slice();
    finishBattleWater(water,spec,relief);
    roundBattleShore(terrain.root.children,spec);
    assert.deepEqual(pos(stone),crossing);
    const corner = (mesh,i) => [...pos(mesh).subarray(i*3,i*3+3)];
    const shared = corner(grass,1);
    assert.notDeepEqual(shared,[.5,0,.5]);
    for (const i of [2,7,8]) assert.deepEqual(corner(water,i),shared);
    assert.deepEqual(corner(water,6),[1.5,0,.5]);
    assert.equal(water.material.map,undefined);
    assert.equal(water.material.emissiveMap,relief);
    terrain.tick(2.5);
    assert.equal(water.material.shader.uniforms[0],2.5);
    terrain.tick(0);
    assert.equal(water.material.shader.uniforms[0],0);
    assert.deepEqual(spec.layers,original);
  } finally {
    terrain.dispose();
    relief.dispose();
  }
});

test('frost colours an instanced outcrop without deforming its geometry', () => {
  const rock = ridgeRock(false), snow = ridgeRock(true);
  try {
    const positions = g => g.getAttribute('position').data;
    assert.deepEqual(positions(rock),positions(snow));
    assert.equal(rock.vertexCount,240);
    assert.ok(snow.getAttribute('normal').data.every(Number.isFinite));
    const dark = rock.getAttribute('color').data, light = snow.getAttribute('color').data;
    assert.ok(light.every((v,i) => v>=dark[i] && v>=0));
    assert.ok(light.some((v,i) => v > dark[i]+.3));
  } finally { rock.dispose(); snow.dispose(); }
});
