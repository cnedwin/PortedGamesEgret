import '../vendor/node-register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { originalMap } from './river-map-fixture.mjs';
import { createWorldTerrainData } from '../web/jyx2/scene/world-map-data.mjs';
import { createHabitat } from '../web/jyx2/scene/river-life-habitat.mjs';
import { placeWorldCamera } from '../web/jyx2/scene/world-camera.mjs';

const { Scene3D, Mesh3D, RenderList3D, createPerspectiveCamera3D } = await import('@egret/engine/world3d');
const { createRiverLife } = await import('../web/jyx2/scene/river-life.mjs');
const { riverBird, swallowtail } = await import('../web/jyx2/scene/river-life-forms.mjs');

const world = await originalMap(), data = createWorldTerrainData(world);
const forms = new Map([
  ['Silk swallowtails',swallowtail(0,true)], ['Meadow swallowtails',swallowtail(1,false)],
  ['Chestnut swallows',riverBird(false)], ['White egrets',riverBird(true)],
]);

function setup(t) {
  const scene = new Scene3D(), life = createRiverLife(scene,data,world);
  const camera = createPerspectiveCamera3D({ fov:39, aspect:1.6, near:.15, far:180 });
  const list = new RenderList3D();
  t.after(() => { list.clear(); life.dispose(); });
  function frame(x,z,range,time,still = false,boat = false) {
    life.update(x,z,range,time,boat,still);
    placeWorldCamera(camera,{ x,z,range,height:data.heightAt(x,z) },1.6);
    scene.updateWorldMatrices(true);
    list.build(scene,camera);
    assert.equal(list.shadowCasters.length,0);
    assert.equal(list.opaque.length,0);
    assert.ok(list.transparent.length <= 5);
    const triangles = list.transparent.reduce((n,item) => n+item.count/3,0);
    assert.ok(triangles <= 6000);
    return { triangles, draws:list.transparent.length };
  }
  return { scene,life,camera,frame };
}

const positions = mesh => mesh.geometry.getAttribute('position');
function check(scene, thorough = false) {
  for (const mesh of scene.children) {
    const g = mesh.geometry, m = mesh.materialAt(0);
    assert.ok(mesh instanceof Mesh3D && !mesh.pickable && !mesh.castShadow && !mesh.receiveShadow);
    assert.ok(m.vertexColors && m.fog && m.depthTest && m.side === 'double');
    assert.equal(m.depthWrite,mesh.name !== 'Wing shadows');
    assert.equal(m.alphaMode,'blend');
    assert.ok(!m.map && !m.isDisposed && !g.isDisposed);
    assert.ok(positions(mesh).dynamic && g.getAttribute('color').dynamic);
    if (!mesh.visible) continue;
    const pos = positions(mesh).data, box = g.boundingBox, index = g.index.data;
    const count = g.groups[0].count;
    assert.ok(count <= index.length && count % 3 === 0);
    assert.ok(box.every(Number.isFinite));
    assert.ok(box[0] >= 0 && box[2] >= 0 && box[3] < data.width && box[5] < data.height);
    assert.ok(box[1] > -1 && box[4] < 12 && g.boundingSphere[3] < 32);
    if (!thorough) continue;
    assert.ok(g.getAttribute('color').data.every(n => n >= 0 && n <= 1));
    assert.ok(index.every(i => i < g.vertexCount));
    for (let i = 0; i < count; i += 3) {
      const a = index[i]*3, b = index[i+1]*3, c = index[i+2]*3;
      const x = pos[b]-pos[a], y = pos[b+1]-pos[a+1], z = pos[b+2]-pos[a+2];
      const u = pos[c]-pos[a], v = pos[c+1]-pos[a+1], w = pos[c+2]-pos[a+2];
      assert.ok(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u) > 1e-9,mesh.name+' collapsed face '+i/3);
      if (mesh.name === 'Wing shadows') {
        assert.ok(Math.abs(pos[a+1]-data.heightAt(pos[a],pos[a+2])-.017) < .001);
      }
    }
  }
}

function projected(scene,camera) {
  const boxes = [];
  for (const mesh of scene.children) {
    const shape = forms.get(mesh.name);
    if (!shape || !mesh.visible) continue;
    const n = mesh.geometry.groups[0].count/shape.indices.length;
    const pos = positions(mesh).data, stride = shape.points.length*3;
    for (let i = 0; i < n; i++) {
      let l = Infinity, r = -Infinity, b = -Infinity, t = Infinity;
      for (let j = i*stride; j < (i+1)*stride; j += 3) {
        const [u,v] = camera.worldToScreenPoint([],pos.subarray(j,j+3));
        l = Math.min(l,u);
        r = Math.max(r,u);
        t = Math.min(t,v);
        b = Math.max(b,v);
      }
      boxes.push({ name:mesh.name, width:(r-l)*576, height:(b-t)*360, l,r,b,t });
    }
  }
  return boxes;
}

test('original spawn, fixed poses, all camera stops and active LOD ranges',t => {
  const { scene,frame,camera } = setup(t);
  let last = Infinity;
  for (const range of [.67,1,1.42]) {
    const { triangles,draws } = frame(357,235,range,0,true);
    check(scene,true);
    assert.ok(triangles < last);
    last = triangles;
    const boxes = projected(scene,camera);
    const birds = boxes.filter(p => p.name === 'Chestnut swallows');
    const insects = boxes.filter(p => p.name.endsWith('swallowtails'));
    assert.equal(birds.length,3);
    assert.ok(birds.every(p => p.width > 37 && p.height > 12 && p.t < .68));
    assert.ok(insects.length >= 5 && insects.filter(p => p.width >= 16 && p.height >= 9).length >= 2);
    assert.ok(boxes.every(p => p.r < 1 && p.l > -1 && p.b < 1 && p.t > -1 && (p.l > .08 || p.r < -.08)));
    const versions = scene.children.map(m => positions(m).version);
    frame(357,235,range,38.2,true);
    assert.deepEqual(scene.children.map(m => positions(m).version),versions);
    t.diagnostic(JSON.stringify({ range,draws,triangles,butterflies:insects.length,swallows:birds.length }));
  }
});

test('flower corridors, animated world coordinates, banks and feather motion', t => {
  const { scene,frame } = setup(t);
  const habitat = createHabitat(data,world);
  habitat.survey(357,235);
  assert.ok(habitat.sites.every(s => s.live));
  for (const s of habitat.sites) {
    for (let j = 0; j <= 40; j++) assert.ok(habitat.meadow(s.x+s.dx*j/40,s.z+s.dz*j/40));
  }
  const buffers = scene.children.map(m => positions(m).data);
  const swallows = scene.children.find(m => m.name === 'Chestnut swallows');
  frame(357,235,1,0);
  const start = positions(swallows).data.slice();
  frame(357.25,235,1,0);
  assert.deepEqual(positions(swallows).data,start);
  for (let k = 1; k <= 180; k++) {
    frame(357,235,1,k/15);
    check(scene,k%45 === 0);
  }
  assert.notDeepEqual(positions(swallows).data,start);
  scene.children.forEach((m,j) => assert.equal(positions(m).data,buffers[j]));
});

test('shore, sailing, transfers and clipped map corners leave terrain and ownership intact',t => {
  const { scene,frame,camera } = setup(t);
  const source = [...Object.values(world.layers),data.routes,data.biomes];
  const copies = source.map(layer => layer.slice());
  frame(386,215,1,0,true,true);
  check(scene,true);
  const boxes = projected(scene,camera);
  assert.equal(boxes.filter(p => p.name === 'White egrets').length,2);
  assert.ok(!boxes.some(p => p.name.endsWith('swallowtails')));
  for (const [x,z] of [[370,218],[359,228],[0,0],[479,479],[479,0],[0,479],[357,235]]) {
    for (const time of [0,.636,3.45,790.21]) {
      frame(x,z,.67,time);
      check(scene,true);
    }
  }
  source.forEach((array,i) => assert.deepEqual(array,copies[i]));
});

test('travel from the courtyard to open water keeps a clear actor silhouette', t => {
  const { scene,frame,camera } = setup(t);
  const q = new Float32Array(3), vertex = new Float32Array(3);
  let maximum = 0, withBird = 0;
  for (let i = 0; i < 900; i++) {
    const x = 357+34*i/900, z = 235-22*i/900, range = [.67,1,1.42][Math.floor(i/60)%3];
    const boat = !!data.biomes[(Math.round(x)+Math.round(z)*data.width)*4];
    const { draws } = frame(x,z,range,i/30,false,boat);
    maximum = Math.max(maximum,draws);
    const y = data.heightAt(x,z);
    const feet = camera.worldToScreenPoint(q,[x,y,z])[1];
    const head = camera.worldToScreenPoint(q,[x,y+2.5,z])[1];
    const radius = .3*(head-feet)/camera.aspect;
    let inView = false;
    for (const m of scene.children) {
      if (!m.visible || !forms.has(m.name)) continue;
      const pos = positions(m).data, color = m.geometry.getAttribute('color').data;
      const shape = forms.get(m.name);
      const count = m.geometry.groups[0].count/shape.indices.length*shape.points.length;
      for (let k = 0; k < count; k++) {
        if (color[4*k+3] < .1) continue;
        vertex[0] = pos[3*k];
        vertex[1] = pos[3*k+1];
        vertex[2] = pos[3*k+2];
        camera.worldToScreenPoint(q,vertex);
        assert.ok(Math.abs(q[0]) >= radius || q[1] < feet || q[1] > head);
        if (Math.abs(q[0]) < 1 && Math.abs(q[1]) < 1 && !m.name.endsWith('swallowtails')) inView = true;
      }
    }
    if (inView) withBird++;
  }
  t.diagnostic(JSON.stringify({ frames:900, maximum, withBird }));
  assert.ok(withBird > 600);
});

test('retire only the owned meshes and release each resource exactly once', t => {
  const { scene,life,frame } = setup(t);
  frame(357,235,.67,0);
  const owned = scene.children.flatMap(m => [m.geometry,m.materialAt(0)]);
  const other = createRiverLife(scene,data,world);
  t.after(() => other.dispose());
  let released = 0;
  for (const asset of owned) asset.onDispose(() => ++released);
  life.dispose();
  life.dispose();
  life.update(357,235,1,2,false,false);
  assert.equal(released,owned.length);
  assert.ok(owned.every(asset => asset.isDisposed));
  assert.equal(scene.children.length,5);
  other.update(357,235,1,0,false,false);
  check(scene,true);
  other.dispose();
  assert.equal(scene.children.length,0);
});
