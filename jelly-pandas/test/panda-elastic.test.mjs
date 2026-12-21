import assert from 'node:assert/strict';
import { test } from 'node:test';

await import('../vendor/node-register.mjs');
const { createGame } = await import('../src/sim.mjs');

const rest = { moveX: 0, moveZ: 0, jump: false, slam: false, roll: false };
const press = { ...rest, jump: true };

function setup(hz, party) {
  const game = createGame({ seed: 317, party });
  const p = game.pandas[0];
  const tick = (input = rest) => game.update(1 / hz, input);
  for (let i = 0; i < hz / 3; i++) tick();
  function land() {
    for (let i = 0; i < hz * 2 && !p.grounded; i++) tick();
    assert.ok(p.grounded);
  }
  return { game, p, tick, land };
}

for (const hz of [20, 30, 60]) {
  test(`releasing before or after impact gives one rising chain, at ${hz} Hz`, () => {
    const { game, p, tick, land } = setup(hz);
    assert.equal(p.rebound, 0, 'the initial drop does not give a free combo');
    tick(press);
    tick();
    const low = p.motor.velocity[1];
    assert.ok(!p.grounded && low > 0);
    const ground = p.y - low / hz;
    for (let i = 0; p.y - ground > .85 || p.motor.velocity[1] > 0; i++) {
      assert.ok(i < hz);
      tick();
    }
    tick(press);
    tick();
    land();
    assert.ok(p.rebound > 0);
    tick();
    assert.ok(!p.grounded && p.motor.velocity[1] > low);
    assert.equal(p.combo, 1);
    for (let n = 2; n <= 3; n++) {
      land();
      p.stamina = .2;
      tick();
      tick(press);
      tick();
      assert.equal(p.combo, n);
      assert.ok(p.stamina > .5);
      assert.ok(!p.grounded);
    }
    const chain = game.events.filter(e => e.type === 'rebound');
    assert.deepEqual(chain.map(e => e.combo), [1, 2, 3]);
    assert.ok(chain[2].radius > chain[0].radius && p.rainbow > 0);
    land();
    for (let i = 0; i < hz * .3; i++) tick();
    assert.equal(p.rebound, 0);
    assert.equal(p.combo, 0);
    assert.equal(p.bestCombo, 3);
    assert.ok(p.rainbow > 0);
    for (let i = 0; i < hz * 3; i++) tick();
    assert.equal(p.rainbow, 0);
  });
}

test('a tap near the apex expires before contact, a timed slam launch pushes candy', () => {
  const { game, p, tick, land } = setup(60);
  p.toys.length = 0;
  tick(press);
  tick();
  for (let i = 0; i < 23; i++) tick();
  tick(press);
  tick();
  land();
  for (let i = 0; i < 20; i++) tick();
  assert.ok(p.grounded);
  assert.equal(p.bestCombo, 0);
  tick(press);
  tick();
  for (let i = 0; i < 15; i++) tick();
  tick({ ...rest, slam: true });
  land();
  const enemy = game.spawnEnemy(0, p.x + 1.9, p.z, { elite: true });
  tick(press);
  tick();
  assert.equal(p.combo, 1);
  assert.ok(enemy.hp < enemy.maxHp);
});

test('one spring per drum contact, downed characters cannot be launched', () => {
  const { game, p, tick, land } = setup(60);
  assert.ok(game.spring(p));
  assert.ok(!game.spring(p));
  assert.ok(!p.grounded && p.motor.velocity[1] > 12);
  tick();
  assert.ok(!p.grounded);
  land();
  assert.equal(p.combo, 1);
  assert.equal(game.events.filter(e => e.type === 'rebound' && e.drum).length, 1);
  game.hurt(p, 10000, 0, 1);
  assert.ok(!game.spring(p));
  assert.equal(p.combo, 0);
  assert.equal(p.bestCombo, 1);
});

test('a rolling panda transfers momentum to a real rigid body and ricochets once', () => {
  const { game, p, tick } = setup(60);
  const ball = game.props.find(prop => prop.kind === 'ball').body;
  ball.setPosition(p.x + 3.1, p.y + 1, p.z);
  ball.setLinearVelocity(0, 0, 0);
  for (let i = 0; i < 25 && !p.impact; i++) tick({ ...rest, moveX: 1, roll: true });
  assert.ok(p.impact > 0 && p.motor.velocity[0] < 0);
  assert.ok(ball.linearVelocity[0] > 2);
  assert.equal(game.events.filter(e => e.type === 'ricochet').length, 1);
});

test('friend bump has equal and opposite response without damage', () => {
  const { game, p, tick } = setup(60, [{ human: true, skin: 0 }, { human: true, skin: 1 }]);
  const friend = game.pandas[1];
  friend.motor.teleport(p.x + 2, p.y + .85, p.z);
  tick({ ...rest, moveX: 1, roll: true });
  // Both humans use the same wish. Only a closing speed can cause a bounce.
  assert.equal(p.impact, 0);
  friend.motor.velocity[0] = -10;
  p.motor.velocity[0] = 10;
  for (let i = 0; i < 6 && !p.impact; i++) tick({ ...rest, moveX: 1, roll: true });
  assert.ok(p.impact > 0 && friend.impact > 0);
  assert.ok(p.motor.velocity[0] < 0 && friend.motor.velocity[0] > 0);
  assert.equal(p.hp + friend.hp, 200);
  assert.equal(game.events.filter(e => e.type === 'ricochet').length, 1);
});

const { createPanda } = await import('../src/panda.mjs');
const { SKINS } = await import('../src/data.mjs');

test('all eight rigs turn once, light up and restore their original colours in either quality tier', () => {
  for (const glossy of [false, true]) for (const skin of SKINS) {
    const rig = createPanda(skin, glossy);
    const pose = rig.node.children[0];
    const pivot = pose.children[0];
    const material = rig.jelly.meshes.find(mesh => mesh.material.map).material;
    const resting = Array.from(material.emissive);
    const idle = { x: 0, y: 0, z: 0, facing: 0, speedNow: 0, grounded: true, rolling: false,
      slamming: false, down: false, iframe: 0, hurtFlash: 0, charge: 0 };
    rig.blink = 10;
    rig.update(0, idle, 0);
    rig.launch(1);
    for (let frame = 1; frame <= 30; frame++) {
      rig.update(1 / 30, { ...idle, combo: 3, rainbow: 2.8, grounded: false }, frame / 30);
      pivot.updateWorldMatrix();
      assert.ok(pivot.matrixWorld.every(Number.isFinite));
      if (frame === 13) assert.ok(pivot.matrixWorld[0] < -.8, 'shows its face when moving away from the camera');
      if (frame === 30) assert.ok(pivot.matrixWorld[0] > .9);
      assert.notDeepEqual(Array.from(material.emissive), resting);
    }
    rig.update(1 / 30, idle, 1.1);
    assert.deepEqual(Array.from(material.emissive), resting);
    assert.equal(rig.jelly.meshes.length, 23);
  }
});

test('braking and frontal impacts visibly squash the rig along the normal and preserve volume', () => {
  const rig = createPanda(SKINS[0]);
  const pose = rig.node.children[0];
  const state = { x: 0, y: 0, z: 0, facing: 0, speedNow: 8, grounded: true, rolling: false,
    slamming: false, down: false, iframe: 0, hurtFlash: 0, charge: 0 };
  const frame = () => {
    rig.update(1 / 60, state, 0);
    const [x, y, z] = pose.scale;
    assert.ok(Math.abs(x * y * z - 1) < 1e-5);
    return z / x;
  };
  for (let i = 0; i < 30; i++) frame();
  state.speedNow = 0;
  assert.ok(frame() < .92);
  Object.assign(state, { impact: .32, impactX: 0, impactZ: -1 });
  assert.ok(frame() < .75);
  state.impactX = 1;
  state.impactZ = 0;
  assert.ok(frame() > 1.1);
});

test('after a drum, teach two real missed releases, stop on the first triple', () => {
  const game = createGame({seed:317, mode:'lantern'});
  const p = game.pandas[0], tick = input=>game.update(1/60,input||rest);
  for(let i=0;i<30;i++)tick();
  function touch(input) {
    for(let i=0;i<110&&!p.grounded;i++)tick(input);
    assert.ok(p.grounded&&p.rebound>0);
  }
  assert.ok(game.spring(p));
  for(let miss=1;miss<=2;miss++){
    if(miss===2){tick(press);tick();}
    tick(press); tick(); // still climbing
    touch(rest);
    for(let i=0;i<15;i++)tick();
    assert.equal(p.misses,miss);
    assert.equal(p.releaseTip,miss===2?'early':'');
  }
  tick(press);tick();
  touch(press);
  for(let i=0;i<16;i++)tick(press);
  tick();
  assert.equal(p.releaseTip,'late');
  for(let i=1;i<=3;i++){
    touch(press);tick();
    assert.equal(p.combo,i);
    assert.equal(p.releaseTip,'');
  }
  assert.equal(p.coach,false);
});
