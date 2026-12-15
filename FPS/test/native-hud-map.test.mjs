import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { createEngine, createAssetType, createAssetRef, createImageData2D,
  createTexture, isTexture, Sprite, Mesh2D } = await import('@egret/engine');
const { createMapMesh, mapCoverage, MAP_EXTENT } = await import('../src/ui/hud-map.mjs');

test('the three circular map masks have a transparent guard, smooth symmetric edges and a solid centre', () => {
  for (const radius of [63,78,82]) {
    const {side,pixels} = mapCoverage(radius);
    const at = (x,y) => pixels[4*(x+side*y)+3];
    assert.equal(side,(radius-2)*4+2);
    assert.equal(at(side/2,side/2),255);
    const edge = new Set();
    for (let i=0; i<side; i++) {
      assert.equal(at(0,i)+at(i,0)+at(side-1,i)+at(i,side-1),0);
      for (let j=0; j<side; j++) {
        const alpha=at(i,j);
        assert.equal(alpha,at(j,i));
        assert.equal(alpha,at(side-1-i,j));
        if(alpha!==0 && alpha!==255) edge.add(alpha);
      }
    }
    assert.ok(edge.size>=12);
  }
});

async function fixture(t) {
  const engine = await createEngine({host:{surface:{}, now:()=>performance.now(), close(){},
    setTimeout(fn,ms){ const timer=setTimeout(fn,ms); return ()=>clearTimeout(timer); }}});
  t.after(()=>engine.dispose());
  const scope=engine.createScope(), parent=scope.use(new Sprite());
  const type=createAssetType('test.station-map',isTexture), leases=[];
  let source;
  engine.assets.register(type,{
    async load(){ return createTexture(createImageData2D(source)); },
    dispose(texture){texture.dispose();},
  });
  async function textureFromPixels(width,height,pixels) {
    source={width,height,pixels};
    const lease=scope.use(await engine.assets.acquire(createAssetRef(type,'mask-'+leases.length)));
    leases.push(lease);
    return lease;
  }
  const play={scope,browser:{textureFromPixels}};
  const map=createMapMesh(play,parent,{a:[0xffffff,2.5],b:[0xff0000,7]},2);
  return {map,play,parent,leases};
}

test('one native mesh retains its immutable geometry at rest, updates moving dots, and keeps every corner at the correct mask coordinate',async t=>{
  const {map,play,parent,leases}=await fixture(t);
  assert.equal(map.draw(0,0,0,78),false);
  await map.prepare(78);
  assert.equal(map.ready(78),true);
  assert.equal(map.ready(63),false);
  const frame=(angle=0,x=10)=>{
    map.begin();
    map.dot('a',MAP_EXTENT+1,0); // partially clipped
    map.dot('b',x,5);
    return map.draw(0,0,angle,78);
  };
  assert.ok(frame());
  assert.equal(parent.numChildren,1);
  const face=parent.getChildAt(0), initial=face.geometry;
  assert.ok(face instanceof Mesh2D);
  assert.equal(face.touchEnabled,false);
  assert.ok(frame());
  assert.equal(face.geometry,initial);
  frame(0,11);
  assert.notEqual(face.geometry,initial);
  const moved=face.geometry;
  frame(Math.PI/2,11);
  assert.deepEqual(face.geometry.positions,moved.positions);
  const uvs=face.geometry.uvs,xy=moved.positions;
  const scale=304/306*78/(2*MAP_EXTENT*76);
  for(let i=0;i<xy.length;i+=2){
    assert.ok(Math.abs(uvs[i]-(.5-xy[i+1]*scale))<1e-6);
    assert.ok(Math.abs(uvs[i+1]-(.5+xy[i]*scale))<1e-6);
  }
  assert.ok(uvs.some(v=>v>1),'outside corners sample the transparent guard');
  map.begin();map.draw(0,0,0,78);
  assert.equal(face.geometry.vertexCount,initial.vertexCount-8-12);
  await map.prepare(63);
  assert.ok(map.draw(0,0,0,63));
  assert.equal(face.textureLease,leases[1]);
  await map.prepare(78);
  assert.ok(frame());
  assert.equal(face.textureLease,leases[0]);
  assert.equal(parent.numChildren,1);
  assert.equal(leases.length,2);
  map.dispose();
  map.dispose();
  assert.equal(parent.numChildren,0);
  await play.scope.dispose();
});

test('a refused or interrupted mask request keeps the original map available and never mounts a late result',async t=>{
  const {map,play,parent}=await fixture(t);
  play.browser.textureFromPixels=async()=>{throw Error('refused');};
  await map.prepare(78);
  assert.equal(map.draw(0,0,0,78),false);
  let resolve,released=0;
  play.browser.textureFromPixels=()=>new Promise(done=>{resolve=done;});
  assert.equal(map.ready(78),false);
  const result=map.prepare(63);
  assert.equal(map.ready(63),false);
  map.dispose();
  resolve({release(){released++;}});
  await result;
  assert.equal(map.ready(63),false);
  assert.equal(released,1);
  assert.equal(parent.numChildren,0);
  assert.equal(map.draw(0,0,0,63),false);
});
