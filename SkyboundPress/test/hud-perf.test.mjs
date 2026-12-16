import test from 'node:test';
import assert from 'node:assert/strict';
import {createRun} from '../src/sim/world.mjs';
import {hud} from '../src/ui/running.mjs';
import {textFor} from '../src/ui/i18n.mjs';
import '../vendor/node-register.mjs';
const {Sprite}=await import('@egret/engine');

// Exercise the real HUD and vector artwork. Replace browser-only text rasterisation
// with a display name so a test can inspect which surface received each update.
function surface(t) {
  const root=new Sprite();
  t.after(()=>root.dispose());
  function group(parent,x=0,y=0){
    const node=parent.addChild(new Sprite());
    node.x=x;node.y=y;
    return node;
  }
  function label(parent,value,x,y){
    const slot=group(parent,x,y);
    const set=text=>slot.name=text;
    set(value);
    return {slot,set};
  }
  function visible(node=root){
    if(!node.visible)return [];
    const shown=[node.name];
    for(let i=0;i<node.numChildren;i++)shown.push(...visible(node.getChildAt(i)));
    return shown;
  }
  return {root,group,label,counter:(p,x,y)=>label(p,'',x,y).set,
    w:1831.5,h:720,tall:false,action:group,refresh(){},visible,...textFor('zh')};
}

test('timer and ink counters update on the narrow surface, leaving touch feedback on the full stage',t=>{
  const stage=surface(t),band=surface(t);
  const state={mode:'play',s:createRun(),time:0,touch:true,input:{forward:0,side:0},settings:{}};
  const screen=hud(stage,state,band);
  screen.update(state);
  assert.ok(band.visible().includes('00:00.00'));
  state.s.clock=state.time=.0167;
  state.s.beads=4;
  state.s.grounded=false;
  state.s.wings=1;
  screen.update(state);
  assert.ok(band.visible().includes('00:00.02'));
  assert.ok(band.visible().includes('4'));
  assert.ok(stage.visible().includes('墨翼'));
  assert.ok(!stage.visible().includes('00:00.02'));
});

test('a single surface still draws the timer and controls',t=>{
  const stage=surface(t);
  const state={mode:'play',s:createRun(),time:0,touch:true,input:{forward:0,side:0},settings:{}};
  hud(stage,state).update(state);
  assert.ok(stage.visible().includes('00:00.00'));
  assert.ok(stage.visible().includes('跳跃'));
});
