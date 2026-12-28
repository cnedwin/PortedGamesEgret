import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
import {createTravelRules} from '../src/kys-navigation.mjs';
const {createExploreControls}=await import('../web/jyx2/ui/native/explore-controls.mjs');

function fixture(){
  const width=64, height=64;
  const grid=()=>new Int16Array(width*height);
  const scene={width,height,layers:{buildx:grid(),buildy:grid(),building:grid()}};
  const game={scenePatches:new Map(),party:[]};
  const place=(id,entranceCondition,...worldEntrances)=>({id,entranceCondition,name:'店'+id,worldEntrances});
  const scenes=[place(1,0,[0,0],[8,13],[8,12]),place(2,0,[10,8]),place(3,0,[28,8]),place(4,1,[7,8]),place(5,0,[9,8]),place(6,0,[8,5])];
  const rules=createTravelRules({scene,game,scenes,isWorld:true,available:new Set([1])});
  const block=(x,y)=>{const i=x+y*width;scene.layers.building[1]=2;scene.layers.buildx[i]=1;};
  return {rules,game,block};
}

test('nearby routes use walkable steps, exclude a gate behind another gate and collapse duplicate entrances',()=>{
  const {rules,game}=fixture();
  const start={x:8,y:8};
  const entries=rules.nearby(start);
  assert.deepEqual(entries.map(r=>[r.name,r.steps]),[['店5',0],['店6',2],['店1',3]]);
  assert.deepEqual(entries.at(-1).target,{x:8,y:12});
  assert.equal(game.mainX,undefined);
  game.scenePatches.set(4,{entranceCondition:0});
  assert.ok(rules.nearby(start).some(r=>r.name==='店4'));
  assert.equal(rules.nearby({x:63,y:63}).length,0);
});
test('an enclosed landmark does not invite a player to walk through a wall',()=>{
  const {rules,block}=fixture();
  for(const [x,y] of [[7,5],[8,4],[9,5],[8,6]])block(x,y);
  assert.ok(!rules.nearby({x:8,y:8}).some(r=>r.name==='店6'));
});
test('travel replaces the inactive talk action on the world map and keeps the same physical confirm command',()=>{
  const events=[];
  let bind;
  const game={scope:new AbortController(),browser:{},show(_description,opts){bind=opts.bind;return {close(){},refresh(){}}},invalidate(){}};
  let world=true;
  const ui=createExploreControls({game,language:()=> 'en',readState:()=>({world}),onCommand:key=>events.push(key),onMoveDown(){},onMoveUp(){}});
  assert.equal(bind['explore-talk'].label(),'Nearby');
  assert.equal(bind['explore-talk-caption'].text(),'Nearby');
  bind['touch-explore-talk'].tap();
  world=false;ui.refresh();
  assert.equal(bind['explore-talk'].label(),'Talk');
  assert.deepEqual(events,['Enter']);
  ui.dispose();
});
