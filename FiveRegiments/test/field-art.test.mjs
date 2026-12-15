import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import '../vendor/node-register.mjs';

const { Scene3D, Object3D, Mesh3D, loadGltf3D } = await import('@egret/engine/world3d');
const { bloomMap, splitCrown, orchard, groundCover, fieldLight } = await import('../src/view/field-art.mjs');
const { describePlace } = await import('../src/view/stage.mjs');
const { horizonDetail } = await import('../src/view/environment-detail.mjs');
const { valleyMist } = await import('../src/view/field-weather.mjs');

const model = async (name,level) => loadGltf3D(
  await readFile(new URL('../assets/props/'+name+'-'+level+'.glb', import.meta.url)),
  {decodeImage:async()=>({width:1,height:1,data:new Uint8Array(4)})}
);

test('flower masks are stable, leave gaps and include a clear mip guard at each tile edge',()=>{
  const {width,height,data}=bloomMap();
  assert.strictEqual(bloomMap().data,data);
  assert.equal(data.length,4*width*height);
  let covered=0;
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    const alpha=data[4*(x+width*y)+3];
    if (x%128<2 || y%128<2 || x%128>125 || y%128>125) assert.equal(alpha,0);
    if (alpha) covered++;
  }
  assert(covered>.2*width*height && covered<.85*width*height);
});

test('peach variants retain every trunk but replace each former hull with one flower cluster', async()=>{
  for (const name of ['peach','peach2']) for (const [tier,forks] of [['low',1],['mid',2],['high',3]]) {
    const asset=await model(name,tier);
    try {
      let mesh;
      asset.scene.traverse(n=>{if(n instanceof Mesh3D)mesh=n;});
      const source=mesh.geometry, uv=source.getAttribute('uv').data;
      const {trunk,tips}=splitCrown(source);
      assert.equal(tips.length,1+(name==='peach'?8:6)*(1+forks));
      assert(tips.every(([x,y,z,h])=>Math.hypot(x,z)<2 && y>1.7 && h>.6 && h<1.2));
      assert.deepEqual(Array.from(trunk.index.data),Array.from(source.index.data).filter(i=>uv[i*2+1]<.5));
      assert(trunk.drawCount<source.drawCount);
      trunk.dispose();
      assert(!source.isDisposed);
    } finally { asset.dispose(); }
  }
});

test('the orchard reuses one trunk and a single cutout batch, honors world transforms and releases local data',async()=>{
  const asset=await model('peach','high');
  const root=new Scene3D(), owned=[], trees=orchard(root,'high',owned);
  const source=[];
  asset.scene.traverse(n=>{if(n instanceof Mesh3D)source.push(n.geometry);});
  const ids=source[0].index.data.slice();
  try {
    const instances=[];
    for(const side of [-1,1]){
      const holder=new Object3D();
      holder.setPosition(side*10,0,0);holder.setScale(1.5,1.5,1.5);
      const model=asset.scene.clone();
      holder.addChild(model);
      root.addChild(holder);
      trees.plant(model,holder,false);
      model.traverse(n=>{if(n instanceof Mesh3D)instances.push(n.geometry);});
    }
    trees.finish();
    assert.equal(instances[0],instances[1]);
    assert.notEqual(instances[0],source[0]);
    const flowers=root.getObjectByName('peach-blossoms');
    assert.equal(flowers.material.alphaMode,'mask');
    assert.equal(flowers.castShadow,true);
    const xyz=flowers.geometry.getAttribute('position').data;
    assert(xyz.every(Number.isFinite));
    assert.equal(xyz.length,2*33*3*4*3);
    for (let i=0;i<xyz.length;i+=3)assert(Math.abs(xyz[i])>4);
    assert.equal(new Set(owned).size,4);
    for (const resource of owned) resource.dispose();
    assert(!source[0].isDisposed);
    assert.deepEqual(source[0].index.data,ids);
  } finally {asset.dispose();}
});

test('static details and light shafts share two bounded scene draws without changing gameplay geometry',()=>{
  for(const name of ['county','peach','bamboo','snow','palace','pass','depot','citadel']){
    const {layout,look,place}=describePlace(name);
    const before=structuredClone({layout,place});
    for(const tier of ['low','medium','high']){
      const ground=horizonDetail(name,tier);
      const start=ground.positions.length;
      groundCover(ground,name,layout,tier);
      const haze=valleyMist(name,look,layout);
      fieldLight(haze,name,look,layout);
      for(const [mesh,stride,max] of [[ground,3,11500],[haze,4,2050]]){
        const n=mesh.positions.length/3;
        assert.equal(mesh.colors.length,stride*n);
        assert(mesh.positions.every(Number.isFinite));
        assert(mesh.colors.every(c=>Number.isFinite(c)&&c>=0&&c<=1));
        assert(mesh.indices.every(j=>Number.isInteger(j)&&j>=0&&j<n));
        assert(mesh.indices.length<=max*3);
        assert(n<65535);
      }
      if(name==='peach'){
        let bank=Infinity;
        for(let i=start;i<ground.positions.length;i+=3){
          const [x,y,z]=ground.positions.slice(i,i+3);
          if (y===.019) bank=Math.min(bank,Math.hypot(x,z));
        }
        assert(Number.isFinite(bank) && bank>place.radius);
      }
    }
    assert.deepEqual({layout,place},before);
  }
});
