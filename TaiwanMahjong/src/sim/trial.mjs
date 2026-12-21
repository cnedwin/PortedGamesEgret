// Practice compares only public shapes. A discarded tile moves from hand to
// river and stays visible, so both trials use the same pre-discard seen counts.
import { kindOf, needOf, seenBy } from './game.mjs';
import { countsOf, improvements, isHonour, suitOf } from './hand.mjs';

function shapeAfter(counts, kind) {
  if (counts[kind] >= 2) return 'trialSet';
  if (counts[kind] === 1) return 'trialPair';
  if (isHonour(kind)) return 'trialHonour';
  const has = offset => suitOf(kind + offset) === suitOf(kind) && counts[kind + offset] > 0;
  if (has(-1) && has(1)) return 'trialMiddle';
  if (has(-1) || has(1)) return 'trialRun';
  if (has(-2) || has(2)) return 'trialGap';
  return 'trialLone';
}

export function trialDiscards(match, ids) {
  const player = match.hand.players[0];
  const seen = seenBy(match, 0), need = needOf(player);
  const counts = countsOf(player.hand.map(kindOf));
  const plans = [];
  for (const id of ids) {
    const kind = kindOf(id);
    if (!player.hand.includes(id) || plans.some(p => p.kind === kind)) continue;
    counts[kind]--;
    const { kinds, total, shanten } = improvements(counts, need, seen);
    const reason = shapeAfter(counts, kind);
    counts[kind]++;
    const draws = kinds.map(tile => ({ tile, unseen: 4 - seen[tile] }));
    plans.push({ id, kind, shanten, total, draws, reason });
    if (plans.length === 2) break;
  }
  return plans;
}

/** Preserve the first idea while trying alternatives. Tapping it again unpins it. */
export function pickTrial(ids, id) {
  const other = ids.findIndex(value => kindOf(value) === kindOf(id));
  return other < 0 ? [...ids.slice(0, 1), id] : ids.filter((_, index) => index !== other);
}
