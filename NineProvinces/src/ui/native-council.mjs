// 治略 · A read-only adviser. The forecast keeps current holdings and yields
// fixed and advances only the calendar. It never advances a copy of the world,
// consumes a random draw, spends money or issues orders for the player.
import { NODES, PROVINCES } from '../data/map.mjs';
import { TECHS } from '../data/techs.mjs';
import { dateOf, DAYS_IN_MONTH, serving } from '../sim/core.mjs';
import { fairInvite, fairQuote, fairRoutes, fairStatus } from '../sim/fair.mjs';
import { canStudy, harvest, income, researchRate, upkeep, workQuote } from '../sim/world.mjs';
import { generalName, placeName } from '../view/names.mjs';
import { nm, num, t } from '../i18n.mjs';
import { pair } from './text.mjs';

const C = { ink: 0x11292f, jade: 0x92d6b8, gold: 0xeac47b, paper: 0xf2e6cb, soft: 0xacc3bd, red: 0xf49b80, line: 0x756341 };
const word = (zh, en) => pair([zh, en]);
const signed = n => (n >= 0 ? '+' : '−') + num(Math.abs(n));
const monthName = i => word(i + '月', 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[i - 1]);
const qty = (key, n) => t(key) + ' ' + num(n);
const runway = n => n >= 12 ? word('可支 ≥12 月', 'Covers 12+ months') : word('可支 ' + n + ' 月', 'Covers ' + n + (n === 1 ? ' month' : ' months'));

/** The first uncovered bill matters even when an August harvest would later
 * lift the balance. Negative figures denote the unfunded portion of a budget,
 * not resources the simulation lets the player spend. */
export function councilReport(state) {
  const player = state.player, faction = state.factions[player];
  const spent = upkeep(state, player), earned = { coin: 0, grain: 0 };
  const towns = [], attacked = new Set();
  for (const army of Object.values(state.armies)) if (army.troops > 0 && army.besieging) attacked.add(army.besieging);
  const officers = serving(state, player);
  const posts = new Map();
  for (const id of officers) {
    const g = state.generals[id];
    if (state.nodes[g.at]?.owner === player && !(g.busyUntil > state.day)) posts.set(g.at, (posts.get(g.at) ?? 0) + 1);
  }
  let harvestGrain = 0;
  for (const [id, node] of Object.entries(state.nodes)) {
    if (node.owner !== player) continue;
    const gross = income(state, id);
    earned.coin += gross.coin;
    earned.grain += gross.grain;
    harvestGrain += harvest(state, id);
    if (NODES[id].kind !== 'city') continue;
    const besieged = Boolean(node.siege || attacked.has(id));
    // These are present conditions, not probabilities. The simulation tests
    // unrest after monthly changes and never lets a capital revolt.
    const revolt = id !== faction.capital && node.support < 15 && node.order < 25;
    const disorder = node.order < 20;
    const absent = !node.governor;
    const risk = besieged ? 0 : revolt ? 1 : disorder ? 2 : node.support < 30 ? 3 : absent ? 4 : 5;
    towns.push({ id, risk, besieged, revolt, disorder, absent, gross, ready: posts.get(id) ?? 0,
      order: node.order, support: node.support, governor: node.governor });
  }
  towns.sort((a, z) => a.risk - z.risk || a.order - z.order || a.support - z.support || a.id.localeCompare(z.id));
  const regular = { coin: earned.coin - spent.coin, grain: earned.grain - spent.grain };
  const start = { coin: Math.floor(faction.coin), grain: Math.floor(faction.grain) };
  const rows = [], cover = { coin: 12, grain: 12 };
  const first = state.day - state.day % DAYS_IN_MONTH + DAYS_IN_MONTH;
  for (let i = 0; i < 12; i++) {
    const day = first + i * DAYS_IN_MONTH, { month } = dateOf(day);
    const talent = faction.talentOrder > day ? 80 : 0, harvestNow = month === 8 ? harvestGrain : 0;
    const previous = rows.at(-1) ?? start;
    const row = { day, month, talent, harvest: harvestNow,
      coin: previous.coin + regular.coin - talent, grain: previous.grain + regular.grain + harvestNow };
    for (const key of ['coin', 'grain']) if (row[key] < 0 && cover[key] === 12) cover[key] = i;
    rows.push(row);
  }
  return { spent, earned, start, regular, cover, rows, harvest: harvestGrain, towns, officers: officers.length,
    vacancies: towns.filter(c => c.absent).length, available: [...posts.values()].reduce((s, n) => s + n, 0) };
}

function bestWork(state, report, kind) {
  const options = [];
  for (const town of report.towns) {
    if (town.besieged || state.nodes[town.id].work) continue;
    const q = workQuote(state, town.id, kind);
    if (q.full || !q.gain || q.coin > report.start.coin) continue;
    options.push({ place: town.id, ...q });
  }
  return options.sort((a, z) => z.gain / z.coin - a.gain / a.coin || a.days - z.days)[0];
}

/** Prioritise actual deficits and civic risks before expansion. Every option
 * links to a review screen or the actual town, never to a commit action. */
export function councilAdvice(state, report = councilReport(state)) {
  const f = state.factions[state.player], { towns, cover, regular } = report;
  const ideas = [];
  const add = (key, title, text, target) => ideas.push({ key, title, text, target });
  const urgent = towns.find(town => !town.besieged && town.risk <= 3);
  const need = cover.grain < 12 && cover.grain <= cover.coin ? 'buy' : cover.coin < 12 ? 'sell' : null;
  const status = fairStatus(state), invite = fairInvite(state);
  if (!status.wait) {
    const kind = need ?? (urgent ? 'aid' : regular.coin < 0 ? 'sell' : null);
    const bids = kind ? (kind === 'aid' ? [urgent] : towns)
      .map(town => fairQuote(state, town.id, kind))
      .filter(q => !q.why).sort((a, z) => z.bonus - a.bonus) : [];
    const q = bids[0];
    if (q) {
      const pay = Object.entries(q.cost).map(([k, n]) => qty(k, n)).join(' · ');
      const get = Object.entries(q.goods).map(([k, n]) => t(k) + ' +' + n).join(' · ');
      const why = kind === 'aid' ? word('民生告急', 'Civic strain')
        : kind === 'sell' ? (cover.coin < 12 ? word('预算缺金', 'Coin shortfall') : word('月支超过月入', 'Monthly coin deficit'))
          : word('粮有缺口', 'Grain shortfall');
      add('fair', placeName(q.place) + ' · ' + t({ sell: 'fairSell', buy: 'fairBuy', aid: 'fairAid' }[kind]),
        why + ' · ' + pay + word('，正常交割 30 天后得 ', '. Normal delivery in 30 days gives ') + get,
        { dialog: 'fair', args: { node: q.place, kind } });
    } else if (invite && fairRoutes(state, invite.place).some(r => !r.why && r.fee <= f.coin)) {
      add('guild', placeName(invite.place) + word(' · 邀客匠', ' · Guest guilds'),
        word('引荐还余 ' + (invite.end - state.day) + ' 天，可另付八折工钱并行营建。', 'Invitation expires in ' +
          (invite.end - state.day) + ' days. Build in parallel for 80% of the usual tariff, plus trade costs.'),
        { dialog: 'fair', args: { node: invite.place, page: 'guild' } });
    }
  }
  const unstaffed = towns.find(c => c.absent && !c.besieged);
  if (unstaffed && report.available > unstaffed.ready) {
    add('staff', placeName(unstaffed.id) + word(' · 太守空缺', ' · No governor'),
      word('全境 ' + report.vacancies + ' 城缺太守。另有 ' + (report.available - unstaffed.ready) + ' 名异地官员可供调选。',
        report.vacancies + ' ungoverned towns. Review ' + (report.available - unstaffed.ready) + ' available officers elsewhere.'),
      { dialog: 'pickOfficer', args: { at: unstaffed.id, purpose: 'bring' } });
  }
  if (urgent && !ideas.some(i => i.key === 'fair' && i.target.args.kind === 'aid')) {
    add('civic', placeName(urgent.id) + word(' · 安民', ' · Civic needs'),
      word('民心 ', 'Support ') + Math.floor(urgent.support) + ' · ' + t('order') + ' ' + Math.floor(urgent.order) +
        word('。核对税率与官署。', '. Check taxes and offices.'), { place: urgent.id });
  }
  if (!f.research.current) {
    const picks = need === 'buy' ? ['granary', 'farming', 'writing', 'trade']
      : regular.coin < 0 ? ['trade', 'writing', 'granary', 'farming'] : ['writing', 'granary', 'trade', 'farming'];
    const id = picks.find(id => canStudy(state, state.player, id));
    if (id) {
      const tech = TECHS[id], months = Math.max(1, Math.ceil((tech.cost - f.research.points) / researchRate(state, state.player)));
      const effect = tech.effects.trade ? word('市场收益 +', 'Market yield +') + tech.effects.trade + '%'
        : tech.effects.farm ? word('日常田产 +', 'Regular field yield +') + tech.effects.farm + '%'
          : word('治安目标 +', 'Order target +') + tech.effects.order;
      add('tech', t('menuTech') + ' · ' + nm(tech),
        effect + word('。研究空闲，约 ', '. Research is idle. About ') + months +
        word(' 个月可完成。', ' months to finish.'), { dialog: 'tech', args: { techSelected: id } });
    }
  }
  const order = need === 'buy' || report.harvest + 12 * regular.grain < 0 && regular.coin >= 0
    ? ['farm', 'market'] : ['market', 'farm'];
  for (const kind of order) {
    if (ideas.length >= 3) break;
    const q = bestWork(state, report, kind);
    if (!q) continue;
    const key = kind === 'farm' ? 'grain' : 'coin';
    add(kind, placeName(q.place) + ' · ' + t(kind),
      qty('coin', q.coin) + ' · ' + q.days + word(' 天 · 常月', ' days · Monthly ') +
      t(key) + ' +' + q.gain + word('，可建城中单位投入增产最高。', '. Best yield per coin among available towns.'), { place: q.place });
  }
  if (ideas.length < 3) {
    add('tax', t('tax') + ' · ' + t('tax_' + f.tax),
      word('轻税养民，重税增收损民心。当前常月净金 ', 'Lighter taxes help support. Higher taxes cost support. Regular coin ') +
      signed(regular.coin), { dialog: 'realm' });
  }
  if (ideas.length < 3 && towns.length) {
    add('staffing', word('核对任职', 'Review assignments'), word('在仕 ', 'Serving ') + report.officers +
      word(' 人 · 在己方据点且空闲 ', ' · Free at own posts ') + report.available,
      { dialog: 'generals', args: { tab: 'ours', sort: 'pol' } });
  }
  return ideas.slice(0, 3);
}

const line = (b, value, color = C.soft, size = 16) => b.paragraph(value, size, { color, maxWidth: b.width - 38 });
const frame = (b, children) => b.panel(children, 20 + children.reduce((sum, p) => sum + p.height, 0) + (children.length - 1) * 4,
  { color: C.ink, gap: 4, border: { color: C.line, width: 1 } });
function trend(b, report, key) {
  const color = key === 'coin' ? C.gold : C.jade;
  const values = [report.start[key], ...report.rows.map(r => r[key])];
  const min = Math.min(0, ...values), max = Math.max(1, ...values);
  const x = i => 9 + (b.width - 40) * i / 12;
  const y = value => 8 + 56 * (max - value) / (max - min);
  const paths = [{ points: [[x(0), y(0)], [x(12), y(0)]], color: min < 0 ? C.red : C.line }];
  for (let i = 0; i < values.length; i++) {
    const a = x(i), z = y(values[i]), tint = values[i] < 0 ? C.red : color;
    if (i) paths.push({ points: [[a, y(0)], [a, z]], color: tint, width: Math.min(14, (b.width - 40) / 24), alpha: .22 });
    paths.push({ points: [[a - 2, z], [a + 2, z]], color: tint, width: 5 });
    if (i) paths.push({ points: [[x(i - 1), y(values[i - 1])], [a, z]], color: tint, width: 2 });
  }
  const axis = [0, 3, 6, 9, 12].map(i => b.txt(i ? monthName(report.rows[i - 1].month) : word('今', 'Now'), 20, 13,
    { x: Math.max(0, Math.min(b.width - 65, x(i) - 21)), y: 70, width: 42, align: 'center', color: C.soft }));
  const head = b.row([
    b.txt(qty(key, report.start[key]), 28, b.width < 340 ? 16 : 19, { color, bold: true }),
    b.txt(runway(report.cover[key]), 28, b.width < 340 ? 14 : 16,
      { align: 'right', color: report.cover[key] < 12 ? C.red : C.paper })
  ], 28);
  const math = word('月入 ', 'In ') + num(report.earned[key]) + word(' · 支 ', ' · Out ') + num(report.spent[key]) +
    word(' · 常月净 ', ' · Base net ') + signed(report.regular[key]);
  return frame(b, [head, line(b, math, C.paper, 15), b.graph('council-' + key, 92, axis, paths)]);
}

function budgetPage(b, report, state) {
  const charges = report.rows.filter(r => r.talent).length;
  return [
    trend(b, report, 'coin'), trend(b, report, 'grain'),
    line(b, word('八月另收粮 +', 'Extra August harvest +') + num(report.harvest) +
      (charges ? word(' · 招贤令另扣 80 金 × ', ' · Talent levy 80 coin × ') + charges : ''), C.gold),
    line(b, word('按当前产出、俸禄与税率推算未来十二个月。可支月数计至首次缺口。',
      'Twelve months at current yields, wages and taxes. Coverage ends at the first shortfall.') +
      (Math.min(report.cover.coin, report.cover.grain) < 12 ? word('红线以下为缺额。', ' The red line marks zero.') : ''), C.soft, 15),
    line(b, word('未计战事、调度、营建和市集交割。', 'Excludes conflicts, transfers, works and fair deliveries.') +
      (fairStatus(state).pending ? word(' 当前有市券在途。', ' A charter is in transit.') : ''), C.soft, 15)
  ];
}

const riskName = risk => pair([
  ['受围', 'Siege'], ['离心', 'Revolt risk'], ['治安低', 'Unrest'], ['民心低', 'Low support'], ['无太守', 'Vacant'], ['常态', 'Stable']
][risk]);

function cityPage(b, report, args, again, visit) {
  const size = 5, pages = Math.max(1, Math.ceil(report.towns.length / size));
  const page = Math.min(pages - 1, Math.max(0, args.offset ?? 0));
  const body = [line(b, word('城 ', 'Towns ') + report.towns.length + word(' · 无太守 ', ' · Vacant ') +
    report.vacancies + word(' · 在仕 ', ' · Serving ') + report.officers, C.gold)];
  if (pages > 1) body.push(b.row([
    b.act('council-prev', '‹', () => { args.offset = page - 1; again(); }, { disabled: page <= 0, semanticLabel: word('上一页', 'Previous') }),
    b.txt((page + 1) + ' / ' + pages, 48, 17, { align: 'center' }),
    b.act('council-next', '›', () => { args.offset = page + 1; again(); }, { disabled: page + 1 >= pages, semanticLabel: word('下一页', 'Next') })
  ]));
  for (const town of report.towns.slice(page * size, (page + 1) * size)) {
    const label = pair(PROVINCES[NODES[town.id].prov]) + ' · ' + placeName(town.id) + '   /   ' + riskName(town.risk);
    const detail = t('support') + ' ' + Math.floor(town.support) + ' · ' + t('order') + ' ' + Math.floor(town.order) +
      ' · ' + (town.governor ? generalName(town.governor) : riskName(4));
    body.push(frame(b, [
      b.act('council-city-' + town.id, label, () => visit({ place: town.id }),
        { main: town.risk < 3, size: b.width < 340 ? 14 : 16, semanticLabel: label + ' · ' + detail }),
      line(b, detail, town.risk < 4 ? C.red : C.soft, 15)
    ]));
  }
  body.push(line(b, word('按受围、离心、治安、民心、太守空缺排序。点城名定位。', 'Siege, revolt, order, support and vacancies set priority. Select a town to locate it.')));
  return body;
}

export function council(app, args, again, b) {
  const state = app.state;
  if (!state?.factions[state.player]?.alive) return null;
  const report = councilReport(state);
  const visit = target => {
    if (target.place) {
      app.dialogs.close();
      app.select({ node: target.place });
      app.map.focus(target.place);
    } else app.open(target.dialog, target.args ?? {});
  };
  const page = args.tab ?? 'budget';
  const tabs = [['budget', word('国计', 'Budget')], ['advice', word('三议', 'Advice')], ['cities', word('州郡', 'Towns')]];
  const body = [b.row(tabs.map(([id, label]) => b.act('council-' + id, label,
    () => { args.tab = id; again(); }, { role: 'tab', selected: page === id, size: b.width < 340 ? 14 : 17 })),
    48, { name: 'council-tabs', role: 'tablist', label: word('治略', 'Council') })];
  if (page === 'cities') body.push(...cityPage(b, report, args, again, visit));
  else if (page === 'advice') {
    const ideas = councilAdvice(state, report);
    for (const [i, idea] of ideas.entries()) {
      body.push(frame(b, [
        b.act('council-open-' + idea.key, '0' + (i + 1) + '   ' + idea.title + '   ›', () => visit(idea.target),
          { main: i === 0, size: b.width < 340 ? 14 : 17, semanticLabel: idea.title + ' · ' + idea.text }),
        line(b, idea.text, C.paper, 16)
      ]));
    }
    body.push(line(b, word('点击查看详情，由你决定是否下令。', 'Review an option before giving orders.')));
  } else body.push(...budgetPage(b, report, state));
  return { title: word('治略 · 岁计', 'Council · Year ahead'), body,
    actions: [b.act('dialog-close', t('close'), () => app.dialogs.close())], initialFocus: 'dialog-close' };
}
