// Egret Play view data. Map labels, previews and bindings use the simulation's
// own prices. Browsing charters never writes campaign state.
import { CITIES, NODES, PROVINCES } from '../data/map.mjs';
import { num, t } from '../i18n.mjs';
import { dateOf } from '../sim/core.mjs';
import {
  FAIR_DAYS, FAIR_KINDS, fairStatus, fairQuote, fairPendingQuote,
  fairInvite, fairRoutes, fairOutlook
} from '../sim/fair.mjs';
import { income, upkeep } from '../sim/world.mjs';
import { placeName, factionName } from '../view/names.mjs';
import { pair } from './text.mjs';

const C = {
  gold: 0xecc988, ink: 0x152528, jade: 0x94d6bd, coral: 0xf1a288,
  paper: 0xf7ebca, reed: 0xabbeb0, edge: 0x937140, stamp: 0x8e4133, glaze: 0x23443f
};
const word = (zh, en) => pair([zh, en]);
const season = n => pair([['春', '夏', '秋', '冬'][n], ['Spring', 'Summer', 'Autumn', 'Winter'][n]]);
const action = kind => pair({ sell: ['出粟', 'Sell'], buy: ['籴粮', 'Buy'], aid: ['赈济', 'Relief'] }[kind]);
const request = kind => pair({
  sell: ['客商求粟', 'Traders seek grain'], buy: ['新粮待售', 'Farmers offer grain'], aid: ['乡里请赈', 'Families seek relief']
}[kind]);
const market = key => pair({
  frontier: ['边郡驼市', 'Caravan yard'], highland: ['山间茶市', 'Mountain tea fair'], coast: ['海盐集', 'Salt wharf'],
  silk: ['蜀锦坊', 'Brocade houses'], court: ['官营坊市', 'Court quarter'], granary: ['漕仓', 'Canal granary'],
  river: ['江畔舟市', 'River wharf'], plain: ['平畴谷市', 'Grain exchange']
}[key]);
const day = n => {
  const date = dateOf(n);
  return word(date.month + '月' + date.day + '日', date.day + ' ' + 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[date.month - 1]);
};
const days = n => word(n + '天', n + 'd');
const sign = n => (n >= 0 ? '+' : '−') + num(Math.abs(n));
const values = (amounts, paying = false) => Object.entries(amounts).map(([key, n]) =>
  t(key) + ' ' + (paying ? '−' : '+') + n).join(' · ');

const problems = {
  town: ['须在己方城池立市', 'Choose a town you hold.'],
  siege: ['本城被围，商队无法出发', 'A siege blocks the town.'],
  pending: ['请先处理待决事项', 'Settle pending decisions first.'],
  wait: ['本季已立券或尚未交割', 'Your charter is in use.'],
  kind: ['请选择一种交易', 'Choose an offer.'],
  over: ['本局已结束', 'This campaign has ended.'],
  coin: ['金不足，请换一种交易', 'Not enough coin. Try another offer.'],
  grain: ['粮不足，请换一种交易', 'Not enough grain. Try another offer.'],
  support: ['出粟后民心须不低于 30', 'A sale must leave at least 30 support.'],
  full: ['民心和治安已满', 'Support and order are already full.'],
  road: ['邻地被围，请改道', 'This destination is under siege.'],
  built: ['本项营建已满或在建', 'No room for another level.'],
  route: ['本城暂无此商路邀约', 'This guild is no longer available here.']
};
const reason = why => pair(problems[why] ?? problems.kind);

export function fairLabel(state) {
  if (!state?.player) return word('四时市集', 'Seasonal fair');
  const { pending, until, wait } = fairStatus(state);
  if (pending) return word('市集 ', 'Fair ') + days(until);
  if (wait) return word('市集账簿', 'Fair ledger');
  return fairInvite(state) ? word('市集请匠', 'Fair guilds') : word('四时市集', 'Seasonal fair');
}

export function fairReceipt(result) {
  if (!result?.ok) return reason(result?.why);
  return placeName(result.quote.place) + word('已立券 · ', ' · Due ') + day(result.quote.due) + word('交割', '');
}

/** Read-only map affordance. The city stays selectable for other business
 * even when a different town holds this season's only charter. */
export function fairMapInfo(state, id) {
  if (!state?.player || NODES[id]?.kind !== 'city' || state.nodes[id]?.owner !== state.player ||
      !state.factions[state.player]?.alive) return null;
  const { pending, until, wait, record } = fairStatus(state);
  const active = pending?.place === id;
  const q = active ? fairPendingQuote(state) : fairQuote(state, id, 'sell');
  const invitation = fairInvite(state);
  const ready = invitation?.place === id && state.day >= invitation.start;
  const title = market(q.market) + ' · ' + action(active ? q.kind : q.wanted);
  const detail = active ? days(until) + word('后交割 · ', ' left · ') + values(q.goods)
    : wait ? placeName(record.place) + word('已立券 · ', ' signed · ') + days(wait) + word('后开市', ' to open')
      : ready ? word('本季客匠可随商队营建', 'Guest guilds can build here')
        : request(q.wanted) + word(' · 应请后可邀客匠', ' · Meet this request for guilds');
  return { title, detail, action: fairLabel(state), kind: active ? q.kind : q.wanted, active };
}

const card = (b, children, extra = {}) => {
  const content = children.filter(Boolean);
  return b.panel(content, 20 + content.reduce((sum, item) => sum + item.height, 0) + 5 * (content.length - 1),
    { color: C.ink, border: { color: C.edge, width: 1 }, gap: 5, ...extra });
};
const line = (b, text, color = C.reed, size = 16, extra = {}) =>
  b.paragraph(text, size, { color, maxWidth: b.width - 38, ...extra });

// Original ink skyline drawn by the native Play host. The linework is
// non-interactive, with room for the place and district in either language.
function frontispiece(b, q) {
  const right = b.width - 8, tiny = b.width < 310;
  const w = tiny ? 62 : Math.min(225, b.width * .4);
  const x = z => right - w + z * w / 200;
  const paths = [];
  const stroke = (points, color, width = 1.4, alpha = 1) =>
    paths.push({ points: points.map(([a, y]) => [x(a), y]), color, width, alpha });
  const pigment = [C.jade, 0x7cc3b1, C.gold, 0xa5c9dc][q.season];
  stroke([[0, 53], [30, 40], [39, 44], [84, 19], [102, 29], [121, 25], [184, 48], [200, 43]], pigment, 1.6, .44);
  stroke([[0, 59], [40, 49], [59, 53], [79, 45], [96, 48], [155, 31], [181, 46], [200, 39]], pigment, 2, .66);
  if (!tiny) {
    const sun = Array.from({ length: 29 }, (_, i) =>
      [151 + Math.cos(i * Math.PI / 14) * 10 * 200 / w, 17 + Math.sin(i * Math.PI / 14) * 10]);
    stroke(sun, C.coral, 2);
    for (const [a, y, r] of [[47, 33, 1], [65, 29, .78], [31, 39, .63]]) {
      stroke([[a - r * 5, y], [a, y + r * 3], [a + 5 * r, y]], C.gold, 1.2);
    }
  }
  const river = ['granary', 'river', 'coast'].includes(q.market);
  if (river) {
    stroke([[80, 52], [151, 52], [160, 47], [146, 59], [96, 59], [80, 52]], C.gold, 2);
    stroke([[117, 51], [117, 16], [91, 43], [117, 43]], C.gold, 1.8);
    stroke([[123, 26], [141, 44], [123, 44], [123, 25]], C.gold);
    stroke([[15, 60], [56, 60]], pigment);
    stroke([[154, 62], [198, 62]], pigment);
    stroke([[59, 66], [134, 66]], pigment);
  } else {
    stroke([[83, 41], [102, 38], [120, 26], [140, 38], [160, 41], [153, 44], [90, 44], [83, 41]], C.gold, 2);
    for (const a of [96, 110, 130, 145]) stroke([[a, 44], [a, 58]], C.gold, 1.7);
    stroke([[80, 61], [87, 58], [154, 58], [162, 61]], C.gold);
    stroke([[9, 63], [57, 63], [70, 61], [178, 61], [199, 57]], pigment, 1.1);
  }
  paths.push({ points: [[2, 72], [b.width - 4, 72]], color: C.edge, width: 1 });
  const column = Math.max(110, b.width - w - 12);
  const name = placeName(q.place);
  return b.graph('fair-skyline', 74, [
    b.txt(name, 34, name.length > 10 ? 18 : 23, { color: C.gold, bold: true, x: 6, y: 2, width: column }),
    b.txt(pair(PROVINCES[NODES[q.place].prov]) + ' · ' + market(q.market), 26, b.width < 370 ? 14 : 16,
      { color: C.reed, x: 6, y: 36, width: column })
  ], paths);
}

// The two sides of a charter share a ruled plate and square-holed coin.
// Amounts remain native text nodes for focus, localisation and clipping.
function exchange(b, q, pending) {
  const w = b.width - 20, cx = w / 2, wide = w >= 500, thin = w < 285;
  const paths = [], items = [];
  const path = (points, color = C.edge, width = 1.3, alpha = 1) => paths.push({ points, color, width, alpha });
  const circle = (x, y, r) => Array.from({ length: 33 }, (_, i) =>
    [x + Math.cos(i * Math.PI / 16) * r, y + Math.sin(i * Math.PI / 16) * r]);
  const coin = (x, y, r) => {
    const d = Math.round(r * .34);
    path(circle(x, y, r), C.gold, 1.4);
    path(circle(x, y, r - 3), C.gold, 1, .55);
    path([[x-d,y-d],[x+d,y-d],[x+d,y+d],[x-d,y+d],[x-d,y-d]], C.gold);
  };
  const h = 94;
  path([[cx, 1], [cx, 29]]);
  path([[cx, 65], [cx, h - 1]]);
  coin(cx, 47, 13);
  const column = (x, label, amounts, paid, color) => {
    const inset = wide ? 66 : 1, width = cx - inset - 21;
    const text = (value, y, size, tint, bold) => items.push(b.txt(value, 28, size,
      { x: x + inset, y, width, color: tint, bold }));
    if (wide) {
      const tx = x + 29;
      if (amounts.coin) {
        coin(tx - 5, 48, 18);
        path([[tx - 20, 34], [tx - 8, 25], [tx + 8, 26], [tx + 17, 38], [tx + 16, 55], [tx + 5, 66]], C.gold);
      } else {
        // A stalk of millet or the open doors of the relief hall.
        if (amounts.grain) {
          path([[tx - 6, 72], [tx - 4, 51], [tx + 7, 26]], C.jade, 2);
          for (let i = 0; i < 4; i++) for (const side of [-1, 1]) {
            const x0 = tx - 5 + i * 3, y0 = 61 - i * 10;
            path([[x0, y0], [x0+side*10, y0-5], [x0+side*14, y0-13], [x0+side*4, y0-7], [x0, y0]], C.jade);
          }
        } else {
          path([[tx - 22, 41], [tx, 24], [tx + 22, 41], [tx - 22, 41]], C.jade, 2);
          for (const offset of [-16, -6, 6, 16]) path([[tx + offset, 42], [tx + offset, 63]], C.jade, 2);
          path([[tx - 23, 64], [tx + 23, 64]], C.jade, 2);
        }
      }
    }
    const entries = Object.entries(amounts);
    text(label, 0, thin ? 12 : wide ? 16 : 14, color, true);
    entries.forEach(([key, n], i) => {
      const amount = t(key) + ' ' + (paid ? '−' : '+') + n;
      const size = thin ? 13 : wide ? (i ? 18 : 23) : (i ? 15 : 17);
      text(amount, (entries.length === 1 ? 41 : 32) + 29 * i, size, paid ? C.paper : C.jade, true);
    });
  };
  column(0, pending ? word('已付', 'Paid') : word('即付', 'Pay now'), q.cost, true, C.coral);
  column(cx + 19, day(q.due) + word(' 交割', ' due') + (thin ? '' : '   ' + sign(q.bonus) + '%'), q.goods, false, C.jade);
  return b.graph('fair-exchange', h, items, paths);
}

function budget(b, state, q) {
  const player = state.player, f = state.factions[player], u = upkeep(state, player);
  const net = { coin: -u.coin, grain: -u.grain };
  for (const id in state.nodes) if (state.nodes[id].owner === player) {
    const i = income(state, id);
    net.coin += i.coin;
    net.grain += i.grain;
  }
  const after = key => Math.floor(f[key] - (q.cost[key] ?? 0));
  const row = (caption, value, color) => b.row([
    b.txt(caption, 24, 14, { color: C.reed, width: b.width < 310 ? 70 : 85 }),
    ...['coin', 'grain'].map(key => b.txt(t(key) + ' ' + value(key), 24, b.width < 350 ? 13 : 15,
      { color, align: 'right' }))
  ], 24, { gap: 3 });
  return [row(word('立券后余', 'Balance'), k => num(after(k)), C.paper),
    row(word('常月收支', 'Per month'), k => sign(net[k]), C.reed),
    after('grain') + net.grain < 0 ? line(b, word('依常月收支，粮仓有见底之虞。',
      'This monthly deficit could empty your grain stores.'), C.coral, 15) : null];
}

function termsCard(b, state, q, pending = false) {
  const rate = [
    q.peak === q.kind ? word('时令', 'Season') : '',
    q.local === q.kind ? word('地利', 'District') : '',
    q.wanted === q.kind ? word('乡愿', 'Request') : ''
  ].filter(Boolean).map(label => label + ' +10%');
  if (q.repeated) rate.push(word('连办 −25%', 'Repeat −25%'));
  const toll = q.route;
  const neighbor = toll && toll.owner && toll.owner !== state.player;
  const info = toll ? placeName(toll.to) + ' → ' + t(toll.kind) + ' +1  ·  ' +
    word('含工钱 ', 'Fee included ') + toll.fee + (neighbor ? word('，交予邻国 ', ' · partner gets ') +
    Math.floor(toll.fee / 2) + word(' 金，双方好感 +3', ' coin, regard +3') : '') : null;
  return card(b, [
    exchange(b, q, pending),
    info ? line(b, info, C.gold) : null,
    rate.length ? line(b, rate.join('  ·  '), C.reed, 15) : null,
    !pending && !q.why ? budget(b, state, q) : null
  ].flat());
}

function tabs(b, kind, choose) {
  return b.row(FAIR_KINDS.map(id => b.act('fair-' + id, action(id), () => choose(id), {
    role: 'tab', selected: kind === id, color: id === kind ? C.stamp : C.glaze, size: b.width < 300 ? 14 : 17
  })), 48, { name: 'fair-offers', role: 'tablist', label: word('选择市券', 'Choose a charter') });
}

function chapters(b, args, again, towns, routes) {
  const links = [];
  if (towns.length > 1) links.push(['towns', word('比价', 'Towns')]);
  if (routes.length) links.push(['guild', word('请匠', 'Guilds')]);
  links.push(['ledger', word('账簿', 'Ledger')]);
  return b.row(links.map(([id, name]) => b.act('fair-' + id, name, () => {
    args.page = id;
    args.offset = 0;
    again();
  }, { color: id === 'guild' ? C.stamp : C.glaze, size: 15 })));
}

function compare(b, state, towns, args, again) {
  const offers = towns.map(id => fairQuote(state, id, args.kind))
    .sort((a, z) => Number(Boolean(a.why)) - Number(Boolean(z.why)) || z.bonus - a.bonus);
  const per = 5, pages = Math.ceil(offers.length / per), page = Math.min(pages - 1, args.offset ?? 0);
  const body = [
    tabs(b, args.kind, id => { args.kind = id; args.offset = 0; again(); }),
    line(b, word('按本季回报排序。选城后再立券。', 'Ranked by return. Pick a town to review its offer.')),
    ...offers.slice(page * per, (page + 1) * per).map(q => {
      const label = placeName(q.place) + '  ·  ' + sign(q.bonus) + '%';
      const detail = q.why ? reason(q.why) : values(q.goods) + '  ·  ' + request(q.wanted);
      return card(b, [
        b.act('fair-town-' + q.place, label, () => {
          args.node = q.place;
          args.to = null;
          args.page = null;
          again();
        }, { selected: args.node === q.place, semanticLabel: label + ' · ' + detail }),
        line(b, detail, q.why ? C.coral : C.jade, 15)
      ]);
    })
  ];
  if (pages > 1) body.splice(1, 0, b.row([
    b.act('fair-previous', '‹', () => { args.offset = page - 1; again(); }, { disabled: page === 0, semanticLabel: word('上一页', 'Previous') }),
    b.txt((page + 1) + ' / ' + pages, 48, 17, { align: 'center' }),
    b.act('fair-next', '›', () => { args.offset = page + 1; again(); }, { disabled: page + 1 === pages, semanticLabel: word('下一页', 'Next') })
  ]));
  return body;
}

function guilds(b, state, routes, args, again) {
  const choose = to => { args.to = to; args.page = null; again(); };
  return [
    line(b, placeName(args.node) + word(' · 客匠随商队到城，按常价八折另收工钱，可与本城营建同时进行。',
      ' · A visiting guild builds alongside town works for 80% of the usual price.'), C.gold),
    line(b, word('若邻地易主，或交割时任一端被围，货减半、工钱不退、工程取消。请匠后下季须重新应请。',
      'If the destination changes hands or either end is besieged on delivery, half arrives and the work and fee are lost. Hiring uses up the invitation.'), C.coral, 15),
    b.act('fair-local', word('只办本地市集', 'Trade without a guild'), () => choose(null), { selected: !args.to }),
    ...routes.map(r => {
      const title = placeName(r.to) + '  →  ' + t(r.kind) + ' +1';
      const who = r.foreign ? factionName(state, r.owner) + word('获 ', ' gets ') + Math.floor(r.fee / 2) +
        word(' 金，双方好感 +3', ' coin, regard +3') : r.owner ? word('境内', 'Domestic') : word('无主之地', 'Independent');
      const road = pair({ land: ['陆路', 'Road'], sea: ['海运', 'Sea'], river: ['水路', 'River'] }[r.road]);
      const detail = r.why ? reason(r.why) : [road, word('工钱 ', 'Fee ') + r.fee, who].join(' · ');
      return card(b, [
        b.act('fair-route-' + r.to, title, () => choose(r.to), { selected: args.to === r.to,
          size: b.width < 340 ? 14 : 17, semanticLabel: title + ' · ' + detail, disabled: Boolean(r.why) }),
        line(b, detail, r.why ? C.coral : C.jade, 15)
      ]);
    })
  ];
}

const outcome = entry => pair({
  paid: ['足额交割', 'Delivered'], half: ['受阻折半', 'Half delivery'], lost: ['失城作废', 'Town lost']
}[entry.outcome] ?? ['在途', 'In transit']);

function ledger(b, state) {
  const records = state.fair?.records ?? [];
  return [
    line(b, word('近四张市券 · 每季全境限一张', 'Last four charters · One per season across your realm'), C.gold),
    ...records.map(r => card(b, [
      line(b, dateOf(r.signed).year + ' · ' + day(r.signed) + '  ' + placeName(r.place) + '  ' + action(r.kind), C.paper, 17),
      line(b, outcome(r) + (r.received ? '  ·  ' + values(r.received) : ''), r.outcome === 'paid' ? C.jade : C.coral),
      r.route ? line(b, placeName(r.route.to) + word('客匠 · 工钱 ', ' guild · Fee ') + r.route.fee + '  ·  ' +
        (r.outcome === 'paid' ? word('完工', 'Built') : r.outcome ? word('停工', 'Cancelled') : word('在途', 'On the road')), C.gold, 15) : null
    ])),
    line(b, word('立券当天支付。三十日后先交割，逢月初再结算收支与民情。民心和治安上限均为 100。',
      'Pay on signing. Delivery comes 30 days later, before monthly accounts and civic changes. Support and order cap at 100.')),
    line(b, word('正月、四月、七月、十月十六日换季。时令、地利和乡愿各加一成，连季办同类则减两成半。',
      'Seasons change on 16 Jan, Apr, Jul and Oct. Season, district and request each add 10%. Consecutive charters of the same kind lose 25%.')),
    line(b, word('应乡愿且足额交割，下季本城可向邻地请匠。请匠会耗掉引荐，本次不再续邀。',
      'Meet a local request in full to invite a neighbouring guild here next season. A charter with a guild earns no new invitation.'), C.jade)
  ];
}

/** A native sheet with one commit action. Every other button is a reversible
 * preview, even the guild or town selection. */
export function fair(app, args, again, b) {
  const state = app.state, f = state?.factions[state.player];
  if (!f?.alive) return null;
  const towns = CITIES.filter(n => state.nodes[n.id]?.owner === state.player).map(n => n.id);
  const status = fairStatus(state), invite = fairInvite(state);
  const close = b.act('dialog-close', t('close'), () => app.dialogs.close());
  const title = word('四时市集', 'Seasonal fair') + ' · ' + season(status.season);
  const sheet = (title, body, actions = [close]) => ({ title, body: body.filter(Boolean), actions, initialFocus: actions[0].name });
  if (!towns.length) return sheet(title, [line(b, reason('town'))]);
  if (!towns.includes(args.node)) args.node = invite?.place ?? (towns.includes(f.capital) ? f.capital : towns[0]);
  if (!FAIR_KINDS.includes(args.kind)) args.kind = fairQuote(state, args.node, 'sell').wanted;
  const routes = fairRoutes(state, args.node);
  if (!routes.some(r => r.to === args.to)) args.to = null;
  if (args.page) {
    const back = b.act('fair-back', t('back'), () => { args.page = null; again(); });
    if (args.page === 'ledger') return sheet(word('市集账簿', 'Charter ledger'), ledger(b, state), [back, close]);
    if (args.page === 'towns') return sheet(word('诸城比价', 'Compare offers'), compare(b, state, towns, args, again), [back, close]);
    if (args.page === 'guild') return sheet(word('商路请匠', 'Invite a guild'), guilds(b, state, routes, args, again), [back, close]);
  }
  const risk = line(b, word('失城作废，交割日被围则减半。', 'Town lost, no return. Siege halves delivery.'), C.coral, 15);
  const q = fairPendingQuote(state) ?? fairQuote(state, args.node, args.kind, args.to);
  const next = fairOutlook(state, q.place, q.kind);
  const forecast = line(b, day(next.day) + ' · ' + season(next.season) + word('市  ', ' fair  ') +
    request(next.wanted) + '  ·  ' + word('时令利', 'Season favours ') + action(next.peak), C.reed, 15);
  if (status.wait) {
    const entry = status.record;
    const heading = status.pending ? action(q.kind) + '  ·  ' + days(status.until) + word('后交割', ' to delivery')
      : placeName(entry.place) + ' · ' + action(entry.kind) + ' · ' + outcome(entry);
    return sheet(title, [
      frontispiece(b, q),
      line(b, heading, C.gold, 20),
      status.pending ? { type: 'bar', name: 'fair-progress', width: 'fill', height: 12, value: 1 - status.until / FAIR_DAYS } : null,
      status.pending ? termsCard(b, state, q, true) : entry.received ? line(b, values(entry.received), C.jade, 19) : null,
      status.pending ? entry.disrupted ? line(b, word('邻地易主，货减半，客匠无法到城。', 'The destination changed hands. Half will arrive without the guild.'), C.coral) : risk : null,
      invite ? line(b, placeName(invite.place) + word('已获引荐，下季可请邻地客匠。', ' earned a guild invitation for next season.'), C.jade) : null,
      line(b, days(status.wait) + word('后可再立券', ' until you can sign again'), C.gold),
      forecast,
      chapters(b, args, again, [], [])
    ]);
  }
  const ask = word('乡愿 · ', '') + request(q.wanted) + '  →  ' + action(q.wanted);
  const promise = q.route ? word('已选客匠，本季不续邀。', 'Guild selected. No new invitation this season.')
    : q.kind === q.wanted ? word('足额交割后，下季本城可请邻地工匠。', 'Full delivery brings a guild next season.')
      : word('此单不应乡愿，下季无客匠引荐。', 'No guild invitation next season.');
  const guide = invite && invite.place !== q.place ? placeName(invite.place) +
      word('本季可请匠，点「比价」换城。', ' has a guild invitation. Switch under Towns.') : promise;
  const cost = values(q.cost, true);
  const confirm = b.act('fair-sign', word('立券 · ', 'Sign · ') + action(q.kind),
    () => app.act('fair', q.place, q.kind, args.to), { main: true, disabled: Boolean(q.why),
      semanticLabel: placeName(q.place) + ' · ' + action(q.kind) + ' · ' + (q.why ? reason(q.why) : cost + ' → ' + values(q.goods)) });
  return sheet(title, [
    frontispiece(b, q),
    line(b, ask, C.gold, 17),
    tabs(b, q.kind, id => { args.kind = id; again(); }),
    q.why ? line(b, reason(q.why), C.coral) : null,
    termsCard(b, state, q),
    line(b, guide, C.jade, 15),
    risk, chapters(b, args, again, towns, routes),
    line(b, word('每季全境限一券，三十日后交割。', 'One charter per season. Delivery takes 30 days.'), C.reed, 15),
    forecast
  ], [close, confirm]);
}
