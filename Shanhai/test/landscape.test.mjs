import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/sim/game.mjs';
import {createTrial} from '../src/sim/trial.mjs';
import {createHunt,routes} from '../src/sim/hunt.mjs';
import {laterKeys} from '../src/sim/realms.mjs';
import {CORRIDOR,terrain,walkable} from '../src/sim/level.mjs';
import {ICE_SPAN} from '../src/sim/night-map.mjs';
import {framing} from '../src/camera.mjs';

await import('../vendor/node-register.mjs');
const {Scene3D,createPerspectiveCamera3D}=await import('@egret/engine/world3d');
const {createEnvironment}=await import('../src/environment.mjs');
const profile={clears:10,...Object.fromEntries(laterKeys.map(k=>[k,1]))};

// All 21 rooms, including inactive switches, skyline, water and seals.
// Mesh batches and indexed triangles, NOT GPU draws or shadow passes.
// The last three columns bound the busiest room-centre pose before camera
// culling. LANDSCAPE_REPORT=1 also prints costs after the game camera culls.
//      batches  low    high    peak batches  low    high
const limits=[
  [47, 96216,140364, 24,45486,65532],
  [71, 84030, 98184, 40,53510,61372],
  [107,39129, 76138, 46,18792,36542],
  [53, 23598, 34090, 30,16090,23634],
  [47, 17222, 30055, 24, 9487,16463],
  [58, 39162, 52704, 34,26139,34099],
  [49, 41595, 46885, 25,27445,29443],
  [58, 46691, 65292, 28,26385,36807],
  [52, 29006, 35052, 25,15247,18333]
];

function meshes(root){
  const out=[];
  root.traverse(m=>{if(m.geometry)out.push(m)});
  return out;
}
function cost(list){
  return [list.length,list.reduce((sum,m)=>sum+m.geometry.index.data.length/3,0)];
}
function peak(max,list){
  const [b,t]=cost(list.filter(m=>m.visible&&m.parent.visible));
  max[0]=Math.max(max[0],b);max[1]=Math.max(max[1],t);
}
function checkMesh({geometry:g,material:m,name}){
  assert.ok(!g.isDisposed&&!m.isDisposed,name);
  const vertices=g.getAttribute('position').data.length/3;
  for(const key of ['position','normal','color','uv']){
    const {data,itemSize}=g.getAttribute(key);
    assert.equal(data.length,vertices*itemSize,name+' '+key);
    assert.ok(data.every(Number.isFinite),name+' '+key);
  }
  assert.ok(g.boundingBox.every(Number.isFinite)&&m.shader.uniforms.every(Number.isFinite),name);
  const index=g.index.data;
  assert.ok(index.length>0&&index.length%3===0&&index.every(i=>i<vertices),name+' indices');
}

// The first three indexed bands of the stone batch are the shelf. Test
// the upright lip, scarp and toe only, excluding scenery (lanterns, boss
// pillars, etc.) sharing this mesh. Probe every edge in 8 cm steps and
// reserve another 4 cm beyond the legal 0.48 player-centre margin.
function checkShelf(g,n,room,chapter){
  const p=g.getAttribute('position').data,idx=g.index.data;
  const before={chapter},after={chapter,drained:true};
  for(let j=0;j<n*18;j+=3)for(let k=0;k<3;k++){
    const a=idx[j+k]*3,b=idx[j+(k+1)%3]*3;
    if(Math.max(p[a+1],p[b+1])<.12)continue;
    const dx=p[b]-p[a],dz=p[b+2]-p[a+2],dy=p[b+1]-p[a+1];
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.08));
    for(let u=0;u<=steps;u++){
      const f=u/steps,x=p[a]+dx*f,z=p[a+2]+dz*f;
      if(p[a+1]+dy*f<.12)continue;
      if(walkable(x,z,.44,before)||walkable(x,z,.44,after))
        assert.fail('shelf on path '+[chapter,room.id,x,z].join('/'));
    }
  }
}

// Use the shader's actual UV tags to recover indexed deck faces, not
// bounding boxes (which also contain paths, air effects and ornaments).
function checkGround(s,nodes,low){
  const {rooms,links,blocked,phantoms=[]}=terrain(s);
  const paths=blocked?[...links,blocked]:links;
  const floors=[],decks=new Map();
  const near=(a,b)=>Math.abs(a-b)<.0001;
  for(const [i,room] of rooms.entries()){
    const n=room.r>9?56:40;
    const missing=[...paths,...phantoms].filter(pair=>pair[1]===i);
    let sectors=0;
    for(const m of nodes[i].children){
      const g=m.geometry,p=g.getAttribute('position').data,uv=g.getAttribute('uv').data,idx=g.index.data;
      const at=(j,x,y,z)=>near(p[idx[j]*3],x)&&near(p[idx[j]*3+1],y)&&near(p[idx[j]*3+2],z);
      for(let j=0;j<idx.length;j+=3){
        const tag=uv[idx[j]*2];
        if(tag===4&&uv[idx[j]*2+1]===0){
          if(!sectors){
            assert.equal(j,18*n,room.id+' three shelf bands');
            assert.equal(m.castShadow,!low);
            checkShelf(g,n,room,s.chapter);
            floors[i]=m;
          }
          const rim=k=>[room.x+room.r*Math.cos(k*2*Math.PI/n),-.018,room.z+room.r*Math.sin(k*2*Math.PI/n)];
          assert.ok(at(j,room.x,-.018,room.z)&&at(j+1,...rim(sectors+1))&&at(j+2,...rim(sectors)),room.id);
          sectors++;
        }
        if(tag!==9||uv[idx[j+1]*2]!==9)continue;
        // Both deck edges must meet the inscribed floor polygon over
        // the whole playable width, including diagonals and closed lanes.
        const match=missing.findIndex(pair=>{
          if(phantoms.includes(pair)!==(m.name==='Mirage'))return false;
          if((pair===ICE_SPAN)!==(m.name==='Ice crossing'))return false;
          const a=rooms[pair[0]],d=Math.hypot(room.x-a.x,room.z-a.z);
          const dx=(room.x-a.x)/d,dz=(room.z-a.z)/d;
          const start=uv[idx[j]*2+1],end=uv[idx[j+1]*2+1];
          const reaches=(r,t)=>Math.hypot(t,CORRIDOR-.48)<=r*Math.cos(Math.PI/(r>9?56:40));
          if(start>=end||!reaches(a.r,start)||!reaches(room.r,d-end))return false;
          const y=s.chapter===2?-.049:s.chapter===3?-.047:-.048;
          const point=(u,v)=>[a.x+dx*u+dz*v,y,a.z+dz*u-dx*v];
          const corners=[point(start,-CORRIDOR),point(end,-CORRIDOR),point(end,CORRIDOR),point(start,CORRIDOR)];
          return [0,1,2,0,2,3].every((k,l)=>at(j+l,...corners[k]));
        });
        assert.notEqual(match,-1,'unexpected or incomplete bridge in '+s.chapter+'/'+room.id);
        decks.set(missing.splice(match,1)[0],m);
      }
    }
    assert.equal(sectors,n,room.id);
    assert.deepEqual(missing,[],room.id+' missing decks');
  }
  return {floors,decks};
}

function switches(s,node){
  const show=name=>node.children.filter(m=>m.name===name&&m.visible).length;
  const blocked=terrain(s).blocked;
  if(s.chapter===5)assert.equal(show('Firebreak'),Number(blocked[1]===s.room));
  if(s.chapter===7)assert.equal(show('Bone chains'),Number(blocked?.[1]===s.room));
  if(s.chapter===10)assert.equal(show('Ice crossing'),Number(!blocked&&s.room===ICE_SPAN[1]));
  for(const m of node.children){
    if(m.name==='Firebreak light'||m.name==='Bone chains light')
      assert.equal(m.visible,blocked?.[1]===s.room,m.name);
    if(['Silt gate','Echo stone','Lit beacon light'].includes(m.name))assert.equal(m.visible,!s.drained,m.name);
    if(m.name==='Split quartz')assert.equal(m.visible,s.drained);
  }
  if(s.room===5&&s.chapter===8)assert.equal(show('Star pivot'),1);
  if(s.room===5&&s.chapter===10)assert.equal(show('Gnomon'),1);
}

function inspect(world,scene,s,low){
  const {rooms}=terrain(s),peakNearby=[0,0],peakCamera=[0,0];
  const camera=createPerspectiveCamera3D({near:.095,far:196,fov:43,aspect:932/320});
  function visit(i){
    s.room=i;s.power=i===4||i===5?1:-1;s.phase=i===5?1:0;
    Object.assign(s.player,{x:rooms[i].x,z:rooms[i].z});
    world.update(s,1/60,s.player);
  }
  for(let i=0;i<21;i++)visit(i);
  assert.equal(scene.children.length,1);
  const root=scene.children[0],list=meshes(root);
  assert.equal(world.info().built,21);
  const nodes=rooms.map(r=>root.children.find(n=>n.name===r.id));
  list.forEach(checkMesh);
  const {floors,decks}=checkGround(s,nodes,low);
  for(const drained of [false,true])for(let i=0;i<21;i++){
    s.drained=drained;
    visit(i);
    assert.ok(nodes[i].visible);
    switches(s,nodes[i]);
    peak(peakNearby,list);
    const target=framing(camera).move(s,1/60,false,true);
    world.update(s,1/60,target);
    assert.ok(floors[i].visible,rooms[i].id+' culled underfoot');
    peak(peakCamera,list);
  }
  // The room at the far end owns the bridge. A valid floor is no use if
  // streaming or frustum culling hides it when walking the outer edge.
  for(const drained of [false,true]){
    s.drained=drained;
    const {links,phantoms=[]}=terrain(s);
    for(const pair of [...links,...phantoms]){
      const [i,j]=pair,a=rooms[i],b=rooms[j],deck=decks.get(pair);
      const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);
      s.room=i;s.phase=0;s.power=pair.includes(4)?1:-1;
      for(const side of phantoms.includes(pair)?[0]:[-1,0,1]){
        const v=side*(CORRIDOR-.481)/length;
        s.player.x=a.x+dx*.5+dz*v;s.player.z=a.z+dz*.5-dx*v;
        assert.equal(walkable(s.player.x,s.player.z,.48,s),!phantoms.includes(pair),pair.join('-'));
        world.update(s,1/60,framing(camera).move(s,1/60,false,true));
        assert.ok(deck.parent.visible&&deck.visible,'bridge culled underfoot '+pair.join('-'));
      }
    }
  }
  if(s.chapter===10){
    const [a,b]=ICE_SPAN,ice=nodes[b].children.find(m=>m.name==='Ice crossing');
    s.drained=false;s.tick=720;visit(b);assert.ok(ice.visible);
    s.tick=1440;
    for(const axis of ['x','z'])s.player[axis]=(rooms[a][axis]+rooms[b][axis])/2;
    world.update(s,1/60,s.player);
    assert.ok(ice.visible,'thaw underfoot');
    visit(b);assert.ok(!ice.visible);
  }
  if(s.chapter===7||s.chapter===9){
    if(s.chapter===7)s.enemies.find(e=>e.kind==='kui').broken=5;
    else s.hazards=[{venom:true,head:2,t:1}];
    visit(5);
    const visible=nodes[5].children.filter(m=>m.visible).map(m=>m.name);
    if(s.chapter===7){
      for(const i of [0,1,2]){
        assert.equal(visible.includes('Intact pillar '+i),i===1);
        assert.equal(visible.includes('Bone rubble '+i),i!==1);
      }
    }else assert.deepEqual(visible.filter(n=>n.startsWith('Venom crest')),['Venom crest 2 light']);
  }
  assert.deepEqual(meshes(root).map(m=>m.geometry.id),list.map(m=>m.geometry.id));
  const actual=[...cost(list),...peakNearby],row=limits[s.chapter-2];
  const budget=[row[0],row[low?1:2],row[3],row[low?4:5]];
  if(process.env.LANDSCAPE_REPORT)console.log({chapter:s.chapter,low,all:cost(list),peakNearby,peakCamera});
  assert.ok(actual.every((v,k)=>v<=budget[k]),'chapter '+s.chapter+' '+actual+' exceeds '+budget);
  return list;
}

for(const low of [true,false])test('inland terrain, switches, budgets and chapter handoff ('+(low?'low':'high')+')',()=>{
  const scene=new Scene3D(),{fog,background}=scene,world=createEnvironment(scene,{low});
  let previous=meshes(scene);
  function released(){
    for(const m of previous)assert.ok(m.geometry.isDisposed&&m.material.isDisposed,m.name);
  }
  try{
    for(let chapter=2;chapter<=10;chapter++){
      const current=inspect(world,scene,createGame(722,profile,chapter),low);
      released();
      previous=current;
    }
  }finally{world.dispose()}
  released();
  assert.equal(scene.children.length,0);
  assert.equal(scene.fog,fog);assert.equal(scene.background,background);
});

test('a stationary trial or hunt does not warm the rest of the chapter while fighting',()=>{
  for(const low of [true,false]){
    const world=createEnvironment(new Scene3D(),{low});
    try{
      for(const s of [createTrial(3),...routes.map((_,i)=>createHunt(3,0,i))]){
        world.update(s,1/60,s.player);
        const first=world.info();
        assert.ok(first.visible>0&&first.visible<=first.built&&first.built<=7);
        for(let frame=0;frame<60;frame++)world.update(s,1/60,s.player);
        assert.deepEqual(world.info(),first,'arena '+(s.chapter??1));
      }
    }finally{world.dispose()}
  }
});

test('the title warms the saved neighbourhood without constructing distant islands',()=>{
  const scene=new Scene3D(),world=createEnvironment(scene),s=createGame(722);
  try {
    const {rooms}=terrain(s);
    for(const i of [0,5]){
      Object.assign(s.player,{x:rooms[i].x,z:rooms[i].z});
      for(let n=0;n<50;n++)world.update(s,0,{title:true,x:0,z:56});
      assert.ok(world.info().built<rooms.length);
      const before=world.info().built;
      world.update(s,0,s.player);
      assert.equal(world.info().built,before);
      assert.ok(scene.children[0].children.find(node=>node.name===rooms[i].id)?.visible);
    }
  }finally{world.dispose()}
});

test('idle exploration bounds speculative work in all chapters and travel still mounts every room',()=>{
  for(let chapter=1;chapter<=10;chapter++){
    const scene=new Scene3D(),world=createEnvironment(scene),s=createGame(722,profile,chapter);
    try {
      const {rooms}=terrain(s);
      for(let n=0;n<45;n++)world.update(s,1/60,s.player);
      assert.ok(world.info().built<rooms.length,'chapter '+chapter);
      for(const room of rooms)world.update(s,0,room);
      assert.equal(world.info().built,rooms.length);
    }finally{world.dispose()}
  }
});

test('immutable matching surface streams share a single attribute without merging positions or unrelated materials',async()=>{
  const {Batch}=await import('../src/land/batch.mjs');
  const {createLambertMaterial3D,disposeSubtree3D}=await import('@egret/engine/world3d');
  const scene=new Scene3D(),material=createLambertMaterial3D();
  function panel(x,tone,m=material){
    const b=new Batch();
    b.block(tone,x,0,0,2,1,1);
    return b.mesh(scene,m,'panel').geometry;
  }
  try{
    const a=panel(0,0xffffff),b=panel(3,0xffffff),c=panel(0,0x111111),d=panel(0,0xffffff,createLambertMaterial3D());
    for(const key of ['normal','uv','color']){
      assert.equal(a.getAttribute(key),b.getAttribute(key));
      assert.notEqual(a.getAttribute(key),d.getAttribute(key));
    }
    assert.notEqual(a.getAttribute('color'),c.getAttribute('color'));
    assert.notEqual(a.getAttribute('position'),b.getAttribute('position'));
    assert.notEqual(a.index,b.index);
    a.dispose();assert.equal(b.isDisposed,false);
  }finally{disposeSubtree3D(scene)}
});
