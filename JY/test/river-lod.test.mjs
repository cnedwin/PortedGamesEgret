import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { Mesh3D, InstancedMesh3D, colorFromHex, computeObjectBounds3D, mat4Compose, quatFromAxisAngle } =
  await import('@egret/engine/world3d');
const { buildSceneryKit } = await import('../web/jyx2/scene/native-world-scenery.mjs');
const { createRiverLod } = await import('../web/jyx2/scene/river-lod.mjs');
const { createLodGeometry } = await import('../web/jyx2/scene/river-lod-geometry.mjs');
const { mounts } = await import('../web/jyx2/scene/river-mounts.mjs');

function palette(geometry) {
  const p = geometry.getAttribute('position').data, index = geometry.index.data;
  const tones = geometry.getAttribute('color').data, normals = geometry.getAttribute('normal').data;
  assert.ok(p.every(Number.isFinite) && normals.every(Number.isFinite));
  assert.ok(tones.every(v => v >= 0 && v <= 1));
  assert.equal(index.length % 3, 0);
  let area = 0;
  const rgb = [0,0,0];
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i]*3, b = index[i+1]*3, c = index[i+2]*3;
    const u = p[b]-p[a], v = p[b+1]-p[a+1], w = p[b+2]-p[a+2];
    const x = p[c]-p[a], y = p[c+1]-p[a+1], z = p[c+2]-p[a+2];
    const weight = Math.hypot(v*z-w*y,w*x-u*z,u*y-v*x);
    assert.ok(weight > 0, 'zero-area face at triangle ' + i/3);
    area += weight;
    for (let k = 0; k < 3; k++) rgb[k] += weight*(tones[a+k]+tones[b+k]+tones[c+k])/3;
  }
  return rgb.map(channel => (channel/area)**(1/2.2));
}

// Geometry-only coverage from the world camera bearing. A stretched cube
// can fit all six bounds yet lose an arched gate or an entire tree crown.
function silhouette(geometry, box) {
  const p = geometry.getAttribute('position').data, indices = geometry.index.data;
  const mask = new Uint8Array(96*96), u = [], v = [];
  const radius = box[3]*.824 + box[5]*.566;
  const halfHeight = (box[3]*.566+box[5]*.824)*.51 + box[4]*.43;
  for (let i = 0; i < p.length; i += 3) {
    u.push(48 + 47*(p[i]*.824-p[i+2]*.566)/radius);
    v.push(48 + 47*((p[i+1]-box[4]*.5)*.86-(p[i]*.566+p[i+2]*.824)*.51)/halfHeight);
  }
  const edge = (a,b,x,y) => (x-u[a])*(v[b]-v[a])-(y-v[a])*(u[b]-u[a]);
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i+1], c = indices[i+2];
    const x1 = Math.ceil(Math.min(u[a],u[b],u[c])), x2 = Math.max(u[a],u[b],u[c]);
    const y1 = Math.ceil(Math.min(v[a],v[b],v[c])), y2 = Math.max(v[a],v[b],v[c]);
    for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) {
      const ab = edge(a,b,x,y), bc = edge(b,c,x,y), ca = edge(c,a,x,y);
      if ((ab >= 0 && bc >= 0 && ca >= 0) || (ab <= 0 && bc <= 0 && ca <= 0)) mask[96*y+x] = 1;
    }
  }
  return mask;
}

test('both reduced variants retain mounting boxes, silhouette and the area-weighted palette', t => {
  const kit = buildSceneryKit();
  t.after(() => kit.dispose());
  assert.equal(kit.templates.size, 22);
  for (const [name, source] of kit.templates) {
    const reference = palette(source.geometry);
    let previous = silhouette(source.geometry, mounts[name]);
    let previousCount = source.geometry.drawCount;
    const details = ['bare','brush','flowers-yellow','flowers-red','reeds','palm'];
    const minimum = details.includes(name) ? .38 : name.includes('tree') || name === 'snow-pine' ? .55 : .7;
    for (const level of [1, 2]) {
      const geometry = createLodGeometry(name, level);
      try {
        const mesh = new Mesh3D(geometry, source.material);
        mesh.updateWorldMatrices(true);
        assert.deepEqual(Array.from(computeObjectBounds3D(mesh)), mounts[name], name);
        assert.ok(geometry.drawCount < previousCount, name);
        assert.ok(geometry.drawCount <= source.geometry.drawCount * (level === 1 ? .6 : .34), name);
        previousCount = geometry.drawCount;
        const rgb = palette(geometry);
        assert.ok(rgb.every((channel,i) => Math.abs(channel-reference[i]) < .12), name + ' colour');
        const shape = silhouette(geometry, mounts[name]);
        const intersection = shape.reduce((sum,value,i) => sum + (value & previous[i]), 0);
        const union = shape.reduce((sum,value,i) => sum + (value | previous[i]), 0);
        assert.ok(intersection/union > minimum, name + ' silhouette at level ' + level);
        previous = shape;
      } finally {
        geometry.dispose();
      }
    }
  }
});

function setup(t) {
  const kit = buildSceneryKit();
  const lod = createRiverLod(kit.templates);
  t.after(() => { lod.dispose(); kit.dispose(); });
  return { kit, lod };
}

function placement(x) {
  return { x, y:0, floor:.75, size:x === 0 ? 1.25 : [1.12,.7,1.4], angle:x*.014, color:x ? 0xffae68 : 0xfff1ba };
}
const camera = x => ({ position:[x,1.5,0] });
const visible = chunk => chunk.root.children.filter(mesh => mesh.visible);

test('a chunk can show every range at once and preserves each transform, tint and shared material', t => {
  const { kit, lod } = setup(t);
  const points = [0,34,61].map(placement);
  const placements = new Map([['house-white', points], ['tree-tall', points], ['mountain', points]]);
  const before = structuredClone(placements);
  const chunk = lod.chunk(placements);
  assert.deepEqual([chunk.instances,chunk.windInstances,chunk.buildings], [9,3,3]);
  chunk.update(camera(0));
  assert.deepEqual(chunk.levels, [3,3,3]);
  assert.equal(visible(chunk).length, 9);
  const seen = new Set();
  for (const batch of visible(chunk)) {
    const source = kit.templates.get(batch.name);
    assert.ok(batch instanceof InstancedMesh3D);
    assert.equal(batch.material, source.material);
    assert.equal(batch.count, 1);
    const item = points.find(p => p.x === batch.instanceMatrices[12]);
    const q = quatFromAxisAngle(new Float32Array(4), [0,1,0], item.angle);
    const size = typeof item.size === 'number' ? [item.size,item.size,item.size] : item.size;
    const matrix = mat4Compose(new Float32Array(16), [item.x,item.floor,item.y], q, size);
    assert.deepEqual(batch.instanceMatrices.slice(0,16), matrix);
    assert.deepEqual(batch.instanceColors.slice(0,3), colorFromHex(new Float32Array(3), item.color));
    assert.equal(batch.geometry === source.geometry, item.x === 0);
    seen.add(batch.name + '/' + item.x);
  }
  assert.equal(seen.size, 9);
  assert.deepEqual(placements, before);
  chunk.update(camera(145));
  assert.deepEqual(chunk.levels, [0,0,9]);
  assert.equal(visible(chunk).length, 3);
  for (const batch of visible(chunk)) {
    assert.equal(batch.count, 3);
    assert.deepEqual(points.map(p => p.x), [12,28,44].map(i => batch.instanceMatrices[i]));
  }
});

test('hysteresis prevents buffer churn and a return trip reuses instance batches', t => {
  const { lod } = setup(t);
  const props = lod.chunk(new Map([['tree-broad',[placement(0)]]]));
  props.update(camera(22));
  const [near] = visible(props), version = near.instanceVersion;
  for (const x of [22.05,23.8,25.7,24.2,25.4]) props.update(camera(x));
  assert.deepEqual(props.levels,[1,0,0]);
  assert.equal(near.instanceVersion,version);
  props.update(camera(29));
  const [middle] = visible(props);
  assert.deepEqual(props.levels,[0,1,0]);
  props.update(camera(24));
  assert.equal(visible(props)[0],middle);
  props.update(camera(49));
  const [far] = visible(props);
  assert.deepEqual(props.levels,[0,0,1]);
  props.update(camera(40));
  assert.equal(visible(props)[0],far);
  props.update(camera(18));
  assert.equal(visible(props)[0],near);
  assert.equal(props.root.children.length,3);
});

test('retiring a region keeps shared variants live until world disposal', t => {
  const { kit, lod } = setup(t);
  const city = new Map([['gate', [placement(0),placement(34),placement(61)]]]);
  lod.prepare('gate');
  const a = lod.chunk(city), b = lod.chunk(city);
  a.update(camera(0));
  b.update(camera(0));
  const meshes = visible(a), siblings = visible(b);
  assert.equal(meshes.length,3);
  for (let i = 0; i < 3; i++) {
    assert.equal(meshes[i].geometry,siblings[i].geometry);
    assert.notEqual(meshes[i].instanceMatrices,siblings[i].instanceMatrices);
  }
  a.dispose();
  a.dispose();
  a.update(camera(0));
  assert.equal(a.root.children.length,0);
  assert.ok(meshes.every(mesh => !mesh.geometry.isDisposed));
  lod.dispose();
  lod.dispose();
  assert.equal(b.root.children.length,0);
  assert.equal(kit.templates.get('gate').geometry.isDisposed,false);
  assert.equal(kit.templates.get('gate').material.isDisposed,false);
  assert.ok(meshes.filter(mesh => mesh.geometry.isDisposed).length === 2);
  assert.throws(() => lod.chunk(city), /disposed/);
});
