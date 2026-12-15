import '../vendor/node-register.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { registerHooks, createRequire } from 'node:module';
import { test } from 'node:test';
import { decodeSubmap } from '../src/kys-formats.mjs';
import { unpackFlatZip } from '../browser/pack-zip.mjs';
import { submapBuildingKind } from '../web/jyx2/scene/submap-layout.mjs';

const { loadGltf3D } = await import('@egret/engine/world3d');
const { createNativeSubmapScenery } = await import('../web/jyx2/scene/native-submap-scenery.mjs');
const { createCourtIdentity } = await import('../web/jyx2/scene/court-identity.mjs');
const { createDetailBatch } = await import('../web/jyx2/scene/dream-craft.mjs');
const { submapElevation } = await import('../web/jyx2/scene/native-submap-terrain.mjs');
const file = path => readFile(new URL('../'+path,import.meta.url));

// Only the initial save is unpacked, entirely inside the decoder's memory.
async function originalScenes() {
  const decoder = new URL('../browser/vendor/sevenzip-wasm/sevenzip-wasm.js',import.meta.url);
  const hook = registerHooks({
    load(url,context,next) {
      return next(url, url===decoder.href ? {...context,format:'commonjs'} : context);
    },
  });
  let seven;
  try {
    seven = createRequire(import.meta.url)('../browser/vendor/sevenzip-wasm/sevenzip-wasm.js');
  } finally {
    hook.deregister();
  }
  const zip = await seven({ print() {} });
  zip.FS.writeFile('/game.7z',await file('data/jy-original.7z'));
  assert.equal(zip.callMain(['x','-bd','-y','/game.7z','game/save/0.zip']),0);
  const pack = unpackFlatZip(zip.FS.readFile('/game/save/0.zip'));
  const names = {11:'光明頂',18:'古墓',19:'重陽宮',26:'黑木崖',27:'嵩山派',28:'少林寺',
    33:'峨嵋派',36:'青城派',43:'武當派',57:'華山派',75:'桃花島'};
  return id => ({id,name:names[id],...decodeSubmap(pack.get('s1.grp'),pack.get('d1.grp'),id)});
}

async function setup(t) {
  const media = globalThis.matchMedia;
  globalThis.matchMedia = () => ({matches:true});
  const kits = [];
  let scenery;
  t.after(() => {
    scenery?.dispose();
    for (const kit of kits) kit.dispose();
    if (media) globalThis.matchMedia = media;
    else delete globalThis.matchMedia;
  });
  for (const name of ['submap-kit','world-scenery-detail','submap-garden']) {
    kits.push(await loadGltf3D(await file('web/jyx2/scene/'+name+'.glb'),{
      decodeImage: () => ({width:1,height:1,data:new Uint8Array([255,255,255,255])}),
    }));
  }
  scenery = createNativeSubmapScenery(kits,{});
  return scenery;
}

const fittings = scene => scene.root.getObjectByName('Courtyard fittings');
const positions = mesh => mesh.geometry.getAttribute('position').data;

function checkMesh(mesh) {
  assert.equal(mesh.pickable,false);
  assert.equal(mesh.castShadow,false);
  assert.equal(mesh.material.vertexColors,true);
  assert.equal(mesh.material.side,'double');
  const g=mesh.geometry, p=positions(mesh), ix=g.index.data;
  for (const name of ['position','normal','color']) {
    const data=g.getAttribute(name).data;
    assert.equal(data.length,3*g.vertexCount);
    assert.ok(data.every(Number.isFinite));
    if (name==='color') assert.ok(data.every(c=>c>=0 && c<=1));
  }
  assert.equal(ix.length,g.drawCount);
  assert.ok(ix.every(i=>i<g.vertexCount));
  for (let i=0;i<ix.length;i+=3) {
    const a=ix[i]*3, c=ix[i+1]*3, d=ix[i+2]*3;
    const x=p[c]-p[a], y=p[c+1]-p[a+1], z=p[c+2]-p[a+2];
    const u=p[d]-p[a], v=p[d+1]-p[a+1], w=p[d+2]-p[a+2];
    assert.ok(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-8);
  }
}

// Subtract the standard fittings on the same tiles. Every added vertex must
// stay over an eligible support, including the tips of the flowers and rails.
function mounts(map,mesh,base) {
  const p=positions(mesh), result=new Map(), l=map.layers;
  for (let i=0;i<p.length;i+=3) {
    if (base.has(p.subarray(i,i+3).join())) continue;
    const x=Math.round(p[i]), z=Math.round(p[i+2]), index=x+z*map.width;
    const kind=submapBuildingKind(l.building[index]/2), label=map.id+' at '+x+','+z;
    assert.ok(['pillar','cabinet','table','timber-wall','stone-wall','screen','brick-wall','plaster-wall'].includes(kind),label);
    assert.equal(l.eventIndex[index],-1,label);
    assert.equal(l.decoration[index],0,label);
    const h=p[i+1]-submapElevation(l.buildingHeight[index]);
    assert.ok(h>0 && h<2.82,label);
    const key=x+','+z;
    result.set(key,Math.min(result.get(key)??Infinity,h));
  }
  return result;
}

test('original halls share the fittings draw, stay on their supports and release on rebuild',async t=>{
  const scene=await originalScenes(), scenery=await setup(t);
  const landmarks = {
    28:['13,30','13,24','12,27','19,25'], 43:['13,27','14,28','14,29','20,24'],
    57:['14,24','18,24','20,24','19,25'], 33:['26,29','26,25','28,22','35,22'],
  };
  for (const id of [28,43,57,33,11,18,19,26,27,36,75]) {
    const map=scene(id), original=structuredClone(map);
    scenery.setMap({...map,blendOutdoorGround:true});
    const old=fittings(scenery), base=new Set();
    const previous=old?.geometry.drawCount??0;
    if (old) {
      const p=positions(old);
      for (let i=0;i<p.length;i+=3) base.add(p.subarray(i,i+3).join());
    }
    const children=scenery.blockers.children.length;
    scenery.setMap(map);
    if (old) assert.ok(old.geometry.isDisposed && old.material.isDisposed);
    assert.equal(scenery.blockers.children.length,children);
    const mesh=fittings(scenery);
    checkMesh(mesh);
    const added=(mesh.geometry.drawCount-previous)/3;
    assert.ok(added>0 && added<6000,id+' added '+added+' triangles');
    assert.equal(mesh.parent.children.filter(m=>m.name===mesh.name).length,1);
    const supports=mounts(map,mesh,base);
    for (const key of landmarks[id]??[]) assert.ok(supports.has(key),id+' missing '+key);
    for (const [key,h] of supports) {
      const [x,z]=key.split(',').map(Number);
      const kind=submapBuildingKind(map.layers.building[z*map.width+x]/2);
      if (kind==='table' || kind==='cabinet') assert.ok(Math.abs(h-(kind==='table' ? .87 : 1.4))<1e-5,key);
    }
    const revision=scenery.layoutRevision;
    scenery.setMap(original);
    scenery.updateWind(1100);
    assert.equal(scenery.windActive,false);
    assert.equal(scenery.layoutRevision,revision);
    assert.equal(fittings(scenery),mesh);
    assert.deepEqual(map,original);
    if (landmarks[id]) {
      const [x,z]=landmarks[id][1].split(',').map(Number);
      const changed=structuredClone(original);
      changed.layers.building[z*map.width+x]=0;
      let releases=0;
      for (const r of [mesh.geometry,mesh.material]) r.onDispose(()=>releases++);
      scenery.setMap(changed);
      assert.equal(scenery.layoutRevision,revision+1);
      assert.equal(releases,2);
      assert.ok(!mesh.parent);
      assert.ok(fittings(scenery).geometry.drawCount<mesh.geometry.drawCount);
    }
  }
  const mesh=fittings(scenery);
  let released=0;
  for (const r of [mesh.geometry,mesh.material]) r.onDispose(()=>released++);
  scenery.dispose();
  scenery.dispose();
  assert.equal(released,2);
  assert.ok(!mesh.parent);
});

test('a missing bay drops the whole painting and unrelated scenes are excluded',()=>{
  const width=24, n=width*30;
  const layers={building:new Int16Array(n),decoration:new Int16Array(n)};
  const map={width,height:30,id:57,layers};
  for (const id of [0,1,51,61,70]) assert.equal(createCourtIdentity({...map,id},{}),undefined);
  const bays=Array.from({length:5},(_,i)=>({x:14+i,y:24,yWorld:0,h:1.51,d:.45,angle:0}));
  for (const p of bays) layers.building[p.y*width+p.x]=2190;
  const build=(empty=true)=>{
    const batch=createDetailBatch();
    createCourtIdentity(map,batch).finish(new Map([['masonry',bays]]));
    assert.equal(batch.empty,empty);
  };
  build(false);
  bays[2].angle=Math.PI/2;
  build();
  bays[2].angle=0;
  bays[2].yWorld=.2;
  build();
  bays[2].yWorld=0;
  layers.decoration[24*width+15]=4816;
  build();
  layers.decoration.fill(0);
  bays.splice(2,1);
  build();
});
