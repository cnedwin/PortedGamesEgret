import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import '../vendor/node-register.mjs';
import { createRun } from '../src/sim/world.mjs';
const { Scene3D, createDirectionalLight3D, createPerspectiveCamera3D, RenderList3D, planShadowAtlas3D } =
  await import('@egret/engine/world3d');

// This checks the actual instance streams and the engine's draw lists. Only
// the browser's Canvas2D texture generation is outside this Node test.
const textures=registerHooks({resolve(id,context,next){
  if(id==='./press/grain.mjs')return {shortCircuit:true,
    url:'data:text/javascript,export const plates=()=>({}),stain=()=>undefined,dryBrush=()=>undefined'};
  return next(id,context);
}});
const {createPress}=await import('../src/press.mjs').finally(()=>textures.deregister());

test('A stationary press keeps its uploaded matrices and colours until a key moves',()=>{
  const state=createRun(), scene=new Scene3D();
  const press=createPress(scene,state.course);
  try {
    press.update(0,state);
    const pools=press.root.children.filter(m=>m.isInstanced&&m.visible);
    const revisions=()=>pools.map(m=>m.instanceVersion);
    const first=revisions();
    press.update(0,state);
    assert.deepEqual(revisions(),first);
    state.tiles[0].press=.6;
    press.update(1/60,state);
    assert.notDeepEqual(revisions(),first);
    const keys=pools.find(m=>m.name==='Book hand');
    assert.ok(keys.instanceMatrices[13]>.09);
    const settled=revisions();
    press.update(0,state);
    assert.deepEqual(revisions(),settled);
  } finally {press.dispose();}
});

test('the floating seal keeps its engraved material through motion and collection',()=>{
  const state=createRun(),press=createPress(new Scene3D(),state.course);
  const seal=press.root.children.find(m=>m.name==='Floating seal');
  const engraving=seal.material;
  try {
    assert.equal(engraving.shader.objectSpace,true);
    assert.equal(engraving.vertexColors,true);
    const pickup=state.tiles.find(t=>t.stamp);
    for(const t of state.tiles)t.visible=t===pickup;
    state.z=pickup.z;
    press.update(0,state);
    assert.equal(seal.count,1);
    const start=seal.instanceMatrices.slice(0,16);
    state.time+=.25;
    press.update(.016,state);
    assert.notDeepEqual(seal.instanceMatrices.slice(0,16),start);
    assert.equal(seal.material,engraving);
    pickup.taken=true;
    press.update(.016,state);
    assert.equal(seal.count,0);
  } finally {press.dispose();}
  assert.ok(engraving.isDisposed);
});

test('The shadow pass skips distant trays while keeping the full camera geometry',()=>{
  const state=createRun(), scene=new Scene3D(), list=new RenderList3D();
  const camera=createPerspectiveCamera3D({fov:55,aspect:16/9,near:.068,far:460});
  camera.setPosition(0,3.4,4.18).lookAt(0,.59,-3.6);
  const key=scene.addChild(createDirectionalLight3D({castShadow:true}));
  key.setPosition(-19,19,-16).lookAt(0,0,-5);
  Object.assign(key.shadow,{extent:15,near:.5,far:89,cascades:1,mapSize:1536});
  const press=createPress(scene,state.course);
  try {
    press.update(0,state);
    list.build(scene,camera);
    const {casters}=planShadowAtlas3D(list,4096,true,camera).tiles[0];
    const all=list.opaque.map(item=>item.mesh);
    const trays=all.filter(m=>m.name.startsWith('Chase'));
    assert.ok(trays.every(m=>m.castShadow));
    assert.ok(trays.some(m=>casters.includes(m)));
    const triangles=meshes=>meshes.reduce((sum,m)=>sum+m.geometry.index.data.length/3*(m.count??1),0);
    assert.ok(triangles(all)>65000);
    assert.ok(triangles(casters)<triangles(all)*.85);
  } finally {press.dispose();}
});

test('Every sort stays in exactly one batch as the window slides in all twelve courses',async()=>{
  const {buildCourse}=await import('../src/sim/world.mjs');
  const {compose}=await import('../src/press/composition.mjs');
  for(let index=0;index<12;index++){
    const state=createRun(buildCourse(index));
    const press=createPress(new Scene3D(),state.course);
    try {
      const pools=press.root.children.filter(m=>m.isInstanced);
      const sorts=pools.filter(m=>/book hand|commentary/i.test(m.name));
      const sizes=state.tiles.map(t=>compose(t,state.course.chapter)?.length??0);
      for(const t of state.tiles)t.visible=true;
      for(const t of state.tiles){
        state.z=t.z;
        press.update(0,state);
        const expected=state.tiles.reduce((n,b)=>{
          const gap=state.z-b.z;
          return n+(gap>=-15&&gap<=80?sizes[b.id]:0);
        },0);
        assert.equal(sorts.reduce((n,m)=>n+m.count,0),expected);
        assert.ok(pools.every(m=>m.count<=m.capacity));
      }
      const bytes=pools.reduce((n,m)=>n+m.instanceMatrices.byteLength+(m.instanceColors?.byteLength??0),0);
      assert.ok(bytes<400000,'instance storage in course '+index+': '+bytes);
    } finally {press.dispose();}
  }
});
