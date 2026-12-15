import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expeditionReady, planExpedition } from '../src/sim/expedition.mjs';
import { patrol } from './expedition-patrol.mjs';

test('a mounted player avoids charging into the next two depot patrols before making contact', () => {
  const { game:g, tick } = patrol('plume', planExpedition({ veteran:true })[1], 2654435761);
  assert.ok(g.hero.mounted);
  while (!g.over && g.time < 5) tick();
  assert.ok(!g.men[1].waiting);
  assert.ok(g.men.slice(2).every(m => m.waiting));
});

test('a second depot sentry holds the flank until approached, attacked or needed', () => {
  const { game:g } = patrol('tiger', planExpedition({ veteran:true })[1]);
  const [, front, flank] = g.men;
  front.waiting = false;
  g.hero.z = flank.wakeZ;
  assert.equal(expeditionReady(flank, g.hero, g), false, 'front post is still fighting');
  g.hero.x = flank.x;
  g.hero.z = flank.z + 2;
  assert.equal(expeditionReady(flank, g.hero, g), true, 'close pursuit');
  g.hero.x = 0;
  g.hero.z = 9;
  flank.hp--;
  assert.equal(expeditionReady(flank, g.hero, g), true, 'struck at range');
  flank.hp++;
  g.hero.z = flank.wakeZ;
  front.alive = false;
  assert.equal(expeditionReady(flank, g.hero, g), true, 'first post lost');
});

test('a wounded auto player finishes a bandage before alerting the next post', () => {
  const { game:g, tick } = patrol('yulin', planExpedition()[2]);
  g.men[1].alive = false;
  g.hero.hp = Math.round(.58 * g.hero.maxHp);
  g.hero.z = -1.5;
  g.hero.st = 15;
  for (let i = 0; i < 90; i++) tick();
  assert.ok(g.hero.hp > g.hero.maxHp * .75);
  assert.ok(g.men[2].waiting);
  while (!g.over && g.time < 8 && g.men[2].waiting) tick();
  assert.ok(!g.men[2].waiting);
  assert.ok(g.hero.st >= 50);
});

test('the original Veteran route remains winnable for the outmatched regiments', () => {
  const route = planExpedition({ veteran:true });
  const pairs = [['plume',0], ['plume',1], ['plume',2], ['vanguard',1], ['yulin',2]];
  // A difficult matchup can win only a handful of the 36 benchmark seeds.
  const trials = Array.from({length: 16}, (_,i) => i+1);
  const blocked = pairs.filter(([regiment,index]) => !trials.some(k => {
    const {game:g,tick} = patrol(regiment, route[index], Math.imul(k,2654435761) >>> 0);
    while(!g.over && g.time < 200) tick();
    assert.ok(g.over, regiment + ' stalled at ' + route[index].place);
    return g.over === 'won';
  }));
  assert.deepEqual(blocked, []);
});
