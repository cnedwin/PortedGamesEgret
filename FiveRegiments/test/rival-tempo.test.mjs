import test from 'node:test';
import assert from 'node:assert/strict';
import { createBrain, createBrains } from '../src/sim/brain.mjs';
import { createFight, step, TICK } from '../src/sim/fight.mjs';
import { planRoad } from '../src/sim/road.mjs';

test('a recognised withdrawal gets one visible, role-specific reply after a reaction delay', () => {
  const seen = new Set();
  for (const regiment of ['yulin','tiger','vanguard','plume','archer']) {
    const game = createFight({ hero: {regiment:'tiger',at:[0,3]},
      foes: [{regiment,mounted:false,at:[0,0]}],precision:true,sparring:true });
    const m = game.men[1], brain = createBrain(m,{level:.55,rng:()=>.5});
    const tick = (time,events=[]) => {
      game.events=events;
      game.time=time;
      return brain.think(game,TICK);
    };
    game.hero.act = {kind:'swing',line:'R',direction:'UR'};
    tick(0);
    tick(.13);
    game.hero.act = null;
    tick(.16,[{type:'feint',who:'hero'}]);
    tick(.23);
    assert.equal(brain.decision,null);
    const order = tick(.4);
    assert.ok(brain.decision,regiment);
    seen.add(brain.decision);
    assert.ok(!order.mount && !order.step && !order.attack && order.skill<0);
    if (regiment==='yulin') assert.ok(order.guard);
    if (regiment==='archer') assert.ok(!m.horse && order.move[1]<0);
    tick(.42);
    assert.equal(brain.decision,null,'does not trigger another reaction on each tick');
  }
  assert.equal(seen.size,5);
});

test('a cancelled tap with no settled pose gives the rival no extra information', () => {
  const g=createFight({hero:{regiment:'tiger'},foes:[{regiment:'yulin'}],precision:true,sparring:true});
  const brain=createBrain(g.men[1],{level:.55,rng:()=>.5});
  brain.think(g,TICK);
  g.time=.02;
  g.events=[{type:'feint',who:'hero'}];
  brain.think(g,TICK);
  g.events=[];g.time=.33;
  brain.think(g,TICK);
  assert.equal(brain.decision,null);
});

test('two sides separated by the real citadel ramp find each other on the ground', async () => {
  await import('../vendor/node-register.mjs');
  const {describePlace} = await import('../src/view/stage.mjs');
  const {place} = describePlace('citadel');
  const g = createFight({hero:{regiment:'vanguard',at:[12.42,-1]},
    foes:[{regiment:'tiger',at:[9.48,-1]}],precision:true,sparring:true,place,seed:5,exit:place.exit});
  const minds = createBrains(g,{hero:true,level:.55});
  let contact = false;
  while(!contact && g.time<6) {
    const ev=step(g,{hero:minds.hero.think(g,TICK),foe0:minds.foe0.think(g,TICK)});
    contact=ev.some(e=>['hit','block','deflect'].includes(e.type));
  }
  assert.ok(contact,'walked round the ramp instead of orbiting in opposing corners');
});

test('a stale turn cannot leave the nearby rival backing off indefinitely', () => {
  const g=createFight({hero:{regiment:'tiger',at:[0,0]},foes:[{regiment:'yulin',at:[0,-1.8]},
    {regiment:'vanguard',at:[0,-8]}],precision:true,sparring:true});
  g.token='foe1';g.tokenTime=0;
  const mind=createBrain(g.men[1],{level:.55,rng:()=>.5});
  mind.think(g,TICK);
  assert.equal(g.token,'foe1');
  g.time=3.6;
  const order=mind.think(g,TICK);
  assert.equal(g.token,'foe0');
  assert.ok(order.move[1]>=0);
});

test('a brief pass near the archer keeps her choice, a prolonged standoff triggers a switch', () => {
  const game = createFight({hero:{regiment:'tiger',at:[0,2.12]},foes:[{regiment:'archer',at:[0,0]}],
    precision:true,sparring:true});
  const rival = game.men[1], mind=createBrain(rival,{level:.55,rng:()=>.6});
  assert.ok(!mind.think(game,TICK).swap);
  game.time=1;
  assert.ok(!mind.think(game,TICK).swap);
  game.time=3.1;
  const order=mind.think(game,TICK);
  assert.equal(order.swap,true);
  step(game,{foe0:order});
  assert.ok(rival.knife && !rival.mounted && !rival.horse);
});

test('the final vanguard encounter keeps fixed, local power limits on retries', () => {
  const plan=planRoad('vanguard'), last=plan[4];
  assert.deepEqual(last.foes,last.units.map(unit=>unit.regiment));
  assert.ok(last.units.every(unit => unit.power === .9));
  assert.equal(plan[3].units[0].power,.66);
  assert.equal(planRoad('plume')[4].units,undefined);
  assert.deepEqual([last.health,last.level],[.5,.32]);
  assert.deepEqual(planRoad('vanguard'),plan);
});

test('changing targets with different remaining health cannot restart an idle mounted pass', () => {
  const game = createFight({hero:{regiment:'plume',at:[0,0]},
    foes:[{regiment:'tiger',at:[0,7]},{regiment:'vanguard',at:[0,11]}],
    precision:true,seed:17});
  const hero = game.hero;
  const brain=createBrain(hero,{level:.55,rng:()=>.5});
  assert.ok(hero.mounted);
  brain.think(game,TICK);
  assert.equal(brain.target,'foe0');
  game.men[1].z=13;
  game.men[2].z=6;
  game.time=9.1;
  const order=brain.think(game,TICK);
  assert.equal(brain.target,'foe1');
  assert.ok(order.mount,'the stale-pass rule still requests a normal dismount');
});

test('a partner already committed to a move keeps the turn even after the usual handoff time', () => {
  const game=createFight({hero:{regiment:'tiger',at:[0,0]},foes:[{regiment:'yulin',at:[0,-1.8]},
    {regiment:'vanguard',at:[0,-8]}],precision:true,sparring:true});
  game.token='foe1';
  game.tokenTime=0;
  game.time=3.6;
  game.men[2].act={kind:'swing'};
  const mind=createBrain(game.men[1],{level:.55,rng:()=>.5});
  mind.think(game,TICK);
  assert.equal(game.token,'foe1');
});
