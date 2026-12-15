import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { Scene3D, Object3D } = await import('@egret/engine/world3d');
const { createInterior } = await import('../web/jyx2/scene/dream-interior.mjs');
const { createResidence } = await import('../web/jyx2/scene/dream-residence.mjs');
const { createRoomDetails } = await import('../web/jyx2/scene/native-room-details.mjs');
const { interiorScale, casements, floorLight } = await import('../web/jyx2/scene/dream-window-light.mjs');

test('room furnishings cost one noninteractive batch per scene, without a texture or shadow pass', () => {
  const scene = new Scene3D(), environment = new Object3D();
  assert.equal(createInterior(scene,0,environment),undefined);
  for (const [id, maxTriangles, maxBytes] of [[70,680,43000],[61,1250,49000],[1,2760,108000]]) {
    const fittings = createInterior(scene,id,environment);
    const [mesh] = scene.children;
    try {
      assert.equal(scene.children.length,1);
      assert.equal(mesh.pickable,false);
      assert.equal(mesh.castShadow,false);
      assert.ok(!mesh.material.map);
      const g = mesh.geometry;
      const count = g.getAttribute('position').count;
      let bytes = g.index.data.byteLength;
      assert.ok(g.index.data.length > 0 && g.index.data.length <= maxTriangles*3);
      assert.ok(g.index.data.every(i=>i<count));
      for (const key of ['position','normal','color']) {
        const attr = g.getAttribute(key);
        assert.equal(attr.count,count);
        assert.ok(attr.data.every(Number.isFinite));
        bytes += attr.data.byteLength;
      }
      assert.ok(bytes<=maxBytes, String(bytes));
    } finally { fittings.dispose(); }
    assert.equal(scene.children.length,0);
    assert.ok(mesh.geometry.isDisposed && mesh.material.isDisposed);
  }
});

test('only the river inn replaces the four serving-side cabinets and releases them on close and startup failure', () => {
  const environment = new Object3D(), scene = new Scene3D();
  function shelf(x,z,name='Sark_8') {
    const node = environment.addChild(new Object3D());
    node.name = name;
    node.setPosition(x,.01,z);
    return node;
  }
  const front = [24.34,25.47,26.56,27.65].map((x,i)=>shelf(x,18.13,'Sark_8_'+i));
  const back = [shelf(24.08,17.48),shelf(24.08,15.62),shelf(25.47,18.13,'Chair_02')];
  const hidden = shelf(26.56,18.13);
  hidden.visible=false;
  const positions = environment.children.map(node=>node.position.slice());
  for(const id of [70,61,1]) {
    const fittings = createInterior(scene,id,environment);
    try {
      assert.ok(front.every(node=>node.visible===(id!==1)));
      assert.ok(back.every(node=>node.visible));
      assert.equal(hidden.visible,false);
      assert.deepEqual(environment.children.map(node=>node.position),positions);
    } finally { fittings.dispose(); }
    assert.ok(front.every(node=>node.visible));
    assert.equal(hidden.visible,false);
  }
  let loose;
  assert.throws(()=>createInterior({ addChild(mesh){loose=mesh;throw Error('attach failed');} },1,environment),/attach failed/);
  assert.ok(front.every(node=>node.visible));
  assert.equal(hidden.visible,false);
  assert.ok(loose.geometry.isDisposed && loose.material.isDisposed);
});

test('lattice, floor and rug share the room coordinates while still mode freezes airborne details', () => {
  for (const id of [70,61,1]) {
    const scene = new Scene3D();
    const shader = floorLight(id);
    const room = createRoomDetails(scene,id,shader);
    const decor = createResidence(scene,id,shader);
    try {
      const w = casements(id===70,id===1);
      assert.deepEqual(shader.uniforms.slice(0,8), Float32Array.of(w.x,w.y,w.reach,w.drift,...w.z));
      assert.equal(scene.children[0].material.shader,shader);
      const haze = scene.children.find(node=>node.name==='Light through the lattice');
      const positions = haze.geometry.getAttribute('position').data;
      const uvs = haze.geometry.getAttribute('uv').data;
      const sources = [];
      for(let i=0;i<uvs.length;i+=8) if(uvs[i+1]===2) {
        const j=i/2*3;
        assert.ok(Math.abs(positions[j]-w.x)<.001);
        sources.push((positions[j+2]+positions[j+5])/2);
      }
      assert.deepEqual(sources.map(z=>Number(z.toFixed(2))),w.z);
      assert.ok(uvs.includes(6),'steam');
      decor.update(1234,false);
      assert.ok(haze.material.shader.uniforms[0]>1);
      decor.update(4321,true);
      assert.equal(haze.material.shader.uniforms[0],0);
      assert.equal(haze.geometry.getAttribute('position').data,positions);
    } finally { decor.dispose(); room?.dispose(); }
    assert.equal(scene.children.length,0);
  }
});

test('portrait keeps the study and inn closer, with a continuous return to the original outdoor camera', () => {
  for (const id of [70,61,1]) {
    const x=id===70 ? 19 : 22;
    const close=interiorScale(id,x,20,390/844);
    assert.ok(.55<=close && close<.69);
    assert.ok(close<interiorScale(id,x,20,844/390));
    let last=close;
    for (let z=20;z<35;z+=.025) {
      const next=interiorScale(id,x,z,390/844);
      assert.ok(next>=last && next-last<.005);
      last=next;
    }
    assert.equal(last,1);
    assert.equal(interiorScale(id,37,27,1.6),1);
  }
});
