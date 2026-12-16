import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {readFile} from 'node:fs/promises';
import {createWorld} from '../src/core/world.mjs';
import {SECT_BY_ID} from '../src/data/sects.mjs';

register('../tools/egret-resolve.mjs',import.meta.url);
const {createSeat}=await import('../src/view/seat.mjs');
const flora=await import('../src/view/flora.mjs');
const {createStage}=await import('../src/view/stage.mjs');

const stage={quality:'low',orbit:{yaw:0,target:[0,0,0],distance:48,set(){},apply(){}}};
const folder=new URL('../assets/flora/',import.meta.url);
const seatId=SECT_BY_ID.shaolin.seat;

test('stalled and failed model batches cannot call a departed courtyard or a new campaign',async t=>{
  const original=globalThis.fetch;
  t.after(()=>{globalThis.fetch=original});
  let current=createWorld({playerSect:'shaolin',seed:9});
  const getWorld=()=>{assert.ok(current,'an abandoned seat read the world');return current};
  const revision=flora.floraRevision;
  let resolve;
  const waiting=new Promise(done=>{resolve=done});
  globalThis.fetch=()=>waiting;
  const downloading=flora.loadFlora(folder);
  for(let i=0;i<3;i++){
    const old=createSeat(stage,getWorld,seatId);
    old.enter();
    old.leave();
  }
  current=null;
  resolve({ok:false});
  await downloading;
  assert.equal(flora.floraRevision,revision);
  globalThis.fetch=async()=>{throw new Error('offline')};
  await flora.loadFlora(folder);
  assert.equal(flora.floraRevision,revision);
});

test('a late partial batch updates the active garden once and keeps the hall, actor and markers',async t=>{
  const original=globalThis.fetch;
  t.after(()=>{globalThis.fetch=original});
  let oldWorld=createWorld({playerSect:'shaolin',seed:8});
  const old=createSeat(stage,()=>oldWorld,seatId);
  old.enter();
  old.leave();
  oldWorld=null;
  const world=createWorld({playerSect:'shaolin',seed:2});
  let disposed=0;
  const markers=()=>({
    add:()=>({set(){},setVisible(){},dispose(){disposed++}}),
    update(){},dispose(){}
  });
  const active=createSeat({...stage,markers},()=>world,seatId);
  active.enter();
  active.update(.01);
  const actor=active.subject, before=active.scene.children.slice();
  const revision=flora.floraRevision;
  globalThis.fetch=async url=>{
    if(!url.href.endsWith('bush_1.glb'))return {ok:false};
    const file=await readFile(url);
    return {ok:true,arrayBuffer:async()=>file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength)};
  };
  assert.equal(await flora.loadFlora(folder),true);
  assert.equal(flora.floraRevision,revision+1);
  assert.ok(flora.floraGeometry('bush_1'));
  assert.ok(before.every(n=>n.parent===active.scene),'no out-of-band rebuild');
  active.update(.01);
  assert.equal(before.filter(n=>!n.parent).length,2,'only surroundings and plant lots are replaced');
  assert.strictEqual(active.subject,actor);
  const after=active.scene.children.slice();
  active.refresh();
  active.update(.01);
  assert.ok(after.every(n=>n.parent===active.scene));
  assert.equal(disposed,0);
  active.leave();
});

// Substitute only the GPU backend in this isolated Node test. All scene,
// camera, preparation and orbit bookkeeping remains the game's own code.
test('returning to the title cancels warming and drops the previous scene and projection',async()=>{
  const data=source=>'data:text/javascript,'+encodeURIComponent(source);
  const backend=data(`
    export const createWebGL2Renderer3D=({canvas})=>canvas.renderer;
    export const createWorld3DView=(engine)=>engine.view;
  `);
  register(data(`export function resolve(id,ctx,next){
    if(id==='@egret/engine/webgl2/world3d')return {url:${JSON.stringify(backend)},shortCircuit:true};
    return next(id,ctx);
  }`),import.meta.url);
  const engine={view:{},createScope:()=>({use(){}})};
  const game={browser:{},engine};
  let jobs=0,leaves=0,complete;
  const waiting=new Promise(done=>{complete=done});
  const canvas=Object.assign(new EventTarget(),{clientWidth:960,clientHeight:540,
    renderer:{postProcess:{},preparePrograms(){jobs++;return waiting}}});
  const live=await createStage(canvas,{game,quality:'low',onError(error){throw error}});
  const blank=live.current;
  const world=createWorld({playerSect:'shaolin',seed:2});
  const seat=createSeat(stage,()=>world,seatId);
  const pending=live.show({...seat,leave(){leaves++;seat.leave()}});
  live.orbit.apply(seat.camera);
  assert.ok(live.orbit.project(0,0,0));
  await new Promise(done=>setImmediate(done));
  assert.ok(live.preparing);
  await live.show(null);
  await live.show(null);
  complete();
  await pending;
  assert.equal(jobs,1);
  assert.equal(leaves,1);
  assert.equal(live.preparing,false);
  assert.strictEqual(live.current,blank);
  assert.strictEqual(engine.view.scene,blank.scene);
  assert.strictEqual(engine.view.camera,blank.camera);
  assert.equal(live.orbit.project(0,0,0),null);
});

function geometries(scene){
  const list=new Set();
  scene.traverse(n=>{if(n.geometry)list.add(n.geometry)});
  return list;
}

test('retiring one seat releases its private geometry but keeps all shared resources alive',()=>{
  const world=createWorld({seed:2,playerSect:'shaolin'});
  for(const [school,quality] of [['shaolin','low'],['caobang','high']]){
    const make=()=>createSeat({...stage,quality},()=>world,SECT_BY_ID[school].seat);
    const first=make(),second=make();
    // A shared hand prop must not be mistaken for private character skin.
    for(const seat of [first,second]){
      seat.subject.figure.play('carry');
      seat.subject.figure.update(.25);
    }
    const old=geometries(first.scene),live=geometries(second.scene);
    const sky=first.scene.background;
    first.leave();
    assert.ok([...old].every(g=>!g.isDisposed),'short visits must remain reversible');
    first.dispose();
    first.dispose();
    assert.ok(sky.isDisposed);
    assert.ok(!second.scene.background.isDisposed);
    let released=0,shared=0;
    for(const geometry of old){
      if(live.has(geometry))shared++;
      else released++;
      assert.equal(geometry.isDisposed,!live.has(geometry));
    }
    assert.ok([...live].every(g=>!g.isDisposed));
    assert.ok(released>40&&shared>10);
    second.update(.05);
    second.dispose();
    const reopened=make();
    assert.ok([...geometries(reopened.scene)].every(g=>!g.isDisposed));
    reopened.dispose();
  }
});

test('rebuilding the hall or changing a resident releases only the replaced geometry',()=>{
  const world=createWorld({seed:2,playerSect:'shaolin'});
  const seat=createSeat(stage,()=>world,seatId);
  const before=geometries(seat.scene);
  const oldBody=seat.subject.figure.mesh.geometry;
  const person=seat.subject.person;
  const hall=world.places[seatId].buildings.find(b=>b.kind==='hall');
  hall.level++;
  seat.refresh();
  const after=geometries(seat.scene);
  const retired=[...before].filter(g=>!after.has(g));
  assert.ok(retired.length>0&&retired.every(g=>g.isDisposed));
  assert.ok([...after].every(g=>!g.isDisposed));
  assert.equal(oldBody.isDisposed,false);
  person.gear.weapon={slot:'staff'};
  if(seat.subject.gearKey.endsWith('|staff'))person.gear.weapon=null;
  seat.refresh();
  assert.ok(oldBody.isDisposed);
  assert.ok(!seat.subject.figure.mesh.geometry.isDisposed);
  seat.dispose();
});
