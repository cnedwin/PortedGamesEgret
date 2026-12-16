import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';

register('../tools/egret-resolve.mjs', import.meta.url);
const { Object3D } = await import('@egret/engine/world3d');
const { STYLES, createBuilding } = await import('../src/view/buildings.mjs');
const { gardenLots, smokePlumes } = await import('../src/view/seat-garden.mjs');
const { seatLayout } = await import('../src/core/seat-layout.mjs');

test('all sect halls have finite, indexed seat geometry with a separate realm model', () => {
  for (const style of Object.keys(STYLES)) for (const level of [1, 4]) {
    const hall = createBuilding('hall', level, style, 'low');
    let triangles = 0;
    hall.traverse(({geometry}) => {
      if (!geometry) return;
      const p = geometry.getAttribute('position').data;
      assert.ok(p.every(Number.isFinite), style);
      assert.ok(geometry.getAttribute('normal').data.every(Number.isFinite), style);
      assert.ok(geometry.index.data.every(i => i < p.length / 3), style);
      triangles += geometry.index.data.length / 3;
    });
    assert.ok(triangles > 0 && triangles < 25000, style);
  }
  assert.ok(createBuilding('hall', 1, 'huashan', 'high').children.length >
    createBuilding('hall', 1, 'huashan').children.length);
});

test('garden plots follow four seasons and leave their site on construction', () => {
  const empty = seatLayout([]), colors = new Set();
  for (let season = 0; season < 4; season++) {
    const node = new Object3D();
    gardenLots(node, empty, season);
    const tree = node.children.find(child => child.castShadow);
    assert.ok(tree.count > 0);
    colors.add(tree.geometry.getAttribute('color').data.join());
    assert.ok(node.children.every(child => !child.pickable));
  }
  assert.equal(colors.size, 4);
  const full = seatLayout(empty.emptyPlots.map(plot => ({kind: 'dorm', plot})));
  const node = new Object3D();
  gardenLots(node, full, 0);
  assert.ok(node.children.every(child => !child.castShadow));
});

test('smoke animates within one draw and follows the new chimney count', () => {
  const node = new Object3D(), update = smokePlumes(node);
  update([[0,1,0],[1,3,1]], .6, 1, false);
  const [stream] = node.children;
  assert.equal(node.children.length, 1);
  assert.equal(stream.count, 4);
  const previous = stream.instanceMatrices.slice();
  update([[1,3,1]], .6, 2, true);
  assert.equal(stream.count, 2);
  assert.notDeepEqual(previous, stream.instanceMatrices);
  assert.equal(stream.pickable, false);
});

const { batchSeatBuilding, plantVisibility } = await import('../src/view/seat-batches.mjs');
const { InstancedMesh3D, Raycaster3D, createPerspectiveCamera3D } = await import('@egret/engine/world3d');
const { BOX, FOLIAGE } = await import('../src/view/shapes.mjs');

test('batching preserves the hall surface, shadow state and ray hits without touching realm models', () => {
  function describe(root) {
    let draws = 0;
    const groups = new Map();
    root.traverse(mesh => {
      if (!mesh.geometry) return;
      draws++;
      const group = groups.get(mesh.material) ?? { count: 0, cast: mesh.castShadow, receive: mesh.receiveShadow };
      assert.equal(mesh.castShadow, group.cast);
      assert.equal(mesh.receiveShadow, group.receive);
      group.count += mesh.geometry.drawCount;
      groups.set(mesh.material, group);
    });
    return { draws, groups };
  }
  const ray = new Raycaster3D();
  const distances = root => [-4, -2, 0, 2, 4].map(x => {
    ray.set([x, 12, 0], [0, -1, 0]);
    return ray.intersect(root, { firstHitOnly: true })[0]?.distance;
  });
  for (const style of Object.keys(STYLES)) {
    const hall = createBuilding('hall', 1, style, 'low');
    const before = describe(hall), hits = distances(hall);
    const result = batchSeatBuilding(hall);
    const after = describe(result);
    assert.equal(result, hall);
    assert.ok(after.draws <= before.draws);
    if (style === 'shaolin') assert.ok(after.draws < before.draws);
    assert.equal(after.groups.size, before.groups.size);
    for (const [material, group] of before.groups) assert.deepEqual(after.groups.get(material), group);
    distances(result).forEach((depth, i) => assert.ok(Math.abs(depth - hits[i]) < 1e-5, style));
  }
});

test('turning back restores every plant with its original position and tint', () => {
  const node = new Object3D();
  const group = node.addChild(new InstancedMesh3D(BOX, FOLIAGE, 3, 4));
  for (let i = 0; i < 3; i++) {
    group.setTransformAt(i, [(i-1)*6, 0, -8]);
    group.setColorAt(i, i/3, .2, .6, 1);
  }
  const matrices = group.instanceMatrices.slice(), colors = group.instanceColors.slice();
  const camera = createPerspectiveCamera3D({ fov: 40, aspect: 1, near: .05, far: 100 });
  const update = plantVisibility(node);
  const turn = x => {
    camera.setPosition(x, 0, 0);
    camera.updateViewMatrices();
    update(camera.frustum);
  };
  turn(6);
  assert.equal(group.count, 1);
  assert.deepEqual(group.instanceMatrices.slice(0, 16), matrices.slice(32));
  assert.deepEqual(group.instanceColors.slice(0, 4), colors.slice(8));
  const version = group.instanceVersion;
  turn(6);
  assert.equal(group.instanceVersion, version);
  turn(-30);
  assert.equal(group.count, 0);
  camera.aspect = 4;
  turn(0);
  assert.equal(group.count, 3);
  assert.deepEqual(group.instanceMatrices, matrices);
  assert.deepEqual(group.instanceColors, colors);
});

test('the shadow pass keeps off-camera casters while ordinary grass is culled',()=>{
  const root=new Object3D();
  const make=cast=>{
    const group=root.addChild(new InstancedMesh3D(BOX,FOLIAGE,2,4));
    group.castShadow=cast;
    group.setTransformAt(0,[0,0,-6]);
    group.setTransformAt(1,[30,0,-6]);
    return group;
  };
  const trees=make(true),grass=make(false);
  const eye=createPerspectiveCamera3D({fov:40,aspect:1,near:.05,far:90});
  eye.updateViewMatrices();
  plantVisibility(root,true)(eye.frustum);
  assert.equal(trees.count,2);
  assert.equal(grass.count,1);
});
