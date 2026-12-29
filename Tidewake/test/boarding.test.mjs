import assert from 'node:assert/strict';
import test from 'node:test';
import { boardingTarget, hookState, inContact } from '../src/sim/boarding.mjs';

function setup() {
  const ship = { x: 0, z: 0, grapnels: true };
  const flagship = { x: 16, z: 0, hp: 86, maxHp: 92, enemy: true, sailHp: 0.48 };
  const escort = { x: 18, z: 0, hp: 46, maxHp: 46, enemy: true, sailHp: 1 };
  return { ship, flagship, escort, v: { ships: [ship, flagship, escort], active: 0 } };
}

test('an escort crossing the bow does not take over an existing grappling order', () => {
  const { ship, flagship, escort, v } = setup();
  const chase = boardingTarget(v);
  assert.equal(chase, flagship);
  assert.equal(hookState(ship, chase, v), 'close');
  escort.x = 8;
  assert.equal(boardingTarget(v, null), flagship);
  escort.sailHp = 0.4;
  assert.equal(boardingTarget(v, null), escort);
  assert.equal(boardingTarget(v, chase), flagship);
  flagship.hp = 0;
  assert.equal(inContact(v, chase), false);
  assert.equal(boardingTarget(v, chase), escort);
});

test('rigging, hull, islands and grapnel distance remain independent gates', () => {
  const { ship, flagship, v } = setup();
  flagship.x = 13;
  assert.equal(hookState(ship, flagship, v), 'ready');
  ship.grapnels = false;
  assert.equal(hookState(ship, flagship, v), 'close');
  flagship.x = 11;
  v.reefs = [{x:6,z:0,r:2}];
  assert.equal(hookState(ship, flagship, v), 'blocked');
  v.reefs = [];
  flagship.sailHp = 0.65;
  assert.equal(hookState(ship, flagship, v), 'intact');
  flagship.hp = 50;
  assert.equal(hookState(ship, flagship, v), 'ready');
});

test('lost contacts cannot steer the next ship or a free voyage', () => {
  const { v, flagship, escort } = setup();
  v.roam = {};
  flagship.x = 66;
  assert.equal(inContact(v, flagship), false);
  assert.equal(boardingTarget(v, flagship), escort);
  v.ships.pop();
  assert.equal(boardingTarget(v, escort), null);
});
