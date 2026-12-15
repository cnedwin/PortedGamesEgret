import { CHARGED_RELEASE } from './combat-tells.mjs';

const clamp01 = (value) => Math.max(0, Math.min(1, value));
const smooth = (t) => t * t * (3 - 2 * t);
const SWING_TEMPO = {
  knife: [0.55, 0.29],
  jian: [0.61, 0.36],
  sabre: [0.65, 0.44],
  spear: [0.67, 0.4],
  ji: [0.7, 0.46],
  zhanma: [0.72, 0.51],
  axe: [0.74, 0.55]
};

/**
 * The four spans run from ready to loaded, contact, follow-through and back to ready.
 * The centre of the sweep stays on strikeAt, including after a held release.
 */
export function swingPhase(action, weapon, attackHeld) {
  const [naturalLoad, follow] = SWING_TEMPO[weapon] ?? SWING_TEMPO.sabre;
  if (!action.struck) {
    if (action.driveAt !== undefined) {
      const drive = clamp01((action.t - action.driveAt) / CHARGED_RELEASE);
      return 1 + drive * (0.18 + 0.82 * drive);
    }
    const wind = clamp01(action.t / action.wind);
    // The PC gesture reserves part of its wind-up for the committed stroke, even at full charge.
    const load = action.releaseOnly && action.prepCap > 0 ? action.prepCap / action.wind : naturalLoad;
    if (wind < load) return smooth(wind / load);
    if (action.awaitingRelease || !action.releaseOnly && (action.held > 0 || attackHeld && !action.quick)) return 1;
    const sweep = clamp01((wind - load) / (1 - load));
    return 1 + sweep * (0.18 + 0.82 * sweep);
  }
  const recovery = clamp01((action.t - action.strikeAt) / action.recover);
  if (recovery < follow) return 2 + (1 - (1 - recovery / follow) ** 2);
  return 3 + smooth((recovery - follow) / (1 - follow));
}
