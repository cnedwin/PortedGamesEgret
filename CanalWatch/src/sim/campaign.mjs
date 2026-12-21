import { MAPS } from './maps.mjs';
import { CHAPTERS, OFFICERS, INCIDENTS, labels } from './locale/words.mjs';
import { RAIDERS } from './data.mjs';

export { CHAPTERS, OFFICERS };
const SCHEDULE = [
  [['clear','day'], ['rain','day'], ['storm','dusk'], ['clear','dusk'], ['rain','night']],
  [['rain','day'], ['storm','day'], ['rain','dusk'], ['storm','dusk'], ['rain','night']],
  [['clear','dusk'], ['rain','night'], ['clear','night'], ['rain','night'], ['storm','night']]
];

const group = (kind, count, gap, delay = 0) => ({kind, count, gap, delay});
function patrols(i) {
  return [
    [group('skiff',5+i,1.35,1),group('raider',6,1.65)],
    [group('junk',1,1),group('skiff',6+i,1.15,3),group('raider',5+i,1.55),group('shield',2,4,3)],
    [group('skiff',9+i,0.85),group('junk',2,5,1),group('shield',3,3,2),group('raider',6,1.4)],
    [group('junk',3,4),group('skiff',10+i,0.85,4),group('raider',8,1.15),group('shield',4+i,1.9,4)],
    [group('flagship',1,1,2),group('junk',2+i,4),group('skiff',12,0.9,4),group('raider',10,1),group('shield',5,2.5,2)]
  ];
}

export function setupCampaign(world, {chapter, officer, rank}, makePath) {
  const i = Number.isInteger(chapter) && MAPS[chapter] ? chapter : 0;
  const map = MAPS[i], { paths, plots } = map;
  const ways = { water: makePath(paths.water), road: makePath(paths.road) };
  const gates = map.gates.map(([x,y], j) => ({at: ways.water.nearest(x,y).s, name:j ? 'lower' : 'upper', shutLeft:0, cooldownLeft:0}));
  const [weather,light] = SCHEDULE[i][0], [x,y] = map.dock;
  const campaign = {
    chapter:i, officer:officer === 'steward' ? officer : 'marshal', rank:Math.max(1, Math.min(5, Math.trunc(rank) || 1)),
    weather, light, water:[38,53,48][i], floodLeft:0, flood:map.flood.map(p => ways.road.nearest(...p).s),
    canal:map.canal, dock:{x,y,level:1}, barges:[], delivered:0, quota:CHAPTERS[i].quota, lost:0,
    held:0, overflows:0, defeat:null, skillLeft:0, skillCooldown:0, canalCooldown:0, dispatchCooldown:0,
    event:null, choices:[], income:0, priorIncident:-1, flagshipPassed:false
  };
  const hard = world.difficulty === 'hard';
  const lives = [18,13,14][i] - (hard ? 2 : 0);
  return Object.assign(world, {mode:'campaign', paths, plots, ways, gates, campaign,
    towers:plots.map(() => null), waves:patrols(i), breakLeft:22, lives, livesAtStart:lives,
    silver:300, hpScale:[1.13,1.19,1.22][i] * (hard ? 1.12 : 1)});
}

export function startPatrol(world) {
  const c = world.campaign;
  [c.weather,c.light] = SCHEDULE[c.chapter][world.wave];
  c.autoLaunch = launch(world).id;
}

function launch(world) {
  const c = world.campaign;
  const start = world.ways.water.nearest(c.dock.x, c.dock.y).s;
  const s = Math.min(start, (c.barges.at(-1)?.s ?? Infinity) - 58);
  const boat = { id:world.nextId++, s, wait:0, ...world.ways.water.at(s) };
  bargePosition(boat,world.ways.water);
  c.barges.push(boat);
  return boat;
}

const invalid = why => ({ok:false,why});
const success = {ok:true};
const waitFor = (w, cooldown=0, cost=0) =>
  !w.campaign ? 'mode' : w.campaign.event ? 'event' : w.state === 'lost' || w.state === 'won' ? 'over' :
  cooldown > 0 ? 'cooling' : w.silver < cost ? 'silver' : null;

const gateSeconds = 8, floodSeconds = 8;
const drain = c => c.lock ? 50 : 35;
export const waitLimit = c => (c.wrap ? 10 : 6) + c.dock.level - 1;
export const remainingWait = (c, boat) => Math.max(0, waitLimit(c) - boat.wait);
export function grainRisk(c, preview) {
  let worst;
  for (const boat of c.barges) {
    const predicted = preview?.traces.find(t => t.friendly && t.id === boat.id);
    if (!boat.blocked && !predicted?.blocked) continue;
    if (!worst || boat.wait > worst.wait) worst = boat;
  }
  if (!worst) return null;
  const remaining = remainingWait(c,worst);
  return {id:worst.id, gate:worst.blockedAt, seconds:Math.ceil(remaining-1e-9), fraction:remaining/waitLimit(c)};
}
const income = (c, level=c.dock.level) => 35 + 20*(level-1) + (c.guild ? 22 : 0);
const dockCost = c => [0,85,110,0][c.dock.level];
const boost = c => c.officer === 'marshal' ? 50 + (c.rank-1)*8 : 50 + (c.rank-1)*10;

export function toggleGate(world, index) {
  const g = world.gates[index];
  if (!g) return invalid('gate');
  const open = g.shutLeft > 0, c = world.campaign;
  const why = waitFor(world, open ? 0 : g.cooldownLeft);
  if (why) return invalid(why);
  g.shutLeft = open ? 0 : gateSeconds;
  if (!open) g.cooldownLeft = c.rope ? 13 : 18;
  else for (const barge of c.barges) if (barge.blockedAt === index) {
    barge.blocked=false;
    barge.blockedAt=-1;
  }
  return {ok:true,open};
}

export function openCanal(world) {
  const c = world.campaign;
  const why = waitFor(world, c?.canalCooldown);
  if (why) return invalid(why);
  c.water = Math.max(0,c.water-drain(c));
  c.floodLeft = floodSeconds;
  c.canalCooldown = 20;
  return success;
}

export function dispatch(world) {
  const c = world.campaign;
  const why = waitFor(world, c?.dispatchCooldown);
  if (why) return invalid(why);
  c.dispatchCooldown = 24;
  return {ok:true, id:launch(world).id};
}

export function improveDock(world) {
  const c = world.campaign, cost = c && dockCost(c);
  const why = waitFor(world, 0, cost);
  if (why) return invalid(why);
  if (!cost) return invalid('top');
  world.silver -= cost;
  world.spent += cost;
  c.dock.level++;
  return success;
}

export function useSkill(world) {
  const c = world.campaign;
  const why = waitFor(world,c?.skillCooldown);
  if (why) return invalid(why);
  c.skillCooldown = 35;
  c.skillLeft = 10;
  if (c.officer === 'steward') world.silver += boost(c);
  return success;
}

export function chooseEvent(world, index) {
  const c = world.campaign, opt = c?.event?.options[index];
  if (!opt || !Number.isInteger(index)) return invalid('choice');
  switch (opt.id) {
    case 'levy': world.silver += 95; break;
    case 'silver': world.silver += 80; break;
    case 'mend': world.lives = Math.min(world.lives+5,world.livesAtStart); break;
    case 'guard': world.lives += 3; world.livesAtStart += 3; break;
    case 'dredge': c.water = Math.max(0,c.water-25); c.canalCooldown = 0; break;
    case 'rope':
      c.rope = true;
      for (const g of world.gates) g.cooldownLeft = Math.max(0,g.cooldownLeft - 5);
      break;
    default: c[opt.id] = true;
  }
  c.choices.push(opt.id);
  c.event = null;
  return success;
}

const baseRate = c => ({clear:-0.8,rain:0.6,storm:1.3})[c.weather];
const waterRate = w => (w.state === 'wave' ? baseRate(w.campaign) : 0) + w.gates.reduce((v,g) => v + (g.shutLeft>0 ? 2 : 0),0);

export function defenceRate(c) {
  return (c.light === 'night' && !c.watch ? 0.85 : 1) * (c.drill ? 1.12 : 1) *
    (c.skillLeft > 0 && c.officer === 'marshal' ? 1+boost(c)/100 : 1);
}

// A dry towpath is the normal landing site. On inundation the crew must
// land on the upstream dry bank and pass the flooded reach on foot.
export function dryBank(c, s) {
  return c.floodLeft > 0 && s >= c.flood[0] && s <= c.flood[1] ? c.flood[0] - 56 : s;
}

export function marchRate(c, unit) {
  if (unit.way === 'water') return c.water >= 75 ? 1.28 : 1;
  return c.floodLeft > 0 && unit.s >= c.flood[0] && unit.s <= c.flood[1] ? 0.32 : 1;
}

function bargeSpeed(c) {
  return 72 * (c.pilot ? 1.25 : 1) * (c.skillLeft > 0 && c.officer === 'steward' ? 1.5 : 1) * (c.water < 20 ? 0.66 : 1);
}

function bargePosition(boat, water) {
  const p = water.at(boat.s, boat);
  boat.x = p.x - Math.sin(p.angle) * 22;
  boat.y = p.y + Math.cos(p.angle) * 22;
  boat.angle = p.angle;
}

// Friendly grain travels on the south side in a reserved tow lane. It is
// stopped by the same sluices as the patrols, but does not jam their queue.
function moveBarge(c, gates, boat, dt, limit) {
  const index = gates.findIndex(g => g.shutLeft > 0 && boat.s <= g.at);
  const free = boat.s + bargeSpeed(c)*dt;
  boat.s = Math.max(boat.s, Math.min(free,limit,index < 0 ? Infinity : gates[index].at - 28));
  boat.blocked = boat.s < free - 1e-6;
  boat.blockedAt = boat.blocked ? index : -1;
  if (boat.blocked) boat.wait += dt;
  return boat.blocked ? index : -1;
}

export function stepCampaign(world, dt, events) {
  const c = world.campaign;
  if (c.autoLaunch) {
    events.push({type:'dispatch', id:c.autoLaunch});
    c.autoLaunch = 0;
  }
  for (const k of ['floodLeft','canalCooldown','dispatchCooldown','skillLeft','skillCooldown']) c[k] = Math.max(0,c[k]-dt);
  c.water = Math.max(0,c.water + waterRate(world)*dt);
  if (c.water >= 100) {
    c.water = 50;
    c.overflows++;
    world.lives -= 3;
    events.push({type:'flood',lives:3});
  }
  let limit = Infinity;
  for (let i = 0; i < c.barges.length;) {
    const boat = c.barges[i];
    moveBarge(c,world.gates,boat,dt,limit);
    bargePosition(boat,world.ways.water);
    if (remainingWait(c,boat) <= 1e-9) {
      c.lost++;
      c.barges.splice(i,1);
      events.push({type:'loss', id:boat.id, x:boat.x, y:boat.y});
    } else if (boat.s >= world.ways.water.length) {
      const silver = income(c);
      c.delivered++;
      c.income += silver;
      world.silver += silver;
      c.barges.splice(i,1);
      events.push({type:'delivery', id:boat.id, x:boat.x, y:boat.y, silver});
    } else {
      limit = boat.s-58;
      i++;
    }
  }
}

export function campaignStars(world) {
  const c = world.campaign;
  if (world.state !== 'won') return 0;
  if (world.lives < 0.5 * world.livesAtStart) return 1;
  return world.lives >= 0.8 * world.livesAtStart && c.overflows === 0 && c.lost === 0 ? 3 : 2;
}

export function settlePatrol(world, events) {
  const c = world.campaign;
  if (c.chapter === 1 && c.overflows >= 2) c.defeat = 'flood';
  else if (c.chapter === 2 && c.flagshipPassed) c.defeat = 'flagship';
  else if (world.lives <= 0) c.defeat = 'wall';
  else if (world.state !== 'wave' || world.queue.length || world.raiders.length) return;
  else if (world.wave < world.waves.length-1) {
    world.state = 'break';
    world.breakLeft = 10;
    if (world.wave === 0 || world.wave === 2) {
      const available = INCIDENTS.filter((_,i) => i !== c.priorIncident);
      c.event = available[Math.floor(world.random()*available.length)];
      c.priorIncident = INCIDENTS.indexOf(c.event);
      events.push({type:'event', wave:world.wave});
    }
    return;
  } else if (c.delivered < c.quota) {
    if (c.barges.length) return;
    c.defeat = 'grain';
  }
  world.lives = Math.max(0,world.lives);
  world.state = c.defeat ? 'lost' : 'won';
  events.push({type:world.state,wave:world.wave,stars:campaignStars(world),reason:c.defeat});
}

function projectedWater(w, gates, seconds) {
  const c = w.campaign;
  if (w.state === 'won' || w.state === 'lost') return Math.round(c.water);
  let naturalFlow = baseRate(c)*seconds;
  if (w.state !== 'wave') {
    const weather = SCHEDULE[c.chapter][w.wave + 1][0];
    naturalFlow = baseRate({weather}) * Math.max(0, seconds-w.breakLeft);
  }
  const gain = gates.reduce((sum,g) => sum + 2*Math.min(g.shutLeft,seconds),naturalFlow);
  return Math.round(Math.max(0,Math.min(100,c.water+gain)));
}

function gateInfo(w, i) {
  const g = w.gates[i], open = g.shutLeft > 0, c = w.campaign;
  const cooldown = open ? 0 : g.cooldownLeft;
  const why = waitFor(w, cooldown);
  const seconds = open ? g.shutLeft : gateSeconds;
  const gates = w.gates.map((item,j) => i === j ? {...item,shutLeft:open ? 0 : seconds} : item);
  const water = projectedWater(w,gates,seconds);
  const reaches = (s,v) => s <= g.at && s + v*seconds + 28 >= g.at && !(i && s < gates[0].at && gates[0].shutLeft >= seconds);
  let boats = 0, grain = 0;
  for (const r of w.raiders) if (r.way === 'water' && reaches(r.s, RAIDERS[r.kind].speed*(1-r.slow)*marchRate(c,r))) boats++;
  for (const boat of c.barges) if (reaches(boat.s,bargeSpeed(c))) grain++;
  return {...labels.gate(i,open,boats,grain,water),ok:!why,why,cost:0,cooldown,water,boats,grain,open};
}

export function forecast(world) {
  const c = world.campaign;
  if (!c) return null;
  const action = (text, cooldown, cost = 0, why = waitFor(world,cooldown,cost)) => ({...text,ok:!why,why,cost,cooldown});
  const water = Math.round(Math.max(0,c.water-drain(c)));
  const cost = dockCost(c);
  return {
    gates:[gateInfo(world,0),gateInfo(world,1)],
    canal:{...action(labels.canal(water,floodSeconds), c.canalCooldown),water},
    dispatch:{...action(labels.dispatch(income(c),waitLimit(c)),c.dispatchCooldown),limit:waitLimit(c)},
    dock:action(labels.dock(cost,income(c,c.dock.level+1)),0,cost,cost ? waitFor(world,0,cost) : 'top'),
    skill:action(labels.skill(c.officer === 'marshal',boost(c)),c.skillCooldown),
    weather:labels.weather(c,waterRate(world)),
    objective:CHAPTERS[c.chapter]
  };
}

/** A six-second motion preview. Snapshot speed and status effects are held
 * constant, with no speculative shots, deaths or unseen reinforcements. */
export function predictGate(world, action) {
  const w = {...world, gates:world.gates.map(g => ({...g})), campaign:{...world.campaign,barges:world.campaign.barges.map(b=>({...b}))}};
  if (action === 'canal') openCanal(w);
  else if (action === 'dispatch') dispatch(w);
  else toggleGate(w,action);
  const c = w.campaign, {water,road} = w.ways;
  const traces = [];
  for (const boat of [...c.barges,...w.raiders.filter(r=>r.way==='water')]) {
    const friendly = boat.way !== 'water';
    const points = [[boat.x,boat.y]];
    const trace = {id:boat.id,friendly,points,blocked:false};
    const speed = friendly ? bargeSpeed(c) : RAIDERS[boat.kind].speed*(1-boat.slow)*marchRate(c,boat);
    let s = boat.s;
    for (let t = 0; t < 6 && s < water.length; t += 0.5) {
      const g = w.gates.find(g => g.shutLeft > t && s <= g.at);
      const free = s + speed*0.5;
      const radius = friendly ? 14 : RAIDERS[boat.kind].radius;
      s = Math.min(water.length,g ? Math.max(s,Math.min(free,g.at-14-radius)) : free);
      if (s < free && s < water.length) trace.blocked = true;
      const p = water.at(s), lane = friendly ? 22 : boat.lane*13;
      points.push([p.x-Math.sin(p.angle)*lane,p.y+Math.cos(p.angle)*lane]);
    }
    if (!friendly && RAIDERS[boat.kind].crew) {
      const end = points.at(-1);
      const p = road.at(dryBank(c,road.nearest(...end).s));
      trace.landing = {x:p.x,y:p.y};
    }
    traces.push(trace);
  }
  return {traces,gate:action,water:projectedWater(w,w.gates,6)};
}
