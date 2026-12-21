import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { Object3D, Scene3D, createHeightField3D, createPhysicsWorld3D } = await import('@egret/engine/world3d');
const { createFlora } = await import('../src/world/flora.mjs');
const { planFlora } = await import('../src/world/floraPlan.mjs');
const { spurOffset } = await import('../src/world/geography.mjs');
const { TILE } = await import('../src/world/land.mjs');
const { createLandmarks } = await import('../src/world/landmarks.mjs');
const { BRIDGE, FORD, PASS, geography, pointAt, nearestRoad } = await import('../src/world/route.mjs');

test('four single-draw cutout plant assets stay inside their geometry and transfer budgets', async () => {
  let total = 0;
  for (const [name, limit] of [['puer-tea-bush', 96], ['dian-broadleaf', 320], ['gorge-pine', 300], ['snow-fir', 240]]) {
    const glb = await readFile(new URL('../assets/models/' + name + '.glb', import.meta.url));
    total += glb.length;
    assert.equal(glb.toString('ascii', 0, 4), 'glTF');
    assert.equal(glb.readUInt32LE(4), 2);
    assert.equal(glb.readUInt32LE(8), glb.length);
    const end = 20 + glb.readUInt32LE(12);
    const metadata = JSON.parse(glb.toString('utf8', 20, end));
    assert.equal(metadata.meshes.length, 1);
    assert.equal(metadata.meshes[0].primitives.length, 1);
    const [mesh] = metadata.meshes[0].primitives;
    const triangles = metadata.accessors[mesh.indices].count / 3;
    assert.ok(triangles > 0 && triangles <= limit && Number.isInteger(triangles), name);
    const normals = metadata.accessors[mesh.attributes.NORMAL];
    assert.equal(normals.count, metadata.accessors[mesh.attributes.POSITION].count);
    const start = end + 8 + metadata.bufferViews[normals.bufferView].byteOffset;
    for (let j = start; j < start + normals.count * 12; j += 12) {
      const length = Math.hypot(glb.readFloatLE(j), glb.readFloatLE(j + 4), glb.readFloatLE(j + 8));
      assert.ok(Math.abs(length - 1) < 0.001, name);
    }
    assert.equal(metadata.materials[mesh.material].alphaMode, 'MASK');
    assert.equal(metadata.materials[mesh.material].doubleSided, true);
    assert.equal(metadata.images.length, 1);
    const png = end + 8 + metadata.bufferViews[metadata.images[0].bufferView].byteOffset;
    assert.equal(glb.toString('ascii', png + 1, png + 4), 'PNG');
    assert.equal(glb.readUInt32BE(png + 16), 256);
    assert.equal(glb.readUInt32BE(png + 20), 256);
  }
  assert.ok(total <= 160 * 1024, total + ' bytes');
});

test('workers leave four metres clear on either side of the tea trail and unload short verge batches', () => {
  const scene = new Scene3D();
  const flora = createFlora(scene, { createBody: b => b, removeBody() {} });
  let checked = 0;
  function clear(x, z, radius = 0) {
    const n = nearestRoad(x, z, {});
    const fork = spurOffset(n.s);
    if (n.side <= 0 || !fork || n.d > 33) return;
    checked++;
    assert.ok(Math.abs(n.d - fork) - radius > 4, JSON.stringify({ x, z, radius, fork, n }));
  }
  for (const [x, z] of [[-1, -2], [-1, -3], [0, -3], [0, -4]]) {
    const cx = (x + 0.5) * TILE, cz = (z + 0.5) * TILE;
    const { heights } = geography.fillTile(cx, cz, TILE, 97, 1);
    const field = createHeightField3D({ width: TILE, depth: TILE, columns: 97, rows: 97, heights });
    const tile = { center: [cx, cz], field, terrain: new Object3D() };
    for (const quality of ['low', 'medium', 'high']) {
      const plan = planFlora(geography, x, z, TILE, field, quality);
      for (const c of plan.colliders) clear(c.x, c.z, c.radius);
      function checkBatch({ origin = [cx, 0, cz], matrices }) {
        for (let i = 0; i < matrices.length; i += 16) clear(origin[0] + matrices[i + 12], origin[2] + matrices[i + 14]);
      }
      for (const [, batch] of plan.batches) checkBatch(batch);
      for (const { bushes, strips } of plan.tea) {
        checkBatch(bushes);
        checkBatch(strips);
      }
      flora.onTile(tile, 'load', plan);
      assert.ok(scene.children.some(mesh => mesh.name === 'verge-grass'));
      const { position } = scene.children[0];
      flora.update(position[0], position[2]);
      assert.ok(scene.children[0].visible && !scene.children[0].castShadow);
      flora.update(cx + 500, cz);
      assert.ok(scene.children.every(mesh => !mesh.visible));
      flora.onTile(tile, 'unload');
      assert.equal(scene.children.length, 0);
      assert.equal(tile.terrain.children.length, 0);
      assert.deepEqual(flora.obstacles(cx, cz, TILE), []);
    }
  }
  assert.ok(checked > 100);
});

test('route dressing marks the detour, turns the mill and holds suspension cables clear of the bridge deck', () => {
  const scene = new Scene3D();
  const landmarks = createLandmarks(scene, createPhysicsWorld3D());
  const named = name => scene.children.filter(mesh => mesh.name === name);
  const standards = named('Tea trail standard');
  assert.equal(standards.length, 7);
  assert.equal(named('Snow depth markers')[0].count, 18);
  for (const { position: [x, , z] } of standards) {
    const n = nearestRoad(x, z, {});
    assert.equal(n.side, 1);
    assert.ok(Math.abs(n.d-spurOffset(n.s)) > 4 && n.d > 4.5);
  }
  const [wheel] = named('Ford water wheel');
  const before = [...wheel.quaternion];
  landmarks.update(1 / 30, pointAt(FORD.s));
  assert.notDeepEqual([...wheel.quaternion], before);
  assert.equal(landmarks.bridge.deck.length, 16);
  const cables = named('Jinsha suspension cable');
  assert.equal(cables.length, 2);
  assert.equal(named('Jinsha handrail').length, 2);
  const focus = pointAt((BRIDGE.from + BRIDGE.to) / 2);
  for (let step = 0; step < 60; step++) landmarks.update(1 / 30, focus);
  for (const cable of cables) {
    const points = cable.geometry.getAttribute('position').data;
    const heights = points.filter((_, i) => i % 3 === 1);
    assert.ok(Math.min(...heights) > BRIDGE.y + 1.3);
    assert.ok(Math.max(...heights) > BRIDGE.y + 5.8);
  }
});

test('all seven mobile pass flag lines move with fixed anchors, finite normals and intact hems', () => {
  const scene = new Scene3D();
  const landmarks = createLandmarks(scene, createPhysicsWorld3D(), { quality: 'low' });
  const focus = pointAt(PASS.s);
  landmarks.update(1 / 30, focus);
  const flags = scene.children.filter(node => node.name === 'Wind flags' && node.visible &&
    Math.abs(node.geometry.getAttribute('position').data[2] - PASS.z) < 80);
  assert.equal(flags.length, 7);
  const first = flags.map(node => node.geometry.getAttribute('position').data.slice());
  for (let i = 0; i < 20; i++) landmarks.update(1 / 30, focus);
  flags.forEach(({ geometry }, i) => {
    const p = geometry.getAttribute('position').data;
    const stride = p.length / 3;
    assert.deepEqual(p.slice(0, stride), first[i].slice(0, stride));
    assert.notDeepEqual(p.slice(-stride), first[i].slice(-stride));
    assert.ok(geometry.getAttribute('normal').data.every(Number.isFinite));
    for (let j = 0; j < stride; j += 3) {
      const end = j + stride * 2;
      const height = Math.hypot(p[end] - p[j], p[end + 1] - p[j + 1], p[end + 2] - p[j + 2]);
      assert.ok(Math.abs(height - 0.55) < 0.001);
    }
  });
});
