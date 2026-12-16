// A letter travels along real roads. Previewing a road must not advance the
// world's RNG, write to saves or change the other sects' diplomatic decisions.
import { PLACE_BY_ID, PLACES, RESOURCES, WATERWAYS } from '../data/places.mjs';
import { SECT_BY_ID } from '../data/sects.mjs';

const LEGS = 3;
const DAYS = 90;
const ports = new Set(WATERWAYS.flatMap(line => line.ports));
const routes = new Map();
function trails(home) {
  if (routes.has(home)) return routes.get(home);
  const paths = [];
  function extend(road) {
    if (road.length === LEGS + 1) return void paths.push(Object.freeze(road));
    for (const id of PLACE_BY_ID[road.at(-1)].roads) if (!road.includes(id)) extend([...road, id]);
  }
  extend([home]);
  routes.set(home, paths);
  return paths;
}
function hash(value) {
  let h = 2166136261;
  for (const char of value) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
  return h >>> 0;
}
// The second courier always seeks new seals. If all three nearby posts
// are known, prefer an endpoint one season closer to an unvisited post.
function distanceToSeals(stamps) {
  const hops = new Map();
  for(const {id} of PLACES) {
    if(trails(id).some(path=>path.slice(1).some(stop=>!stamps.includes(stop)))) hops.set(id,0);
  }
  for(let depth=1;depth<=PLACES.length;depth++){
    const before=hops.size;
    for(const {id} of PLACES){
      if(!hops.has(id) && trails(id).some(path=>hops.get(path[LEGS])===depth-1)) hops.set(id,depth);
    }
    if(before===hops.size)break;
  }
  return hops;
}
function offers(state, home, season, stamps) {
  const paths = trails(home);
  const start = (hash(String(state.seed) + home) + season) % paths.length;
  const first = paths[start];
  const fresh=path=>path.slice(1).filter(id=>!stamps.includes(id)).length;
  const far=stamps.length<PLACES.length && !paths.some(fresh) ? distanceToSeals(stamps) : null;
  const score=path=>8*fresh(path)-8*(far?.get(path[LEGS])??0)
    +2*Number(path[1]!==first[1])+Number(path[LEGS]!==first[LEGS]);
  let explorer=first;
  for(let i=1;i<paths.length;i++){
    const path=paths[(start+i)%paths.length];
    if(score(path)>score(explorer))explorer=path;
  }
  return [explorer===first?paths[(start+1)%paths.length]:first,explorer];
}

function post(id, season) {
  const town = PLACE_BY_ID[id];
  const goods = RESOURCES.filter(r => town.resources[r] >= 2);
  const keys = goods.length ? goods : RESOURCES.filter(r => town.resources[r] > 0);
  const index = hash(id) + season;
  const item = keys[index % keys.length] ?? 'wood';
  return { item, story: ports.has(id) && index % 2 === 0 ? 'ferry' : item };
}
function reward(road, marks, season, stamps, renown) {
  const aid = marks.filter(mark => mark === 'aid').length;
  const profit = LEGS - aid;
  const res = {};
  for (let i = 0; i < marks.length; i++) {
    const {item} = post(road[i + 1], season);
    if (marks[i] === 'trade') res[item] = (res[item] ?? 0) + 2;
  }
  const collected = [...new Set([...stamps, ...road.slice(1)])];
  const milestone = Math.floor(collected.length / 5) > Math.floor(stamps.length / 5);
  // Reward both specialisation and an even hand without advancing the calendar.
  return { silver: 30 * profit + (profit === LEGS ? 50 : 0), grain: aid && profit ? 6 : 0,
    renown: Math.min(Math.max(0,1000-renown), aid * 2 + (aid === LEGS ? 2 : 0) + (milestone ? 5 : 0)), res, collected, milestone };
}

/** A read-only, season-scoped projection. Older saves have no journey field. */
export function journeyView(state) {
  if (!state || state.outcome || !state.sects?.[state.playerSect]?.alive) return null;
  const season = Math.floor(state.day / DAYS);
  const saved = state.journey;
  const stamps = saved?.stamps ?? [];
  const active = saved?.season === season ? saved : null;
  const capital = SECT_BY_ID[state.playerSect].seat;
  // A late letter expires at its origin. A delivered one moves the courier.
  const relay = saved?.receipt ? saved.road[LEGS] : saved?.road[0];
  const home = active?.road[0] ?? relay ?? (state.places[capital].owner === state.playerSect ? capital : PLACES.find(p => state.places[p.id].owner === state.playerSect)?.id);
  if (!home) return null;
  const view = { season, days: DAYS - state.day % DAYS, stamps, total: PLACES.length, home };
  if (!active) return { ...view, phase: 'offer', routes: offers(state, home, season, stamps) };
  const { road, marks, receipt } = active;
  if (receipt) return { ...view, phase: 'done', road, receipt };
  const step = marks.length;
  const target = road[step + 1];
  const options = ['aid', 'trade'].map(key => ({
    key, ...post(target, season),
    finish: step + 1 === LEGS ? reward(road, [...marks, key], season, stamps, state.sects[state.playerSect].renown) : null,
  }));
  return { ...view, phase: 'travel', step, road, from: road[step], target, marks, options };
}

export function takeLetter(state, { season, home, end, via }) {
  const v = journeyView(state);
  if (v?.phase !== 'offer' || v.season !== Number(season) || v.home !== home) return false;
  const road = v.routes.find(path => path.at(-1) === end && path.slice(1, -1).join('/') === via);
  if (!road) return false;
  state.journey = { season: v.season, road: [...road], marks: [], stamps: [...v.stamps] };
  return true;
}

/** Guard against a stale tap after time advances or a double press on an old post. */
export function visitPost(state, { season, target, step, choice }) {
  const v = journeyView(state);
  if (v?.phase !== 'travel' || v.season !== Number(season) || v.target !== target || v.step !== Number(step)) return null;
  const option = v.options.find(o => o.key === choice);
  if (!option) return null;
  const j = state.journey;
  j.marks.push(choice);
  if (!option.finish) return { done: false };
  const { collected, ...receipt } = option.finish;
  const books = state.sects[state.playerSect];
  books.silver += receipt.silver;
  books.grain += receipt.grain;
  books.renown = Math.min(1000, books.renown + receipt.renown);
  for (const [id, count] of Object.entries(receipt.res)) books.res[id] += count;
  j.stamps = collected;
  j.receipt = receipt;
  return { done: true, receipt };
}

// Old worlds have no courier. Validate imported records before applying any
// custom identities or handing a partial itinerary to the UI.
export function validJourney(j, day) {
  if (j === undefined) return true;
  if (!j || !Number.isInteger(j.season) || j.season < 0 || j.season > Math.floor(day / DAYS)) return false;
  const { road, marks, stamps, receipt } = j;
  if (!Array.isArray(road) || road.length !== LEGS+1 || new Set(road).size !== road.length ||
      !road.every((id,i) => typeof id==='string' && Object.hasOwn(PLACE_BY_ID,id) && (!i || PLACE_BY_ID[road[i-1]].roads.includes(id)))) return false;
  if (!Array.isArray(stamps) || new Set(stamps).size !== stamps.length ||
      !stamps.every(id => typeof id==='string' && Object.hasOwn(PLACE_BY_ID,id))) return false;
  if (!Array.isArray(marks) || marks.length > LEGS || !marks.every(x=>x==='aid'||x==='trade')) return false;
  if (marks.length < LEGS) return receipt === undefined;
  return !!receipt && typeof receipt.milestone==='boolean' &&
    [receipt.silver,receipt.grain,receipt.renown].every(v=>Number.isFinite(v)&&v>=0) &&
    road.slice(1).every(id=>stamps.includes(id)) &&
    !!receipt.res && typeof receipt.res==='object' && !Array.isArray(receipt.res) &&
    Object.entries(receipt.res).every(([id,v])=>RESOURCES.includes(id)&&Number.isInteger(v)&&v>=0);
}
