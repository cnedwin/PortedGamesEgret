import test from 'node:test';
import assert from 'node:assert/strict';
import { containBoard, boardPoint, designPoint } from '../web/board-viewport.mjs';

test('legacy board stays centered when the engine expands the stage', () => {
  assert.deepEqual(containBoard({x:-80,y:0,width:800,height:360},640,360),
    {x:0,y:0,width:640,height:360,scale:1});
  const board=containBoard({x:0,y:0,width:360,height:640},640,360);
  assert.equal(board.width,360);
  assert.equal(board.height,202.5);
  assert.equal(board.y,218.75);
  assert.equal(board.scale,.5625);
});
test('board coordinates roundtrip after orientation and points outside the board cannot select a tile',()=>{
  const board=containBoard({x:-20,y:-30,width:400,height:700},640,360);
  const p=boardPoint(board,172,224);
  assert.deepEqual(designPoint(board,p.x,p.y),{x:172,y:224});
  assert.equal(designPoint(board,board.x,board.y-1),undefined);
  assert.equal(designPoint(board,board.x+board.width+1,board.y),undefined);
});

test('portrait enemy turns keep the acting role and the selected rival on the same lens', async () => {
  const { battleLens, tacticalFocus } = await import('../web/board-viewport.mjs');
  const lens = battleLens({ x:0, y:0, width:390, height:844 },640,360).clip;
  const project = (x,y) => [(x-y)*18,(x+y)*9];
  const actor = { x:20, y:32, side:1 };
  const target = { x:31, y:22, side:0 };
  const near = { x:20, y:35, side:0 };
  const state = { turn:actor, target, presentation:{focus:actor}, canAct:false, roles:[actor,target,near] };
  const framed = tacticalFocus(state,project,640,360,lens,.91);
  for (const role of [actor,target]) {
    const [x,y]=project(role.x,role.y);
    assert.ok(Math.abs(x-framed.x)*framed.zoom<lens.width*.4);
    assert.ok(Math.abs(y-framed.y)*framed.zoom<lens.height*.4);
  }
  assert.deepEqual(tacticalFocus(state,project,640,360,{width:640,height:360},.91),
    {x:-216,y:468,zoom:.91});
  state.presentation.closeUp=1;
  assert.deepEqual(tacticalFocus(state,project,640,360,lens,.91),{x:-216,y:468,zoom:.91});
});
