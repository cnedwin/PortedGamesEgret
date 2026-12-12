import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import '../vendor/node-register.mjs';
import {createGame} from '../src/sim/game.mjs';
import {save,load,KEY} from '../src/saves.mjs';
import {campaigns,fittingRoom,HERO_FILES,ACTIVE_ORIGIN} from '../src/origins.mjs';

function storage(){
  const map=new Map();
  return {persistent:true,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
}
test('preview and selection preserve the original slot and its stale-tab guard',()=>{
  const raw=storage(),veteran=createGame(722);
  assert.ok(save(raw,veteran,{}));
  const original=raw.getItem(KEY);
  const a=campaigns(raw);
  assert.equal(a.current(),0);
  assert.equal(a.read(0).state.seed,722);
  for(const i of [1,2,3]){
    const other=createGame(100+i,a.read(i).profile);
    assert.equal(other.profile.origin,i);
    assert.equal(a.select(i),true);
    assert.ok(save(a.slots[i],other,{}));
    assert.equal(raw.getItem(KEY),original);
    assert.equal(campaigns(raw).current(),i);
  }
  const b=campaigns(raw);
  for(const i of [1,2,3])assert.equal(b.read(i).state.seed,100+i);
  const external={...raw};
  load(external);
  assert.ok(save(external,createGame(900),{}));
  assert.ok(a.summaries(0,veteran,true).every(Boolean));
  assert.equal(save(a.slots[0],veteran,{}),false);
  assert.equal(load(external).state.seed,900);
  raw.setItem(ACTIVE_ORIGIN,'9');
  assert.equal(b.current(),0);
  assert.equal(b.select(5),false);
});

test('the title has exactly one visible hero after rapid switching, cancel, retry and late completion',async()=>{
  const live=new Set(),requests=[];
  function model(i){
    const m={i,visible:false,dispose(){assert.ok(live.delete(m))}};
    live.add(m);
    return m;
  }
  let visible=model(0);
  visible.visible=true;
  const room=fittingRoom(visible,0,(i,signal)=>new Promise((resolve,reject)=>requests.push({ok:()=>resolve(model(i)),reject,signal})),(m,keep)=>{
    if(keep)visible.visible=false;else visible.dispose();
    visible=m;m.visible=true;
  });
  const check=(id,count=1)=>{
    assert.deepEqual([...live].filter(m=>m.visible).map(m=>m.i),[id]);
    assert.equal(live.size,count);
  };
  const stale=room.tryOn(1),fresh=room.tryOn(2);
  assert.ok(requests[0].signal.aborted&&!requests[1].signal.aborted);
  assert.equal(room.accept(2),false);
  requests[1].ok();await fresh;check(2,2);
  requests[0].ok();await stale;check(2,2);
  room.cancel();check(0);
  const failed=room.tryOn(3);
  requests[2].reject(Error('offline'));await failed;check(0);
  assert.equal(room.status.originError,true);
  const retry=room.tryOn(3);
  requests[3].ok();await retry;
  assert.equal(room.accept(3),true);check(3);
  const last=room.tryOn(1);
  room.dispose();visible.dispose();
  assert.ok(requests[4].signal.aborted);
  requests[4].ok();await last;
  assert.equal(live.size,0);
});

// The body lives in the left two thirds of the atlas. The upper-right
// rectangle wraps a single skull, with a seam behind the head and +X forward.
function checkHead(geometry,file){
  const pos=geometry.getAttribute('position').data,uv=geometry.getAttribute('uv').data;
  const rings=new Map();
  let collar=-Infinity,chin=Infinity;
  for(let i=0;i<pos.length/3;i++){
    const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],u=uv[i*2],v=uv[i*2+1];
    if(u<=2/3+1e-6){collar=Math.max(collar,y);continue}
    if(v>724/1536+1e-6)continue;
    if(!rings.has(v))rings.set(v,[]);
    rings.get(v).push({u,x,y,z});
    chin=Math.min(chin,y);
  }
  assert.ok(Number.isFinite(collar)&&collar<chin,file+' retains body geometry above the chin');
  assert.equal(rings.size,68,file);
  for(const [v,row] of rings){
    row.sort((a,b)=>a.u-b.u);
    assert.equal(row.length,69,file);
    const start=row[0],end=row.at(-1);
    assert.ok(Math.hypot(start.x-end.x,start.y-end.y,start.z-end.z)<1e-6,file+' open skull seam');
    if(v>.19&&v<.36){
      const front=row[34].x;
      assert.ok(front-start.x>.06,file+' reversed face');
      for(let k=1;k<=10;k++){
        assert.ok(row[k].x>row[k-1].x&&row[68-k].x>row[69-k].x,file+' uneven rear contour');
      }
    }
  }
}

test('one fully skinned hero at a time in the Egret scene with relaxed, symmetrical bind arms',async()=>{
  const {Scene3D,loadGltf3D}=await import('@egret/engine/world3d');
  const {bindHero}=await import('../src/actors/wuzu.mjs');
  const {createActors}=await import('../src/actors.mjs');
  const scene=new Scene3D(),actors=createActors(scene,{low:true});
  const initial=scene.children.length;
  const s=createGame(722);
  async function get(i){
    const asset=await loadGltf3D(await readFile(new URL('../'+HERO_FILES[i],import.meta.url)),{
      decodeImage:async()=>({width:1,height:1,data:new Uint8Array([255,255,255,255])})
    });
    if(i){
      const meshes=[];
      asset.scene.traverse(n=>{if(n.geometry)meshes.push(n)});
      assert.equal(meshes.length,1,HERO_FILES[i]);
      checkHead(meshes[0].geometry,HERO_FILES[i]);
    }
    const model=bindHero(scene,asset);
    model.update(s.player,1/60,{title:true,profile:s.profile});
    scene.updateWorldMatrices();
    for(const side of ['Right','Left']){
      const pos=k=>asset.scene.getObjectByName('mixamorig:'+side+k).getWorldPosition();
      assert.ok(pos('Arm')[1]-pos('Hand')[1]>.45,HERO_FILES[i]);
    }
    return model;
  }
  const first=await get(0);
  actors.setHero(first);
  const room=fittingRoom(first,0,get,actors.setHero);
  try{
    for(const i of [2,1,3,0]){
      await room.tryOn(i);assert.equal(room.status.originError,false);
      assert.equal(scene.children.length,initial+1);
      assert.ok(room.accept(i));
      assert.equal(scene.children.length,initial+1);
    }
    await room.tryOn(3);
    room.cancel();
    assert.equal(scene.children.length,initial+1);
  }finally{room.dispose();actors.dispose()}
  assert.equal(scene.children.length,0);
});
