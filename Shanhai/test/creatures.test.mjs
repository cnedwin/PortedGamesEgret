import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {setImmediate as turn} from 'node:timers/promises';
import {creatureLibrary,species} from '../src/creature-library.mjs';
import {collection,collectibles,collectibleIds} from '../src/actors/collection.mjs';
import {createGame} from '../src/sim/game.mjs';
import {createTrial} from '../src/sim/trial.mjs';
import {creatureBytes} from '../src/model-url.mjs';

test('creature transport finishes once and checks both declared and decoded sizes',async t=>{
  const signal=new AbortController().signal;
  const read=()=>creatureBytes('guard.glb',{signal,maxBytes:3});
  const request=t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(url,'guard.glb');
    assert.equal(options.signal,signal);
    return new Response(Uint8Array.of(5,3,1));
  });
  assert.deepEqual(await read(),Uint8Array.of(5,3,1));
  assert.equal(request.mock.callCount(),1);
  request.mock.mockImplementation(async()=>new Response('x',{headers:{'Content-Length':'4'}}));
  await assert.rejects(read,/size limit/);
  request.mock.mockImplementation(async()=>new Response('xxxx'));
  await assert.rejects(read,/Invalid creature size/);
  request.mock.mockImplementation(async()=>new Response(null,{status:503}));
  await assert.rejects(read,/HTTP 503/);
});

test('a cancelled creature never reaches the decoder even if its response completes',async t=>{
  const controller=new AbortController();
  const request=t.mock.method(globalThis,'fetch',async()=>{
    controller.abort();
    return new Response('glb');
  });
  const read=()=>creatureBytes('guard.glb',{signal:controller.signal,maxBytes:3});
  await assert.rejects(read,{name:'AbortError'});
  await assert.rejects(read,{name:'AbortError'});
  assert.equal(request.mock.callCount(),1);
});

test('each chapter has four unique guardians without replacing trial skins',()=>{
  assert.equal(collectibleIds.length,36);
  const ids=new Set(species);
  assert.equal(collectibles({chapter:1}),undefined);
  for(let chapter=2;chapter<=10;chapter++){
    const rows=collectibles({chapter});
    assert.deepEqual(Object.keys(rows).sort(),['fish','kui','turtle','wing']);
    assert.equal(collectibles({chapter,trial:true}),undefined);
    for(const id of Object.values(rows)){
      assert.ok(!ids.has(id),id);
      ids.add(id);
    }
  }
});

test('a saved fight gets first priority, two decodes at most and one automatic retry',async()=>{
  const state=createGame();
  const boss=state.enemies.find(e=>e.kind==='kui');
  Object.assign(state.player,{x:boss.x,z:boss.z});
  const requested=[],installed=[];
  let active=0,peak=0;
  const lib=creatureLibrary(async k=>{
    requested.push(k);
    peak=Math.max(++active,peak);
    await turn();
    active--;
    if(k==='fish'||(k==='grunt'&&requested.filter(n=>n===k).length===1))throw Error('network');
    return k;
  },(k,model)=>{assert.equal(k,model);installed.push(k)});
  lib.request(state);
  assert.deepEqual(requested,['kui']);
  lib.request(state,true);
  lib.request(state,true);
  for(let i=0;i<12;i++)await turn();
  assert.equal(peak,2);
  assert.deepEqual(installed.slice().sort(),species.filter(k=>k!=='fish').sort());
  assert.deepEqual(lib.info().failed,['fish']);
  assert.deepEqual(lib.info().retried.sort(),['fish','grunt']);
  assert.equal(requested.length,species.length+2);
  lib.dispose();
});

test('leaving during decode releases late assets and never starts another download',async()=>{
  const signals=[];
  let freed=0;
  const lib=creatureLibrary(async (kind,{signal})=>{
    signals.push(signal);await turn();
    return {dispose(){freed++}};
  },()=>assert.fail('late install'));
  lib.request(createGame(),true);
  lib.dispose();await turn();
  assert.equal(signals.length,2);
  assert.ok(signals.every(s=>s.aborted));
  assert.equal(freed,2);
  assert.deepEqual(lib.info().ready,[]);
});

for(const kind of [...species,...collectibleIds])test('embedded PBR skin and normalized weights for '+kind,async()=>{
  const path='assets/creatures/'+kind+'.glb';
  const file=f=>readFile(new URL('../'+f,import.meta.url));
  assert.ok(JSON.parse(await file('bundle/manifest.json')).inputs.includes(path));
  const bytes=await file(path);
  const limit=collection[kind]?(collection[kind].kind==='kui'?2.5:2):kind==='kui'?2:1.25;
  assert.ok(bytes.length<limit*1024*1024);
  assert.equal(bytes.toString('ascii',0,4),'glTF');
  assert.equal(bytes.readUInt32LE(8),bytes.length);
  const len=bytes.readUInt32LE(12),start=len+28;
  const g=JSON.parse(bytes.toString('utf8',20,20+len));
  assert.equal(g.buffers.length,1);assert.equal(g.buffers[0].uri,undefined);
  assert.equal(g.meshes.length,1);assert.equal(g.meshes[0].primitives.length,1);
  const p=g.meshes[0].primitives[0],m=g.materials[p.material],br=m.pbrMetallicRoughness;
  for(const t of [br.baseColorTexture,m.normalTexture,br.metallicRoughnessTexture]){
    const image=g.images[g.textures[t.index].source];
    assert.ok(Number.isInteger(image.bufferView)&&!image.uri);
  }
  const n=g.accessors[p.attributes.POSITION].count;
  const joints=g.skins[0].joints;
  assert.ok(joints.length>=8);
  if(kind==='kui')for(const name of ['Jaw','Leg','Hoof','DrumL','DrumR','Mane'])
    assert.ok(joints.some(i=>g.nodes[i].name===name),name);
  function values(name){
    const a=g.accessors[p.attributes[name]],b=g.bufferViews[a.bufferView];
    assert.equal(a.count,n);assert.equal(a.type,'VEC4');
    const C=({5121:Uint8Array,5123:Uint16Array,5126:Float32Array})[a.componentType];
    assert.ok(C&&!b.byteStride);
    const v=new C(bytes.buffer,bytes.byteOffset+start+(a.byteOffset||0)+(b.byteOffset||0),n*4);
    const scale=a.normalized?2**(8*C.BYTES_PER_ELEMENT)-1:1;
    return i=>v[i]/scale;
  }
  const id=values('JOINTS_0'),weight=values('WEIGHTS_0');
  const active=new Set();
  for(let i=0;i<4*n;i+=4){
    let sum=0;
    for(let j=i;j<i+4;j++){
      const w=weight(j),k=id(j);
      assert.ok(k>=0&&k<joints.length&&Number.isInteger(k));
      assert.ok(w>=0&&w<=1);
      if(w>0)active.add(k);
      sum+=w;
    }
    assert.ok(Math.abs(sum-1)<.0001,'vertex '+i/4+' has weight '+sum);
  }
  if(joints.length<20||collection[kind])assert.equal(active.size,joints.length);
});

test('unique skins stream on approach, block only nearby combat and release on chapter switch',async()=>{
  const s=createGame(43);s.chapter=2;s.power=2;
  const boss=s.enemies.find(e=>e.kind==='kui');
  s.enemies=[boss];
  const installs=[],calls=[];
  const lib=creatureLibrary(async id=>{calls.push(id);await turn();return id},
    (id,asset)=>installs.push([id,asset]));
  try{
    lib.request(s,true);
    for(let i=0;i<8;i++)await turn();
    assert.ok(!calls.includes('gudiao'));
    assert.ok(!calls.includes('fish')&&!calls.includes('wing'));
    assert.equal(lib.blocking(s),false);
    Object.assign(s.player,{x:boss.x,z:boss.z});
    assert.equal(lib.blocking(s),true);
    assert.equal(calls.at(-1),'gudiao');
    await turn();
    assert.ok(lib.info().ready.includes('gudiao'));
    assert.equal(lib.blocking(s),false);
    lib.request({...s,trial:true});
    assert.ok(!lib.info().ready.includes('gudiao'));
    assert.deepEqual(installs.at(-1),['gudiao',null]);
  }finally{lib.dispose()}
});

test('switching realms and entering trials retains only common troops and current guardians',async()=>{
  const campaign=createGame(12),next=createGame(23,{clears:1},2),trial=createTrial(3);
  const installed=new Set(),loads=[];
  const lib=creatureLibrary(async kind=>{loads.push(kind);return kind},(id,asset)=>{
    if(asset)installed.add(id);else installed.delete(id);
  });
  const shared=['grunt','archer','brute'];
  try{
    lib.request(campaign,true);await turn();
    assert.deepEqual(installed,new Set(species));
    lib.request(next,true);await turn();
    for(const e of next.enemies.filter(e=>e.major)){
      Object.assign(next.player,{x:e.x,z:e.z});
      lib.blocking(next);await turn();
    }
    assert.deepEqual(installed,new Set([...shared,...Object.values(collectibles(next))]));
    lib.request(trial);
    assert.equal(lib.blocking(trial),true);
    await turn();
    assert.equal(lib.blocking(trial),false);
    assert.deepEqual(installed,new Set([...shared,'kui']));
    lib.request(campaign,true);await turn();
    assert.deepEqual(installed,new Set(species));
    for(const kind of shared)assert.equal(loads.filter(id=>id===kind).length,1,kind);
    for(const kind of ['turtle','wing','fish','kui'])assert.equal(loads.filter(id=>id===kind).length,2,kind);
  }finally{lib.dispose()}
});

test('returning before cancellation settles discards a late Kui without consuming its retry',async()=>{
  const trial=createTrial(3),next=createGame(23,{clears:1},2);
  let attempts=0,signal,finish,disposed=0,installed=0;
  const lib=creatureLibrary(async (id,options)=>{
    if(id==='kui'){
      if(++attempts===1){
        signal=options.signal;
        await new Promise(resolve=>finish=resolve);
      }else if(attempts===2)throw Error('network');
    }
    return {dispose(){disposed++}};
  },(id,model)=>{if(id==='kui'&&model)installed++});
  try{
    lib.request(trial);
    lib.request(next);
    lib.request(trial);
    assert.ok(signal.aborted);
    assert.equal(lib.blocking(trial),true);
    finish();await turn();
    assert.equal(disposed,1);
    assert.equal(attempts,3);
    assert.equal(installed,1);
    assert.equal(lib.blocking(trial),false);
    assert.equal(lib.degraded,false);
  }finally{lib.dispose();finish?.()}
});

test('a failed boss request pauses combat until the one approved skin is retried',async()=>{
  const s=createGame(43);s.chapter=5;
  const boss=s.enemies.find(e=>e.kind==='kui');
  s.enemies=[boss];s.power=2;
  Object.assign(s.player,{x:boss.x,z:boss.z});
  let attempts=0;
  const lib=creatureLibrary(async id=>{
    await turn();
    if(id==='bifang'&&++attempts<3)throw Error('offline');
    return id;
  },()=>{});
  try{
    lib.request(s,true);
    for(let i=0;i<12;i++){assert.equal(lib.blocking(s),true);await turn()}
    assert.equal(attempts,2);
    assert.equal(lib.degraded,true);
    assert.ok(lib.info().failed.includes('bifang'));
    lib.retry();await turn();
    assert.equal(lib.blocking(s),false);
    assert.equal(lib.degraded,false);
  }finally{lib.dispose()}
});

test('a late chapter decode cannot replace the trial guardian',async()=>{
  const s=createGame(43);s.chapter=2;s.power=2;
  const boss=s.enemies.find(e=>e.kind==='kui');
  s.enemies=[boss];Object.assign(s.player,{x:boss.x,z:boss.z});
  const current=[],evicted=[];
  let finish;
  const lib=creatureLibrary(async id=>{
    if(id==='gudiao')await new Promise(resolve=>finish=resolve);
    return {dispose(){evicted.push(id)}};
  },(id,asset)=>{if(asset)current.push(id)});
  try{
    lib.request(s,true);
    const trial={...s,trial:true};
    lib.request(trial);
    finish();await turn();
    assert.deepEqual(evicted,['gudiao']);
    assert.ok(current.includes('kui')&&!current.includes('gudiao'));
    assert.equal(lib.blocking(trial),false);
    assert.equal(collectibles(trial),undefined);
  }finally{lib.dispose()}
});

async function actorRig(kind){
  await import('../vendor/node-register.mjs');
  const {Scene3D,loadGltf3D}=await import('@egret/engine/world3d');
  const {createActors}=await import('../src/actors.mjs');
  const scene=new Scene3D(),actors=createActors(scene,{low:true});
  const asset=await loadGltf3D(await readFile(new URL('../assets/creatures/'+kind+'.glb',import.meta.url)),{
    decodeImage:async()=>({width:1,height:1,data:new Uint8Array([255,255,255,255])})
  });
  actors.setCreature(kind,asset);
  return {scene,actors};
}

test('evicting first-realm guardians disposes active and pooled meshes and their PBR maps',async()=>{
  for(const kind of ['turtle','wing','fish','kui']){
    const {scene,actors}=await actorRig(kind);
    try{
      const s=createGame(724);
      s.power=2;
      s.enemies=s.enemies.filter(e=>e.kind===kind);
      const [enemy]=s.enemies;
      Object.assign(s.player,{x:enemy.x,z:enemy.z});
      actors.update(s,1/60);
      const root=scene.getObjectByName(kind);
      const resources=[];
      root.traverse(n=>{
        if(n.geometry)resources.push(n.geometry,n.material,n.material.map,n.material.normalMap,n.material.metallicRoughnessMap);
      });
      assert.equal(resources.length,5);
      if(kind!=='kui')actors.update(s,1/60,{inView:()=>false});
      assert.ok(resources.every(r=>!r.isDisposed),kind);
      actors.setCreature(kind,null);
      assert.equal(root.parent,undefined);
      assert.ok(resources.every(r=>r.isDisposed),kind);
    }finally{actors.dispose()}
  }
});

test('every chapter skin articulates in Egret and leaves no actor behind on eviction',async()=>{
  for(const [id,form] of Object.entries(collection)){
    const {scene,actors}=await actorRig(id);
    try{
      const s=createGame(724);s.chapter=form.chapter;s.power=2;
      const e=s.enemies.find(e=>e.kind===form.kind);
      s.enemies=[e];
      Object.assign(e,{x:0,z:s.player.z,angle:.31,phase:2,windupMax:.88});
      let before;
      for(let f=0;f<4;f++){
        s.actionTick=f*7;s.drained=f===2;
        Object.assign(e,{windup:.88-f*.22,hit:f===2?.16:0,attack:f===3?.39:0});
        s.hazards=[{source:e.id,t:e.windup,head:3,ripple:form.chapter===2,echo:f===3}];
        actors.update(s,1/60);scene.updateWorldMatrices();
        const mesh=scene.getObjectByName(id+' skin');
        assert.ok(mesh?.skeleton,id);
        const skeleton=mesh.skeleton;
        skeleton.update(f);
        assert.ok(skeleton.boneMatrices.every(Number.isFinite),id);
        if(!before)before=skeleton.boneMatrices.slice();
        else assert.ok(before.some((v,i)=>Math.abs(skeleton.boneMatrices[i]-v)>1e-4),id);
        if(form.rig==='fox'||form.rig==='hydra')
          assert.equal(skeleton.bones.filter(b=>b.name.startsWith('Branch')).length,9,id);
        if(form.rig==='leopard')
          assert.equal(skeleton.bones.filter(b=>b.name.startsWith('Branch')).length,5,id);
      }
      actors.setCreature(id,null);
      assert.equal(scene.getObjectByName(id+' skin'),undefined,id);
    }finally{actors.dispose()}
  }
});

test('a flank blow bends the rig away from its source while grounding the creature on a single batched shadow',async()=>{
  const {scene,actors}=await actorRig('grunt');
  try{
    const s=createGame(722);
    s.enemies=s.enemies.filter(e=>e.kind==='grunt').slice(0,2);
    const foe=s.enemies[0];
    Object.assign(foe,{angle:0,hit:.17});
    const strike=angle=>{
      actors.emit({type:'hit',id:foe.id,angle,combo:3});
      actors.update(s,0);
      const root=scene.getObjectByName('grunt');
      assert.ok(Math.abs(root.position[0]-foe.x)<.001);
      return root.getObjectByName('mixamorig:Head').getWorldPosition()[0];
    };
    const left=strike(-Math.PI/2),right=strike(Math.PI/2);
    assert.ok(right-left>.18,'head follows direction of incoming hit');
    const contacts=scene.getObjectByName('Foot contacts');
    assert.ok(contacts.isInstanced);
    assert.equal(contacts.count,2);
    actors.update(s,1/60,{inView:()=>false});
    assert.equal(contacts.count,0);
    actors.update(s,1/60);
    assert.equal(contacts.count,2);
  }finally{actors.dispose()}
  assert.equal(scene.children.length,0);
});

test('Kui loads the planted hoof, rises for a ring and lands on the hazard tick',async()=>{
  const {scene,actors}=await actorRig('kui');
  try{
    const s=createGame(722),boss=s.enemies.find(e=>e.kind==='kui');
    Object.assign(s.player,{x:boss.x,z:boss.z});
    Object.assign(boss,{windupMax:1,angle:0});
    s.hazards=[{kind:'ring',duration:1,source:boss.id}];
    const pose=tick=>{
      s.actionTick=tick;
      boss.windup=1-tick/60;
      boss.attack=tick===60?.4:0;
      actors.update(s,1/60);
      const root=scene.getObjectByName('kui');
      const height=name=>root.getObjectByName(name).getWorldPosition()[1];
      return {hoof:height('Hoof'),leg:height('Leg'),head:height('Head')};
    };
    const start=pose(0),load=pose(18),rise=pose(45),land=pose(60);
    assert.ok(load.leg<start.leg-.2&&Math.abs(load.hoof-start.hoof)<.001);
    assert.ok(rise.hoof>start.hoof+.3&&rise.head>load.head+.55);
    assert.ok(Math.abs(land.hoof-start.hoof)<.001&&land.head<rise.head-.65);
    assert.deepEqual(pose(60),land,'hit stop keeps the same pose');
  }finally{actors.dispose()}
});

test('the guard raises both fists for a slam and lowers a shoulder for a lane',async()=>{
  const {scene,actors}=await actorRig('brute');
  try{
    const s=createGame(722),foe=s.enemies.find(e=>e.kind==='brute');
    s.enemies=[foe];
    Object.assign(s.player,{x:foe.x,z:foe.z+3});
    const pose=(kind,moveNo)=>{
      Object.assign(foe,{angle:0,moveNo,windup:.19,windupMax:.9});
      s.hazards=[{kind,source:foe.id,duration:.9}];
      actors.update(s,1/60);
      const root=scene.getObjectByName('brute');
      const point=name=>root.getObjectByName('mixamorig:'+name).getWorldPosition();
      return {left:point('LeftHand'),right:point('RightHand'),head:point('Head')};
    };
    const slam=pose('circle',1),rush=pose('line',2);
    assert.ok(Math.min(slam.left[1],slam.right[1])>slam.head[1]+.12);
    assert.ok(Math.abs(rush.left[1]-rush.right[1])>.24);
    assert.ok(rush.right[2]-slam.right[2]>.30);
  }finally{actors.dispose()}
});
