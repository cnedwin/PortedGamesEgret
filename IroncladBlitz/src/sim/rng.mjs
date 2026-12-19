// 确定性随机数与几何数学工具：纯逻辑层禁止使用 Math.random()，确保相同种子在单机测试、回放与未来联机帧同步下结果完全一致。
// Deterministic PRNG and math utilities: no Math.random() in src/sim/, keeping tests, replays and future lockstep multiplayer identical.

export const FIXED_DT = 1 / 60;
export const TAU = Math.PI * 2;

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function wrapAngle(rad) {
  let a = rad % TAU;
  if (a > Math.PI) a -= TAU;
  if (a < -Math.PI) a += TAU;
  return a;
}

export function lerpAngle(from, to, maxStep) {
  const diff = wrapAngle(to - from);
  if (Math.abs(diff) <= maxStep) return wrapAngle(to);
  return wrapAngle(from + Math.sign(diff) * maxStep);
}

export function distSq(ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  return dx * dx + dz * dz;
}

export function dist(ax, az, bx, bz) {
  return Math.hypot(bx - ax, bz - az);
}

/** Deterministic 32-bit Mulberry32 PRNG. */
export function createRng(seed = 1) {
  let state = (Number(seed) | 0) >>> 0;
  if (state === 0) state = 0x6d2b79f5;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    get state() {
      return state;
    },
    set state(v) {
      state = (Number(v) | 0) >>> 0 || 0x6d2b79f5;
    },
    next,
    range(min, max) {
      return min + (max - min) * next();
    },
    int(min, maxInclusive) {
      return min + Math.floor(next() * (maxInclusive - min + 1));
    },
    chance(probability) {
      return next() < probability;
    },
    pick(list) {
      if (!list.length) return undefined;
      return list[Math.floor(next() * list.length)];
    }
  };
}

/** Deterministic FNV-1a 32-bit checksum over quantized simulation numbers. */
export function hashInts(values) {
  let h = 0x811c9dc5;
  for (let i = 0; i < values.length; i++) {
    let v = (values[i] | 0) >>> 0;
    h ^= v & 0xff;
    h = Math.imul(h, 0x01000193) >>> 0;
    h ^= (v >>> 8) & 0xff;
    h = Math.imul(h, 0x01000193) >>> 0;
    h ^= (v >>> 16) & 0xff;
    h = Math.imul(h, 0x01000193) >>> 0;
    h ^= (v >>> 24) & 0xff;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}
