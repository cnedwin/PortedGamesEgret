import assert from 'node:assert/strict';
import { register } from 'node:module';
import { test } from 'node:test';

register('../tools/egret-resolve.mjs', import.meta.url);
const { createGame, prepareIsland } = await import('../src/sim.mjs');

test('title, lantern run and a restart share the static island without sharing bodies or events', () => {
  const island = prepareIsland();
  const preview = createGame({ island, seed: 1 });
  const options = { island, seed: 7, mode: 'lantern' };
  const first = createGame(options);
  const next = createGame(options);
  const ground = g => g.world.bodies.find(body => body.shape.type === 'mesh');
  for (const g of [preview, first, next]) {
    assert.equal(g.islandGeometry, island.geometry);
    assert.equal(ground(g).shape.mesh, island.collision);
  }
  assert.notEqual(ground(preview), ground(first));
  assert.notEqual(ground(first), ground(next));
  const initialEvents = next.events.length;
  const advance = g => {
    for (let i = 0; i < 120; i++) g.update(1/30, { moveX: 0, moveZ: -1, jump: i === 12 });
    return g.world.bodies.map(b => [...b.position, ...b.linearVelocity]);
  };
  const trajectory = advance(first);
  assert.equal(next.t, 0);
  assert.equal(next.events.length, initialEvents);
  assert.equal(preview.t, 0);
  assert.deepEqual(advance(next), trajectory);
  assert.notEqual(prepareIsland().collision, island.collision);
});
