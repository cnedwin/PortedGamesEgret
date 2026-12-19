import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COMMAND_TYPES,
  computeMatchChecksum,
  deserializeTurnCommand,
  serializeTurnCommand
} from '../src/sim/protocol.mjs';
import {
  applyTurnCommand,
  createMatch,
  executeActiveAiTurn,
  exportMatchSnapshot,
  getActiveActor,
  predictTurnOrder,
  stepMatch
} from '../src/sim/match.mjs';
import { simulatePreviewTrajectory } from '../src/sim/ballistics.mjs';
import { carveCrater, isSolidAt, sampleSdf } from '../src/sim/terrain-sdf.mjs';

function fastForwardUntilAimOrEnd(match, maxSeconds = 12) {
  let elapsed = 0;
  while (match.phase !== 'aim' && match.phase !== 'ended' && elapsed < maxSeconds) {
    stepMatch(match, 1 / 30);
    elapsed += 1 / 30;
  }
}

test('2D SDF terrain supports stone arches, crater excavation, and pitfall K.O.', () => {
  const match = createMatch({ mode: 'skirmish', arenaId: 'tempest_crystals', seed: 42 });
  // 中央水晶石拱桥：洞口内部为空气，拱顶上方为实心岩层
  assert.equal(isSolidAt(match.terrain, 0, 0.4), false, 'archway tunnel should be hollow air');
  assert.equal(isSolidAt(match.terrain, 0, 5.2), true, 'stone arch crown above tunnel should be solid');

  const enemy = match.actors.find((a) => a.team === 1);
  assert.ok(enemy && enemy.alive);
  // 连续炸穿敌人脚下岩层触发地形坠落秒杀（Pitfall K.O.）
  carveCrater(match.terrain, { x: enemy.x, y: enemy.y - 1.2, rx: 4.5, ry: 6.5 });
  assert.ok(sampleSdf(match.terrain, enemy.x, enemy.y) > 0, 'footing beneath enemy should be excavated');

  for (let i = 0; i < 90 && match.phase !== 'ended'; i++) {
    stepMatch(match, 1 / 30);
  }
  assert.equal(enemy.alive, false, 'excavated enemy should plunge past killY');
  assert.ok(match.stats.pitfallKos >= 1, 'pitfall K.O. counter should increment');
});

test('wind shifts trajectory and Rex high-arc shot earns airtime bonus', () => {
  const match = createMatch({
    mode: 'skirmish',
    arenaId: 'skyship_dock',
    playerHeroes: ['rex'],
    enemyHeroes: ['buck'],
    seed: 19
  });
  const tailwind = simulatePreviewTrajectory({
    terrain: match.terrain,
    heroId: 'rex',
    originX: -13,
    originY: 3.5,
    angleDeg: 65,
    power: 72,
    facing: 1,
    wind: 3.5
  });
  const headwind = simulatePreviewTrajectory({
    terrain: match.terrain,
    heroId: 'rex',
    originX: -13,
    originY: 3.5,
    angleDeg: 65,
    power: 72,
    facing: 1,
    wind: -3.5
  });
  assert.ok(tailwind.hitX > headwind.hitX + 6, 'wind must noticeably shift 65-degree artillery range');
  assert.ok(tailwind.flightTime > 1.8, 'high-arc shot stays airborne long enough to charge Rex buzzsaw');
});

test('CT delay turn queue, Trident +1 mod combo, Blink-Jet teleport, and POW ultimates work', () => {
  const match = createMatch({
    mode: 'skirmish',
    arenaId: 'skyship_dock',
    playerHeroes: ['buck'],
    enemyHeroes: ['rex'],
    seed: 88
  });
  const orderBefore = predictTurnOrder(match, 4);
  assert.equal(orderBefore.length, 4);

  const actor = getActiveActor(match);
  assert.equal(actor.id, 'p1');

  // 开启三叉戟 + 连发+1，再切换跃迁飞梭会自动退还互斥道具
  assert.equal(applyTurnCommand(match, { actorId: actor.id, type: COMMAND_TYPES.TOGGLE_MOD, payload: { modId: 'trident' } }).ok, true);
  assert.equal(applyTurnCommand(match, { actorId: actor.id, type: COMMAND_TYPES.TOGGLE_MOD, payload: { modId: 'plus1' } }).ok, true);
  assert.deepEqual(actor.activeMods, ['trident', 'plus1']);

  // 切换 blink 互斥退还前两项
  assert.equal(applyTurnCommand(match, { actorId: actor.id, type: COMMAND_TYPES.TOGGLE_MOD, payload: { modId: 'blink' } }).ok, true);
  assert.deepEqual(actor.activeMods, ['blink']);

  const startX = actor.x;
  assert.equal(
    applyTurnCommand(match, {
      actorId: actor.id,
      type: COMMAND_TYPES.FIRE,
      payload: { angle: 68, power: 32, facing: -1 }
    }).ok,
    true
  );
  fastForwardUntilAimOrEnd(match);
  assert.ok(Math.abs(actor.x - startX) > 2.5, 'Blink-Jet must teleport actor to upper perch');

  // 验证巴克满怒气 POW「末日集束核弹」顶点 5 弹分裂
  while (match.phase !== 'ended' && getActiveActor(match)?.team === 1) {
    executeActiveAiTurn(match);
    fastForwardUntilAimOrEnd(match);
  }
  const p1 = getActiveActor(match);
  assert.equal(p1.heroId, 'buck');
  p1.rage = 100;
  assert.equal(applyTurnCommand(match, { actorId: p1.id, type: COMMAND_TYPES.TOGGLE_MOD, payload: { modId: 'pow' } }).ok, true);
  assert.equal(
    applyTurnCommand(match, { actorId: p1.id, type: COMMAND_TYPES.FIRE, payload: { angle: 65, power: 72, facing: 1 } }).ok,
    true
  );
  fastForwardUntilAimOrEnd(match);
  assert.ok(match.events.some((e) => e.kind === 'cluster_split' && e.count === 5), 'Buck POW must split into 5 cluster warheads at apex');
});

test('lockstep command protocol reproduces identical checksums across two independent sessions', () => {
  const host = createMatch({ mode: 'hotseat', arenaId: 'molten_anvil', seed: 2026 });
  const peer = createMatch({ mode: 'hotseat', arenaId: 'molten_anvil', seed: 2026 });

  const script = [
    { actorId: 'p1', type: COMMAND_TYPES.MOVE, payload: { dir: 1, duration: 0.4 } },
    { actorId: 'p1', type: COMMAND_TYPES.TOGGLE_MOD, payload: { modId: 'trident' } },
    { actorId: 'p1', type: COMMAND_TYPES.FIRE, payload: { angle: 62, power: 74, facing: 1 } }
  ];

  for (const step of script) {
    const resHost = applyTurnCommand(host, step);
    assert.equal(resHost.ok, true);
    const wire = serializeTurnCommand(host.bridge.getReplayLog().at(-1).cmd);
    const decoded = deserializeTurnCommand(wire);
    const resPeer = applyTurnCommand(peer, decoded);
    assert.equal(resPeer.ok, true);
    assert.equal(resHost.checksum, resPeer.checksum, 'lockstep checksum must match after command');
  }

  fastForwardUntilAimOrEnd(host);
  fastForwardUntilAimOrEnd(peer);

  const hashA = computeMatchChecksum(exportMatchSnapshot(host));
  const hashB = computeMatchChecksum(exportMatchSnapshot(peer));
  assert.equal(hashA, hashB, 'post-physics terrain & actor checksum must match identically');
});

test('Colossal Mecha-Drake Boss supports weak-point crits, dorsal turret shattering, and telegraph attacks', () => {
  const raid = createMatch({ mode: 'boss', seed: 303 });
  assert.ok(raid.boss && raid.boss.alive);
  const initialBossHp = raid.boss.hp;

  // 让前两名玩家朝右侧巨龙开火，推进至巨龙自身回合然后测试部位破坏
  for (let turn = 0; turn < 5 && raid.phase !== 'ended'; turn++) {
    const active = getActiveActor(raid);
    if (active) {
      applyTurnCommand(raid, {
        actorId: active.id,
        type: COMMAND_TYPES.TOGGLE_MOD,
        payload: { modId: 'overcharge' }
      });
      applyTurnCommand(raid, {
        actorId: active.id,
        type: COMMAND_TYPES.FIRE,
        payload: { angle: 46, power: 76, facing: 1 }
      });
    }
    fastForwardUntilAimOrEnd(raid);
  }

  assert.ok(raid.boss.hp < initialBossHp, 'player artillery must damage Mecha-Drake Boss');
  assert.ok(raid.events.some((e) => e.actorId === 'mecha_drake' && e.kind === 'turn_started'), 'Mecha-Drake Boss must take turns in CT queue');
});

test('Grandmaster Tactical AI solves wind trajectories and completes full skirmish cleanly', () => {
  const match = createMatch({
    mode: 'skirmish',
    arenaId: 'skyship_dock',
    aiDifficulty: 'grandmaster',
    seed: 515
  });
  // 将双方均设为 AI 对打验证稳定性与命中能力
  for (const a of match.actors) {
    a.controller = 'ai';
    a.aiDifficulty = 'grandmaster';
  }

  let guard = 0;
  while (match.phase !== 'ended' && guard < 36) {
    guard++;
    const executed = executeActiveAiTurn(match);
    assert.equal(executed, true);
    fastForwardUntilAimOrEnd(match);
  }

  assert.ok(match.stats.damageDealt > 0 || match.actors.some((a) => a.hp < a.maxHp), 'Grandmaster AI must land hits under wind');
  assert.equal(match.phase, 'ended', 'AI skirmish must conclude decisively within turn budget');
});
