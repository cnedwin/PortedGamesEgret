import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
const {Attribute3D,Geometry3D,Mesh3D,createPerspectiveCamera3D,createDirectionalLight3D,createSpotLight3D,
  createBoxGeometry3D,createSphereGeometry3D,createStandardMaterial3D,
  Scene3D,InstancedMesh3D,RenderList3D}=await import('@egret/engine/world3d');
const {addModelShadow,deferModelShadows,prepareModelShadows}=await import('../src/model-shadows.mjs');
const {cullStationBatches,splitStationInstances}=await import('../src/static-batches.mjs');
const {cullStationShadows,shadowTouchesView}=await import('../src/shadow-volumes.mjs');
const {createMirrorDetail,registerMirrorIndex,registerMirrorCaster}=await import('../src/mirror-detail.mjs');

function mirrorPass(scene){
  const prepare=createMirrorDetail(scene);
  return draw=>{
    const restore=prepare();
    try{return draw();}finally{restore();}
  };
}

const lens=()=>createPerspectiveCamera3D({fov:90,aspect:1,near:.05,far:120});
const sunAt=(x,y,z)=>{
  const sun=createDirectionalLight3D({castShadow:true});
  sun.setPosition(x,y,z).lookAt(0,0,0);
  sun.updateWorldMatrix();
  return sun;
};
test('the sun can project an offscreen prop onto the visible yard, but not up through the floor',()=>{
  const camera=lens();
  camera.updateViewMatrices();
  const box=[6,1,-4.2,7,2,-4];
  assert.equal(shadowTouchesView(camera.frustum,box,sunAt(5,2,0),0),true);
  assert.equal(shadowTouchesView(camera.frustum,box,sunAt(-5,2,0),0),false);
  assert.equal(shadowTouchesView(camera.frustum,box,sunAt(.1,5,0),0),false);
  assert.equal(shadowTouchesView(camera.frustum,[4,0,-4,5,1,-3],sunAt(-5,2,0),0),true);
});

test('shadow culling includes reachable floodlight projections and restores matrices after turns',()=>{
  const scene=new Scene3D(),list=new RenderList3D(),camera=lens();
  const sun=sunAt(-5,2,0),tower=createSpotLight3D({castShadow:true,angle:.5,range:40});
  tower.setPosition(12,7,-4).lookAt(3,0,-4);
  scene.addChild(sun);scene.addChild(tower);
  const mesh=new InstancedMesh3D(createBoxGeometry3D(),createStandardMaterial3D(),3);
  mesh.setTransformAt(0,[6.5,2,-4]);mesh.setTransformAt(1,[0,0,-5]);mesh.setTransformAt(2,[0,0,8]);
  const proxy=addModelShadow(mesh),all=mesh.instanceMatrices.slice();
  scene.addChild(mesh);
  const batches=cullStationBatches([mesh],[]);
  cullStationShadows(batches,camera,sun,[tower]);
  list.build(scene,camera);
  assert.equal(mesh.count,1);
  assert.equal(proxy.count,2);
  assert.deepEqual(proxy.instanceMatrices.slice(0,32),all.slice(0,32));
  const v=proxy.instanceVersion;
  list.build(scene,camera);
  assert.equal(proxy.instanceVersion,v);
  camera.setRotation(0,Math.PI,0);
  list.build(scene,camera);
  assert.equal(proxy.count,1);
  assert.deepEqual(proxy.instanceMatrices.slice(0,16),all.slice(32));
  camera.setPosition(0,0,-40).setRotation(0,0,0);
  list.build(scene,camera);
  assert.equal(proxy.count,0);
  assert.equal(list.shadowCasters.includes(proxy),false);
  camera.setPosition(0,0,0);
  list.build(scene,camera);
  assert.equal(proxy.count,2);
  assert.deepEqual(proxy.instanceMatrices.slice(0,32),all.slice(0,32));
});

test('a dense small batch gets a lighter shadow without changing a large copy sharing the same source',()=>{
  const source=createSphereGeometry3D({widthSegments:112,heightSegments:72});
  const batch=scale=>{
    const mesh=new InstancedMesh3D(source,createStandardMaterial3D(),2);
    mesh.setTransformAt(0,[0,0,-5],undefined,.5);
    mesh.setTransformAt(1,[1,0,-5],undefined,scale);
    return addModelShadow(mesh);
  };
  const small=batch(.6),large=batch(10);
  assert.ok(small.geometry.drawCount<large.geometry.drawCount);
  assert.equal(batch(.6).geometry,small.geometry);
  source.dispose();
  assert.ok(small.geometry.isDisposed&&large.geometry.isDisposed);
});

test('the wet-ground pass packs authored attributes, respects deferral and restores callbacks even when drawing fails',()=>{
  const scene=new Scene3D(),camera=lens(),list=new RenderList3D();
  const source=createSphereGeometry3D({widthSegments:112,heightSegments:72});
  const mesh=new InstancedMesh3D(source,createStandardMaterial3D(),2);
  mesh.setTransformAt(0,[0,0,-5],undefined,.5);
  mesh.setTransformAt(1,[1,0,-6],undefined,.5);
  const proxy=deferModelShadows(()=>addModelShadow(mesh));
  scene.addChild(mesh);
  cullStationBatches([mesh],[]);
  const detach=splitStationInstances(mesh,source,()=>{},(_,i)=>i===1);
  const distant=mesh.children.find(child=>child!==proxy);
  const run=mirrorPass(scene),before=mesh.beforeRender;
  run(()=>{list.build(scene,camera);assert.equal(mesh.geometry,source);});
  prepareModelShadows(scene);
  let reflection;
  assert.throws(()=>run(()=>{
    list.build(scene,camera);
    reflection=mesh.geometry;
    assert.equal(distant.geometry,reflection);
    assert.ok(reflection.drawCount<source.drawCount);
    assert.equal(reflection.drawCount,proxy.geometry.drawCount);
    assert.ok(reflection.vertexCount<source.vertexCount);
    assert.deepEqual(reflection.boundingBox,source.boundingBox);
    assert.deepEqual(reflection.boundingSphere,source.boundingSphere);
    assert.ok(reflection.index.data.every(i=>i<reflection.vertexCount-2));
    assert.equal(mesh.count,1);
    assert.equal(distant.count,1);
    throw Error('interrupted pass');
  }),/interrupted pass/);
  assert.equal(mesh.beforeRender,before);
  assert.equal(mesh.geometry,source);
  assert.equal(distant.geometry,source);
  list.build(scene,camera);
  assert.equal(mesh.geometry,source);
  detach();
  source.dispose();
  assert.ok(reflection.isDisposed);
});

test('mirror triangles retain every authored corner including normalized integer channels',()=>{
  const source=createSphereGeometry3D({widthSegments:112,heightSegments:72});
  source.setAttribute('color',new Attribute3D(Uint8Array.from({length:source.vertexCount*4},(_,i)=>i%251),4,true));
  const depth=new Geometry3D(),scene=new Scene3D(),mesh=new Mesh3D(source,createStandardMaterial3D());
  const from=[7101,4200,1001,611],faces=[3,1,2,0,2,1];
  registerMirrorIndex(source,depth,Uint32Array.from(from),faces);
  registerMirrorCaster(mesh,{geometry:depth});scene.addChild(mesh);
  const draw=mirrorPass(scene);
  let mirror;
  draw(()=>{
    mirror=mesh.geometry;
    assert.equal(mirror.vertexCount,from.length+2);
    assert.deepEqual(mirror.boundingBox,source.boundingBox);
    for(const [name,attr] of source.attributes){
      const packed=mirror.getAttribute(name),n=attr.itemSize;
      assert.equal(packed.normalized,attr.normalized);
      assert.equal(packed.itemSize,n);
      assert.equal(packed.data.constructor,attr.data.constructor);
      for(let i=0;i<faces.length;i++){
        const old=from[faces[i]]*n,current=mirror.index.data[i]*n;
        assert.deepEqual(packed.data.subarray(current,current+n),attr.data.subarray(old,old+n));
      }
    }
  });
  assert.equal(mesh.geometry,source);
  depth.dispose();assert(mirror.isDisposed);
  source.dispose();
});
