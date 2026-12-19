// 确定性帧指令协议（预留未来多人在线联机帧同步扩展层）：
// 所有本地玩家、同屏 2P 热座、战术 AI 与未来远程网络节点统一产出 TankFrameCommand，由模拟层按 tick 顺序消费。
// Deterministic lockstep command seam: local P1, hotseat P2, AI bots and future remote EGS/WebSocket peers all emit TankFrameCommand.

import { clamp, hashInts, wrapAngle } from './rng.mjs';

export const PROTOCOL_VERSION = 1;
export const CONTROLLER_KINDS = Object.freeze(['local-p1', 'local-p2', 'ai', 'remote-net']);

const quantize = (n, scale = 1000) => Math.round(Number(n || 0) * scale);

/** Normalize and quantize one tank's per-tick command so local and network peers execute bit-identically. */
export function createFrameCommand(raw = {}) {
  const moveX = clamp(Number(raw.moveX || 0), -1, 1);
  const moveZ = clamp(Number(raw.moveZ || 0), -1, 1);
  const hasAim = typeof raw.aimAngle === 'number' && Number.isFinite(raw.aimAngle);
  return {
    v: PROTOCOL_VERSION,
    tick: Math.max(0, raw.tick | 0),
    slot: String(raw.slot ?? 'p1'),
    moveX: quantize(moveX) / 1000,
    moveZ: quantize(moveZ) / 1000,
    aimAngle: hasAim ? quantize(wrapAngle(raw.aimAngle), 10000) / 10000 : null,
    turretTurn: clamp(Number(raw.turretTurn || 0), -1, 1),
    fireMain: Boolean(raw.fireMain),
    fireSub: Boolean(raw.fireSub),
    fireUlt: Boolean(raw.fireUlt)
  };
}

export function validateFrameCommand(cmd) {
  return Boolean(
    cmd &&
      cmd.v === PROTOCOL_VERSION &&
      Number.isInteger(cmd.tick) &&
      cmd.tick >= 0 &&
      typeof cmd.slot === 'string' &&
      cmd.slot.length > 0 &&
      typeof cmd.moveX === 'number' &&
      Math.abs(cmd.moveX) <= 1 &&
      typeof cmd.moveZ === 'number' &&
      Math.abs(cmd.moveZ) <= 1 &&
      (cmd.aimAngle === null || (typeof cmd.aimAngle === 'number' && Number.isFinite(cmd.aimAngle))) &&
      typeof cmd.fireMain === 'boolean' &&
      typeof cmd.fireSub === 'boolean' &&
      typeof cmd.fireUlt === 'boolean'
  );
}

export function encodeCommandPacket(tick, commands, checksum = 0) {
  return JSON.stringify({
    v: PROTOCOL_VERSION,
    tick: tick | 0,
    checksum: checksum >>> 0,
    commands: commands.map((c) => createFrameCommand({ ...c, tick }))
  });
}

export function decodeCommandPacket(serialized) {
  const parsed = typeof serialized === 'string' ? JSON.parse(serialized) : serialized;
  if (!parsed || parsed.v !== PROTOCOL_VERSION || !Array.isArray(parsed.commands)) {
    throw new Error('INVALID_COMMAND_PACKET');
  }
  const commands = parsed.commands.map((c) => createFrameCommand(c));
  for (const cmd of commands) {
    if (!validateFrameCommand(cmd)) throw new Error('INVALID_FRAME_COMMAND');
  }
  return {
    v: PROTOCOL_VERSION,
    tick: parsed.tick | 0,
    checksum: (parsed.checksum | 0) >>> 0,
    commands
  };
}

/** Pluggable transport slot descriptor: ready to attach a remote WebSocket / EGS transport queue without altering world rules. */
export function createRemoteTransportSlot(slot = 'p2') {
  const inbox = new Map();
  return {
    slot,
    kind: 'remote-net',
    pushRemotePacket(serialized) {
      const packet = decodeCommandPacket(serialized);
      const found = packet.commands.find((c) => c.slot === slot);
      if (found) inbox.set(packet.tick, found);
      return packet;
    },
    pollCommand(tick) {
      const cmd = inbox.get(tick);
      if (cmd) inbox.delete(tick);
      return cmd ?? null;
    },
    get bufferedTicks() {
      return inbox.size;
    }
  };
}

/** Compute a deterministic FNV-1a checksum over the authoritative battle state for replay & lockstep desync detection. */
export function computeStateChecksum(world) {
  const ints = [
    world.tick,
    world.rng?.state ?? 0,
    world.score,
    Math.round((world.hq?.hp ?? 0) * 10),
    world.remainingSpawns,
    world.tanks.length,
    world.shells.length,
    world.mines.length
  ];
  for (let i = 0; i < world.grid.subMasks.length; i++) {
    ints.push(world.grid.tiles[i], world.grid.subMasks[i]);
  }
  for (const t of world.tanks) {
    ints.push(
      Math.round(t.x * 100),
      Math.round(t.z * 100),
      Math.round(t.hullAngle * 1000),
      Math.round(t.turretAngle * 1000),
      Math.round(t.hp * 10),
      t.stars
    );
  }
  for (const s of world.shells) {
    ints.push(Math.round(s.x * 100), Math.round(s.z * 100), Math.round(s.vx * 100), Math.round(s.vz * 100), s.bouncesLeft);
  }
  return hashInts(ints);
}
