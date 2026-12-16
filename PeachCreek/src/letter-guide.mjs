// A destination is a suggestion, never an order. The inspector quotes the selected site again
// before the player spends anything. Use real plot coordinates across the boundaries of wards.
import { BUILDINGS, ZONE_BONUS, ZONES } from './sim/data.mjs';
import { PLOTS_PER_DISTRICT, plotPlan, plotPosition, quote, wardIsOpen, wardRecommendation } from './sim/world.mjs';

function buildingSite(s, kind) {
  const anchors = s.plots.flatMap((plot, key) => plot.kind === kind && plot.level > 0 ? [plotPosition(key)] : []);
  const focus = BUILDINGS[kind].zone[0];
  let vacant, existing;
  s.plots.forEach((plot, key) => {
    const ward = Math.floor(key / PLOTS_PER_DISTRICT);
    if (!wardIsOpen(s, ward) || (plot.kind && plot.kind !== kind)) return;
    const offer = quote(s, { type: 'plot', key, kind });
    if (offer.why) return;
    if (plot.kind) {
      if (!existing || offer.level < existing.level) existing = { key, level: offer.level };
      return;
    }
    const { x, y } = plotPosition(key);
    const distance = Math.min(...anchors.map((p) => Math.abs(x - p.x) + Math.abs(y - p.y)));
    const score = plotPlan(s, key, kind).multiplier * (1 + (s.districts[ward].zone === focus ? ZONE_BONUS : 0));
    if (!vacant || score > vacant.score || (score === vacant.score && distance < vacant.distance)) {
      vacant = { key, score, distance };
    }
  });
  const chosen = vacant ?? existing;
  return chosen && { type: 'plot', key: chosen.key };
}

function woodland(s) {
  let best;
  s.nodes.forEach((node, key) => {
    if (!node.found || node.kind !== 'forest' || quote(s, { type: 'node', key }).why) return;
    // Improve a working site first, then consider opening a surveyed one.
    const priority = node.level || Infinity;
    if (!best || priority < best.priority) best = { key, priority };
  });
  return best && { type: 'node', key: best.key };
}

function district(s, kind) {
  const candidates = [];
  s.districts.forEach(({ zone }, key) => {
    if (!wardIsOpen(s, key)) return;
    const first = key * PLOTS_PER_DISTRICT;
    const sites = s.plots.slice(first, first + PLOTS_PER_DISTRICT);
    const weight = (focus) => sites.reduce((sum, plot) =>
      sum + (plot.kind && BUILDINGS[plot.kind].zone[0] === focus ? Math.max(1, plot.level) : 0), 0);
    const changed = zone !== kind;
    // If every open ward already matches, point to the least disruptive place to choose
    // Mixed use and then restore the requested focus. A mere tap on the same focus never counts.
    const gain = (changed ? weight(kind) : 0) - weight(zone);
    candidates.push({ key, changed, gain, recommended: wardRecommendation(key) === kind });
  });
  candidates.sort((a, b) => b.changed - a.changed || b.gain - a.gain || b.recommended - a.recommended);
  if (candidates.length) return { type: 'ward', key: candidates[0].key };
}

/** Resolve the chosen reply to a map destination or an existing ledger, without mutating the county. */
export function letterTarget(s, choice) {
  const { action, kind } = choice ?? {};
  const fallback = { tab: 'build' };
  if (action === 'tax') return { type: 'yamen', key: 0 };
  if (action === 'post' && kind === 'registrar') return { tab: 'talent' };
  if (action === 'zone' && ZONES.includes(kind)) return district(s, kind) ?? fallback;
  if (action !== 'build') return fallback;
  if (kind === 'forest') return woodland(s) ?? fallback;
  if (Object.hasOwn(BUILDINGS, kind)) return buildingSite(s, kind) ?? fallback;
  return fallback;
}
