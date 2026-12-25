import test from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES } from '../src/sim/data.mjs';
import { createRun, PLAYER, step } from '../src/sim/world.mjs';
import { BLAST, chargeProgress, chargeReach, inDanger } from '../src/telegraph.mjs';

function encounter(kind, hp) {
  const run = createRun();
  run.weapons = [];
  run.spawnDebt = -100;
  const enemy = { id: 1, kind, x: 95, y: 480, hp, max: 100, rising: 0, cool: 0,
    act: 0, state: 'move', stateLeft: 0, turn: kind === 'aoBing' ? 1 : 0 };
  run.enemies.push(enemy);
  if (ENEMIES[kind].boss) run.boss = enemy;
  return { run, enemy };
}

for (const [kind,hp] of [['shark',100], ['yaksha',45], ['aoBing',50], ['aoBing',49]]) {
  test(kind + ' ' + hp + '% lane tracks the actual wind-up and charge', () => {
    const {run,enemy} = encounter(kind,hp);
    const dt = 1 / 120;
    step(run,dt);
    assert.equal(enemy.state,'aim');
    assert.equal(chargeProgress(enemy),0);
    for (let i=0; i<100 && enemy.state==='aim'; i++) step(run,dt);
    assert.equal(enemy.state,'charge');
    const reach = chargeReach(enemy);
    const x = enemy.x;
    for (let i=0; i<120 && enemy.state==='charge'; i++) step(run,dt);
    assert.equal(enemy.state,'move');
    assert.ok(Math.abs(enemy.x-x-reach) <= ENEMIES[kind].speed*4*dt + 0.01);
  });
}
test('only the player inside a finite lane gets the sidestep cue', () => {
  const { enemy } = encounter('shark', 100);
  Object.assign(enemy, { state:'aim', dir:Math.PI/2 });
  const gap = PLAYER.radius + ENEMIES.shark.radius;
  assert.ok(inDanger(enemy,{ x: enemy.x+gap-1, y: enemy.y+40 }));
  assert.ok(!inDanger(enemy,{ x: enemy.x+gap, y: enemy.y+40 }));
  assert.ok(!inDanger(enemy,{ x:enemy.x,y:enemy.y-40 }));
  assert.ok(!inDanger(enemy,{ x:enemy.x,y:enemy.y+chargeReach(enemy)+gap+1 }));
});
test('the blast countdown includes the player radius and ends at the rule boundary', () => {
  for (const offset of [-1, 0, 1]) {
    const {run,enemy} = encounter('puffer',100);
    Object.assign(enemy,{ state:'fuse',stateLeft:0.005 });
    run.player.x = enemy.x + BLAST + PLAYER.radius + offset;
    const warned = inDanger(enemy,run.player);
    const events = step(run,0.01);
    assert.equal(events.find(e=>e.type==='burst').radius,BLAST);
    assert.equal(warned,events.some(e=>e.type==='hurt'));
    assert.equal(warned,offset<0);
  }
});
