import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import '../vendor/node-register.mjs';

const {
  InstancedMesh3D, Mesh3D, Raycaster3D, computeObjectBounds3D, disposeSubtree3D, loadGltf3D,
} = await import('@egret/engine/world3d');
const { createTownMesh } = await import('../web/jyx2/scene/river-towns.mjs');

const budgets = new Map([
  ['house',2500], ['house-red',2500], ['house-white',2500], ['pavilion',2500],
  ['gate',2000], ['fence',220], ['terrace',240], ['pond',450], ['bridge',700],
]);
const identity = new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);

// Use the engine's actual node hierarchy and geometry. Texture pixels have
// no bearing on the reference bounds and need no browser decoder here.
async function sourceBounds() {
  const bytes = await readFile(new URL('../web/jyx2/scene/world-scenery-detail.glb', import.meta.url));
  const asset = await loadGltf3D(bytes, {
    decodeImage: () => ({ width:1, height:1, data:new Uint8Array(4) }),
  });
  try {
    asset.scene.updateWorldMatrices();
    return new Map(asset.scene.children.map(node => [node.name,computeObjectBounds3D(node)]));
  } finally {
    asset.dispose();
  }
}
const original = await sourceBounds();

function inspectTriangles(g, bounds) {
  const p = g.getAttribute('position').data, n = g.getAttribute('normal').data;
  const c = g.getAttribute('color').data, idx = g.index.data;
  assert.equal(g.topology, 'triangles');
  assert.equal(g.groups.length, 0);
  assert.ok(idx instanceof Uint16Array);
  assert.equal(idx.length%3, 0);
  assert.equal(new Set(idx).size, g.vertexCount);
  assert.equal(p.length, n.length);
  assert.equal(p.length, c.length);
  assert.ok(c.every(x => x>=0 && x<=1));
  assert.ok(new Set(c).size > 12);
  for (let i=0; i<p.length; i+=3) {
    for (let k=0; k<3; k++) assert.ok(bounds[k]<=p[i+k] && p[i+k]<=bounds[k+3]);
    assert.ok(Math.abs(Math.hypot(n[i],n[i+1],n[i+2])-1)<1e-5);
  }
  for (let i=0; i<idx.length; i+=3) {
    const a = idx[i]*3, b = idx[i+1]*3, d = idx[i+2]*3;
    const x = p[b]-p[a], y = p[b+1]-p[a+1], z = p[b+2]-p[a+2];
    const u = p[d]-p[a], v = p[d+1]-p[a+1], w = p[d+2]-p[a+2];
    const nx = y*w-z*v, ny = z*u-x*w, nz = x*v-y*u;
    assert.ok(Math.hypot(nx,ny,nz)>1e-9, 'triangle must have area');
    for (const k of [a,b,d]) assert.ok(nx*n[k]+ny*n[k+1]+nz*n[k+2]>0, 'normal faces its triangle');
  }
}

for (const [name,budget] of budgets) {
  test(name + ' fits its GLB node and shares one indexed mesh with instances', t => {
    const bounds = original.get(name);
    const mesh = createTownMesh(name,bounds);
    assert.ok(mesh instanceof Mesh3D);
    t.after(() => disposeSubtree3D(mesh));
    assert.equal(mesh.name, name);
    assert.equal(mesh.children.length, 0);
    assert.deepEqual(computeObjectBounds3D(mesh), bounds);
    assert.deepEqual(mesh.matrixWorld, identity);
    assert.equal(mesh.canInstance, true);
    const { geometry, material } = mesh;
    assert.ok(geometry.drawCount/3<=budget);
    inspectTriangles(geometry,bounds);
    assert.equal(material.vertexColors, true);
    assert.equal(material.side, 'double');
    assert.equal(material.shading, 'lambert');
    assert.equal(material.shader, undefined);
    assert.equal(material.map, undefined);
    const copy = material.clone();
    t.after(() => copy.dispose());
    assert.equal(copy.vertexColors, true);
    assert.equal(copy.side, 'double');
    copy.color[0] *= .5;
    assert.equal(material.color[0], 1);
    const batch = new InstancedMesh3D(geometry,copy,2);
    batch.setMatrixAt(0,mesh.matrixWorld);
    batch.setColorAt(0,1,.86,.72);
    disposeSubtree3D(batch,{ keep:[mesh] });
    assert.ok(copy.isDisposed && !geometry.isDisposed && !material.isDisposed);
    let releases = 0;
    for (const r of [geometry,material]) r.onDispose(() => releases++);
    const owned = disposeSubtree3D(mesh);
    assert.deepEqual(owned.geometries,[geometry]);
    assert.deepEqual(owned.materials,[material]);
    assert.equal(owned.textures.length, 0);
    disposeSubtree3D(mesh);
    assert.ok(geometry.isDisposed && material.isDisposed);
    assert.equal(releases, 2);
  });
}

test('the gate opens along Z and the bridge has a vaulted span along Z', t => {
  const rays = new Raycaster3D();
  function prepare(name) {
    const mesh = createTownMesh(name,original.get(name));
    t.after(() => disposeSubtree3D(mesh));
    mesh.pickable = true;
    return (origin,dir) => rays.set(origin,dir).intersect(mesh,{ firstHitOnly:true })[0];
  }
  const gate = prepare('gate'), bridge = prepare('bridge');
  for (const s of [-1,1]) {
    assert.equal(gate([s*.104,.197,1],[0,0,-1]),undefined);
    assert.ok(gate([s*.278,.197,1],[0,0,-1]));
    assert.ok(gate([s*.034,.47,1],[0,0,-1]));
    assert.equal(bridge([1,.038,s*.067],[-1,0,0]),undefined);
    assert.ok(bridge([1,.038,s*.286],[-1,0,0]));
    assert.ok(bridge([1,.132,s*.017],[-1,0,0]));
  }
  const deck = z => bridge([.015,1,z],[0,-1,0]).point[1];
  for (let i=-15; i<=15; i++) assert.ok(deck(i*.022)>0);
  assert.ok(deck(0)>deck(.316) && deck(0)>deck(-.316));
});

test('hall foundations stay centred behind the front stair and roof corners rise above the eaves', t => {
  const ray = new Raycaster3D();
  for (const name of ['house-red','house-white','pavilion']) {
    const bounds = original.get(name), mesh = createTownMesh(name,bounds);
    t.after(() => disposeSubtree3D(mesh));
    const p = mesh.geometry.getAttribute('position').data;
    const corners = new Set();
    for (let i=0; i<p.length; i+=3) {
      if (p[i+1]===bounds[1] && Math.abs(p[i])>bounds[3]*.8) corners.add([p[i],p[i+2]].join(','));
    }
    assert.equal(corners.size,4,name);
    for (const key of corners) {
      const [x,z] = key.split(',').map(Number);
      assert.ok(corners.has([-x,-z].join(',')),name);
    }
    mesh.pickable = true;
    const top = (x,z) => ray.set([x*bounds[3],bounds[4]+1,z*bounds[5]],[0,-1,0])
      .intersect(mesh,{ firstHitOnly:true })[0].point[1];
    assert.ok(top(0,.949)>0 && top(0,-.949)>0);
    const edge = name==='pavilion' ? .8 : name==='house-white' ? .82 : .77;
    assert.ok(top(.788,edge)>top(.102,edge),name);
  }
});

test('translated bounds stay inside unrounded endpoints and re-creation is deterministic', t => {
  const bounds = Object.freeze([-.7,-.3,2.43,1.6,1.71,3.91]);
  for (const name of budgets.keys()) {
    const a = createTownMesh(name,bounds), b = createTownMesh(name,bounds);
    t.after(() => { disposeSubtree3D(a); disposeSubtree3D(b); });
    const fit = computeObjectBounds3D(a);
    for (let i=0; i<6; i++) {
      assert.ok(i<3 ? fit[i]>=bounds[i] : fit[i]<=bounds[i]);
      assert.ok(Math.abs(fit[i]-bounds[i])<1e-6);
    }
    for (const key of ['position','normal','color']) {
      assert.deepEqual(a.geometry.getAttribute(key).data,b.geometry.getAttribute(key).data);
    }
    assert.deepEqual(a.geometry.index.data,b.geometry.index.data);
    disposeSubtree3D(a);
    assert.ok(!b.geometry.isDisposed && !b.material.isDisposed);
  }
});

test('all other library nodes remain the responsibility of the original loader', () => {
  for (const [name,box] of original) if (!budgets.has(name)) assert.equal(createTownMesh(name,box),undefined);
  assert.equal(createTownMesh('constructor'),undefined);
});
