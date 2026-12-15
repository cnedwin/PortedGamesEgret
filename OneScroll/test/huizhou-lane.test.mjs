import assert from 'node:assert/strict';
import test from 'node:test';
import '../vendor/node-register.mjs';
import { positionCamera } from '../src/framing.mjs';

const { createPerspectiveCamera3D, Object3D, Raycaster3D } = await import('@egret/engine/world3d');
const { workshop, dressLane } = await import('../src/lanes.mjs');

test('the print shop leaves both shoulders and the head in view on the way to the stone arch', () => {
  const district = new Object3D(), ray = new Raycaster3D();
  const camera = createPerspectiveCamera3D({ aspect: 430 / 775 });
  workshop(district, .44, -3.04);
  for (const zoom of [.72, 1, 1.7]) {
    for (const x of [0, .35, .85, .96]) for (const z of [-6.1, -6.7, -7.25, -7.9, -8.55, -9.4]) {
      positionCamera(camera, { x, z, district: 'huizhou' }, zoom);
      for (const [dx, y] of [[0, .75], [-.33, 1.19], [.33, 1.19], [0, 1.8]]) {
        const point = [x + dx, y, z];
        const direction = point.map((v, i) => v - camera.position[i]);
        const hits = ray.set(camera.position, direction).intersect(district, { far: Math.hypot(...direction) });
        assert.ok(!hits.length, JSON.stringify({ x, z, zoom, dx, y, at: hits[0]?.point, mesh: hits[0]?.object.name }));
      }
    }
  }
});

test('carved shops, tiles and shop signs stay in the existing five static batches', () => {
  const district = new Object3D();
  workshop(district, .44, -3.04);
  dressLane(district);
  let meshes = 0, triangles = 0;
  district.traverse(node => {
    if (!node.geometry) return;
    meshes++;
    const geometry = node.geometry;
    triangles += geometry.index.data.length / 3;
    assert.ok(geometry.getAttribute('position').data.every(Number.isFinite));
    assert.ok(geometry.getAttribute('normal').data.every(Number.isFinite));
    assert.ok(geometry.getAttribute('color').data.every(v => Number.isFinite(v) && v >= 0));
  });
  assert.equal(meshes, 5);
  assert.ok(triangles < 26500, String(triangles));
});

test('the carved arch keeps a clear centre and individual weathered tile rolls in one mesh', async () => {
  const { createScrollWorld } = await import('../src/world.mjs');
  const world = createScrollWorld();
  try {
    const facades = [];
    world.scene.traverse(node => { if (node.name === 'four decorated stone facades') facades.push(node); });
    assert.equal(facades.length, 1);
    const { geometry } = facades[0];
    assert.ok(geometry.index.data.length / 3 < 28000);
    const p = geometry.getAttribute('position').data, c = geometry.getAttribute('color').data;
    const tones = new Set();
    for (let i = 0; i < p.length; i += 3) {
      const [x,y,z] = p.subarray(i,i+3);
      if (Math.abs(x) < 1.08) assert.ok(y > 2.09, 'no protruding carving in the central opening');
      if (y > 5.16 && y < 5.36 && z > 1.9) tones.add(c[i].toFixed(3));
    }
    assert.ok(tones.size > 20, 'stagger the pigment and wear on neighbouring tile ends');
  } finally {
    world.dispose();
  }
});

test('all four lettering panels fit in portrait at the printing prompt', () => {
  const district = new Object3D();
  const sign = workshop(district, .44, -3.04);
  district.updateWorldMatrices();
  const p = sign.geometry.getAttribute('position').data;
  for (const aspect of [400/860, 430/775]) {
    const camera = createPerspectiveCamera3D({ aspect });
    for (const z of [-1.67, -2.05, -3]) {
      positionCamera(camera, { district:'huizhou', x:0, z }, 1);
      camera.updateViewMatrices();
      for (let i=0; i<p.length; i+=3) {
        const point = [0,1,2].map(j => p[i+j] + sign.position[j] + sign.parent.position[j]);
        const [x,y] = camera.worldToScreenPoint([],point);
        assert.ok(Math.abs(x) < .985 && Math.abs(y) < .94, JSON.stringify({ x, y, z, aspect }));
      }
    }
  }
});

test('the stone frieze has recessed, sloping and raised cuts on both sides of the central flower', async () => {
  const { createScrollWorld } = await import('../src/world.mjs');
  const world = createScrollWorld();
  try {
    let carving;
    world.scene.traverse(node => { if (node.name === 'four decorated stone facades') carving = node.geometry; });
    const p = carving.getAttribute('position').data, n = carving.getAttribute('normal').data;
    assert.ok(n.every(Number.isFinite));
    for (const side of [-1, 1]) {
      const depths = new Set(), undercuts = new Set();
      for (let i=0; i<p.length; i+=3) {
        const x = p[i] * side, y = p[i+1], z = p[i+2];
        if (x > .31 && x < 1.28 && z > 1.565 && y > 4.01 && y < 4.414) depths.add(z.toFixed(3));
        if (Math.abs(x-1.57)<.146 && y>.675 && y<.944 && z>2.117) undercuts.add(y.toFixed(3));
      }
      assert.ok(depths.size >= 6, 'inclined relief catches light at more than one depth');
      assert.ok(undercuts.size >= 5, 'lion muzzle, nose and mouth have separate profiles');
    }
  } finally {
    world.dispose();
  }
});

test('the lifted roof has a continuous soffit behind the individual drip tiles', async () => {
  const { createScrollWorld } = await import('../src/world.mjs');
  const world = createScrollWorld();
  try {
    let arch;
    world.scene.traverse(node => { if (node.name === 'four decorated stone facades') arch = node; });
    const ray = new Raycaster3D();
    for (let i=-13;i<=13;i++) {
      // Inspect just the frontmost strip, before the crossbeam can mask a gap.
      const hits = ray.set([i*.087,5.105,-8.6],[0,0,-1]).intersect(arch,{far:.18});
      assert.ok(hits.length, 'light leak under tile at '+i);
    }
  } finally {
    world.dispose();
  }
});
