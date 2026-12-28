import '../vendor/node-register.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { openHostedStore } from '../tools/hosted-store.mjs';
import { unpackFlatZip } from '../browser/pack-zip.mjs';
import { decodeSubmap } from '../src/kys-formats.mjs';
import { addStoryEnsemble } from '../web/jyx2/scene/story-ensemble.mjs';
import { submapStoryActor, submapModelKey, storyStrips } from '../web/jyx2/scene/story-cast.mjs';
import { placeStyle, sunlightAt } from '../web/jyx2/scene/place-style.mjs';
import { dreamRole } from '../web/jyx2/actors/dream-roles.mjs';

const { loadDreamActor }=await import('../web/jyx2/actors/dream-loader.mjs');
const { loadGltf3D }=await import('@egret/engine/world3d');
const { createNativeSubmapScenery }=await import('../web/jyx2/scene/native-submap-scenery.mjs');
const store=await openHostedStore();
const pack=unpackFlatZip(await store.read('save/0.zip'));
const original=id=>({id,...decodeSubmap(pack.get('s1.grp'),pack.get('d1.grp'),id)});
const file=path=>readFile(new URL('../web/jyx2/'+path,import.meta.url));

test('84 original layouts keep their cells, build furniture and release geometry', async t=>{
  const media=globalThis.matchMedia;
  globalThis.matchMedia=()=>({matches:true});
  const kits=[];
  let scenery;
  t.after(()=>{
    scenery?.dispose();
    for (const kit of kits) kit.dispose();
    if (media) globalThis.matchMedia=media; else delete globalThis.matchMedia;
  });
  for (const name of ['submap-kit','world-scenery-detail','submap-garden']) {
    kits.push(await loadGltf3D(await file('scene/'+name+'.glb'),{
      decodeImage:()=>({width:1,height:1,data:new Uint8Array([255,255,255,255])}),
    }));
  }
  scenery=createNativeSubmapScenery(kits,{});
  const climates=new Set(), motifs=new Set();
  for (let id=0;id<84;id++) {
    const map=original(id), layers=structuredClone(map.layers);
    const style=placeStyle(id);
    assert.equal(style.id,id);
    climates.add(style.climate);
    if (style.motif) motifs.add(style.motif);
    assert.ok(sunlightAt(id,false).every(Number.isFinite));
    scenery.setMap(map);
    assert.deepEqual(map.layers,layers);
    const mesh=scenery.root.getObjectByName('Courtyard fittings');
    if(mesh)assert.ok(mesh.geometry.getAttribute('position').data.every(Number.isFinite));
  }
  assert.ok(climates.size>=9 && motifs.size>=10);
});

test('each added costume is backed by a save event or an explicit script picture', async t=>{
  const rows=[];
  addStoryEnsemble(rows);
  const changes=new Set(), defaults=new Set(), decode=new TextDecoder();
  for(const path of store.paths) {
    if(!/event-cifa\/\d+\.cifa$/.test(path))continue;
    const source=decode.decode(await store.read(path));
    for(const [,args] of source.matchAll(/\bModifyEvent\(([^()]+)\)/g)) {
      const [scene,slot,,,,,,picture]=args.split(',').map(Number);
      if(picture>0) changes.add([scene,slot,picture].join('/'));
    }
  }
  for(let id=0;id<84;id++) {
    for(const [slot,e] of original(id).events.entries()) defaults.add([id,slot,e.currentPic].join('/'));
  }
  let count=0;
  for(const [id,slot,first,last,pose] of rows) {
    const key=[id,slot,first].join('/');
    if(defaults.has(key)) count++;
    else assert.ok([key,[-2,slot,first].join('/'),[-2,-2,first].join('/')].some(k=>changes.has(k)),key);
    assert.ok(first<=last && pose.direction>=0 && pose.direction<=3,key);
    assert.equal(submapStoryActor(id,slot,first).role,pose.role);
    assert.ok(dreamRole(submapModelKey(pose.role)) || ['troop-99','troop-101','troop-102'].includes(pose.role),key);
  }
  t.diagnostic(rows.length+' added placements including '+count+' initial events across '+new Set(rows.map(row=>row[0])).size+' scenes');
  assert.equal(submapStoryActor(42,1,6548),undefined);
  assert.equal(submapStoryActor(13,0,5448),undefined);
  assert.equal(submapStoryActor(43,4,5380)?.role,5);
  assert.equal(submapStoryActor(43,4,-1),undefined);
  assert.equal(submapModelKey(submapStoryActor(43,1,5388).role),'actors/troop-76');
  assert.equal(submapModelKey(submapStoryActor(52,2,6298).role),'actors/story-76');
  const events=original(58).events;
  const strips=storyStrips(58,events,new Map([[20,true]]));
  assert.deepEqual([...strips()],[9,11]);
  events[10].currentPic=-1;
  assert.equal(strips().size,0);
});

test('14 extra field-only models retain portrait identities and have animated rigs',async()=>{
  const {portraits}=JSON.parse(await file('portraits/manifest.json'));
  const ids=[30,39,40,41,42,52,66,72,75,89,108,110,112,113];
  const keys=new Set();
  for(const id of ids) {
    const key=submapModelKey(id===89?'troop-89':id);
    keys.add(key);
    assert.equal(dreamRole(key).name,portraits.find(p=>p.headId===id)?.name);
    const actor=await loadDreamActor(key);
    try {
      assert.ok(!actor.reserve,key);
      assert.ok(actor.animations.some(a=>a.name==='idle'&&a.duration>0));
    } finally { actor.dispose(); }
  }
  assert.equal(keys.size,14);
});
