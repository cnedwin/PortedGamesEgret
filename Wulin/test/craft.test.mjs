import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';
register('../tools/egret-resolve.mjs', import.meta.url);
const {createBuilding,STYLES,updateLanterns} = await import('../src/view/buildings.mjs');
const {batchSeatBuilding} = await import('../src/view/seat-batches.mjs');
const {joinery,glaze} = await import('../src/view/craft.mjs');

function meshes(root) {
  const all=[];
  root.traverse(node=>{if(node.geometry)all.push(node);});
  return all;
}

test('seat materials keep aligned, bounded shared maps, independent of realm styling',()=>{
  const wood=joinery(),tile=glaze();
  const maps=[wood.map,wood.normalMap,wood.metallicRoughnessMap,tile.map,tile.normalMap];
  assert.ok(maps.every(map=>map.mipmaps));
  assert.equal(maps.reduce((bytes,map)=>bytes+map.source.data.byteLength,0),512*1024);
  const mr=wood.metallicRoughnessMap.source;
  const sample=(x,y,c)=>mr.data[(y*mr.width+x)*4+c];
  assert.equal(sample(96,32,2),0);
  assert.ok(sample(160,32,2)>70);
  assert.ok(sample(160,32,1)<sample(96,32,1));
  assert.ok(meshes(createBuilding('hall',1,'shaolin')).every(m=>!maps.includes(m.material.map)));
});

test('shared lamp and window light follows dusk without recolouring the realm',()=>{
  const seat=createBuilding('hall',1,'shaolin','low');
  const gate=createBuilding('gate',1,'shaolin','low');
  assert.equal(seat.lanterns.length,2);
  assert.equal(gate.lanterns.length,2);
  assert.deepEqual(createBuilding('cell',1,'shaolin','low').lanterns,[]);
  const lights=node=>meshes(node).find(m=>!m.castShadow).material;
  const local=lights(seat),realm=lights(createBuilding('hall',1,'shaolin'));
  assert.equal(local,lights(gate));
  assert.equal(local.map,joinery().map);
  const original=realm.color.slice();
  updateLanterns(12);const day=local.color.slice();
  updateLanterns(21);
  assert.ok(local.color[0]>day[0] && local.color[2]<day[2]);
  assert.deepEqual(original,realm.color);
  updateLanterns(12);assert.deepEqual(day,local.color);
});

test('all school halls retain at most three opaque batches for roofs, frame and light',()=>{
  for(const id of Object.keys(STYLES)) for(const level of [1,4]) {
    const parts=meshes(batchSeatBuilding(createBuilding('hall',level,id,'low')));
    assert.ok(parts.length<=3,id);
    assert.ok(parts.some(m=>m.material===joinery()));
    for(const part of parts){
      assert.equal(part.material.alphaMode,'opaque');
      const uv=part.geometry.getAttribute('uv').data;
      assert.ok(uv.every(Number.isFinite));
      if(part.material.map===joinery().map)assert.ok(uv.every(v=>v>0&&v<1));
    }
  }
});
