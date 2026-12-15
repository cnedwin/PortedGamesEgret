import assert from 'node:assert/strict';
import test from 'node:test';
import { createFight, step, TICK } from '../src/sim/fight.mjs';
import { ORDER, playerLoadout } from '../src/sim/regiments.mjs';
import { PLACES } from '../src/sim/road.mjs';
import { RING_PERKS, applyRing, createRing, pickRing, settleRing } from '../src/sim/ring.mjs';

function match(ring, options = {}) {
  const stage = ring.stages[ring.wins];
  return createFight({
    hero: playerLoadout(ring.regiment), foes: stage.units,
    health: stage.health, seed: stage.seed, ...options
  });
}

function begin(ring) {
  const game = match(ring);
  const opponents = structuredClone(game.men.slice(1));
  assert.ok(applyRing(ring, game));
  assert.deepEqual(game.men.slice(1), opponents);
  return game;
}

function complete(ring, game, hp, score = 1000) {
  game.hero.hp = Math.round(hp * game.hero.maxHp);
  game.over = hp > 0 ? 'won' : 'lost';
  assert.ok(settleRing(ring, game, score));
  assert.equal(settleRing(ring, game, score), false);
}

test('each ring shuffles four unique rivals and arenas before a palace mirror', () => {
  assert.deepEqual(RING_PERKS, ['heal','spirit','tempo']);
  assert.throws(() => createRing('unknown', 1), /Unknown regiment/);
  for (const role of ORDER) {
    const foes = new Set(), scenes = new Set();
    for(let seed=0; seed<18; seed++) {
      const ring = createRing(role, seed);
      assert.deepEqual(ring,createRing(role, seed));
      assert.equal(ring.wins,0);
      assert.equal(ring.score,0);
      assert.equal(ring.hp,1);
      assert.equal(ring.finished,false);
      assert.deepEqual(ring.perks,[]);
      const { stages } = ring;
      assert.equal(stages.length,5);
      assert.deepEqual(new Set(stages.map(s => s.place)), new Set(PLACES));
      assert.deepEqual(new Set(stages.flatMap(s => s.foes)), new Set(ORDER));
      assert.equal(stages[4].place,'palace');
      assert.deepEqual(stages[4].foes,[role]);
      assert.equal(new Set(stages.map(s => s.seed)).size,5);
      stages.forEach((s, i) => {
        assert.equal(s.index, i);
        assert.ok(Number.isInteger(s.seed) && s.seed > 0);
        assert.equal(s.units.length,1);
        assert.deepEqual(s.foes,[s.units[0].regiment]);
        assert.ok(s.health>0 && s.units[0].power>0);
        assert.ok(s.level>0 && s.level<=1);
        if (i>0) assert.ok(stages[i-1].level<s.level);
      });
      foes.add(stages.map(s=>s.foes[0]).join());
      scenes.add(stages.map(s=>s.place).join());
    }
    assert.ok(foes.size>5 && scenes.size>5);
  }
});

test('between bouts the winner recovers 25%, with a 50% floor and an immediate optional 40% extra', () => {
  const ring = createRing('vanguard', 5);
  const first = begin(ring);
  assert.equal(settleRing(ring,first,500),false);
  assert.equal(pickRing(ring,'heal'),false);
  complete(ring, first, .12);
  assert.equal(ring.hp,.50);
  assert.equal(applyRing(ring,match(ring)),false);
  assert.equal(pickRing(ring,'invalid'),false);
  assert.equal(pickRing(ring,'heal'),true);
  assert.deepEqual(ring.perks,['heal']);
  assert.equal(ring.hp,.90);
  assert.equal(pickRing(ring,'spirit'),false);
  const second = begin(ring);
  assert.equal(second.hero.hp, Math.round(second.hero.maxHp*.9));
  complete(ring,second,.48);
  assert.equal(ring.hp,.73);
  assert.ok(pickRing(ring,'heal'));
  assert.equal(ring.hp,1);
  const third = begin(ring);
  complete(ring,third,.96);
  assert.equal(ring.hp,1);
});

test('fresh bouts inherit additive stamina and opening rage, once per game', () => {
  const ring = createRing('archer', 8);
  const plan = ['tempo','spirit','tempo','spirit'];
  for(let i=0; i<=4; i++) {
    const game = begin(ring);
    const { hero } = game;
    assert.equal(applyRing(ring,game),false);
    assert.equal(hero.maxSt,100+12*Math.ceil(i/2));
    assert.equal(hero.st, hero.maxSt);
    assert.equal(hero.rage, hero.rageMax*.25*Math.floor(i/2));
    assert.equal(hero.horse,null);
    assert.equal(Boolean(hero.mounted),false);
    complete(ring,game,1);
    assert.equal(ring.wins,i+1);
    assert.equal(ring.bonus,100*i);
    assert.equal(ring.lastScore,1000+100*i);
    assert.equal(ring.finished,i===4);
    assert.equal(ring.choosing,i<4);
    if (i<4) assert.ok(pickRing(ring,plan[i]));
  }
  assert.equal(ring.score,6000);
  assert.equal(pickRing(ring,'heal'),false);
  assert.equal(settleRing(ring,{over:'won'},1000),false);
  assert.deepEqual(ring.perks,plan);
});

test('an early loss closes the run without wiping earned points or growing the score', () => {
  const ring = createRing('plume', 22);
  complete(ring,begin(ring),.09,555);
  pickRing(ring,'spirit');
  const game = begin(ring);
  assert.ok(game.hero.mounted);
  complete(ring,game,0,999999);
  assert.equal(ring.finished,true);
  assert.equal(ring.hp,0);
  assert.equal(ring.wins,1);
  assert.equal(ring.score,555);
  assert.equal(ring.bonus,0);
  assert.equal(ring.lastScore,0);
  assert.equal(ring.choosing,false);
  assert.equal(pickRing(ring,'tempo'),false);
  assert.equal(applyRing(ring,match(ring)),false);
});

test('a restart supersedes the previous bout and an old result cannot advance a different run', () => {
  const ring = createRing('tiger', 0);
  const unrelated = createRing('tiger', 0);
  const previous = begin(ring);
  const current = begin(ring);
  previous.over = 'won';
  assert.equal(settleRing(ring,previous,500),false);
  assert.equal(settleRing(unrelated,previous,500),false);
  complete(ring,current,.50);
  assert.ok(pickRing(ring,'spirit'));
  const next = begin(ring);
  assert.equal(settleRing(ring,current,5000),false);
  assert.equal(ring.wins,1);
  assert.equal(ring.score,1000);
  assert.equal(next.hero.rage,next.hero.rageMax/4);
  assert.equal(unrelated.score,0);
});

test('applying is limited to the correct 1v1 before its first simulation step', () => {
  const ring = createRing('yulin', 18);
  const active = match(ring);
  step(active,{},TICK);
  assert.equal(applyRing(ring,active),false);
  assert.equal(applyRing(ring,match(ring,{sparring:true})),false);
  assert.equal(applyRing(ring,match(ring,{exit:{x:0,z:0,r:1}})),false);
  assert.equal(applyRing(ring,match(ring,{foes:[playerLoadout('yulin')]})),false);
  assert.equal(applyRing(ring,match(ring,{hero:playerLoadout('plume')})),false);
  assert.equal(applyRing(ring,match(ring,{foes:[...ring.stages[0].units,playerLoadout('archer')]})),false);
  assert.equal(applyRing(undefined,active),false);
});
