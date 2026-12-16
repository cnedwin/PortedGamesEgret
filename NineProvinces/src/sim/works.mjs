import { NODES } from '../data/map.mjs';

/** Ceilings of a place's four works: fields, markets, walls, offices. */
export function caps(nodeId) {
  const n = NODES[nodeId];
  if (n.kind === 'pass') return { farm: 0, market: 0, wall: 40 + n.hard * 20, office: 0 };
  if (n.kind === 'port') return { farm: 0, market: 20, wall: 30, office: 0 };
  const walls = n.traits.includes('w') ? 20 : 0;
  return { farm: 20 + n.size * 18, market: 20 + n.size * 18, wall: 30 + n.size * 14 + walls, office: 10 + n.size * 10 };
}

/** A regular work and an invited guild use the same level-based tariff. */
export function workPrice(nodeId, level) {
  return Math.round(120 + level * 14 + NODES[nodeId].size * 30);
}
