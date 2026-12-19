// 存档系统：基于白鹭 7.3.0 @egret/engine/kit 的 createSaveStore + shapeOf 构建版本化安全存档。
// 记录 6 关战役星章、熔炉机械巨龙讨伐次数、3 关特训靶场评级、胜场、挖坑秒杀纪录以及双语/音量/减弱动画偏好。

import { createSaveStore, shapeOf } from '@egret/engine/kit';
import { CAMPAIGN_STAGES } from './sim/arenas.mjs';
import { HERO_ORDER } from './sim/heroes.mjs';

export const SAVE_KEY = 'skyforge-blitz';

export const freshSave = (language = 'zh') => ({
  unlockedStage: 1,
  // Each captain can earn each stage's badge. A zero salvo count is never a
  // record, so a staged win or a zero-shot accident cannot erase a run.
  stageRecords: Object.fromEntries(CAMPAIGN_STAGES.map(({id}) => [
    id, { bestShots: 0, captain: '', partner: '', badges: 0 }
  ])),
  campaignStars: {
    'stage-1': 0,
    'stage-2': 0,
    'stage-3': 0,
    'stage-4': 0,
    'stage-5': 0,
    'stage-6': 0
  },
  trialStars: {
    'trial-high-arc': 0,
    'trial-trident-chain': 0,
    'trial-blink-snipe': 0
  },
  bossClears: 0,
  wins: 0,
  plays: 0,
  pitfallKos: 0,
  bestDamage: 0,
  settings: {
    language: language === 'en' ? 'en' : 'zh',
    sound: true,
    music: true,
    reducedMotion: false
  }
});

const starValidator = { int: true, min: 0, max: 3 };

export const saveShape = shapeOf(freshSave, {
  'stageRecords.*.bestShots': { int: true, min: 0 },
  'stageRecords.*.captain': ['', ...HERO_ORDER],
  'stageRecords.*.partner': ['', ...HERO_ORDER],
  'stageRecords.*.badges': { int: true, min: 0, max: (1 << HERO_ORDER.length) - 1 },
  unlockedStage: { int: true, min: 1, max: 6 },
  'campaignStars.stage-1': starValidator,
  'campaignStars.stage-2': starValidator,
  'campaignStars.stage-3': starValidator,
  'campaignStars.stage-4': starValidator,
  'campaignStars.stage-5': starValidator,
  'campaignStars.stage-6': starValidator,
  'trialStars.trial-high-arc': starValidator,
  'trialStars.trial-trident-chain': starValidator,
  'trialStars.trial-blink-snipe': starValidator,
  bossClears: { int: true, min: 0 },
  wins: { int: true, min: 0 },
  plays: { int: true, min: 0 },
  pitfallKos: { int: true, min: 0 },
  bestDamage: { int: true, min: 0 },
  'settings.language': ['zh', 'en']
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

export function totalCampaignStars(data) {
  return Object.values(data.campaignStars ?? {}).reduce((sum, n) => sum + (Number(n) || 0), 0);
}

export function captainBadge(heroId) {
  const i = HERO_ORDER.indexOf(heroId);
  return i >= 0 ? 1 << i : 0;
}

export function campaignResult(data, match) {
  if (match.mode !== 'campaign') return null;
  const record = data.stageRecords[match.stageId];
  const captain = match.actors?.[0]?.heroId ?? '';
  const partner = match.actors?.find(a => a.team === 0 && a.id !== match.actors[0].id)?.heroId ?? '';
  const victory = match.outcome === 'victory';
  const shots = match.stats.shotsFired;
  const badge = victory && earnedTactic(match) ? captainBadge(captain) : 0;
  return {
    captain, partner, badge,
    newBadge: Boolean(badge && !(record.badges & badge)),
    newBest: victory && shots > 0 && (!record.bestShots || shots < record.bestShots)
  };
}

export function earnedTactic(match) {
  const field = CAMPAIGN_STAGES.find(stage => stage.id === match.stageId)?.tactic;
  return Boolean(field && match.stats[field] > 0);
}

/**
 * 记录一局对局结果，返回是否刷新星章或最高伤害纪录。
 */
export function recordMatchResult(data, match) {
  data.plays++;
  data.pitfallKos += match.stats.pitfallKos ?? 0;

  let improved = false;
  const dmg = Math.round(match.stats.damageDealt ?? 0);
  if (dmg > data.bestDamage) {
    data.bestDamage = dmg;
    improved = true;
  }

  if (match.outcome === 'victory') {
    data.wins++;
    const stars = Math.max(1, Math.min(3, match.stars || 1));

    if (match.mode === 'campaign' && match.stageId) {
      const record = data.stageRecords[match.stageId];
      const result = campaignResult(data, match);
      if (result.newBest) {
        record.bestShots = match.stats.shotsFired;
        record.captain = result.captain;
        record.partner = result.partner;
      }
      record.badges |= result.badge;
      improved ||= result.newBest || result.newBadge;
      const prev = data.campaignStars[match.stageId] ?? 0;
      if (stars > prev) {
        data.campaignStars[match.stageId] = stars;
        improved = true;
      }
      const stageNum = Number(match.stageId.split('-')[1] || 1);
      if (stageNum >= data.unlockedStage && stageNum < 6) {
        data.unlockedStage = stageNum + 1;
      }
      if (stageNum === 6) {
        data.bossClears++;
      }
    } else if (match.mode === 'boss') {
      data.bossClears++;
      if (stars > (data.campaignStars['stage-6'] ?? 0)) {
        data.campaignStars['stage-6'] = stars;
        improved = true;
      }
    } else if (match.mode === 'range' && match.trialId) {
      const prev = data.trialStars[match.trialId] ?? 0;
      if (stars > prev) {
        data.trialStars[match.trialId] = stars;
        improved = true;
      }
    }
  }

  return improved;
}
