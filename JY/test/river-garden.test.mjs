import '../vendor/node-register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { originalMap } from './river-map-fixture.mjs';
import { createWorldTerrainData } from '../web/jyx2/scene/world-map-data.mjs';
import { placeWorldCamera } from '../web/jyx2/scene/world-camera.mjs';

const { InstancedMesh3D, Object3D, Scene3D, RenderList3D, createPerspectiveCamera3D } =
  await import('@egret/engine/world3d');
const { createRiverGarden } = await import('../web/jyx2/scene/river-garden.mjs');

function terrain(art = 35) {
  const width = 48, height = 44, layers = {};
  for (const key of ['earth','surface','building','buildx','buildy']) layers[key] = new Int16Array(width*height);
  layers.earth.fill(art*2);
  return { width,height,layers };
}

function garden(t,world) {
  const scene = new Scene3D(), data = createWorldTerrainData(world);
  const other = scene.addChild(new Object3D());
  const api = createRiverGarden(scene,data,world);
  t.after(api.dispose);
  const root = scene.children[1], meshes = [...root.children];
  return { ...api, scene, other, data, root, meshes };
}

function instances(meshes,visit) {
  for (const mesh of meshes) {
    assert.ok(mesh.count >= 0 && mesh.count <= mesh.capacity);
    assert.equal(mesh.visible,mesh.count > 0);
    for (let i=0; i<mesh.count; i++) {
      const m = mesh.instanceMatrices.subarray(i*16,i*16+16);
      assert.ok(m.every(Number.isFinite));
      visit(mesh,m[12],m[13],m[14],Math.hypot(m[0],m[1],m[2]),m);
    }
  }
}

function snapshot(meshes) {
  const rows = [];
  instances(meshes,(mesh,x,y,z,size,m) => rows.push([mesh.name,...m]));
  return rows.sort();
}

test('indexed lobes and stems have valid faces, normals, bounds and one lit opaque material',t => {
  const {meshes} = garden(t,terrain());
  assert.equal(new Set(meshes.map(m => m.material)).size,1);
  const {material} = meshes[0];
  assert.equal(material.shading,'lambert');
  assert.equal(material.side,'double');
  assert.equal(material.alphaMode,'opaque');
  assert.ok(material.vertexColors && material.fog && material.depthWrite && material.depthTest);
  assert.ok(material.shader.glslVertex.includes('customVertex') && material.shader.glsl.includes('customFragment'));
  assert.ok(meshes.length <= 7);
  let budget = 0;
  for (const mesh of meshes) {
    assert.ok(mesh instanceof InstancedMesh3D && mesh.receiveShadow && !mesh.pickable && !mesh.castShadow);
    const g = mesh.geometry, index = g.index.data;
    budget += mesh.capacity*g.drawCount/3;
    assert.ok(index instanceof Uint16Array && index.every(v => v < g.vertexCount));
    assert.equal(new Set(index).size,g.vertexCount);
    const p = g.getAttribute('position').data, n = g.getAttribute('normal').data;
    assert.ok(g.getAttribute('uv').data.every(Number.isFinite));
    const colors = g.getAttribute('color').data;
    assert.ok(colors.every(c => c>=0 && c<=1) && new Set(colors).size >= 9);
    for (let j=0; j<p.length; j+=3) {
      assert.ok(Math.abs(Math.hypot(n[j],n[j+1],n[j+2])-1)<1e-5);
      for (let k=0; k<3; k++) assert.ok(p[j+k]>=g.boundingBox[k] && p[j+k]<=g.boundingBox[k+3]);
    }
    for (let j=0; j<index.length; j+=3) {
      const a = 3*index[j], b = 3*index[j+1], c = 3*index[j+2];
      const x=p[b]-p[a], y=p[b+1]-p[a+1], z=p[b+2]-p[a+2];
      const u=p[c]-p[a], v=p[c+1]-p[a+1], w=p[c+2]-p[a+2];
      const nx=y*w-z*v, ny=z*u-x*w, nz=x*v-y*u;
      assert.ok(Math.hypot(nx,ny,nz)>1e-8,mesh.name);
      for (const i of [a,b,c]) assert.ok(nx*n[i]+ny*n[i+1]+nz*n[i+2]>0,mesh.name);
    }
  }
  assert.ok(budget <= 5000);
});

// Bound the entire triangle interior, including the shader's wind envelope.
function clearance(world,data,meshes,hx,hz,sailing = false) {
  const {building,buildx,buildy,surface} = world.layers;
  const {width,height,biomes,routes} = data;
  instances(meshes,(mesh,x,y,z,size,m) => {
    const p = mesh.geometry.getAttribute('position').data;
    const moving = mesh.name === 'garden-maple';
    if (!moving) assert.ok(Math.abs(data.heightAt(x,z)-y)<.00015);
    let radius = 0;
    for (let j=0; j<p.length; j+=3) {
      const dx = m[0]*p[j]+m[4]*p[j+1]+m[8]*p[j+2];
      const dz = m[2]*p[j]+m[6]*p[j+1]+m[10]*p[j+2];
      if (!moving && p[j+1]<0) {
        assert.ok(y+m[5]*p[j+1] < data.heightAt(x+dx,z+dz),mesh.name+' exposed foot');
      }
      radius = Math.max(radius,Math.hypot(dx,dz));
    }
    if (!moving && mesh.name !== 'garden-shale') radius += .072;
    const dist = Math.hypot(x-hx,z-hz);
    assert.ok(dist > radius+(sailing ? 1.65 : .56) && dist < 9.7);
    for (let v=Math.round(z-radius); v<=Math.round(z+radius); v++) {
      for (let u=Math.round(x-radius); u<=Math.round(x+radius); u++) {
        if (Math.hypot(Math.max(0,Math.abs(x-u)-.5),Math.max(0,Math.abs(z-v)-.5))>radius) continue;
        assert.ok(u>=0 && v>=0 && u<width && v<height);
        const i = v*width+u, id = surface[i] >> 1;
        assert.ok(!routes[i] && !biomes[i*4] && !building[i] && !buildx[i] && !buildy[i]
          && !(id>=863 && id<=869),mesh.name+' crosses '+[u,v]);
      }
    }
  });
}

test('shoreline, bridge, path, ownership and edge cells stay clear on foot and at sea',t => {
  const world = terrain(), {width,height,layers} = world;
  for (let z=0; z<height; z++) for (let x=0; x<width; x++) {
    const i = width*z+x;
    if (x>=25+Math.round(1.8*Math.sin(z*.49))) layers.earth[i] = 838;
    if (x===16 || z===15) layers.surface[i] = 1502;
    if (z===22 && x>=20) layers.surface[i] = 1726;
    if (x===20 && z%4===0) layers.building[i] = 2078;
    if (x===21 && z%5===0) layers.buildx[i] = 20;
    if (x===19 && z%5===1) layers.buildy[i] = 20;
  }
  const before = structuredClone(layers);
  const {update,meshes,data} = garden(t,world), seen = new Set();
  for (let i=0; i<=44; i++) {
    const x = i===0 ? 0 : 21+5*Math.sin(.36*i), z = i*.977, sail = x>24;
    update(x,z,i%2 ? 1 : .67,i*.31,sail,false);
    clearance(world,data,meshes,x,z,sail);
    for (const m of meshes) if (m.count) seen.add(m.name);
  }
  for (const name of ['shale','silvergrass','maple']) assert.ok(seen.has('garden-'+name));
  assert.deepEqual(layers,before);
});

test('biomes thin out, return trips restore the same clumps, and seams only change scale gradually',t => {
  const grass = garden(t,terrain());
  const x = 24.5-.566, z = 19.5-.824;
  grass.update(x-.00001,z-.00001,1,0,false,true);
  const before = snapshot(grass.meshes);
  grass.update(x+.00001,z+.00001,1,0,false,true);
  const after = snapshot(grass.meshes);
  assert.ok(before.length>20);
  assert.equal(before.length,after.length);
  for (const row of before) {
    const same = after.find(r => r[0]===row[0] && r[13]===row[13] && r[15]===row[15]);
    assert.ok(same && Math.abs(same[6]-row[6])<.001);
  }
  grass.update(1,40,1,3,false,true);
  grass.update(x-.00001,z-.00001,1,9,false,true);
  assert.deepEqual(snapshot(grass.meshes),before);
  for (const art of [105,394,419]) {
    const sparse = garden(t,terrain(art));
    sparse.update(x,z,1,0,false,true);
    const rows = snapshot(sparse.meshes);
    assert.ok(rows.length < before.length*.55);
    if (art===419) assert.equal(rows.length,0);
    if (art===394) assert.ok(rows.every(r => r[0]==='garden-shale'));
  }
});

test('motion only updates wind uniforms and leaves, and disposal preserves neighbours',t => {
  const world = terrain();
  for (let i=0; i<world.layers.building.length; i+=7) world.layers.building[i] = 2078;
  const {scene,other,meshes,update,dispose} = garden(t,world);
  const resources = new Set(meshes.flatMap(m => [m.geometry,m.material]));
  let released = 0;
  for (const r of resources) r.onDispose(() => released++);
  const leaf = meshes.find(m => m.name==='garden-maple');
  const plants = meshes.filter(m => m!==leaf);
  const versions = () => plants.map(m => [m.geometry.version,m.material.version,m.instanceVersion]);
  update(21,20,1,1,false,false);
  const initial = versions(), leaves = snapshot([leaf]);
  assert.ok(leaves.length);
  update(21,20,1,2,false,false);
  assert.deepEqual(versions(),initial);
  assert.notDeepEqual(snapshot([leaf]),leaves);
  update(21,20,1,3,false,true);
  const quiet = versions();
  update(21,20,1,4,false,true);
  assert.deepEqual(versions(),quiet);
  assert.equal(leaf.count,0);
  assert.equal(leaf.material.shader.uniforms[1],0);
  assert.equal(released,0);
  dispose();
  update(0,0,1,5,false,false);
  dispose();
  assert.equal(released,resources.size);
  assert.ok([...resources].every(r => r.isDisposed));
  assert.deepEqual(scene.children,[other]);
});

test('village foreground has large flower clusters on both sides in the real camera, then fades out',async t => {
  const world = await originalMap();
  const {scene,meshes,update,data} = garden(t,world);
  const camera = createPerspectiveCamera3D({ fov:39, aspect:1.6, near:.15, far:180 });
  const list = new RenderList3D(), x = 357, z = 235;
  for (const [u,v] of [[369,221],[374,222],[370,218],[372,225]]) {
    update(u,v,1,3,false,false);
    clearance(world,data,meshes,u,v);
  }
  let previous = Infinity;
  for (const range of [.67,1,1.2,1.42]) {
    update(x,z,range,5,false,false);
    placeWorldCamera(camera,{x,z,range,height:data.heightAt(x,z)},1.6);
    scene.updateWorldMatrices(true);
    list.build(scene,camera);
    const tris = meshes.reduce((sum,m) => sum+m.count*m.geometry.drawCount/3,0);
    assert.ok(tris<=previous && tris<=5000);
    previous = tris;
    assert.equal(list.transparent.length+list.shadowCasters.length,0);
    clearance(world,data,meshes,x,z);
    if (range<=1) {
      assert.ok(list.opaque.length>=3 && list.opaque.length<=7);
      const sides = [0,0], shades = new Set();
      instances(meshes,(mesh,u,y,v,size) => {
        if (size<.5 || !/daisy|bell/.test(mesh.name)) return;
        const p = new Float32Array(3);
        camera.worldToScreenPoint(p,[u,y,v]);
        if (Math.abs(p[0])>=1 || p[1]>=0 || p[1]<=-1 || Math.abs(p[2])>=1) return;
        sides[Number(p[0]>0)]++;
        shades.add(mesh.name);
      });
      assert.ok(Math.min(...sides)>=2 && sides[0]+sides[1]>=8);
      assert.equal(shades.size,2);
    } else if (range===1.42) {
      assert.equal(list.opaque.length,0);
      assert.equal(tris,0);
    }
  }
});
