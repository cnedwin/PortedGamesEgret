import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
import {createWorld} from '../src/sim/world.mjs';
import {createLens} from '../src/river/lens.mjs';
import {planCanalLayout} from '../src/native-layout.mjs';

const {Scene3D, RenderList3D, createOrthographicCamera3D, disposeSubtree3D}=await import('@egret/engine/world3d');
const {createDaylight}=await import('../src/river/light.mjs');
const {buildDistrict}=await import('../src/river/district.mjs');
const {createActors}=await import('../src/river/actors.mjs');

test('camera compaction round trips without removing offscreen casters or changing wind inputs',()=>{
  const world=createWorld(31,'normal',{mode:'campaign',chapter:0});
  const camera=createOrthographicCamera3D({near:1,far:5300}),lens=createLens(camera);
  const scene=new Scene3D(),list=new RenderList3D();
  try {
    const light=createDaylight(scene,1024),district=buildDistrict(scene,light,world,true);
    const byName=name=>scene.children.find(n=>n.name===name);
    const street=byName('Shopfronts and gardens'),shade=byName(street.name+' shadow');
    const full=street.geometry.index.data,casting=shade.geometry.index.data;
    assert.equal(casting.length,full.length);
    assert.ok(new Set(casting).size<new Set(full).size);
    for(const attr of ['position','uv']) {
      const a=street.geometry.getAttribute(attr), b=shade.geometry.getAttribute(attr);
      assert.equal(a,b);
      for(let i=0;i<full.length;i++)for(let j=0;j<a.itemSize;j++) {
        if(a.data[full[i]*a.itemSize+j]!==b.data[casting[i]*a.itemSize+j])assert.fail(attr+' changed');
      }
    }
    const update=()=>district.views.update(camera,lens);
    const resize=(width,height)=>{
      lens.resize({width,height,field:planCanalLayout({width,height}).river});
      update();
    };
    resize(540,973);
    const index=street.geometry.index, initial=index.data.slice(),version=index.version;
    const garden=byName('Riverside garden 1');
    const trees=()=>garden.instanceMatrices.slice(0,garden.count*16), original=trees();
    update();
    assert.equal(index.version,version);
    lens.zoomAt(3.5);update();
    assert.ok(index.count<initial.length);
    assert.ok(trees().length<original.length);
    list.build(scene,camera);
    assert.ok(list.shadowCasters.includes(shade));
    assert.ok(!list.opaque.some(item=>item.mesh===shade));
    assert.equal(shade.geometry.index.data,casting);
    lens.pan(130,-67);update();
    resize(1480,680);
    lens.reset();
    resize(540,973);
    assert.deepEqual(index.data,initial);
    assert.deepEqual(trees(),original);
  } finally {
    disposeSubtree3D(scene);
  }
});

test('rig and reflection share transforms, unchanged towers retain their instance version',()=>{
  const world=createWorld(31,'normal',{mode:'campaign',chapter:0});
  const scene=new Scene3D();
  try {
    const light=createDaylight(scene,1024),district=buildDistrict(scene,light,world,true);
    const actors=createActors(scene,light,district,true);
    world.towers[0]={kind:'crossbow',level:1,angle:.34,x:128,y:54};
    const frame=t=>actors(world,t,.14,-5,.033,[],false);
    frame(2);
    const group=kind=>scene.children.find(n=>n.name==='People and traffic · '+kind);
    const boat=group('merchant'), tower=group('crossbow1'), version=tower.instanceVersion;
    const mirror=scene.children.find(n=>n.name==='Boat reflection · merchant');
    const boatVersion=boat.instanceVersion;
    frame(3);
    assert.equal(tower.instanceVersion,version);
    assert.ok(boat.instanceVersion>boatVersion);
    assert.equal(mirror.instanceMatrices,boat.instanceMatrices);
    assert.equal(mirror.instanceColors,boat.instanceColors);
    assert.equal(mirror.count,boat.count);
    world.towers[0].angle=.54;
    frame(4);
    assert.ok(tower.instanceVersion>version);
    world.towers[0]=null;
    frame(5);
    assert.equal(tower.visible,false);
  } finally {
    disposeSubtree3D(scene);
  }
});
