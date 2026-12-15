import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { build, callWave, createWorld, sell, step, upgrade } from '../src/sim/world.mjs';
import { TOWERS } from '../src/sim/data.mjs';
import { towerSocket } from '../src/river/towers.mjs';

const { Scene3D, disposeSubtree3D } = await import('@egret/engine/world3d');
const { createEffects } = await import('../src/river/effects.mjs');

function setup(t) {
  const world=createWorld(13,'normal',{mode:'campaign'});
  world.silver=10000;
  const scene=new Scene3D();
  t.after(()=>disposeSubtree3D(scene));
  const fx=createEffects(scene,{contacts:[],lamps:[],smoke:[],ways:world.ways},true);
  const brush=scene.children.find(node=>node.name==='TowerBrush');
  const draw=(events=[],quiet=false,onGong,angle=.14)=>{
    fx.begin(world.time,angle,world,-5,0,events,quiet,onGong);
    for(const tower of world.towers)if(tower)fx.tower(tower);
    for(const r of world.raiders)if(r.burnLeft>0)fx.blaze(r.x,12,r.y,r.id);
    fx.finish();
    return brush.count;
  };
  return {scene,brush,world,draw};
}

test('impact metadata follows the launched shot through upgrade and sale',t=>{
  for(const kind of ['crossbow','fire','trebuchet']) {
    const {world}=setup(t);
    build(world,2,kind);
    upgrade(world,2);
    callWave(world);
    for(let i=0;!world.shots.length && i<250;i++)step(world,.05);
    const shot=world.shots[0];
    assert.equal(shot.level,1);
    upgrade(world,2);
    sell(world,2);
    const events=[];
    for(let i=0;i<24;i++)step(world,.05,events);
    const hit=events.find(e=>e.type==='hit');
    assert.deepEqual([hit.tower,hit.from,hit.level],[kind,2,1]);
  }
});

test('each airborne effect starts at its own socket and keeps its profile on a portrait lens',t=>{
  const {world,brush,draw}=setup(t);
  const colors=new Set();
  for(const tower of ['crossbow','fire','trebuchet'])for(let level=0;level<3;level++){
    const {height,reach}=towerSocket(tower,level);
    const shot={tower,type:TOWERS[tower].kind,level,id:1,x0:140,y0:240,x:260,y:240,t:0,flight:.4};
    world.shots=[shot];
    draw([],true,undefined,Math.PI/2);
    assert.deepEqual([...brush.instanceMatrices.slice(12,15)],[140+reach,height,240]);
    shot.t=.2;
    const count=draw([],false,undefined,Math.PI/2);
    colors.add([...brush.instanceColors.slice(0,3)].join(','));
    assert.ok(brush.instanceMatrices.subarray(0,count*16).every(Number.isFinite));
    assert.ok(brush.instanceColors.subarray(0,count*4).every(Number.isFinite));
    assert.ok(draw([],true)<count);
  }
  assert.equal(colors.size,3);
});

test('gongs sound together on contact and respect pause, loss of contact and reduced motion',t=>{
  const {world,draw}=setup(t);
  build(world,4,'gong');build(world,5,'gong');
  const unit={x:342,y:319,way:'road',slow:0};
  world.raiders.push(unit);
  let strikes=0;
  const ring=()=>strikes++;
  draw([],false,ring);
  assert.equal(strikes,0);
  unit.slow=.3;
  const before=JSON.stringify(world);
  const count=draw([],false,ring);
  assert.equal(strikes,1);
  assert.equal(draw([],false,ring),count);
  assert.equal(strikes,1);
  assert.equal(JSON.stringify(world),before);
  world.time=1.6;
  assert.ok(draw([],true,ring)<count);
  assert.equal(strikes,2);
  unit.slow=0;
  draw([],false,ring);
  unit.slow=.3;
  world.time+=.2;
  draw([],false,ring);
  assert.equal(strikes,3);
  assert.equal(world.shots.length,0);
});

test('a stone raises spray on water or flooded ground, and fragments on dry ground',t=>{
  function stamp(s,water,flood) {
    const {world,brush,draw}=setup(t);
    const pos=world.ways[water?'water':'road'].at(s);
    if(flood)world.campaign.floodLeft=2;
    draw([{type:'hit',tower:'trebuchet',from:5,level:1,x:pos.x,y:pos.y,splash:58}]);
    world.time=.13;
    const count=draw();
    const colors=[...brush.instanceColors.subarray(0,count*4)];
    const y=brush.instanceMatrices[13];
    assert.ok(draw([],true)<count);
    world.time=1;
    assert.equal(draw(),0);
    return {colors,y};
  }
  const wet=stamp(430,true,false),bank=stamp(430,false,false),flood=stamp(430,false,true);
  assert.ok(wet.y<0 && bank.y>0 && flood.y>0);
  assert.notDeepEqual(bank.colors,wet.colors);
  assert.deepEqual(flood.colors,wet.colors);
});

test('dense combat reuses fixed batches without changing simulation state',t=>{
  const {world,scene,brush,draw}=setup(t);
  const count=scene.numChildren;
  const matrices=brush.instanceMatrices, colors=brush.instanceColors;
  for(let i=0;i<world.plots.length;i++){
    build(world,i,['crossbow','trebuchet','gong','fire'][i%4]);
    upgrade(world,i);upgrade(world,i);
  }
  world.wave=3;
  callWave(world);
  let peak=0;
  for(let i=0;i<260;i++) {
    const events=step(world,.05);
    step(world,.05,events);
    const before=JSON.stringify(world);
    peak=Math.max(peak,draw(events));
    assert.equal(JSON.stringify(world),before);
    assert.equal(brush.instanceMatrices,matrices);
    assert.equal(brush.instanceColors,colors);
    assert.equal(scene.numChildren,count);
    assert.ok(matrices.subarray(0,brush.count*16).every(Number.isFinite));
    assert.ok(colors.subarray(0,brush.count*4).every(Number.isFinite));
  }
  assert.ok(peak>30 && peak<brush.capacity);
});
