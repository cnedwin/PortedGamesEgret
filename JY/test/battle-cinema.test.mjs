import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
import {createClassicBattle} from '../src/classic-battle.mjs';
import {createBattleLens} from '../web/jyx2/scene/battle-lens.mjs';
import {arrangeGauges} from '../web/projected-grid.mjs';
const {Scene3D}=await import('@egret/engine/world3d');
const {createInlay}=await import('../web/jyx2/scene/battle-inlay.mjs');
const {terrainResponse}=await import('../web/jyx2/effects/terrain-response.mjs');

function duel(){
  const role={x:27,y:29,id:0,mp:50,hp:80,speed:32,attack:30,defence:10,usePoison:30,learnedMagics:[{id:1,level:0}]};
  const magic={id:1,magicType:0,attackArea:0,hurtType:0,attack:[60],selectDistance:[1],needMp:5};
  return createClassicBattle({width:64,height:64,team:[role],enemy:[{...role,id:4,x:26,speed:15}],
    magics:[null,magic]}, {rng:()=>.5});
}

test('turn preview is a snapshot and the camera follows the committed technique and actual contact',()=>{
  const model=duel(),{state}=model;
  const order=state.turnOrder;
  assert.deepEqual(order.map(r=>r.id),[0,4]);
  order.pop();
  assert.equal(state.turnOrder.length,2);
  assert.ok(model.attackAt(26,29));
  assert.deepEqual(state.presentation.attackMotion.aim,{x:26,y:29,magicId:1});
  model.step(205);
  const hp=state.target.hp;
  assert.ok(hp<80);
  assert.deepEqual(state.target.hitFrom,{x:27,y:29});
  const compose=createBattleLens(640,360,1);
  const lens={width:640,height:360};
  const shot=compose(state,lens,{animate:true,zoom:1},false);
  assert.ok(shot.pitch<.84);
  for(const [animate,reduced] of [[true,true],[false,false]]){
    const still=compose(state,lens,{animate,zoom:1},reduced);
    assert.equal(still.pitch,1);
  }
  assert.equal(state.target.hp,hp);
});

test('camera preserves zoom steps for a constrained shot, keeps the selected tile in view after rotate',()=>{
  const {state}=duel();
  state.target.x=16;
  state.selection={type:'move'};
  const compose=createBattleLens(640,360,1);
  for(const [width,height] of [[460,998],[1168,360],[640,400]]){
    const cursor={x:31,y:22};
    const normal=compose(state,{width,height},{animate:true,zoom:1},false,cursor);
    const pulled=compose(state,{width,height},{animate:true,zoom:.9},false,cursor);
    assert.ok(pulled.zoom<normal.zoom);
    assert.ok(Math.abs((cursor.x-cursor.y)*18-pulled.x)*pulled.zoom<width/2);
    assert.ok(Math.abs((cursor.x+cursor.y)*9-pulled.y)*pulled.zoom<height/2);
  }
});

test('one reusable depth-tested range mesh handles a crowded board, clears and releases',()=>{
  const scene=new Scene3D(),inlay=createInlay(scene,true);
  const cells=Array.from({length:196},(_,i)=>({x:i%14,y:Math.floor(i/14)}));
  const state={result:null,canAct:true,selection:{type:'move',cells}};
  const preview={path:cells.slice(0,7)};
  assert.ok(inlay.draw(state,cells[6],preview));
  assert.equal(scene.children.length,1);
  const [mesh]=scene.children,[material]=mesh.material;
  assert.notEqual(material.depthTest,false);
  assert.equal(material.depthWrite,false);
  assert.ok(inlay.triangles>=cells.length*2);
  assert.equal(mesh.geometry.groups[0].count,inlay.triangles*3);
  assert.equal(inlay.draw(state,{...cells[6]},preview),false);
  state.selection={type:'magic',cells:cells.slice(0,3)};
  assert.ok(inlay.draw(state,cells[0],{targets:[],cells:cells.slice(0,1)}));
  assert.equal(scene.children[0],mesh);
  state.canAct=false;
  inlay.draw(state);
  assert.equal(inlay.triangles,0);
  inlay.dispose();
  assert.equal(scene.children.length,0);
});

test('footprints require travel, impacts are deduplicated and the effect is bounded even in a crowd',()=>{
  const scene=new Scene3D(),surface=terrainResponse(scene,0);
  const {state}=duel();
  state.turn.action='walk';
  const tick=(reduced=false)=>{state.frame++;surface.draw(state,reduced)};
  tick();tick();
  assert.equal(surface.count,0);
  state.turn.x++;
  tick();
  assert.equal(surface.count,1);
  state.presentation.impacts=[{x:26,y:29,magicId:1}];
  tick();tick();
  assert.equal(surface.count,2);
  for(let i=0;i<30;i++){state.turn.x++;tick()}
  assert.equal(surface.count,18);
  assert.equal(scene.children.length,1);
  tick(true);
  assert.equal(surface.count,0);
  assert.equal(scene.children[0].visible,false);
  surface.dispose();
  assert.equal(scene.children.length,0);
});

test('poison buildup has an explicit type and cannot be confused with a heal',()=>{
  const model=duel(),{state}=model;
  assert.ok(model.selectAction('poison'));
  assert.ok(model.selectCell(26,29));
  model.step(200);
  assert.equal(state.target.hp,80);
  assert.equal(state.target.poison,10);
  assert.equal(state.presentation.texts[0].kind,'poison');
  assert.equal(state.presentation.texts[0].text,'+10');
});

test('a close foreground health bar does not run over the other face',()=>{
  const bars=arrangeGauges([0,1].map(side=>({x:20,y:20-side*18,span:21,emphasized:true,role:{side}})),true);
  assert.ok(Math.abs(bars[0].x-bars[1].x)>17);
  assert.equal(bars[1].x,20);
});

test('portrait melee fills spare space without losing the two outside fighters',()=>{
  const {state}=duel();
  state.roles.push(...[[27,30],[28,29],[27,28]].map(([x,y])=>({x,y,hp:8,side:1})));
  state.selection={type:'move'};
  const shot=createBattleLens(640,360,1)(state,{width:461,height:999},{zoom:1,animate:false},false);
  assert.ok(shot.zoom>=2.3);
  for (const role of state.roles) assert.ok(Math.abs(shot.x-18*(role.x-role.y))*shot.zoom<210);
});
