// Run with node tools/campaign-balance.mjs [number of seeds]. Inputs are
// sampled at human scale. No direct world mutations or hidden information.
import { pathToFileURL } from 'node:url';
import { build, callWave, createWorld, starsOf, step, upgrade } from '../src/sim/world.mjs';
import { chooseEvent, dispatch, forecast, improveDock, openCanal, toggleGate, useSkill } from '../src/sim/campaign.mjs';

export const PLANS = [
  [[5,'crossbow'],[4,'trebuchet'],[9,'crossbow'],[7,'fire'],[10,'crossbow'],[2,'trebuchet'],[8,'fire'],[6,'trebuchet'],[11,'crossbow'],[1,'crossbow']],
  [[7,'crossbow'],[4,'trebuchet'],[9,'crossbow'],[1,'fire'],[6,'crossbow'],[8,'trebuchet'],[10,'crossbow'],[3,'fire'],[5,'crossbow'],[2,'trebuchet']],
  [[5,'crossbow'],[4,'trebuchet'],[7,'crossbow'],[6,'fire'],[2,'trebuchet'],[8,'fire'],[11,'crossbow'],[10,'crossbow'],[1,'trebuchet'],[3,'fire']]
];
export function playCampaign({seed=1,chapter=0,difficulty='normal',officer='marshal',rank=1,policy='managed',plan=PLANS[chapter],dt=.05}={}) {
  const world = createWorld(seed,difficulty,{mode:'campaign',chapter,officer,rank});
  const c = world.campaign;
  const novice = policy === 'novice', idle = policy === 'idle';
  const gates = ['managed','novice','harbour'].includes(policy);
  const manage = policy !== 'build' && !idle;
  let time = 0, plot = 0, raise = 0;
  while (!['won','lost'].includes(world.state) && world.time < 600) {
    // Always resolve an intermission to avoid simulating a menu timeout.
    if (c.event) chooseEvent(world,seed%3);
    if (!idle && world.time >= time) {
      time += novice ? 2.5 : 1;
      const next = plan[plot];
      if (next && build(world,...next).ok) plot++;
      if (!next && raise < plan.length*2 && upgrade(world,plan[raise%plan.length][0]).ok) raise++;
      if (!novice && world.breakLeft > 0 && world.breakLeft <= 6) callWave(world);
      if (manage) {
        if (!novice && world.state === 'wave' && c.dispatchCooldown === 0) dispatch(world);
        if (policy === 'harbour' && c.delivered >= 2 && c.dock.level === 1) improveDock(world);
        if (c.water >= (novice ? 76 : 62)) openCanal(world);
        if (world.raiders.length >= (novice ? 8 : 5)) useSkill(world);
        if (gates && world.state === 'wave') {
          const {gates: projected} = forecast(world);
          projected.forEach((g,i) => {
            const gate = world.gates[i];
            const flagship = !novice && world.raiders.some(r => r.kind === 'flagship' && r.s < gate.at && r.s > gate.at-120);
            if (g.ok && !g.open && (g.boats >= 2 || flagship) && !g.grain) toggleGate(world,i);
          });
        }
      }
    }
    step(world,dt);
  }
  if (world.time >= 600) throw Error('A campaign did not settle');
  return world;
}

export function score(options,count) {
  const totals = {wins:0,stars:0,lives:0,held:0,leaked:0,delivered:0,lost:0,overflows:0};
  const losses = {};
  for (let seed = 1; seed <= count; seed++) {
    const w = playCampaign({...options,seed});
    const c = w.campaign;
    totals.wins += w.state === 'won' ? 1 : 0;
    totals.stars += starsOf(w);
    totals.lives += w.lives;
    totals.leaked += w.leaked;
    for (const field of ['held','delivered','lost','overflows']) totals[field] += c[field];
    if (c.defeat) losses[c.defeat] = (losses[c.defeat] ?? 0) + 1;
  }
  for (const field of Object.keys(totals)) if (field !== 'wins') totals[field] = +(totals[field]/count).toFixed(1);
  return {chapter: options.chapter+1,difficulty: options.difficulty ?? 'normal',policy:options.policy,count,...totals,losses:JSON.stringify(losses)};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const count = Number(process.argv[2] || 24);
  if (!Number.isInteger(count) || count < 1) throw Error('Choose a positive seed count');
  for (const chapter of [0,1,2]) {
    const rows = [];
    for (const policy of ['idle','build','novice','open','managed','harbour']) rows.push(score({chapter,policy},count));
    rows.push(score({chapter,policy:'managed',difficulty:'hard'},count));
    console.table(rows);
  }
}
