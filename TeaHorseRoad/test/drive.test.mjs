import assert from 'node:assert/strict';
import test from 'node:test';
import '../vendor/node-register.mjs';

const { Scene3D, createPhysicsWorld3D } = await import('@egret/engine/world3d');
const { createConvoy } = await import('../src/play/convoy.mjs');
const { STATIONS, pointAt } = await import('../src/world/route.mjs');

// Keep the road flat to isolate tyre and load differences from the local grade.
// The suspension, contact impulses and steering are the real six-wheel vehicle.
function course({ s = 30, depth = 0, count = 1, rate = 60, ground = 'ground' } = {}) {
  const [x, y, z] = pointAt(s);
  const scene = new Scene3D();
  const world = createPhysicsWorld3D({ fixedStep: 1 / 60, maxSubSteps: 4, solverSteps: 2, iterations: 4 });
  world.createBody({ type: 'static', shape: { type: 'box', halfExtents: [250, 1, 250] }, position: [x, y - 1, z], layer: 1, userData: { kind: ground } });
  const convoy = createConvoy(scene, world, () => y, { s, count, depthAt: () => depth });
  function run(seconds, controls = {}) {
    const command = { throttle: 0, brake: 0, steer: 0, ...controls };
    for (let i = 0; i < Math.round(rate * seconds); i++) {
      convoy.drive(command, 1 / rate);
      world.step(1 / rate);
    }
    return convoy.lead.vehicle.speed;
  }
  run(0.8);
  return { convoy, lead: convoy.lead, run };
}

test('braking has priority over throttle, with a deliberate standstill before reverse', () => {
  const { lead, run } = course();
  assert.ok(run(1, { throttle: 1 }) > 4);
  assert.ok(run(1, { throttle: 1, brake: 1 }) < 0.1);
  assert.ok(lead.driveState.braking);
  assert.ok(run(0.1, { throttle: -0.6 }) > -0.05);
  assert.ok(run(1, { throttle: -0.6 }) < -1);
  assert.equal(lead.driveState.gear, 'R');
  assert.ok(run(1.5, { throttle: 1 }) > 1);
  assert.ok(run(1.5, { throttle: 1, handbrake: true }) < 0.1);
});

test('at speed a full swipe steers progressively and releases quickly at 30 and 60 FPS', () => {
  for (const rate of [30, 60]) {
    const { lead, run } = course({ rate });
    run(2.6, { throttle: 1 });
    const fast = lead.vehicle.maxSteer;
    assert.ok(fast < 0.42 && fast > 0.17);
    run(1 / rate, { steer: 1 });
    assert.ok(lead.vehicle.steering > 0 && lead.vehicle.steering < 0.55);
    run(0.3, { steer: 1 });
    assert.ok(lead.vehicle.steering > 0.8);
    run(0.24);
    assert.ok(Math.abs(lead.vehicle.steering) < 0.02);
    assert.ok(lead.driveState.kmh > 10);
  }
});

test('tyres change traction and drag on real wheel contacts, with a dry-road trade-off', () => {
  function sample(profile, settings) {
    const { convoy, lead, run } = course(settings);
    convoy.setTyres(profile);
    const speed = run(1.5, { throttle: 1 });
    return { speed, grip: lead.vehicle.wheels[0].grip, ...lead.driveState };
  }
  const trail = sample('trail');
  const ford = sample('trail', { depth: 0.81 });
  const mud = sample('mud', { depth: 0.81 });
  assert.equal(ford.surface, 'ford');
  assert.equal(ford.depth, 0.81);
  assert.equal(trail.surface, 'dirt');
  assert.ok(trail.speed > mud.speed && mud.speed > ford.speed && ford.speed > 2);
  assert.ok(mud.grip > ford.grip);
  assert.ok(sample('mud').speed < trail.speed);
  const road = { s: STATIONS[2].s + 350 };
  const winter = sample('snow', road);
  assert.equal(winter.surface, 'snow');
  assert.ok(winter.grip > sample('trail', road).grip);
  assert.ok(sample('snow').speed < trail.speed);
  assert.equal(sample('trail', { ground: 'bridge' }).surface, 'bridge');
  assert.equal(sample('trail', { s: STATIONS[1].s + 350 }).surface, 'gravel');
});

test('a full load slows acceleration, resetting never carries over a stale pedal or wheel', () => {
  const { convoy, lead, run } = course({ count: 3, s: 60 });
  const full = run(1, { throttle: 1 });
  convoy.setTyres('snow');
  assert.ok(convoy.trucks.every(t => t.driveState.tyres === 'snow'));
  convoy.setTyres('trail');
  run(0.5, { throttle: 1, steer: -1 });
  convoy.reset(lead, 60);
  assert.equal(lead.s, 60);
  assert.equal(lead.vehicle.speed, 0);
  assert.equal(lead.vehicle.steering, 0);
  assert.equal(lead.driveState.gear, 'N');
  lead.setCargo(0);
  run(0.8);
  assert.ok(run(1, { throttle: 1 }) > full);
});

test('turning the six wheels in chassis space keeps them under the lorry through a long frame', () => {
  const { lead, run } = course({ rate: 20 });
  run(2, { throttle: 1 });
  run(0.5, { steer: -0.46, throttle: 1 });
  const body = lead.chassis;
  for (let i = 0; i < 6; i++) {
    const wheel = lead.vehicle.wheels[i];
    const { node } = lead.model.wheels[i];
    node.updateWorldMatrix();
    for (let axis = 0; axis < 3; axis++) {
      const r = body.rotation;
      const expected = body.position[axis] + r[axis * 3] * wheel.position[0]
        + r[axis * 3 + 1] * (wheel.position[1] - wheel.length) + r[axis * 3 + 2] * wheel.position[2];
      assert.ok(Math.abs(node.matrixWorld[12 + axis] - expected) < 0.0001);
    }
  }
});

test('changing orders and camera reuses the cabin and one case without duplicating tea', () => {
  const { lead, run } = course();
  const model = lead.model;
  const outside = model.root.children.length;
  model.setOrder('silk');
  const crate = model.root.children.at(-1);
  const pottery = crate.geometry;
  model.setCockpit(true);
  const cabin = model.root.children.at(-1);
  assert.equal(cabin.visible, true);
  assert.ok(!model.body.visible && !crate.visible && !model.cargo.visible);
  run(0.3, { throttle: 1, steer: 0.6 });
  model.setOrder('rush');
  assert.notEqual(crate.geometry, pottery);
  assert.equal(crate.visible, false);
  model.setCockpit(false);
  assert.ok(model.body.visible && crate.visible && model.cargo.visible);
  for (let i = 0; i < 5; i++) {
    model.setCockpit(true);
    model.setCockpit(false);
    model.setOrder('silk');
    model.setOrder('tea');
  }
  assert.equal(model.root.children.length, outside + 2);
  assert.ok(!crate.visible && !cabin.visible);
  assert.equal(model.cargo.count, 24);
  const weave = model.cargo.material.shader;
  assert.equal(weave.objectSpace, true);
  assert.equal(weave.key, 'surface-cloth-object');
  lead.setCargo(13);
  run(.2, { throttle: 1, steer: -.4 });
  assert.equal(model.cargo.count, 13);
  assert.equal(model.cargo.material.shader, weave);
});

test('loaded trucks cross both bridge lips without resetting, including at mobile frame rates', async () => {
  const { createHeightField3D } = await import('@egret/engine/world3d');
  const { createLandmarks } = await import('../src/world/landmarks.mjs');
  const { geography, BRIDGE } = await import('../src/world/route.mjs');
  const fields = [-11, -12, -13].map(tz => {
    const z = (tz + 0.5) * 192;
    const { heights } = geography.fillTile(288, z, 192, 97, 1);
    const field = createHeightField3D({ columns: 97, rows: 97, width: 192, depth: 192, heights });
    return { z, shape: field.createShape() };
  });
  for (const rate of [20, 30, 60]) {
    const scene = new Scene3D();
    const world = createPhysicsWorld3D({ fixedStep: 1 / 60, maxSubSteps: 4, solverSteps: 2, iterations: 4 });
    for (const { z, shape } of fields) {
      world.createBody({ type: 'static', shape, position: [288, 0, z], layer: 1, friction: 0.9, userData: { kind: 'ground' } });
    }
    createLandmarks(scene, world);
    const convoy = createConvoy(scene, world, geography.heightAt, { s: 2410 });
    const onDeck = new Set();
    for (let frame = 0; frame < 23 * rate; frame++) {
      const { steer } = convoy.steerAlong(convoy.lead);
      convoy.drive({ throttle: frame > rate ? 1 : 0, brake: frame > rate ? 0 : 1, steer }, 1 / rate);
      world.step(1 / rate);
      for (const truck of convoy.trucks) {
        if (truck.driveState.surface === 'bridge') onDeck.add(truck.index);
        assert.equal(truck.resets, 0);
        assert.ok(truck.chassis.position[1] > BRIDGE.y - 10);
      }
    }
    assert.equal(onDeck.size, 3);
    assert.ok(convoy.trucks.every(t => t.s > BRIDGE.to), 'all vehicles crossed at ' + rate + ' FPS');
  }
});

test('hill hold catches a loaded convoy on the 18% snow grade and releases for forward and reverse', async () => {
  const { createHeightField3D } = await import('@egret/engine/world3d');
  const { geography } = await import('../src/world/route.mjs');
  const { heights } = geography.fillTile(96, -3552, 192, 97, 1);
  const field = createHeightField3D({ columns: 97, rows: 97, width: 192, depth: 192, heights });
  for (const rate of [20, 30, 60]) {
    const scene = new Scene3D();
    const world = createPhysicsWorld3D({ fixedStep: 1 / 60, maxSubSteps: 4, solverSteps: 2, iterations: 4 });
    world.createBody({ type: 'static', shape: field.createShape(), position: [96, 0, -3552], layer: 1, friction: 0.9 });
    const convoy = createConvoy(scene, world, geography.heightAt, { s: 4000 });
    const { lead } = convoy;
    const run = (seconds, throttle = 0, brake = 0) => {
      for (let i = 0; i < Math.round(seconds * rate); i++) {
        convoy.drive({ throttle, brake, steer: 0 }, 1 / rate);
        world.step(1 / rate);
      }
    };
    run(2.2);
    for (const truck of convoy.trucks) assert.ok(Math.abs(truck.s - (4000 - truck.index * 16)) < 0.45);
    const stopped = lead.s;
    run(6);
    assert.ok(Math.abs(lead.s - stopped) < 0.1, 'a parked vehicle should not creep downhill');
    assert.equal(lead.driveState.gear, 'N');
    run(0.55, 1);
    assert.ok(lead.vehicle.speed > 1, 'power releases the brake immediately');
    run(0.8, 0, 1);
    run(0.1, -0.6);
    assert.ok(lead.vehicle.speed > -0.2, 'a tap should not roll back');
    run(0.8, -0.6);
    assert.ok(lead.vehicle.speed < -1, 'a deliberate hold should reverse');
    run(1.6, 1);
    assert.ok(lead.vehicle.speed > 1, 'pull away again');
  }
});

test('front axles move loose timber without the suspension launching a laden truck', async () => {
  const { createHeightField3D } = await import('@egret/engine/world3d');
  const { createThreats } = await import('../src/play/threats.mjs');
  const { geography } = await import('../src/world/route.mjs');
  for (const [s, rate, target] of [[1217, 30, 14.5], [2799, 20, 24], [2799, 60, 14.5]]) {
    const scene = new Scene3D();
    const world = createPhysicsWorld3D({ fixedStep: 1 / 60, maxSubSteps: 4, solverSteps: 2, iterations: 4 });
    const convoy = createConvoy(scene, world, geography.heightAt, { s });
    const threats = createThreats(scene, world, {
      convoy, land: geography, flora: { obstacles: () => [] }, effects: { burst() {} }
    });
    threats.reset(s);
    threats.update(0);
    const ambush = threats.zones.find(zone => zone.state === 'awake');
    assert.equal(ambush.logs.length, 3);
    // Load the neighbouring contact tiles too. Both roads cross a tile edge at the logs.
    const tiles = s < 2000 ? [[-96, -1056], [-96, -1248]] : [[96, -2592], [288, -2592], [288, -2400]];
    for (const [x, z] of tiles) {
      const { heights } = geography.fillTile(x, z, 192, 97, 1);
      const field = createHeightField3D({ columns: 97, rows: 97, width: 192, depth: 192, heights });
      world.createBody({ type: 'static', shape: field.createShape(), position: [x, 0, z], layer: 1, friction: 0.9 });
    }
    let hit = false;
    const { lead } = convoy;
    for (let i = 0; i < 20 * rate && lead.s < ambush.s + 74; i++) {
      const { steer } = convoy.steerAlong(lead);
      const throttle = Math.max(0, Math.min(1, (target - lead.vehicle.speed) * 0.8));
      convoy.drive({ throttle, brake: 0, steer }, 1 / rate);
      world.step(1 / rate);
      hit ||= ambush.logs.some(({ body }) => Math.hypot(body.linearVelocity[0], body.linearVelocity[2]) > 4);
      for (const truck of convoy.trucks) {
        assert.ok(truck.chassis.rotation[4] > 0.5, 'the body stays upright');
        assert.equal(truck.resets, 0);
      }
    }
    assert.ok(hit, 'the obstacle remains a solid load on the axle');
    assert.ok(convoy.trucks.every(truck => truck.s > ambush.s), 'all three trucks clear the roadblock');
  }
});
