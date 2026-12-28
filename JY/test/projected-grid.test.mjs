import test from 'node:test';import assert from 'node:assert/strict';import { createProjectedGrid } from '../web/projected-grid.mjs';
const calls=[];const graphics=new Proxy({}, {get:(_,key)=>(...args)=>{calls.push([key,...args]);return graphics;}});
test('retains unchanged graphics, redraws board projection and clears on settlement',()=>{calls.length=0;const root={x:100,y:100,scaleX:1,scaleY:1};const grid=createProjectedGrid(graphics,{width:640,height:360,root,project:(x,y)=>[(x-y)*18,(x+y)*9]});const state={result:null,canAct:true,selection:{type:'move',cells:[{x:1,y:1},{x:2,y:2}]},turn:{id:1,x:1,y:1,side:0}};assert(grid.draw(state,{x:2,y:2},{path:[{x:1,y:1}],targets:[]}));assert(calls.some(c=>c[0]==='drawEllipse'));const n=calls.length;assert.equal(grid.draw(state,{x:2,y:2},{path:[{x:1,y:1}],targets:[]}),false);assert.equal(calls.length,n);root.x+=10;assert(grid.draw(state,{x:2,y:2},{path:[{x:1,y:1}],targets:[]}));assert(grid.draw({...state,result:'done'}));assert.equal(calls.at(-1)[0],'clear');});

test('actual engine Graphics accepts the projected overlay and reuses unchanged geometry',async()=>{
  await import('../vendor/node-register.mjs');
  const {Sprite}=await import('@egret/engine');
  const sprite=new Sprite();
  try{
    const root={x:320,y:20,scaleX:1,scaleY:1};
    const grid=createProjectedGrid(sprite.graphics,{width:640,height:360,root,project:(x,y)=>[(x-y)*18,(x+y)*9]});
    const cells=Array.from({length:196},(_,i)=>({x:i%14,y:Math.floor(i/14)}));
    const state={result:null,canAct:true,selection:{type:'move',cells},turn:{id:1,x:7,y:7,side:0}};
    const preview={path:cells.slice(0,6),cells:cells.slice(0,10),targets:[{x:6,y:6,side:1}]};
    assert(grid.draw(state,{x:7,y:7},preview));
    assert(!grid.draw(state,{x:7,y:7},preview));
    assert(grid.draw({...state,result:true}));
  }finally{sprite.dispose()}
});
test('friendly seals, broken enemy arcs, brush and four destination corners work on move and skill', () => {
  const root = {x:150,y:150,scaleX:1,scaleY:1};
  const grid = createProjectedGrid(graphics,{width:640,height:360,root,project:(x,y)=>[(x-y)*18,(x+y)*9]});
  const roles = [{id:0,x:1,y:1,side:0},{id:1,x:1,y:2,side:1}];
  const cursor = {x:3,y:1};
  const state = {result:null,turn:roles[0],canAct:true,roles,selection:{type:'move',cells:[{x:2,y:1},cursor]}};
  calls.length=0;
  grid.draw(state,cursor,{path:state.selection.cells});
  assert.equal(calls.filter(c=>c[0]==='drawEllipse').length,2);
  assert.equal(calls.filter(c=>c[0]==='beginFill').length,4);
  assert(calls.some(c=>c[2]===0xff956f));
  assert(calls.some(c=>c[2]===0xffdf83));
  calls.length=0;
  state.selection={type:'magic',cells:[roles[1]]};
  grid.draw(state,roles[1],{targets:[roles[1]],cells:[roles[1]]});
  assert(calls.some(c=>c[2]===0xffd6a3));
  roles[1].dead=true;
  calls.length=0;
  assert(grid.draw(state,roles[1],{targets:[roles[1]],cells:[roles[1]]}));
  assert(!calls.some(c=>c[2]===0xff956f));
});

test('diagonal health bars leave horizontal space while distant rows stay over their roles',async()=>{
  const {arrangeGauges}=await import('../web/projected-grid.mjs');
  const bars=arrangeGauges([{x:36,y:18,span:26},{x:18,y:9,span:26},{x:36,y:36,span:26}]);
  assert(bars[1].x-bars[0].x>=30);
  assert.equal(bars[2].x,36);
});

test('native seals leave world depth to the arena and still draw target brackets',()=>{
  const root={x:150,y:150,scaleX:1,scaleY:1};
  const grid=createProjectedGrid(graphics,{width:640,height:360,root,groundSeals:true,project:(x,y)=>[(x-y)*18,(x+y)*9]});
  const roles=[{id:0,x:1,y:1,side:0},{id:1,x:1,y:2,side:1}];
  const state={result:null,turn:roles[0],canAct:true,roles,selection:{type:'magic',cells:[roles[1]]}};
  calls.length=0;
  assert.ok(grid.draw(state,roles[1],{targets:[roles[1]],cells:[roles[1]]}));
  assert.ok(calls.some(c=>c[2]===0xffd6a3));
  assert.ok(!calls.some(c=>c[0]==='drawEllipse'||c[2]===0xff956f||c[2]===0xffdf83));
});

test('native health bars stay centred on a diagonal and clear moving neighbours',async()=>{
  const {arrangeGauges}=await import('../web/projected-grid.mjs');
  const inputs=Array.from({length:10},(_,i)=>({index:i,x:18*i,y:9*i,span:18}));
  inputs.push({index:10,x:1,y:2,span:26,emphasized:true});
  const bars=arrangeGauges(inputs,true);
  for(const a of bars) {
    assert.equal(a.x,inputs[a.index].x);
    for(const b of bars) if(a!==b && Math.abs(a.x-b.x)<(a.span+b.span)/2+3)
      assert.ok(Math.abs(a.y-b.y)>=8);
  }
});

test('snow retains dark movement and cast outlines over bright terrain without another overlay pass',()=>{
  const root={x:100,y:100,scaleX:1,scaleY:1};
  const render=(snow,type)=>{
    calls.length=0;
    const grid=createProjectedGrid(graphics,{width:640,height:360,root,groundSeals:true,snow,project:(x,y)=>[(x-y)*18,(x+y)*9]});
    const state={result:null,canAct:true,selection:{type,cells:[{x:1,y:1}]}};
    assert(grid.draw(state));assert(!grid.draw(state));
    return calls.slice();
  };
  for(const type of ['move','magic']){
    const base=render(false,type),ice=render(true,type);
    assert.deepEqual(ice.map(c=>c[0]),base.map(c=>c[0]));
    const line=ice.find(c=>c[0]==='lineStyle'&&c[1]>0);
    assert(line[1]>1 && line[3]>.8);
    const red=line[2]>>16,green=(line[2]>>8)&255,blue=line[2]&255;
    assert((.2126*red+.7152*green+.0722*blue)<110);
    assert.equal(green>red,type==='move');
  }
});
