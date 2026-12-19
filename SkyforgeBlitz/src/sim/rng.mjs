// 确定性伪随机数与状态摘要：保证单机回放、AI 弹道推演以及未来联机帧同步（Lockstep）零误差一致。
// Deterministic PRNG and FNV-1a checksum for reproducible physics, AI trajectory solving, and future lockstep multiplayer.

export function normalizeSeed(seed = 1) {
  const n = Number(seed);
  if (!Number.isFinite(n)) return 0x6d2b79f5;
  return (Math.imul(Math.trunc(n) ^ 0x9e3779b9, 0x85ebca6b) >>> 0) || 0x6d2b79f5;
}

export function createRng(seed = 1) {
  let state = normalizeSeed(seed);

  function nextUint32() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  return {
    getState: () => state,
    setState: (next) => {
      state = (Number(next) >>> 0) || 0x6d2b79f5;
    },
    next: () => nextUint32() / 4294967296,
    range: (min, max) => min + (max - min) * (nextUint32() / 4294967296),
    int: (min, maxInclusive) => min + Math.floor((nextUint32() / 4294967296) * (maxInclusive - min + 1)),
    pick: (items) => items[Math.floor((nextUint32() / 4294967296) * items.length)]
  };
}

export function fnv1aHash(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}
