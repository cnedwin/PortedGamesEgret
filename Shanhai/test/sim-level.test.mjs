import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ROOMS, LINKS, walkable, roomAt, route, canEnter} from '../src/sim/level.mjs';

test('all arenas can be walked between, with a rewind-safe seal gate', () => {
  assert.ok(ROOMS.length >= 20);
  for (const [i,a] of ROOMS.entries()) {
    assert.equal(roomAt(a.x,a.z),i);
    assert.ok(route(0,i).length > 0);
  }
  for(const [ai,bi] of LINKS){
    const a=ROOMS[ai], b=ROOMS[bi];
    for(let t=0;t<=1;t+=.02)assert.ok(walkable(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,.55));
  }
  assert.ok(!walkable(-90,445));
  assert.ok(!canEnter({power:-1,phase:0},0,-12));
  assert.ok(canEnter({power:0,phase:0},0,-12));
  assert.ok(!canEnter({power:2,phase:0},0,20));
});
