export const STORAGE_KEY = 'egret.onescroll.album.v1';

export const SEALS = [
  {
    id: 'reflection',
    seal: '水影',
    title: '信安水影',
    district: '衢州 · 水亭门',
    clue: '水亭门左岸临水观影',
    detail: '记下城楼塔影与水面扁舟。',
  },
  {
    id: 'stele',
    seal: '古渡',
    title: '古渡碑拓',
    district: '衢州 · 水亭门',
    clue: '水亭门右岸传拓古渡诗碑',
    detail: '乌金拓出“水亭望徽道，一棹入烟岚”。',
  },
  {
    id: 'tofu',
    seal: '知味',
    title: '虎皮知味',
    district: '徽州 · 巷口小摊',
    clue: '毛豆腐两面皆在金边火候翻起',
    detail: '双面虎皮金边，外酥里嫩分予同行。',
  },
  {
    id: 'pigment',
    seal: '丹青',
    title: '辰砂丹青',
    district: '徽州 · 东巷丹青铺',
    clue: '东巷辨识辰砂并细研成泥',
    detail: '择徽州辰砂研匀，可入饾版点染晓日丹枫。',
  },
  {
    id: 'arch',
    seal: '石坊',
    title: '八脚石坊',
    district: '徽州 · 许国石坊',
    clue: '石坊南畔辨明八柱形制与雕纹',
    detail: '四面八柱合围成井，梁刻双鸟，础卧卷鬃狮。',
  },
  {
    id: 'collate',
    seal: '校书',
    title: '南孔校书',
    district: '衢州 · 南孔书屋',
    clue: '书屋西案补齐游记残页三句',
    detail: '落墨成桥、饾版分色、银杏满庭，残卷归真。',
  },
];

const VALID_SEALS = new Set(SEALS.map(entry => entry.id));
const VALID_ENDINGS = new Set(['boat', 'artist', 'scroll']);
const RANK_ORDER = { 佳品: 1, 妙品: 2, 神品: 3 };

export function emptyAlbum() {
  return {
    version: 1,
    seals: [],
    endings: [],
    bestRank: null,
    vermilionMastered: false,
    runs: 0,
  };
}

function normalizeAlbum(raw) {
  const base = emptyAlbum();
  if (!raw || typeof raw !== 'object') return base;
  if (Array.isArray(raw.seals)) {
    const picked = new Set(raw.seals.filter(id => VALID_SEALS.has(id)));
    base.seals = SEALS.map(item => item.id).filter(id => picked.has(id));
  }
  if (Array.isArray(raw.endings)) {
    base.endings = [...VALID_ENDINGS].filter(id => raw.endings.includes(id));
  }
  if (typeof raw.bestRank === 'string' && Object.hasOwn(RANK_ORDER, raw.bestRank)) {
    base.bestRank = raw.bestRank;
  }
  base.vermilionMastered = Boolean(raw.vermilionMastered);
  base.runs = Number.isInteger(raw.runs) && raw.runs >= 0 ? raw.runs : 0;
  return base;
}

export function loadAlbum(storage) {
  if (!storage || typeof storage.getItem !== 'function') return emptyAlbum();
  try {
    const text = storage.getItem(STORAGE_KEY);
    if (!text) return emptyAlbum();
    return normalizeAlbum(JSON.parse(text));
  } catch {
    return emptyAlbum();
  }
}

export function saveAlbum(storage, album) {
  const normalized = normalizeAlbum(album);
  if (!storage || typeof storage.setItem !== 'function') return normalized;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore quota or private-browsing storage restrictions.
  }
  return normalized;
}

export function mergeAlbum(album, { seals = [], ending = null, rank = null, vermilionPrinted = false, completed = false } = {}) {
  const current = normalizeAlbum(album);
  const sealSet = new Set([...current.seals, ...seals.filter(id => VALID_SEALS.has(id))]);
  const endingSet = new Set(current.endings);
  if (VALID_ENDINGS.has(ending)) endingSet.add(ending);
  let bestRank = current.bestRank;
  if (rank && Object.hasOwn(RANK_ORDER, rank)) {
    if (!bestRank || RANK_ORDER[rank] > RANK_ORDER[bestRank]) bestRank = rank;
  }
  return {
    version: 1,
    seals: SEALS.map(item => item.id).filter(id => sealSet.has(id)),
    endings: [...VALID_ENDINGS].filter(id => endingSet.has(id)),
    bestRank,
    vermilionMastered: current.vermilionMastered || Boolean(vermilionPrinted),
    runs: current.runs + (completed ? 1 : 0),
  };
}
