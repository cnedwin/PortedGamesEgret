import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, advanceDay, recruit } from '../src/core/world.mjs';
import { SECT_BY_ID, SECTS } from '../src/data/sects.mjs';
import { startGoals, claimGoal } from '../src/core/goals.mjs';
import { serialize, deserialize } from '../src/core/save.mjs';
import { handbookOrder } from '../src/ui/handbook.mjs';

test('the handbook reads real progress and recruits for all sects, without advancing the world', () => {
  for (const {id,seat} of SECTS) {
    const world=createWorld({seed:12,playerSect:id});
    assert.equal(handbookOrder(world,seat),null);
    startGoals(world);
    const order=()=>handbookOrder(world,seat);
    assert.equal(order().action,'guide-run');
    assert.equal(world.day,0);
    for(let n=0;n<10;n++)advanceDay(world);
    assert.equal(order().action,'goal-open');
    assert.equal(claimGoal(world).ok,true);
    assert.equal(order().data.tab,'recruit');
    assert.match(order().detail,/10\/12/);
    assert.equal(recruit(world,id,seat,0).ok,true);
    assert.match(order().detail,/11\/12/);
    const saved=deserialize(serialize(world));
    assert.deepEqual(handbookOrder(saved.state,seat),order());
    assert.equal(recruit(world,id,seat,0).ok,true);
    assert.equal(order().action,'goal-open');
    assert.equal(claimGoal(world).ok,true);
    assert.equal(order().data.tab,'build');
  }
});

test('advice changes for full dorms, an empty board and completed or lost seats',()=>{
  const world=createWorld({seed:19,playerSect:'shaolin'});
  const seat=SECT_BY_ID.shaolin.seat,home=world.places[seat];
  startGoals(world);
  world.goals.index=1;
  home.applicants=[];
  assert.match(handbookOrder(world,seat,true).detail,/No applicants/);
  home.buildings=home.buildings.filter(b=>b.kind!=='dorm');
  assert.equal(handbookOrder(world,seat).data.tab,'build');
  world.goals.index=3;
  assert.equal(handbookOrder(world,seat).action,'goal-go');
  world.goals.index=4;
  assert.equal(handbookOrder(world,seat).data.tab,'here');
  world.goals.index=5;
  assert.equal(handbookOrder(world,seat),null);
  world.goals.index=0;
  home.owner=null;
  assert.equal(handbookOrder(world,seat),null);
});
