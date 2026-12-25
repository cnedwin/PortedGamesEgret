import assert from 'node:assert/strict';
import test from 'node:test';
import { FULL_MASK, TILE, tileCenterWorld, tileIndex } from '../src/sim/destructible.mjs';
import {
  computeStateChecksum,
  createFrameCommand,
  createRemoteTransportSlot,
  decodeCommandPacket,
  encodeCommandPacket
} from '../src/sim/protocol.mjs';
import { FIXED_DT } from '../src/sim/rng.mjs';
import { applyPowerup, createWorld, predictAimPath, stepWorld } from '../src/sim/world.mjs';

test('deterministic lockstep: identical seed and commands yield bit-identical state checksums', () => {
  const runMatch = () => {
    const world = createWorld({ mode: 'campaign', stage: 1, chassis: 'bulldog', seed: 2026 });
    for (let i = 0; i < 180; i++) {
      const cmd = createFrameCommand({
        tick: world.tick,
        slot: 'p1',
        moveX: i < 60 ? 0.5 : -0.3,
        moveZ: -0.7,
        aimAngle: -Math.PI / 2 + Math.sin(i * 0.05) * 0.4,
        fireMain: i % 15 === 0,
        fireSub: i === 40
      });
      stepWorld(world, FIXED_DT, [cmd]);
    }
    return computeStateChecksum(world);
  };
  assert.equal(runMatch(), runMatch());
});

test('remote transport protocol round-trips quantized lockstep packets cleanly', () => {
  const remote = createRemoteTransportSlot('p2');
  const packetJson = encodeCommandPacket(12, [{ slot: 'p2', moveX: 0.75, moveZ: -0.5, aimAngle: 1.25, fireMain: true }], 0xdeadbeef);
  const decoded = decodeCommandPacket(packetJson);
  assert.equal(decoded.tick, 12);
  assert.equal(decoded.checksum, 0xdeadbeef);
  remote.pushRemotePacket(packetJson);
  assert.equal(remote.bufferedTicks, 1);
  const polled = remote.pollCommand(12);
  assert.equal(polled.slot, 'p2');
  assert.equal(polled.fireMain, true);
  assert.equal(remote.bufferedTicks, 0);
});

test('2x2x2 sub-block masonry destruction carves partial brick walls without deleting the whole tile', () => {
  const world = createWorld({ mode: 'campaign', stage: 1, chassis: 'bulldog', seed: 7 });
  // Find a brick tile with an empty tile immediately south of it so the hero has an unobstructed shot
  let brickCol = -1;
  let brickRow = -1;
  for (let r = 1; r < 10 && brickCol < 0; r++) {
    for (let c = 1; c < 15; c++) {
      if (world.grid.tiles[tileIndex(c, r)] === TILE.BRICK && world.grid.tiles[tileIndex(c, r + 1)] === TILE.EMPTY) {
        brickCol = c;
        brickRow = r;
        break;
      }
    }
  }
  assert.ok(brickCol >= 0, 'found an exposed brick wall tile');
  const idx = tileIndex(brickCol, brickRow);
  assert.equal(world.grid.subMasks[idx], FULL_MASK);

  const center = tileCenterWorld(brickCol, brickRow);
  world.hero.x = center.x - 0.5;
  world.hero.z = center.z + 2.0;
  world.hero.turretAngle = -Math.PI / 2;
  world.hero.reloadLeft = 0;

  stepWorld(world, FIXED_DT, [{ slot: 'p1', aimAngle: -Math.PI / 2, fireMain: true }]);
  for (let i = 0; i < 20; i++) stepWorld(world, FIXED_DT);

  const afterMask = world.grid.subMasks[idx];
  assert.ok(afterMask < FULL_MASK, 'southern sub-blocks were shattered');
  assert.ok(afterMask > 0, 'northern half of the brick wall still stands');
  assert.ok(world.bricksDestroyed > 0);
});

test('geometric wall ricochet banks shells off steel barriers and clears Trick-Shot Trial 1', () => {
  const world = createWorld({ mode: 'trial', trial: 1, chassis: 'bulldog', seed: 42, autoBot: true });
  const preview = predictAimPath(world, world.hero, -0.65);
  assert.ok(preview.length >= 2, 'Bulldog predicts primary ray + bounced ricochet ray');

  for (let i = 0; i < 360 && world.outcome === 'playing'; i++) {
    stepWorld(world, FIXED_DT);
  }
  assert.equal(world.outcome, 'victory', 'allied ricochet bot solves Trial 1 via wall bounce');
});

test('Boss Landcruiser Anvil deflects frontal hits, breaks side sponsons, and takes critical rear/vent damage', () => {
  const world = createWorld({ mode: 'boss', chassis: 'phantom', seed: 99 });
  const boss = world.tanks.find((t) => t.isBoss);
  assert.ok(boss, 'Landcruiser Anvil boss spawned');
  boss.shieldTimer = 0;
  boss.hullAngle = Math.PI / 2; // facing +Z (south)

  // 1. Frontal hit against dozer blade is heavily mitigated and deflected
  world.tanks = [world.hero, boss];
  world.hero.x = boss.x;
  world.hero.z = boss.z + 4.5;
  world.hero.turretAngle = -Math.PI / 2;
  const hpBeforeFront = boss.hp;
  stepWorld(world, FIXED_DT, [{ slot: 'p1', aimAngle: -Math.PI / 2, fireMain: true }]);
  for (let i = 0; i < 18; i++) stepWorld(world, FIXED_DT);
  const frontLoss = hpBeforeFront - boss.hp;
  assert.ok(frontLoss > 0 && frontLoss <= 15, `frontal dozer mitigated hit (${frontLoss})`);

  // 2. Side wing strike damages and shatters the right sponson turret
  boss.hullAngle = Math.PI / 2;
  world.hero.x = boss.x - 1.1;
  world.hero.z = boss.z + 4.2;
  world.hero.turretAngle = -Math.PI / 2;
  world.hero.reloadLeft = 0;
  boss.sponsonR.hp = 30;
  stepWorld(world, FIXED_DT, [{ slot: 'p1', aimAngle: -Math.PI / 2, fireMain: true }]);
  for (let i = 0; i < 12; i++) stepWorld(world, FIXED_DT);
  assert.equal(boss.sponsonR.alive, false, 'right sponson turret shattered cleanly');

  // 3. Exposed furnace core strike deals massive 2.3x critical damage
  boss.hullAngle = Math.PI / 2;
  boss.ventOpen = true;
  boss.ventTimer = 3.0;
  world.hero.x = boss.x;
  world.hero.z = boss.z + 4.5;
  world.hero.turretAngle = -Math.PI / 2;
  world.hero.reloadLeft = 0;
  const hpBeforeVent = boss.hp;
  stepWorld(world, FIXED_DT, [{ slot: 'p1', aimAngle: -Math.PI / 2, fireMain: true }]);
  for (let i = 0; i < 18; i++) stepWorld(world, FIXED_DT);
  const ventLoss = hpBeforeVent - boss.hp;
  assert.ok(ventLoss >= 80, `exposed furnace core took critical damage (${ventLoss})`);
});

test('classic Battle City power-ups fortify HQ with steel and allied bot clears Campaign Stage 1', () => {
  const world = createWorld({ mode: 'campaign', stage: 1, chassis: 'mammoth', seed: 11, autoBot: true });
  applyPowerup(world, world.hero, 'fortify');
  assert.ok(world.hq.fortifyTimer > 10);
  const ringTile = world.grid.tiles[world.grid.hqRing[0].idx];
  assert.equal(ringTile, TILE.STEEL, 'HQ perimeter upgraded to Reinforced Titanium Steel');

  applyPowerup(world, world.hero, 'star');
  assert.equal(world.hero.stars, 2);

  for (let i = 0; i < 2600 && world.outcome === 'playing'; i++) {
    stepWorld(world, FIXED_DT);
  }
  assert.equal(world.outcome, 'victory', 'allied bot clears Stage 1 while protecting HQ');
  assert.ok(world.hq.alive);
});

test('the first side alley supports a real sheltered bank and a direct approach', () => {
  for (const chassis of ['bulldog','phantom','mammoth','badger']) {
    const w=createWorld({stage:1,seed:14,chassis});
    const angle=-152*Math.PI/180;
    const target=w.barrels.find(b=>b.x===-10&&b.z===4);
    assert.equal(predictAimPath(w,w.hero,Math.atan2(4-w.hero.z,-10-w.hero.x))[0].hitKind,'brick');
    const capable=chassis==='bulldog'||chassis==='phantom';
    const events=[];
    for(let n=0;n<180;n++) events.push(...stepWorld(w,1/60,{p1:{aimAngle:angle}}));
    assert.equal(events.filter(e=>e.kind==='bankHint').length,capable?1:0);
    if (capable) assert.equal(predictAimPath(w,w.hero)[1].targetId,target.id);
    else Object.assign(w.hero,{x:-10,z:8,turretAngle:-Math.PI/2});
    for(let n=0;n<50;n++) events.push(...stepWorld(w,1/60,{p1:{fireMain:n===0,aimAngle:capable?angle:-Math.PI/2}}));
    assert.equal(target.alive,false,chassis);
    assert.ok(events.some(e=>e.kind==='barrelExplode'&&e.team==='ally'&&e.x===-10));
  }
});

test('the sight passes through a teammate and previews the same glancing impact as a shell', () => {
  const world=createWorld({mode:'coop',stage:1,seed:7});
  const {hero,player2,grid}=world;
  grid.tiles.fill(TILE.EMPTY);
  world.barrels=[];
  const target={...hero,team:'enemy',id:'test',x:4,z:hero.radius+.13};
  Object.assign(hero,{x:-4,z:0});
  Object.assign(player2,{x:0,z:0});
  world.tanks=[hero,player2,target];
  const ray=predictAimPath(world,hero,0);
  assert.equal(ray[0].targetId,'test');
  assert.equal(predictAimPath(world,hero,0,40,-.22)[0].targetId,null);
  assert.equal(predictAimPath(world,hero,0,40,.22)[0].targetId,'test');
});

test('picking up a star reports the exact projectile and reload changes, including a capped tier', () => {
  const w=createWorld({chassis:'bulldog',stage:1});
  applyPowerup(w,w.hero,'star');
  const first=w.events.at(-1);
  assert.equal(first.stars,2);
  assert.equal(first.twinShot,true);
  assert.equal(first.perShell,25);
  assert.equal(first.reload,.36);
  applyPowerup(w,w.hero,'star');
  assert.equal(w.events.at(-1).steel,true);
  applyPowerup(w,w.hero,'star');
  assert.equal(w.events.at(-1).capped,true);
});
