// Lantern Bay rules. The long replay at the end uses only normal input
// and card picks. The focused tests isolate the scoring and timing edges.
import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';

register('../tools/egret-resolve.mjs', import.meta.url);
const { createGame } = await import('../src/sim.mjs');
const { CHARMS, TOYS, RUN } = await import('../src/data.mjs');
const { groundHeight, isWater } = await import('../src/island.mjs');
const { advanceLanternRun, touchLanterns, FESTIVAL } = await import('../src/lantern-run.mjs');

const idle = { moveX: 0, moveZ: 0, jump: false, roll: false, slam: false };
const lantern = (seed = 7) => createGame({ mode: 'lantern', seed });
const events = (game, type) => game.events.filter(e => e.type === type);

test('quick play has its own boss clock and generating trails does not advance campaign randomness', () => {
  const normal = createGame({ seed: 7 }), game = lantern();
  assert.equal(normal.lantern, null);
  assert.deepEqual(normal.bossTimes, RUN.bossTimes);
  assert.deepEqual(game.bossTimes, [132]);
  advanceLanternRun(game);
  assert.equal(game.lantern.trail.length, 5);
  for (const a of game.lantern.trail) assert.ok(a.z < 0, 'first trail leads forward');
  assert.equal(normal.random(), game.random());
  normal.update(1 / 60, idle);
  assert.equal(events(normal, 'lantern').length, 0);
});

test('a partial trail relocates only the missing lights and turns inland near the shore', () => {
  const game = lantern(), p = game.pandas[0], r = game.lantern;
  advanceLanternRun(game);
  const a = r.trail[0];
  for (const visitor of [{ ...p, ...a, human: false }, { ...p, ...a, down: true }, { ...p, ...a, y: a.y + 4 }])
    touchLanterns(game, visitor);
  assert.equal(r.count, 0);
  touchLanterns(game, { ...p, ...a });
  assert.equal(r.count, 1);
  for (let i = 0; i < 12; i++) {
    game.t = r.refresh;
    const angle = i * Math.PI / 6;
    p.x = 35 * Math.cos(angle);
    p.z = 35 * Math.sin(angle);
    p.y = groundHeight(p.x, p.z);
    advanceLanternRun(game);
    assert.equal(r.trail.length, 4);
    assert.equal(r.count, 1);
    for (const spot of r.trail) {
      assert.ok(Math.hypot(spot.x, spot.z) < 35);
      assert.ok(!isWater(spot.x, spot.z));
      assert.equal(spot.y, groundHeight(spot.x, spot.z));
    }
  }
});

test('five quick lights heal once, refill the roll and send four pulses while the next trail is live', () => {
  const game = lantern(), p = game.pandas[0], r = game.lantern;
  advanceLanternRun(game);
  p.hp = p.maxHp - 3;
  p.stamina = 0;
  for (let i = 1; i <= 5; i++) {
    game.t = i;
    const { x, y, z } = r.trail[0];
    Object.assign(p, { x, y, z });
    advanceLanternRun(game);
  }
  assert.deepEqual(events(game, 'lantern').map(e => [e.count, e.streak]), [[1,1],[2,2],[3,3],[4,4],[5,5]]);
  const burst = events(game, 'festival');
  assert.equal(burst.length, 1);
  assert.equal(burst[0].perfect, true);
  assert.equal(burst[0].duration, 8);
  assert.deepEqual([r.count, r.chains, r.maxStreak, r.bonus, r.score], [0, 1, 5, 650, 650]);
  assert.equal(p.hp, p.maxHp);
  assert.equal(p.stamina, 2.5);
  for (game.t = 5; game.t < 18; game.t += .25) {
    advanceLanternRun(game);
    assert.equal(r.trail.length, game.t < 6.5 ? 0 : 5);
  }
  assert.deepEqual(events(game, 'lanternPulse').map(e => e.radius), [8,5,5,5]);
  advanceLanternRun(game);
  assert.equal(r.trail.length, 5);
  assert.equal(r.bonus, 650);
});

test('a missed combo window resets the streak without losing progress or granting a perfect bonus', () => {
  const game = lantern(), p = game.pandas[0], r = game.lantern;
  advanceLanternRun(game);
  for (const t of [1, 2, 5, 6, 7]) {
    game.t = t;
    touchLanterns(game, { ...p, ...r.trail[0] });
  }
  assert.deepEqual(events(game, 'lantern').map(e => e.streak), [1,2,1,2,3]);
  assert.equal(events(game, 'festival')[0].perfect, false);
  assert.equal(r.maxStreak, 3);
  assert.equal(r.bonus, 50 + 60 + 50 + 60 + 70 + 125);
});

test('a real charged jump and slam collects beyond walking reach and triggers one burst', () => {
  const game = lantern();
  let slamLight = false;
  for (let frame = 0; frame < 180; frame++) {
    const before = game.events.length;
    game.update(1 / 60, { ...idle, moveZ: -1, jump: frame > 17 && frame < 45, slam: frame === 56 });
    const batch = game.events.slice(before);
    if (batch.some(e => e.type === 'slam')) {
      const p = game.pandas[0];
      slamLight = batch.some(e => e.type === 'lantern' && Math.hypot(e.x - p.x, e.z - p.z) > 1.65);
    }
  }
  assert.ok(slamLight);
  assert.equal(events(game, 'festival').length, 1);
  assert.equal(game.lantern.chains, 1);
});

test('natural defeat freezes score and time without a survival bonus', () => {
  const game = lantern();
  for (let i = 0; i < 181 * 30 && game.state === 'play'; i++) {
    while (game.waitingForChoice()) game.choose(0, 0);
    game.events.length = 0;
    game.update(1 / 30, idle);
  }
  assert.equal(game.state, 'lost');
  assert.equal(events(game, 'lost').length, 1);
  const t = game.t, score = game.lantern.score;
  assert.equal(score, game.kills * 10);
  game.update(1 / 30, idle);
  assert.equal(game.t, t);
  assert.equal(game.lantern.score, score);
});

test('a full clock alone cannot win Lantern Run, even with a boss bonus', () => {
  const game = lantern();
  game.lantern.bossCleared = true;
  game.t = FESTIVAL.seconds - .01;
  game.update(1 / 30, idle);
  assert.equal(game.state, 'lost');
  assert.equal(game.lantern.score, 1500);
  assert.equal(events(game, 'lost').length, 1);
});

test('five strings plus survival wins even when the optional boss is alive at the bell', () => {

  const game = lantern();
  game.lantern.chains = 5;
  game.t = FESTIVAL.seconds - .01;
  game.update(1 / 30, idle);
  assert.ok(game.boss && !game.boss.dead);
  assert.equal(game.state, 'won');
  assert.equal(game.t, 180);
  assert.equal(game.lantern.score, 1000);
  assert.equal(game.lantern.bossCleared, false);
});

// Prefer healing and area coverage between trails, and always accept an
// evolution. Pick only from the actual three cards, without rerolls.
function pick(game, player) {
  const toys = { ripple: 9, hose: 8, top: 7, bowler: 8, popper: 7, flail: 5, rocket: 4, yoyo: 3 };
  const charms = { tea: 10, jelly: 7, mochi: 6, pepper: 5, key: 6 };
  const scores = player.offer.map(card => {
    if (card.type === 'evo') return 12;
    if (card.type === 'toy') return toys[TOYS[card.id].key] ?? 2;
    return charms[CHARMS[card.id].key] ?? 1;
  });
  assert.ok(game.choose(player.index, scores.indexOf(Math.max(...scores))));
}

test('solo 180-second replay with real movement, upgrades, three surges and a single boss', () => {
  const game = lantern(), p = game.pandas[0], r = game.lantern;
  const milestones = [], dt = 1 / 60;
  let collected = 0, bursts = 0, pulses = 0, defeated = false;
  for (let i = 0; i < 181 / dt && game.state === 'play'; i++) {
    while (game.waitingForChoice()) pick(game, p);
    // Roll toward the next light, then circle and jump-slam in the gaps.
    const a = r.trail[0], t = game.t;
    const target = a ?? { x: 10 * Math.sin(t * .65), z: 10 * Math.cos(t * .65) };
    const x = target.x - p.x, z = target.z - p.z, n = Math.max(1, Math.hypot(x, z));
    game.events.length = 0;
    game.update(dt, { moveX: x / n, moveZ: z / n, roll: !!a,
      jump: !a && t % 1.61 < .13, slam: !a && t % 1.61 > .5 && t % 1.61 < .58 });
    for (const e of game.events) {
      if (e.type === 'lantern') collected++;
      if (e.type === 'festival') bursts++;
      if (e.type === 'lanternPulse') pulses++;
      if (e.type === 'bossSpawn' || e.type === 'won') milestones.push([e.type, Math.round(game.t)]);
      if (e.type === 'announce' && ['surge','bossIncoming'].includes(e.key))
        milestones.push([e.key, Math.round(game.t)]);
      if (e.type === 'announce' && e.key === 'bossDown') {
        assert.equal(game.state, 'play', 'the boss pays out but does not end a timed run');
        defeated = true;
      }
    }
    assert.equal(r.score, r.bonus + game.kills * 10 + (defeated ? 1500 : 0) + (game.state === 'won' ? 1000 : 0));
  }
  assert.equal(game.state, 'won');
  assert.equal(game.t, 180);
  assert.deepEqual(milestones, [
    ['surge',24], ['surge',89], ['bossIncoming',122], ['bossSpawn',132], ['surge',154], ['won',180],
  ]);
  assert.ok(defeated && r.bossCleared);
  assert.equal(collected, r.chains * 5 + r.count);
  assert.equal(bursts, r.chains);
  assert.ok(bursts >= 12 && pulses >= bursts && pulses <= bursts * 4);
  assert.ok(r.drums > 0 && p.bestCombo > 0);
  assert.ok(game.level > 1 && p.hp > 0);
  const final = r.score;
  game.update(dt, idle);
  assert.equal(events(game, 'won').length, 1);
  assert.equal(r.score, final);
});

test('shared candy points scale with the party while lanterns retain their value',()=>{
  for(const size of [1,2,3,4]){
    const party=Array.from({length:size},(_,skin)=>({skin,human:skin===0}));
    const game=createGame({mode:'lantern',seed:7,party});
    game.kills=11;
    advanceLanternRun(game);
    assert.equal(game.lantern.score,Math.floor(110/size));
    const a=game.lantern.trail[0], p=game.pandas[0];
    p.x=a.x;p.z=a.z;p.y=a.y;
    advanceLanternRun(game);
    assert.equal(game.lantern.score,Math.floor(110/size)+50);
  }
});

test('mixing moves lights a style bonus once per tier, only at pickup, resetting with the next set',()=>{
  const game=lantern(), p=game.pandas[0], r=game.lantern;
  advanceLanternRun(game);
  const pickup=(kind)=>{
    game.t+=.5;
    const {x,y,z}=r.trail[0];
    Object.assign(p,{x,y,z,rolling:kind==='roll',bumpT:kind==='bump'?.15:0,slamming:kind==='slam'});
    touchLanterns(game,p);
  };
  p.rolling=true;
  touchLanterns(game,p);
  assert.equal(r.styles,0);
  pickup('roll');pickup('roll');
  assert.equal(r.bonus,110);
  pickup('bump');pickup('bump');pickup('slam');
  assert.equal(r.bonus,650+90+180);
  assert.equal(r.styles,0);
  assert.deepEqual(events(game,'lightStyle').map(e=>e.points),[90,180]);
  assert.equal(events(game,'festival')[0].styleBonus,270);
  game.t+=2;advanceLanternRun(game);
  pickup('roll');
  assert.equal(events(game,'lightStyle').length,2);
});

test('a landing that also springs off a gold drum credits the slam across every light once',()=>{
  const game=lantern(), p=game.pandas[0], r=game.lantern;
  r.chains=1;
  advanceLanternRun(game);
  const {x,y,z}=r.drum;
  Object.assign(p,{x,y,z,grounded:true,slamming:true,rolling:true});
  touchLanterns(game,p,3.5);
  assert.equal(r.drums,1);
  assert.ok(!p.slamming && r.count>1);
  assert.equal(r.styles,4);
  assert.equal(r.styleBonus,0);
});
