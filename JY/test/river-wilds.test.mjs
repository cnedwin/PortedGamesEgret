import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { Mesh3D, InstancedMesh3D, computeObjectBounds3D, disposeSubtree3D, loadGltf3D } =
  await import('@egret/engine/world3d');
const { createWildMesh } = await import('../web/jyx2/scene/river-wilds.mjs');
const trees = ['tree-broad','tree-tall','tree-slim','palm','snow-pine','bare'];
const herbs = ['brush','reeds','flowers-red','flowers-yellow'];
const names = [...trees,...herbs,'mountain','stone'];
const identity = Float32Array.of(1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1);

function footCenter(node) {
  const lo = [Infinity,Infinity], hi = [-Infinity,-Infinity];
  node.traverse(child => {
    if (!(child instanceof Mesh3D)) return;
    assert.deepEqual(child.matrixWorld,identity);
    const p = child.geometry.getAttribute('position').data;
    for (let i=0; i<p.length; i+=3) {
      if (p[i+1] > .01) continue;
      for (let k=0; k<2; k++) {
        lo[k] = Math.min(lo[k],p[i+k*2]);
        hi[k] = Math.max(hi[k],p[i+k*2]);
      }
    }
  });
  return lo.map((x,i) => (x+hi[i])/2);
}

function validate(mesh,box) {
  const { name, geometry } = mesh;
  const indices = geometry.index.data;
  const triangles = indices.length/3;
  const [min,max] = trees.includes(name) ? [150,260] : herbs.includes(name) ? [15,50]
    : name === 'mountain' ? [700,1300] : [60,180];
  assert.ok(Number.isInteger(triangles) && triangles >= min && triangles <= max,name);
  assert.ok(indices instanceof Uint16Array);
  const p = geometry.getAttribute('position').data;
  const n = geometry.getAttribute('normal').data;
  const colors = geometry.getAttribute('color').data;
  assert.ok(p.every(Number.isFinite) && p.length === n.length && p.length === colors.length);
  assert.ok(colors.every(v => v >= 0 && v <= 1));
  assert.ok(new Set(colors).size > 20);
  assert.ok(indices.every(i => i < p.length/3));
  assert.equal(new Set(indices).size,p.length/3);
  const at = (array,i) => array.subarray(i,i+3);
  for (let i=0; i<p.length; i+=3) {
    assert.ok(Math.abs(Math.hypot(...at(n,i))-1) < 1e-5,name);
    for (let k=0; k<3; k++) assert.ok(p[i+k] >= box[k] && p[i+k] <= box[k+3],name);
  }
  let sole = 0;
  for (let i=0; i<indices.length; i+=3) {
    const offsets = Array.from(at(indices,i),j => j*3);
    const [a,b,c] = offsets;
    const edge = j => [p[j]-p[a],p[j+1]-p[a+1],p[j+2]-p[a+2]];
    const [x,y,z] = edge(b), [u,v,w] = edge(c);
    const cross = [y*w-z*v,z*u-x*w,x*v-y*u];
    const length = Math.hypot(...cross);
    assert.ok(length > 1e-9,name);
    for (const j of offsets) {
      const dot = cross[0]*n[j]+cross[1]*n[j+1]+cross[2]*n[j+2];
      assert.ok(dot > 0,name+' face '+i/3);
    }
    if (offsets.every(j => p[j+1] === geometry.boundingBox[1])) sole -= cross[1]/2;
  }
  if (name === 'mountain' || name === 'stone') {
    assert.ok(sole > .55*(box[3]-box[0])*(box[5]-box[2]),name);
  }
}

test('each wild model fits its source node as one instanced mesh with vertex colors', async t => {
  const data = await readFile(new URL('../web/jyx2/scene/world-scenery-detail.glb',import.meta.url));
  // Only geometry and transforms are needed. Keep texture decoding DOM-free.
  const library = await loadGltf3D(data,{ decodeImage:() =>
    ({ width:1, height:1, data:Uint8Array.of(255,255,255,255) }) });
  t.after(() => library.dispose());
  library.scene.updateWorldMatrices();
  const seen = new Set();
  for (const source of library.scene.children) {
    const { name } = source;
    const box = computeObjectBounds3D(source);
    const mesh = createWildMesh(name,box);
    if (!names.includes(name)) {
      assert.equal(mesh,undefined);
      continue;
    }
    seen.add(name);
    assert.ok(mesh instanceof Mesh3D);
    const { geometry,material } = mesh;
    try {
      assert.equal(mesh.name,name);
      assert.equal(mesh.children.length,0);
      assert.deepEqual(computeObjectBounds3D(source),box);
      assert.deepEqual(computeObjectBounds3D(mesh),box);
      assert.deepEqual(mesh.matrixWorld,identity);
      assert.ok(mesh.canInstance && !mesh.pickable);
      if (trees.includes(name)) {
        const base = footCenter(source);
        footCenter(mesh).forEach((x,i) => assert.ok(Math.abs(x-base[i]) < .002,name));
      }
      validate(mesh,box);
      assert.equal(material.side,'double');
      assert.equal(material.vertexColors,true);
      assert.equal(material.alphaMode,'opaque');
      assert.equal(material.map,undefined);
      assert.equal(material.shader,undefined);
      const copy = material.clone();
      try {
        const batch = new InstancedMesh3D(geometry,copy,2);
        batch.setMatrixAt(0,mesh.matrixWorld);
        batch.setMatrixAt(1,mesh.matrixWorld);
        batch.setColorAt(1,.64,.73,.81);
        copy.color[0] *= .7;
        assert.notEqual(material.color[0],copy.color[0]);
        assert.equal(batch.geometry,geometry);
        disposeSubtree3D(batch,{keep:[mesh]});
        assert.ok(copy.isDisposed && !geometry.isDisposed && !material.isDisposed);
      } finally { copy.dispose(); }
    } finally { disposeSubtree3D(mesh); }
    assert.ok(geometry.isDisposed && material.isDisposed);
  }
  assert.deepEqual(seen,new Set(names));
});

test('translated bounds round inward and repeated builds have separate lifetimes', () => {
  const bounds = Object.freeze([-2.21,1.19,3.82,.93,3.25,6.81]);
  for (const name of names) {
    const a = createWildMesh(name,bounds), b = createWildMesh(name,bounds);
    try {
      validate(a,bounds);
      a.geometry.boundingBox.forEach((x,i) => assert.ok(Math.abs(x-bounds[i]) < 1e-6));
      for (const key of ['position','color','normal']) {
        assert.deepEqual(a.geometry.getAttribute(key).data,b.geometry.getAttribute(key).data);
      }
      assert.deepEqual(a.geometry.index.data,b.geometry.index.data);
      disposeSubtree3D(a);
      assert.ok(!b.material.isDisposed && !b.geometry.isDisposed);
    } finally {
      disposeSubtree3D(a);
      disposeSubtree3D(b);
    }
  }
  assert.equal(createWildMesh('constructor'),undefined);
});
