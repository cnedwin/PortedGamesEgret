import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const {
  Mesh3D, Raycaster3D, RenderList3D, Scene3D, Texture3D, computeObjectBounds3D,
  createPerspectiveCamera3D, loadGltf3D, vec3TransformMat4,
} = await import('@egret/engine/world3d');
const { createMooredMesh, createNativeWorldShip, worldHeadings } =
  await import('../web/jyx2/scene/native-world-ship.mjs');

async function sourceModel(t, file) {
  const bytes = await readFile(new URL('../web/jyx2/scene/'+file,import.meta.url));
  // Only transforms and geometry are needed here. No image decoder or DOM.
  const asset = await loadGltf3D(bytes,{ decodeImage: () =>
    ({ width:1, height:1, data:Uint8Array.of(255,255,255,255) }) });
  t.after(() => asset.dispose());
  return asset;
}

function checkGeometry({ geometry }, colored = true) {
  const { data:p, count } = geometry.getAttribute('position');
  const n = geometry.getAttribute('normal'), indices = geometry.index.data;
  assert.ok(p.every(Number.isFinite));
  assert.equal(n.count,count);
  assert.ok(indices instanceof Uint16Array && indices.every(i => i < count));
  assert.ok(indices.length > 0 && indices.length%3 === 0);
  if (colored) {
    const color = geometry.getAttribute('color');
    assert.equal(color.count,count);
    assert.ok(color.data.every(c => c >= 0 && c <= 1));
    assert.ok(new Set(color.data).size > 24);
  }
  const uv = geometry.getAttribute('uv');
  if (uv) assert.ok(uv.count === count && uv.data.every(Number.isFinite));
  for (let i=0; i<p.length; i+=3) {
    assert.ok(Math.abs(Math.hypot(n.data[i],n.data[i+1],n.data[i+2])-1) < 1e-5);
  }
  for (let i=0; i<indices.length; i+=3) {
    const a=indices[i]*3, b=indices[i+1]*3, c=indices[i+2]*3;
    const x=p[b]-p[a], y=p[b+1]-p[a+1], z=p[b+2]-p[a+2];
    const u=p[c]-p[a], v=p[c+1]-p[a+1], w=p[c+2]-p[a+2];
    assert.ok(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-9,'triangle '+i/3);
  }
  return indices.length/3;
}

test('the single moored mesh fits the scenery template in untransformed local coordinates', async t => {
  const source = await sourceModel(t,'world-scenery-detail.glb');
  const boat = source.scene.children.find(node => node.name === 'boat');
  const bounds = computeObjectBounds3D(boat);
  assert.equal(createMooredMesh('bridge',bounds),undefined);
  for (const box of [bounds,new Float32Array([1,-.1,-3,2,.26,-1])]) {
    const original = [...box], mesh = createMooredMesh('boat',box);
    try {
      assert.ok(mesh instanceof Mesh3D && !mesh.children.length);
      assert.deepEqual([...computeObjectBounds3D(mesh)],original);
      assert.deepEqual([...mesh.geometry.boundingBox],original);
      assert.deepEqual([...box],original);
      assert.deepEqual([...mesh.matrixWorld],[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
      assert.ok(checkGeometry(mesh) < 1100);
      assert.ok(!Array.isArray(mesh.material) && mesh.material.vertexColors);
      assert.equal(mesh.material.shader,undefined);
      assert.equal(mesh.material.map,undefined);
    } finally {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
});

const frame = { x:17, y:32, yWorld:-.25, direction:3, sailing:true, moving:true, elapsedMs:0 };

test('the sailor stands on planking at all four headings, with two opaque draws and one wake', async t => {
  // The world owns the sail texture. The vessel owns its hull, rig and wake.
  const sail = new Texture3D({width:1,height:1,data:Uint8Array.of(255,255,255,255)});
  t.after(() => sail.dispose());
  const vessel = createNativeWorldShip({sail});
  const { ship,wake } = vessel, [body,rig] = ship.children;
  const scene = new Scene3D(), list = new RenderList3D(), ray = new Raycaster3D();
  const camera = createPerspectiveCamera3D({ fov:39, aspect:16/9, near:.15, far:110 });
  scene.addChild(ship);
  scene.addChild(wake);
  const owned = new Set([body.geometry,rig.geometry,wake.geometry,body.material,rig.material,wake.material]);
  let released = 0;
  for (const resource of owned) resource.onDispose(() => released++);
  try {
    assert.equal(body.material.map,sail);
    assert.deepEqual(worldHeadings,[Math.PI,Math.PI/2,-Math.PI/2,0]);
    assert.ok(checkGeometry(body)+checkGeometry(rig) < 5200);
    assert.equal(checkGeometry(wake,false),2);
    assert.ok(body.material.vertexColors && body.material === rig.material);
    assert.equal(body.material.shader.objectSpace,true);
    assert.match(body.material.shader.glsl,/objectPosition\.y/);
    assert.ok(!wake.material.shader.objectSpace);
    assert.equal(wake.material.alphaMode,'blend');
    assert.ok(!wake.material.depthWrite && !wake.castShadow && !wake.pickable);
    assert.ok(!ship.visible && !wake.visible);
    const [x0,y0,z0,x1,y1,z1] = body.geometry.boundingBox;
    assert.ok(x0 < -.76 && x1 < .85 && x1 > .76 && y0 < -.3 && y1 > 2.7);
    assert.ok(z0 < -1.7 && z1 > 1.7 && z1-z0 < 3.7);
    // Enable ray tests on this isolated instance only.
    body.pickable = rig.pickable = true;
    vessel.update(frame);
    const expected = new Float32Array(3);
    let elapsedMs = 0;
    for (const direction of [0,1,2,3]) for (const range of [.67,1,1.42]) {
      camera.setPosition(frame.x+11.2*range,frame.yWorld+13.7*range,frame.y+16.3*range)
        .lookAt(frame.x-1.1*range,frame.yWorld+.58,frame.y-1.35*range);
      for (let i=0;i<6;i++) {
        elapsedMs += 731;
        const feet = vessel.update({ ...frame,direction,elapsedMs });
        vec3TransformMat4(expected,[0,.32,-.92],ship.matrixWorld);
        assert.deepEqual(feet,expected);
        const contact = ray.set([feet[0],feet[1]+.15,feet[2]],[0,-1,0])
          .intersect(body,{firstHitOnly:true})[0];
        assert.ok(contact && Math.abs(contact.distance-.15)<1e-4);
        for (const dx of [-.15,0,.15]) for (const h of [1.25,1.75]) {
          const to = [feet[0]+dx,feet[1]+h,feet[2]].map((v,k) => v-camera.position[k]);
          const sight = ray.set(camera.position,to).intersect(ship,{far:Math.hypot(...to)-.08,firstHitOnly:true});
          assert.equal(sight.length,0,'unobstructed upper body');
        }
      }
      list.build(scene,camera);
      assert.equal(list.opaque.length,2);
      assert.equal(list.transparent.length,1);
      assert.equal(list.shadowCasters.length,2);
      assert.ok(owned.has(body.geometry) && owned.has(rig.geometry) && owned.has(wake.geometry));
    }
    for (let i=0;i<12;i++) {
      elapsedMs += 80;
      vessel.update({ ...frame,moving:false,elapsedMs });
    }
    assert.ok(ship.visible && !wake.visible);
    assert.equal(vessel.update({ ...frame,sailing:false }),undefined);
    assert.ok(!ship.visible && !wake.visible);
    assert.equal(released,0);
  } finally {
    vessel.dispose();
    vessel.dispose();
  }
  assert.equal(released,owned.size);
  assert.equal(scene.children.length,0);
  assert.ok(!sail.isDisposed);
});

test('live reduced motion keeps the original bearing and freezes foam, sail and rider', () => {
  const previous = globalThis.matchMedia;
  const preference = {matches:true};
  globalThis.matchMedia = () => preference;
  const vessel = createNativeWorldShip();
  try {
    const [body,rig] = vessel.ship.children;
    for (const [direction,dx,dz] of [[0,0,.92],[1,-.92,0],[2,.92,0],[3,0,-.92]]) {
      const point = vessel.update({ ...frame,direction,elapsedMs:625 });
      const position = point.slice(), transform = rig.matrixWorld.slice();
      assert.ok(Math.abs(point[0]-frame.x-dx)<1e-5 && Math.abs(point[2]-frame.y-dz)<1e-5);
      assert.ok(Math.abs(point[1]-frame.yWorld-.32)<1e-5);
      assert.equal(vessel.update({ ...frame,direction,elapsedMs:3310 }),point);
      assert.deepEqual(point,position);
      assert.deepEqual(rig.matrixWorld,transform);
      assert.equal(body.material.shader.uniforms[3],0);
      assert.equal(vessel.wake.material.shader.uniforms[0],0);
    }
    preference.matches = false;
    vessel.update({ ...frame,elapsedMs:3710 });
    assert.ok(vessel.wake.material.shader.uniforms[0]>0);
    assert.equal(body.material.shader.uniforms[3],1);
    preference.matches = true;
    vessel.update({ ...frame,moving:false,elapsedMs:3750 });
    assert.equal(vessel.wake.visible,false);
    assert.equal(body.material.shader.uniforms[3],0);
  } finally {
    vessel.dispose();
    if (previous === undefined) delete globalThis.matchMedia;
    else globalThis.matchMedia = previous;
  }
});
