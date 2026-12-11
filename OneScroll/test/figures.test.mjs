import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { Mesh3D, Object3D } = await import('@egret/engine/world3d');
const { traveler, animateTraveler, marketWalk, passerby } = await import('../src/figures.mjs');

const idle = { x: 2, z: 3, angle: Math.PI - 0.08, moving: false, district: 'river' };

test('clothes, hair and luggage share one skinned mesh beside the contact shadow', () => {
  const root = new Object3D();
  for (const person of [traveler(root).player, passerby(root, 'printmaker', 3, 4, 1, 0x65778a, 0xa9997f).person]) {
    const meshes = [];
    person.traverse(node => { if (node instanceof Mesh3D) meshes.push(node); });
    assert.equal(meshes.length, 2);
    const { geometry, skeleton } = meshes.find(node => node.skeleton);
    const joints = geometry.getAttribute('joints').data;
    const weights = geometry.getAttribute('weights').data;
    assert.equal(weights.length, geometry.vertexCount * 4);
    assert.ok(joints.every(j => j < skeleton.bones.length));
    for (let i = 0; i < weights.length; i += 4) {
      assert.ok(Math.abs(weights[i] + weights[i + 1] + weights[i + 2] + weights[i + 3] - 1) < 1e-5);
    }
    const shadow = meshes.find(node => !node.skeleton);
    assert.equal(shadow.material.alphaMode, 'blend');
    assert.equal(shadow.material.depthWrite, false);
  }
});

test('travel follows the supplied position, turns through the short arc and settles both feet', () => {
  const figure = traveler(new Object3D());
  animateTraveler(figure, 0, idle);
  const heading = [...figure.player.quaternion];
  const walking = { ...idle, angle: -Math.PI + 0.08, moving: true, x: 4 };
  animateTraveler(figure, 1 / 60, walking);
  assert.deepEqual([...figure.player.position], [4, 0, 3]);
  const dot = heading.reduce((sum, n, i) => sum + n * figure.player.quaternion[i], 0);
  assert.ok(dot > 0.998 && dot < 1, 'turn eases through the wrap at ±π');
  // At mid-swing the feet cross in depth. Observe a whole cycle so we
  // verify both leading feet and both clearances at any cadence.
  const depth=[], height=[];
  for (let i = 0; i < 36; i++) {
    animateTraveler(figure, 1 / 60, walking);
    const [a,b]=figure.feet.map(foot=>foot.position);
    depth.push(a[2]-b[2]);
    height.push(a[1]-b[1]);
  }
  assert.ok(Math.max(...depth)>.12 && Math.min(...depth)<-.12);
  assert.ok(Math.max(...height)>.05 && Math.min(...height)<-.05);
  for (let i = 0; i < 90; i++) animateTraveler(figure, 1 / 60, idle);
  for (const foot of figure.feet) assert.ok(Math.abs(foot.position[2]) < 0.001);
  animateTraveler(figure, 0, { ...idle, angle: 0 });
  assert.deepEqual([...figure.player.quaternion], [0, 0, 0, 1]);
});

test('bridge reveal lifts the writing arm and returns to rest without moving the player', () => {
  const figure = traveler(new Object3D());
  animateTraveler(figure, 0, idle);
  const resting = [...figure.sleeves[0].quaternion];
  for (let i = 1; i <= 24; i++) animateTraveler(figure, 1 / 60, { ...idle, bridgeProgress: i / 60 });
  assert.ok(Math.abs(figure.sleeves[0].quaternion[0] - resting[0]) > 0.2);
  assert.deepEqual([...figure.player.position], [idle.x, 0, idle.z]);
  for (let i = 25; i <= 60; i++) animateTraveler(figure, 1 / 60, { ...idle, bridgeProgress: i / 60 });
  assert.ok(Math.abs(figure.sleeves[0].quaternion[0] - resting[0]) < 0.04);
});

test('the courier gives way on approach and returns to the original route', () => {
  const root = new Object3D();
  const walk = marketWalk(root, 'paper courier', {
    x: -2, z: 0, width: 1, length: 2, pace: 0.5, phase: 0, robe: 0x8c6252, collar: 0xcfa479, carrying: true
  });
  const person = root.children[0];
  for (let i = 0; i < 30; i++) walk(0, 1 / 60, -2, 2);
  assert.ok(person.position[0] < -2.3);
  for (let i = 0; i < 90; i++) walk(0, 1 / 60, 8, 8);
  assert.ok(Math.abs(person.position[0] + 2) < 0.001);
});

test('the restored book comes forward for the ending, then the brush is ready on restart', () => {
  const figure = traveler(new Object3D());
  const ending = { ...idle, district: 'temple', panel: 'ending' };
  for (let i = 0; i < 60; i++) animateTraveler(figure, 1 / 60, ending);
  assert.ok(figure.book.scale[0] > 0.99 && figure.wrist.scale[0] < 0.01);
  animateTraveler(figure, 0, idle);
  assert.ok(figure.book.scale[0] < 0.01 && figure.wrist.scale[0] > 0.99);
});

test('the robe weave stays bound to the moving costume and falls back to mipmaps at a distance', () => {
  const figure = traveler(new Object3D());
  const model = figure.player.children.find(node => node.skeleton);
  const { geometry, material } = model;
  const uv = geometry.getAttribute('uv');
  assert.ok(uv && uv.count === geometry.vertexCount && uv.itemSize === 2, 'each vertex carries a bind-pose cloth coordinate');
  assert.ok(uv.data.every(Number.isFinite));
  assert.ok(material.map?.mipmaps && material.map.source.data.byteLength <= 65536);
  assert.ok(geometry.index.data.length / 3 <= 10000, 'keep the entire portrait-ready character within 10,000 triangles');
  const position = geometry.getAttribute('position').data;
  const joints = geometry.getAttribute('joints').data;
  const sleeve = model.skeleton.bones.indexOf(figure.sleeves[0]);
  let knuckles = 0, cloth = 0;
  for (let i = 0; i < geometry.vertexCount; i++) {
    if (joints[i * 4] !== sleeve) continue;
    const y = position[i * 3 + 1];
    const plain = uv.data[2*i] === 0.5 && uv.data[2*i+1] === 0.5;
    if (y < 0.67 && position[i * 3 + 2] > 0.08) {
      knuckles++;
      assert.ok(plain, 'a lowered hand must not be dyed with the sleeve');
    }
    if (y > 1 && !plain) cloth++;
  }
  assert.ok(knuckles && cloth);
  const original = uv.data.slice();
  for (let i = 0; i < 15; i++) animateTraveler(figure, 1 / 60, { ...idle, moving: true });
  assert.deepEqual(uv.data, original);
});

test('the split outer robe trails behind the pack and responds to the gait independently of the skirt', () => {
  const f = traveler(new Object3D());
  const mesh = f.player.children.find(node => node.skeleton);
  const train = mesh.skeleton.bones.indexOf(f.train);
  assert.ok(train >= 0, 'the wind-blown panels need their own joint in the single costume draw');
  const { geometry } = mesh;
  const joints = geometry.getAttribute('joints').data;
  const weights = geometry.getAttribute('weights').data;
  const p = geometry.getAttribute('position').data;
  let free = 0, blended = 0;
  for (let i = 0; i < geometry.vertexCount; i++) {
    if (joints[4*i + 1] !== train) continue;
    const weight = weights[4*i + 1];
    if (weight > 0.9 && p[i*3+2] < -0.4) free++;
    if (weight > 0 && weight < 1) blended++;
  }
  assert.ok(free && blended, 'the folds blend out from the fixed waist to the free trailing edge');
  animateTraveler(f, 0, idle);
  const rest = [...f.train.quaternion];
  for (let i = 0; i < 20; i++) animateTraveler(f, 1/60, { ...idle, moving: true });
  assert.ok(Math.abs(f.train.quaternion[0] - rest[0]) > 0.06, 'the train lifts behind the walking figure');
  assert.notDeepEqual([...f.train.quaternion], [...f.hem.quaternion]);
});

test('the dyed landscape stays chromatic while unpainted parts sample clean silk', () => {
  const f = traveler(new Object3D());
  const { width, height, data } = f.player.children.find(node => node.skeleton).material.map.source;
  let pigments = 0;
  for (let i = 0; i < data.length; i += 4) if (data[i + 2] - data[i] > 24) pigments++;
  assert.ok(pigments > width * height / 10);
  for (const y of [height/2 - 1, height/2]) for (const x of [width/2 - 1, width/2]) {
    const at = (y * width + x) * 4;
    assert.deepEqual([...data.slice(at, at + 4)], [255,255,255,255]);
  }
});

test('the scroll case rocks against the shoulder straps and settles back under its own weight', () => {
  const f = traveler(new Object3D());
  assert.ok(f.pack && f.pack.parent === f.coat);
  animateTraveler(f, 0, idle);
  const resting = [...f.pack.quaternion];
  for (let i = 0; i < 12; i++) animateTraveler(f, 1/60, { ...idle, moving: true });
  assert.ok(Math.abs(f.pack.quaternion[2] - resting[2]) > .005);
  for (let i = 0; i < 90; i++) animateTraveler(f, 1/60, idle);
  assert.ok(Math.abs(f.pack.quaternion[2] - resting[2]) < .001);
});

test('the brush grip closes over the shaft and the other hand has a broad row of fingertips', () => {
  const f = traveler(new Object3D());
  const mesh = f.player.children.find(node => node.skeleton);
  const p = mesh.geometry.getAttribute('position').data;
  const joints = mesh.geometry.getAttribute('joints').data;
  const [writing, free] = f.sleeves.map(joint => mesh.skeleton.bones.indexOf(joint));
  const fingers = [];
  let grip = 0;
  for (let i = 0; i < mesh.geometry.vertexCount; i++) {
    const x = p[i*3], y = p[i*3+1], z = p[i*3+2];
    if (joints[4*i] === writing && y > .624 && y < .71 && z > .19 && Math.abs(x+.32) < .03) grip++;
    if (joints[4*i] === free && y < .62 && z > .09) fingers.push(x);
  }
  assert.ok(grip >= 10);
  assert.ok(Math.max(...fingers)-Math.min(...fingers) > .06);
});

test('portrait eyes blink together, reopen and respect a still frame without moving the head mesh', () => {
  const f = traveler(new Object3D());
  const mesh = f.player.children.find(node => node.skeleton);
  const lid = mesh.skeleton.bones.indexOf(f.lids);
  assert.ok(lid >= 0 && f.lids.parent === f.head);
  const vertices = mesh.geometry.getAttribute('position').data;
  const skin = mesh.geometry.getAttribute('joints').data;
  const sides = new Set();
  for (let i = 0; i < mesh.geometry.vertexCount; i++) {
    if (skin[4*i] === lid) sides.add(Math.sign(vertices[3*i]));
  }
  assert.equal(sides.size, 2);
  let closed = 0, reopened = false;
  for (let i=0; i<360; i++) {
    animateTraveler(f, 1/60, idle);
    if (f.lids.scale[1] < .25) closed++;
    if (closed && f.lids.scale[1] > .99) reopened = true;
  }
  assert.ok(closed > 0 && closed < 18 && reopened);
  for (let i=0; i<360 && f.lids.scale[1] > .25; i++) animateTraveler(f,1/60,idle);
  assert.ok(f.lids.scale[1] < .25);
  animateTraveler(f,0,idle);
  assert.equal(f.lids.scale[1],1);
  assert.equal(f.gaze.position[0],0);
});

test('the nose has a raised bridge, a rounded tip and paired wings within the neck skin', () => {
  const f = traveler(new Object3D());
  const mesh = f.player.children.find(node => node.skeleton);
  const p = mesh.geometry.getAttribute('position').data;
  const joints = mesh.geometry.getAttribute('joints').data;
  const neck = mesh.skeleton.bones.indexOf(f.head);
  const wings = new Set();
  let bridge=0, tip=0;
  for (let i = 0; i < mesh.geometry.vertexCount; i++) {
    if (joints[i*4] !== neck) continue;
    const x = p[i*3], y = p[i*3+1], z = p[i*3+2];
    if (Math.abs(x) < .009 && y > 1.452 && y < 1.484 && z > .22) bridge++;
    if (Math.abs(x) < .009 && y > 1.43 && y < 1.451 && z > .24) tip++;
    if (Math.abs(x) > .014 && Math.abs(x)<.032 && y > 1.422 && y < 1.445 && z > .216) wings.add(Math.sign(x));
  }
  assert.ok(bridge && tip && wings.size===2);
});

test('upper lash strokes taper into the corners instead of collapsing into the eye whites during a blink', () => {
  const f = traveler(new Object3D());
  const mesh = f.player.children.find(node => node.skeleton);
  const vertices = mesh.geometry.getAttribute('position').data;
  const joints = mesh.geometry.getAttribute('joints').data;
  const weights = mesh.geometry.getAttribute('weights').data;
  const lid = mesh.skeleton.bones.indexOf(f.lids), head = mesh.skeleton.bones.indexOf(f.head);
  const edges = new Set();
  for (let i=0; i<mesh.geometry.vertexCount; i++) {
    if (joints[4*i]!==head || joints[4*i+1]!==lid || weights[4*i] < .05) continue;
    edges.add(Math.sign(vertices[3*i]));
  }
  assert.equal(edges.size,2);
});
