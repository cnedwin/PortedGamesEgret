// 存档系统：基于白鹭 7.3.0 kit 的 createSaveStore + shapeOf，记录战役解锁进度、最高战绩、选定战车与画质音效设置。
// Save store built on @egret/engine/kit createSaveStore + shapeOf: tracks campaign progress, high scores, selected chassis and settings.

import { createSaveStore, shapeOf } from '@egret/engine/kit';
import { HERO_ORDER } from './sim/catalog.mjs';
import { countMedals } from './sim/campaign.mjs';

export const SAVE_KEY = 'ironclad-blitz';

export const freshSave = (language = 'zh') => ({
  best: null,
  bestScore: 0,
  bestWave: 1,
  unlockedStage: 1,
  bossClears: 0,
  trialsCleared: 0,
  sectors: Array.from({ length: 12 }, () => ({ medals: 0, best: 0 })),
  plays: 0,
  selectedChassis: 'bulldog',
  settings: {
    language,
    sound: true,
    music: true,
    quality: 'auto',
    reducedMotion: false
  }
});

export const saveShape = shapeOf(freshSave, {
  best: (value) => value === null || (typeof value === 'number' && Number.isFinite(value) && value >= 0),
  bestScore: { int: true, min: 0 },
  bestWave: { int: true, min: 1 },
  unlockedStage: { int: true, min: 1, max: 12 },
  bossClears: { int: true, min: 0 },
  trialsCleared: { int: true, min: 0, max: 3 },
  sectors: rows => Array.isArray(rows) && rows.length === 12,
  'sectors.*.medals': [0, 1, 3, 5, 7],
  'sectors.*.best': { min: 0 },
  plays: { int: true, min: 0 },
  selectedChassis: [...HERO_ORDER],
  'settings.language': ['zh', 'en'],
  'settings.quality': ['auto', 'low', 'mid', 'high']
});

export function openSave(storage, language = 'zh', onProblem = () => {}) {
  return createSaveStore({
    key: SAVE_KEY,
    version: 1,
    defaults: () => freshSave(language),
    storage,
    onProblem,
    validate: saveShape.validate
  });
}

/** A round finished in `seconds`: keep the faster time. Returns whether it is a new best. */
export function recordRound(data, seconds) {
  data.plays++;
  const best = data.best === null || seconds < data.best;
  if (best) data.best = Math.round(seconds * 10) / 10;
  return best;
}

/** Record battle result into save data; returns true when a new personal record is set. */
export function recordBattleResult(data, { victory = false, mode = 'campaign', stage = 1, score = 0, wave = 1, seconds = 0, isBoss = false, medals = 1 } = {}) {
  data.plays++;
  let isRecord = false;
  if (score > data.bestScore) {
    data.bestScore = Math.round(score);
    isRecord = true;
  }
  if (mode === 'endless' && wave > data.bestWave) {
    data.bestWave = wave;
    isRecord = true;
  }
  if (victory) {
    const roundedTime = Math.max(0.1, Math.round(seconds * 10) / 10);
    if (data.best === null || roundedTime < data.best) {
      data.best = roundedTime;
      isRecord = true;
    }
    if ((mode === 'campaign' || mode === 'coop') && data.sectors[stage - 1]) {
      const row = data.sectors[stage - 1];
      row.medals |= 1 | (medals & 7);
      if (!row.best || roundedTime < row.best) {
        row.best = roundedTime;
        isRecord = true;
      }
      if (stage >= data.unlockedStage) data.unlockedStage = Math.min(12, stage + 1);
    }
    if (isBoss || mode === 'boss' || stage === 12) {
      data.bossClears++;
    }
    if (mode === 'trial') {
      data.trialsCleared = Math.max(data.trialsCleared, Math.min(3, stage));
    }
  }
  return isRecord;
}

export function medalTotal(data) {
  return data.sectors.reduce((sum, row) => sum + countMedals(row.medals), 0);
}
