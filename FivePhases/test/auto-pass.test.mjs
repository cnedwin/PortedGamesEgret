import test from 'node:test';
import assert from 'node:assert/strict';
import { createAutoPass, outOfActions } from '../src/core/auto-pass.mjs';
import { createBattle, endTurn } from '../src/core/battle.mjs';

test('moves, an affordable card, or any free card always keep player control', () => {
  const battle = createBattle({seed:7});
  assert.equal(outOfActions(battle),false);
  battle.steps=0;
  assert.equal(outOfActions(battle),true);
  const last=battle.hand.at(-1);
  battle.energy[last.element]=last.cost;
  assert.equal(outOfActions(battle),false);
  battle.energy[last.element]=last.cost=0;
  assert.equal(outOfActions(battle),false);
  battle.hand.length=0;
  assert.equal(outOfActions(battle),true);
  battle.phase='enemy';
  assert.equal(outOfActions(battle),false);
  battle.phase='player';
  battle.over='win';
  assert.equal(outOfActions(battle),false);
});

test('the last animation or a modal cancels the clock and a turn only advances once', () => {
  const pass=createAutoPass(),battle=createBattle({seed:8});
  battle.steps=0;
  assert.equal(pass.advance(battle,false,.5),false);
  assert.equal(pass.advance(battle,true,2),false);
  assert.equal(pass.advance(battle,false,.3),false);
  const card=battle.hand[0];
  battle.energy[card.element]=card.cost;
  assert.equal(pass.advance(battle,false,.4),false);
  battle.energy[card.element]=0;
  assert.equal(pass.advance(battle,false,.4),false);
  assert.equal(pass.advance(battle,false,.3),true);
  endTurn(battle);
  assert.equal(battle.turn,2);
  assert.equal(pass.advance(battle,false,1),false);
});

test('disabled auto-pass persists independently, storage refusal leaves a session switch', () => {
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const data=new Map();
  try {
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
      getItem:key=>data.get(key), setItem:(key,value)=>data.set(key,value)
    }});
    assert.equal(createAutoPass().toggle(),false);
    const battle=createBattle({seed:7});
    battle.steps=0;
    assert.equal(createAutoPass().advance(battle,false,2),false);
    Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('denied');}});
    assert.equal(createAutoPass().toggle(),false);
  } finally {
    if(original)Object.defineProperty(globalThis,'localStorage',original);
    else delete globalThis.localStorage;
  }
});
