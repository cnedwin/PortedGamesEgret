// A drill can be reversed exactly, including arena, pace, rules and seed.
import { ORDER } from './regiments.mjs';
import { PLACES } from './road.mjs';

const defaults = { yulin:'tiger', tiger:'yulin', vanguard:'plume', plume:'archer', archer:'vanguard' };
export const PACES = [.34, .55, .74];

export function practiceStage(regiment, { vs, place, level, fullKit = false, seed } = {}) {
  const me = ORDER.includes(regiment) ? regiment : 'yulin';
  const enemy = ORDER.includes(vs) ? vs : defaults[me];
  const pair = [me, enemy];
  const gap = pair.includes('plume') ? 11 : pair.includes('archer') ? 9 : pair.includes('vanguard') ? 5.8 : 4.7;
  return { index:0, me, foes:[enemy], place:PLACES.includes(place) ? place : 'county', gap,
    level:PACES.includes(level) ? level : .55, health:1, sparring:true, fullKit, seed };
}
