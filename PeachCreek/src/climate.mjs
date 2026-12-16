import { SEASONS } from './sim/data.mjs';

// Each season has four short spells. Sightseeing never advances the county clock.
const spells = [
  ['clear', 'mist', 'rain', 'clear'],
  ['clear', 'rain', 'clear', 'mist'],
  ['clear', 'mist', 'clear', 'rain'],
  ['snow', 'clear', 'mist', 'snow']
];
export function weatherAt(state, season, hour) {
  const age = Math.max(0, state.time - state.started);
  const slot = Math.floor(age / (SEASONS.length / 4)) % 4;
  const weather = spells[season][slot];
  return hour >= 5 && hour < 8 && weather === 'clear' ? 'mist' : weather;
}
export function nextWeather(current, season) {
  const options = season === 3 ? ['clear', 'mist', 'snow'] : ['clear', 'mist', 'rain'];
  return options[(options.indexOf(current) + 1) % options.length];
}
