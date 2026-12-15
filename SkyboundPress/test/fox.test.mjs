import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
const {createFox}=await import('../src/fox.mjs');

test('one shared palette, finite attributes and normalized joint weights',t=>{
  const fox=createFox();
  t.after(()=>fox.dispose());
  const meshes=fox.root.children.filter(v=>v.geometry);
  const skeleton=meshes[0].skeleton;
  assert.equal(skeleton.bones.length,32);
  assert.equal(meshes.length,5);
  let triangles=0;
  for(const {geometry,skeleton:bound} of meshes) {
    assert.equal(bound,skeleton);
    triangles+=geometry.drawCount/3;
    for(const attribute of geometry.attributes.values()) assert.ok(attribute.data.every(Number.isFinite));
    assert.ok(geometry.getAttribute('joints').data.every(k=>k<skeleton.bones.length));
    const w=geometry.getAttribute('weights').data;
    for(let i=0;i<w.length;i+=4) assert.ok(Math.abs(1-w[i]-w[i+1]-w[i+2]-w[i+3])<1e-6);
  }
  assert.ok(triangles<35000);
});

test('stamp reaches the paper and the grip stays in the paw',t=>{
  const fox=createFox();
  t.after(()=>fox.dispose());
  fox.update(1/60,{stamp:1});
  const seal=fox.root.getObjectByName('seal');
  const clasp=seal.localToWorld([], [0,0,0]);
  const paw=fox.root.getObjectByName('rightElbow').localToWorld([],[-.004,-.146,-.015]);
  assert.ok(Math.hypot(...paw.map((v,i)=>v-clasp[i]))<.01);
  assert.ok(Math.abs(seal.localToWorld([], [0,-.181,0])[1])<1e-5);
});

test('grounded strides keep one sole on the plane at each sample rate',t=>{
  const fox=createFox();
  t.after(()=>fox.dispose());
  const feet=['left','right'].map(side=>fox.root.getObjectByName(side+'Ankle'));
  for(const hz of [30,60,120]) for(let i=0;i<hz*3;i++) {
    fox.update(1/hz,{time:i/hz,speed:10,strafe:Math.sin(i/hz),grounded:true});
    const min=Math.min(...feet.map(foot=>foot.localToWorld([], [0,-.07,-.108])[1]));
    assert.ok(Math.abs(min)<.003,'sole height '+min);
  }
  const before=feet[0].quaternion.slice();
  fox.update(.1,{mode:'pause',time:4,grounded:false,vy:9});
  assert.deepEqual(feet[0].quaternion,before);
});

test('replay shares the five geometry buffers and coat map but owns its pose and materials',t=>{
  const fox=createFox();
  t.after(()=>fox.dispose());
  const ghost=fox.createGhost();
  const source=fox.root.children.filter(n=>n.geometry);
  const copy=ghost.root.children.filter(n=>n.geometry);
  assert.equal(copy.length,source.length);
  assert.equal(ghost.root.visible,false);
  for(const [i,m] of copy.entries()){
    const original=source[i];
    assert.equal(m.geometry,original.geometry);
    assert.equal(m.material.map,original.material.map);
    assert.notEqual(m.material,original.material);
    assert.equal(m.castShadow,false);
    assert.equal(m.material.alphaMode,'blend');
    assert.equal(m.material.depthWrite,false);
    assert.equal(m.material.opacity,.21);
    assert.equal(original.material.opacity,1);
    assert.equal(original.material.alphaMode,'opaque');
    assert.equal(m.skeleton,copy[0].skeleton);
    assert.notEqual(m.skeleton,original.skeleton);
    assert.deepEqual(m.skeleton.inverseBindMatrices,original.skeleton.inverseBindMatrices);
  }
  const before=fox.root.getObjectByName('spine').quaternion.slice();
  ghost.update(1/30,{time:2,speed:9,grounded:false,vy:5});
  assert.deepEqual(fox.root.getObjectByName('spine').quaternion,before);
  assert.notDeepEqual(ghost.root.getObjectByName('spine').quaternion,before);
  const coat=fox.root.getObjectByName('skull').material.map;
  ghost.dispose();ghost.dispose();
  assert.ok(copy.every(m=>m.material.isDisposed));
  assert.ok(source.every(m=>!m.material.isDisposed&&!m.geometry.isDisposed));
  assert.equal(coat.isDisposed,false);
  const again=fox.createGhost();
  fox.dispose();
  assert.ok(again.root.getObjectByName('skull').material.isDisposed);
  assert.ok(source.every(m=>m.material.isDisposed&&m.geometry.isDisposed));
  assert.equal(coat.isDisposed,true);
});

test('prepare only the real transparent color passes and release the replay on toggle',async t=>{
  const fox=createFox();
  t.after(()=>fox.dispose());
  const ghost=fox.createGhost();
  const {Scene3D}=await import('@egret/engine/world3d');
  const scene=new Scene3D();
  scene.fog={kind:'linear',near:11,far:145,color:[1,1,1]};
  scene.environment=fox.root.getObjectByName('skull').material.map;
  let submitted;
  const renderer={shadowsEnabled:true,async preparePrograms(list){submitted=list;}};
  await ghost.prepare(renderer,scene);
  assert.equal(submitted.length,5);
  for(const request of submitted){
    assert.equal(request.pass,'color');
    assert.equal(request.mesh.parent,ghost.root);
    assert.equal(request.material,request.mesh.material);
    assert.equal(request.material.isTransparent,true);
    assert.ok(request.fog&&request.environment&&request.receiveShadows);
  }
  scene.addChild(ghost.root);
  assert.equal(fox.createGhost(),ghost);
  ghost.dispose();
  assert.equal(scene.numChildren,0);
  const again=fox.createGhost();
  assert.notEqual(ghost,again);
  ghost.dispose();
  assert.equal(again.root.getObjectByName('fur').material.isDisposed,false);
  assert.equal(again.root.getObjectByName('skull').material.map,scene.environment);
});

test('a running or gliding fox plants a paw on the first landing frame',t=>{
  const fox=createFox();
  t.after(()=>fox.dispose());
  const feet=['left','right'].map(side=>fox.root.getObjectByName(side+'Ankle'));
  for(const hz of [30,60,120])for(const reduced of [false,true])for(const glide of [false,true]){
    for(let i=0;i<hz;i++)fox.update(1/hz,{
      mode:'play',time:i/hz,speed:12,vy:11-24*i/hz,grounded:false,glide,reduced,
    });
    for(let i=0;i<hz;i++){
      const t=i/hz;
      fox.update(1/hz,{mode:'play',time:1+t,speed:12*(1-t),land:Math.max(0,1-5.5*t),
        grounded:true,glide:false,draft:1-t,reduced});
      const low=Math.min(...feet.map(foot=>foot.localToWorld([], [0,-.07,-.108])[1]));
      assert.ok(Math.abs(low)<.003,'supporting paw at '+hz+' Hz, frame '+i+', height '+low);
    }
  }
});
