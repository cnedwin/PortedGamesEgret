import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile, readdir } from 'node:fs/promises';
import { openHostedStore } from '../tools/hosted-store.mjs';
import { checkGroup, groupFile, parseHostedIndex, sha256, createGroupStore } from '../browser/group-store.mjs';
import { createPackData } from '../browser/pack-data.mjs';
import { createPackFetch } from '../browser/pack-api.mjs';
import { unpackFlatZip } from '../browser/pack-zip.mjs';

const base = new URL('../data/', import.meta.url);
const bytes = path => readFile(new URL(path,base));
const index = await parseHostedIndex(await bytes('full-game.json'));
const identity = 'af6ebc58e4d45393346858a429bbb95eb2526416838c535b3bb846d3dd9313bb';
const sourceTree = 'b4eb6f6bd0d18429814b243a0adb109eba1a3422ee25fea7c6ef45f0ffc6338b';

test('each original file matches the frozen 4in1 tree, with narrowly documented desktop-only exclusions', async () => {
  const store = await openHostedStore();
  const { excluded } = JSON.parse(await readFile(new URL('../tools/hosted-exclusions.json', import.meta.url)));
  assert.equal(store.paths.length,1579);
  assert.equal(excluded.length,85);
  const tree = excluded.map(({ path,bytes,sha256 }) => {
    assert.match(path,/^resource\/(?:cloud|title)\/(?:\d+(?:_\d+| - 副本)?\.png|index\.(?:ka|txt))$/);
    assert.doesNotMatch(path,/\/title\/(?:203|205)\.png$/);
    return [path,bytes,sha256];
  });
  let size = 0;
  for (const path of store.paths) {
    const data = await store.read(path);
    size += data.byteLength;
    tree.push([path,data.byteLength,await sha256(data)]);
  }
  assert.equal(await sha256(Buffer.from(JSON.stringify(tree.sort()))),sourceTree);
  assert.equal(size,index.bytes);
  assert.equal(await sha256(await store.read('save/0.zip')),identity);
  assert.equal(await store.read('../save/0.zip'),undefined);
  assert.deepEqual((await readdir(new URL('groups/',base))).sort(),
    Object.entries(index.groups).map(([name,group])=>groupFile(name,group)).sort());
  assert.equal(store.stats().pending,0);
  assert(store.stats().resident<=8*1024**2);
});

test('initial APIs require one core group and no archive or SQLite startup, training and world are deferred', async t => {
  t.mock.method(globalThis,'fetch',()=>{throw Error('unexpected external fetch');});
  const reads = [];
  const store = await openHostedStore({ onRead:name=>reads.push(name) });
  const data = await createPackData(store,{lazy:true});
  const serve = await createPackFetch(store,data);
  assert.equal((await (await serve('/api/start')).json()).saveIdentity,identity);
  const catalog = await (await serve('/api/catalog')).json();
  assert.equal(catalog.sceneIds.length,84);
  assert.equal(catalog.eventIds.length,994);
  assert.deepEqual([catalog.roles.length,catalog.magics.length,catalog.items.length,catalog.shops.length,data.count],[320,93,200,5,140]);
  for (const path of ['/api/scenes','/api/scene/70','/api/event/691','/api/event/692']) assert.equal((await serve(path)).status,200);
  assert.deepEqual(reads,['core']);
  assert.equal((await serve('/api/art/smap')).status,200);
  assert.equal((await serve('/art/smap/2501.png')).status,200);
  assert.deepEqual(reads,['core','interior-index','shared-rooms']);
  assert.equal((await serve('/api/battle/48?party=0')).status,200);
  assert(reads.includes('battlefields'));
  assert(!reads.includes('world'));
  assert.equal((await serve('/api/world')).status,200);
  assert(reads.includes('world'));
  assert(!reads.includes('world-art'));
});

test('all streamed interior frames, anchors and order are identical to the original ZIP API', async () => {
  const store = await openHostedStore();
  const streamed = await store.tiles();
  const original = await store.read('resource/smap.zip');
  const archive = unpackFlatZip(original);
  const data = await createPackData(store,{lazy:true});
  const legacy = await createPackFetch({ paths:store.paths,read:key=>key==='resource/smap.zip'?original:store.read(key) },data);
  const ids = await (await legacy('/api/art/smap')).json();
  assert.deepEqual([...streamed.files.keys()],ids);
  for (const id of ids) {
    const response = await legacy('/art/smap/'+id+'.png');
    assert.equal(response.status,200);
    const {dx,dy} = streamed.offsets.get(id);
    assert.deepEqual([dx,dy],[Number(response.headers.get('x-kys-anchor-x')),Number(response.headers.get('x-kys-anchor-y'))]);
    const image = await streamed.image(id);
    assert.deepEqual(image,new Uint8Array(await response.arrayBuffer()));
    assert(archive.has(id+'.png') || archive.has(id+'_0.png'));
  }
});

test('precomputed records match the live SQLite 4in1 import path for every scene and battle', async t => {
  t.mock.method(globalThis,'fetch',async url=>new Response(await readFile(url)));
  const store = await openHostedStore();
  const prepared = await createPackData(store);
  const imported = await createPackData({ read:store.read });
  for (const key of ['roles','magics','items','shops','config','base','world','saveIdentity','inventory','party','scenes']) {
    assert.deepEqual(prepared[key],imported[key],key);
  }
  for (let id=0;id<84;id++) assert.deepEqual(prepared.loadScene(id),imported.loadScene(id),'scene '+id);
  for (let id=0;id<140;id++) assert.deepEqual(await prepared.loadBattle(id),await imported.loadBattle(id),'battle '+id);
});

test('group loading bounds parallel requests, coalesces duplicate reads and retries a cancelled speculative load', async () => {
  let high=0, active=0, calls=0;
  const store = createGroupStore(index, async (group,options)=>{
    high=Math.max(high,++active);
    calls++;
    try {
      await new Promise(resolve=>setImmediate(resolve));
      options?.signal?.throwIfAborted();
      const data=await bytes('groups/'+groupFile(group.name,group));
      assert(await checkGroup(data,group));
      return data;
    } finally { active--; }
  });
  const control=new AbortController();
  const speculative=store.warm('world',{signal:control.signal});
  const needed=store.read('resource/earth.002');
  control.abort();
  await assert.rejects(speculative,{name:'AbortError'});
  assert.equal((await needed).length,480*480*2);
  assert.equal(calls,2);
  await Promise.all(Array.from({length:50},()=>store.read('save/0.zip')));
  assert.equal(calls,3);
  await Promise.all(Object.keys(index.groups).slice(0,15).map(name=>store.warm(name)));
  assert.equal(high,3);
  assert.equal(store.stats().active,0);
});
