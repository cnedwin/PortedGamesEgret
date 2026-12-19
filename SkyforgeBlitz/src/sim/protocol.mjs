// 联机扩展预留指令协议（Lockstep Command & Transport Seam）：
// 当前版本默认挂载 LocalHumanController / HotseatController / TacticalAiController；
// 所有玩家与 AI 的回合操作均序列化为标准 TurnCommand，未来接入 @egret/egs-client 或 WebSocket 房间时，
// 只需注入 RemoteTransportController 即可在零改动核心模拟层的前提下实现跨端同步对战。

import { fnv1aHash } from './rng.mjs';

export const PROTOCOL_VERSION = 1;

export const COMMAND_TYPES = Object.freeze({
  MOVE: 'MOVE',
  AIM: 'AIM',
  TOGGLE_MOD: 'TOGGLE_MOD',
  USE_SUPPORT: 'USE_SUPPORT',
  FIRE: 'FIRE',
  SKIP: 'SKIP'
});

const VALID_TYPES = new Set(Object.values(COMMAND_TYPES));

export function createTurnCommand({
  matchId = 'local-match',
  seq = 0,
  turnIndex = 0,
  actorId,
  type,
  payload = {}
}) {
  if (!actorId || typeof actorId !== 'string') {
    throw new Error('TurnCommand requires a string actorId');
  }
  if (!VALID_TYPES.has(type)) {
    throw new Error(`Unsupported TurnCommand type: ${type}`);
  }
  return {
    v: PROTOCOL_VERSION,
    matchId: String(matchId),
    seq: Math.trunc(seq),
    turnIndex: Math.trunc(turnIndex),
    actorId,
    type,
    payload: structuredCloneSafe(payload)
  };
}

function structuredCloneSafe(value) {
  if (value === null || typeof value !== 'object') return value;
  return JSON.parse(JSON.stringify(value));
}

export function validateTurnCommand(cmd) {
  if (!cmd || typeof cmd !== 'object') return { ok: false, reason: 'not-an-object' };
  if (cmd.v !== PROTOCOL_VERSION) return { ok: false, reason: 'version-mismatch' };
  if (typeof cmd.matchId !== 'string' || !cmd.matchId) return { ok: false, reason: 'invalid-match-id' };
  if (!Number.isInteger(cmd.seq) || cmd.seq < 0) return { ok: false, reason: 'invalid-seq' };
  if (!Number.isInteger(cmd.turnIndex) || cmd.turnIndex < 0) return { ok: false, reason: 'invalid-turn-index' };
  if (typeof cmd.actorId !== 'string' || !cmd.actorId) return { ok: false, reason: 'invalid-actor-id' };
  if (!VALID_TYPES.has(cmd.type)) return { ok: false, reason: 'invalid-command-type' };
  if (cmd.type === COMMAND_TYPES.MOVE) {
    const dir = cmd.payload?.dir;
    const duration = cmd.payload?.duration;
    if ((dir !== -1 && dir !== 1) || typeof duration !== 'number' || !Number.isFinite(duration) || duration <= 0) {
      return { ok: false, reason: 'invalid-move-payload' };
    }
  } else if (cmd.type === COMMAND_TYPES.AIM) {
    const { angle, facing } = cmd.payload ?? {};
    if (typeof angle !== 'number' || !Number.isFinite(angle)) {
      return { ok: false, reason: 'invalid-aim-payload' };
    }
    if (facing !== undefined && facing !== -1 && facing !== 1) {
      return { ok: false, reason: 'invalid-facing' };
    }
  } else if (cmd.type === COMMAND_TYPES.TOGGLE_MOD || cmd.type === COMMAND_TYPES.USE_SUPPORT) {
    if (typeof cmd.payload?.modId !== 'string' || !cmd.payload.modId) {
      return { ok: false, reason: 'invalid-mod-id' };
    }
  } else if (cmd.type === COMMAND_TYPES.FIRE) {
    const { angle, power, facing } = cmd.payload ?? {};
    if (
      typeof angle !== 'number' || !Number.isFinite(angle) ||
      typeof power !== 'number' || !Number.isFinite(power) || power < 1 || power > 100 ||
      (facing !== -1 && facing !== 1)
    ) {
      return { ok: false, reason: 'invalid-fire-payload' };
    }
  }
  return { ok: true, reason: null };
}

export function serializeTurnCommand(cmd) {
  const verdict = validateTurnCommand(cmd);
  if (!verdict.ok) throw new Error(`Invalid TurnCommand (${verdict.reason})`);
  return JSON.stringify(cmd);
}

export function deserializeTurnCommand(raw) {
  const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
  const verdict = validateTurnCommand(parsed);
  if (!verdict.ok) throw new Error(`Invalid TurnCommand (${verdict.reason})`);
  return parsed;
}

export function computeMatchChecksum(snapshot) {
  const compact = {
    seed: snapshot.rngState,
    turn: snapshot.turnIndex,
    wind: Math.round(snapshot.wind * 1000),
    terrainDigest: snapshot.terrainDigest,
    actors: snapshot.actors.map((a) => [
      a.id,
      a.alive ? 1 : 0,
      Math.round(a.x * 100),
      Math.round(a.y * 100),
      Math.round(a.hp),
      Math.round(a.rage),
      Math.round(a.ct)
    ]),
    bossParts: snapshot.bossParts
      ? Object.entries(snapshot.bossParts).map(([k, v]) => [k, Math.round(v.hp), v.broken ? 1 : 0])
      : null
  };
  return fnv1aHash(JSON.stringify(compact));
}

/**
 * 标准联机传输桥接器存根（预留未来对接 @egret/egs-client 或 WebSocket 帧同步服务）。
 * Pluggable transport bridge reserved for future EGS / WebSocket lockstep rooms.
 */
export function createCommandBridge({ transport = null } = {}) {
  const log = [];
  const listeners = new Set();

  function emit(cmd, checksum) {
    const entry = { cmd: structuredCloneSafe(cmd), checksum };
    log.push(entry);
    transport?.send?.(entry);
    for (const fn of listeners) fn(entry);
    return entry;
  }

  return {
    mode: transport ? 'networked' : 'local-loopback',
    recordOutgoing: emit,
    receiveIncoming(packet, localChecksumVerifier) {
      const cmd = deserializeTurnCommand(packet.cmd ?? packet);
      const localChecksum = localChecksumVerifier?.(cmd);
      const desynced = Boolean(packet.checksum && localChecksum && packet.checksum !== localChecksum);
      return { cmd, desynced, expected: packet.checksum ?? null, actual: localChecksum ?? null };
    },
    onCommand(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    getReplayLog: () => log.slice()
  };
}
