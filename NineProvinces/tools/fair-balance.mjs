// Compare the same campaign policy with and without seasonal fairs. Single
// process, below-normal priority with an explicit duty cycle, no browser/saves.
// Copy this file to a pre-fair tree and use --policies=skip for the control.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile, readFile } from 'node:fs/promises';
import { setPriority, constants } from 'node:os';
import { setTimeout as sleep } from 'node:timers/promises';
import { NODES } from '../src/data/map.mjs';
import { createGame, advance, income, upkeep, power, startWork, workQuote } from '../src/sim/world.mjs';
import { answerStory } from '../src/sim/story.mjs';

try { setPriority(process.pid, constants.priority.PRIORITY_BELOW_NORMAL); } catch {}
const args = Object.fromEntries(process.argv.slice(2).map(value => value.replace(/^--/, '').split('=')));
const seeds = (args.seeds ?? '7,19,43').split(',').map(Number);
const days = Number(args.days ?? 720);
const policies = (args.policies ?? 'skip,sell,buy,aid,adapt,guild').split(',');
const openings = (args.cases ?? '184-caocao,184-hansui,190-yuanshao,200-zhanglu,208-liubei,219-caocao').split(',');
assert.ok(policies.every(k => ['skip','sell','buy','aid','adapt','guild'].includes(k)));
assert.ok(Number.isInteger(days) && days > 0 && seeds.every(Number.isInteger));
const fair = policies.some(k => k !== 'skip') ? await import('../src/sim/fair.mjs') : null;

function budget(state) {
  const f = state.factions[state.player], cap = state.nodes[f.capital];
  const spend = upkeep(state, state.player);
  let coin = -spend.coin, grain = -spend.grain;
  for (const [id, node] of Object.entries(state.nodes)) {
    if (node.owner !== state.player) continue;
    const flow = income(state, id);
    coin += flow.coin;
    grain += flow.grain;
  }
  return { coin: Math.round(f.coin), grain: Math.round(f.grain), netCoin: coin, netGrain: grain,
    capital: f.capital, support: Math.round(cap.support), order: Math.round(cap.order),
    cities: power(state, state.player).cities };
}

function decide(state, policy, row) {
  const f = state.factions[state.player], town = f.capital, city = state.nodes[town];
  if (!f.alive || city.owner !== f.id || NODES[town].kind !== 'city') return;
  const b = budget(state);
  if (policy !== 'skip') {
    // The adaptive policy may skip a turn. It sees the budget and this
    // city's people, never future battles or the hidden random stream.
    const kind = policy === 'guild' ? fair.fairQuote(state, town, 'sell').wanted : policy === 'adapt'
      ? f.grain < Math.max(5500, -b.netGrain * 6) ? 'buy'
        : f.grain > 6000 && (f.coin < 1800 || b.netCoin < 0) && city.support >= 42 ? 'sell'
        : f.coin > 1500 && f.grain > 5200 && (city.support < 52 || city.order < 50) ? 'aid' : null
      : policy;
    const route = policy === 'guild' && fair.fairRoutes(state, town).find(r => {
      const quote = fair.fairQuote(state, town, kind, r.to);
      return !quote.why && f.coin >= (quote.cost.coin ?? 0) + 800;
    });
    if (kind && fair.signFair(state, town, kind, route ? route.to : null).ok) {
      row.signed[kind]++;
      if (route) row.hired++;
    }
  }
  if (city.work) return;
  const kind = b.netCoin < 100 ? 'market' : 'farm';
  const q = workQuote(state, town, kind);
  if (!q.full && f.coin >= q.coin + 800 && startWork(state, f.id, town, kind).ok) row.works++;
}

const runs = [];
let tick = performance.now();
for (const opening of openings) for (const seed of seeds) for (const policy of policies) {
  const [scenario, faction] = opening.split('-');
  const state = createGame({ scenario, faction, seed, command: false, difficulty: 'normal', branch: 'free' });
  assert.equal(state.player, faction);
  const row = { opening, seed, policy, initial: budget(state), signed: { sell: 0, buy: 0, aid: 0 },
    works: 0, hired: 0, guildsBuilt: 0, half: 0, lost: 0, cityLost: null, hungerMonths: 0, brokeMonths: 0, minSupport: 100 };
  for (let day = 0; day < days && !state.over; day++) {
    for (const m of [...state.inbox]) {
      if (m.kind === 'story') answerStory(state, m.event, 0);
      else state.inbox = state.inbox.filter(item => item !== m);
    }
    if (day % 30 === 0) decide(state, policy, row);
    assert.ok(advance(state));
    if (state.fair) {
      const entry = state.fair.records[0];
      if (entry.settled === state.day) {
        if (entry.outcome === 'paid' && entry.route) row.guildsBuilt++;
        if (entry.outcome === 'half') row.half++;
        if (entry.outcome === 'lost') row.lost++;
      }
      assert.ok(fair.validFairSave(state));
    }
    if (!row.cityLost && state.nodes[row.initial.capital].owner !== faction) row.cityLost = state.day - state.startedDay;
    if (state.day % 30 === 0) {
      const b = budget(state);
      if (state.log.some(e => e.day === state.day && e.key === 'logHunger')) row.hungerMonths++;
      if (!b.coin) row.brokeMonths++;
      row.minSupport = Math.min(row.minSupport, b.support);
      assert.ok(b.grain >= 0 && b.coin >= 0);
    }
    if (day % 30 === 29 && performance.now() - tick >= 40) {
      await sleep(Math.round(performance.now() - tick));
      tick = performance.now();
    }
  }
  row.elapsed = state.day - state.startedDay;
  row.end = state.over?.kind ?? null;
  row.final = budget(state);
  row.digest = createHash('sha256').update(JSON.stringify(state)).digest('hex');
  runs.push(row);
  console.log(opening, seed, policy, row.works, row.final.coin, row.final.grain, row.final.support,
    row.brokeMonths, row.hungerMonths, row.end ?? '-');
}
const report = { seeds, days, policies, openings, runs };
if (args.compare) {
  const before = JSON.parse(await readFile(args.compare, 'utf8'));
  const control = runs.filter(r => r.policy === 'skip');
  assert.ok(control.length);
  for (const r of control) {
    const base = before.runs.find(b => r.opening === b.opening && r.seed === b.seed && b.policy === 'skip');
    assert.equal(r.digest, base?.digest);
  }
  report.unchangedControls = control.length;
}
if (args.out) await writeFile(args.out, JSON.stringify(report, null, 2) + '\n');
