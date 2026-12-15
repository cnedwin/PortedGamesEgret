import { createSaveStore } from '@egret/engine/kit';

import { campaignStars } from './sim/campaign.mjs';

export const SAVE_KEY = 'canal-watch';

const freshCampaign = () => ({
  unlocked: 1, stars: [0, 0, 0], ranks: { marshal: 1, steward: 1 },
  chapter: 0, officer: 'marshal', last: null, plays: 0, wins: 0
});
const rank = n => Number.isInteger(n) && n >= 1 && n <= 5;
function validCampaign(c) {
  return Boolean(c && Number.isInteger(c.unlocked) && c.unlocked >= 1 && c.unlocked <= 3 &&
    Number.isInteger(c.chapter) && c.chapter >= 0 && c.chapter < c.unlocked &&
    Array.isArray(c.stars) && c.stars.length === 3 && c.stars.every(isStars) &&
    ['marshal', 'steward'].includes(c.officer) && rank(c.ranks?.marshal) && rank(c.ranks?.steward) &&
    Number.isInteger(c.plays) && Number.isInteger(c.wins));
}

/** What someone who has never played has. `language` starts from the browser's language. */
export const freshSave = (language = 'zh') => ({
  best: { normal: 0, hard: 0 },
  campaign: freshCampaign(),
  plays: 0,
  wins: 0,
  settings: { language, sound: true, music: true, reducedMotion: false }
});

const isStars = (n) => Number.isInteger(n) && n >= 0 && n <= 3;

/**
 * Open the save in `storage`: the page's (`browserSaveStorage()`), or one in memory for tests. `onProblem` hears of a
 * save that could not be read (it starts again, the old text kept under `<key>.unread`) or written.
 */
export function openSave(storage, language = 'zh', onProblem = () => {}) {
  return createSaveStore({
    key: SAVE_KEY,
    version: 2,
    migrations: { 1: old => ({ ...old, campaign: freshCampaign() }) },
    defaults: () => freshSave(language),
    storage,
    onProblem,
    validate: (data) =>
      Boolean(data) && validCampaign(data.campaign) &&
      typeof data === 'object' &&
      typeof data.best === 'object' &&
      data.best !== null &&
      isStars(data.best.normal) &&
      isStars(data.best.hard) &&
      Number.isInteger(data.plays) &&
      Number.isInteger(data.wins) &&
      typeof data.settings === 'object' &&
      data.settings !== null &&
      (data.settings.language === 'zh' || data.settings.language === 'en')
  });
}

/** A game ended on `difficulty` with `stars` (0 when lost). Returns whether it is a new best. */
export function recordGame(data, difficulty, stars) {
  data.plays++;
  if (stars > 0) data.wins++;
  const best = stars > (data.best[difficulty] ?? 0);
  if (best) data.best[difficulty] = stars;
  return best;
}

/** Call inside save.update at the end of a campaign. Classic mode's stars
 * remain independent, while overall plays and wins include both formats. */
export function recordCampaign(data, world) {
  const c = world.campaign;
  if (!c || (world.state !== 'won' && world.state !== 'lost')) return false;
  const progress = data.campaign;
  const { chapter, officer } = c;
  const stars = campaignStars(world);
  const best = stars > progress.stars[chapter];
  data.plays++;
  progress.plays++;
  progress.officer = officer;
  progress.chapter = Math.min(chapter, progress.unlocked - 1);
  if (stars) {
    data.wins++;
    progress.wins++;
    progress.unlocked = Math.max(progress.unlocked, Math.min(3, chapter + 2));
    progress.ranks[officer] = Math.min(5, progress.ranks[officer] + 1);
    progress.stars[chapter] = Math.max(progress.stars[chapter], stars);
    progress.chapter = chapter;
  }
  progress.last = {
    chapter, officer, stars, seed: world.seed, difficulty: world.difficulty, lives: world.lives,
    kills: world.kills, held: c.held, delivered: c.delivered, lost: c.lost, overflows: c.overflows,
    income: c.income, dock: c.dock.level, choices: c.choices.slice(), defeat: c.defeat
  };
  return best;
}
