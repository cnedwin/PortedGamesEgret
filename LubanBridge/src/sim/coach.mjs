// 匠人引路只读图纸。桥面相通和桥身能承重是两回事，后者仍需试通。
// The guide reads the drawing. Only a test crossing can tell whether a connected deck carries the load.
import { fixedPoints, key, whyNot } from './design.mjs';
import { MATERIALS } from './materials.mjs';

/** Follow shared deck joints from the left road end. Drawing either way is fine, driving back or up a wall is not. */
export function deckStatus(level, design) {
  const [[left, start], [right, end]] = level.anchors;
  const edges = new Map();
  // Ignore duplicates in the connectivity graph. Keep the normal placement checks for old saved drawings.
  const site = { ...design, members: [] };
  for (const m of design.members) {
    if (!Array.isArray(m) || !MATERIALS[m[4]]?.deck) continue;
    let [x, y, u, v, material] = m;
    if (![x, y, u, v].every(Number.isInteger) || x === u || whyNot(level, site, x, y, u, v, material)) continue;
    if (u < x) [x, y, u, v] = [u, v, x, y];
    const a = key(x, y);
    if (!edges.has(a)) edges.set(a, []);
    edges.get(a).push([u, v]);
  }
  const reached = new Set([key(left, start)]);
  let farthest = left;
  // Set iteration visits newly reached joints once, including branches in a player-designed deck.
  for (const joint of reached) {
    for (const [x, y] of edges.get(joint) ?? []) {
      if (x === right && y === end) return { connected: true, percent: 100 };
      reached.add(key(x, y));
      farthest = Math.max(farthest, x);
    }
  }
  return { connected: false, percent: Math.min(99, Math.round((100 * (farthest - left)) / (right - left))) };
}

function memberKey([x, y, u, v, material]) {
  const a = key(x, y),
    b = key(u, v);
  return a < b ? a + '/' + b + '/' + material : b + '/' + a + '/' + material;
}

/** Offer one stroke only while the player's drawing is a subset of this plan, including the materials. */
export function suggestStep(level, design) {
  const plan = level.reference;
  if (!plan) return null;
  const piers = new Set(plan.piers);
  const boats = new Map(plan.pontoons.map((p) => [key(...p), p]));
  const remaining = new Map(plan.members.map((m) => [memberKey(m), m]));
  for (const i of design.piers) if (!piers.delete(i)) return null;
  for (const p of design.pontoons) if (!Array.isArray(p) || !boats.delete(key(...p))) return null;
  for (const m of design.members) if (!Array.isArray(m) || !remaining.delete(memberKey(m))) return null;

  if (piers.size) return { kind: 'pier', index: piers.values().next().value };
  if (boats.size) return { kind: 'pontoon', point: [...boats.values().next().value] };

  // The channel plans describe the banks first and the hump last. Walk across in road order instead.
  const missing = [...remaining.values()];
  const deck = missing.filter((m) => MATERIALS[m[4]].deck).sort((a, b) => a[0] - b[0]);
  if (deck.length) return { kind: 'member', member: [...deck[0]] };

  // Begin every support at an existing joint. Close a triangle with the current material when possible.
  const joints = new Set([...fixedPoints(level, design), ...design.pontoons].map((p) => key(...p)));
  for (const [x, y, u, v] of design.members) joints.add(key(x, y)).add(key(u, v));
  let next = null;
  for (const [x, y, u, v, material] of missing) {
    const a = joints.has(key(x, y)),
      b = joints.has(key(u, v));
    if (!a && !b) continue;
    if (a && b && (!next || material === next[4])) return { kind: 'member', member: [x, y, u, v, material] };
    if (!next) next = a ? [x, y, u, v, material] : [u, v, x, y, material];
  }
  return next ? { kind: 'member', member: next } : null;
}
