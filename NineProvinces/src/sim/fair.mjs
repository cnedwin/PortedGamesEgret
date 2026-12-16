// 四时市集。每季只发一张市券。价差、民心和三十天的往返都是代价。
// One player charter per season. All terms can be reconstructed from the
// game's seed, the city and two consecutive entries in a short account book.
import { ADJACENT, NODES } from '../data/map.mjs';
import { caps, workPrice } from './works.mjs';
import { shift } from './diplomacy.mjs';
import { DAYS_IN_MONTH, clamp, note } from './core.mjs';

export const FAIR_DAYS = DAYS_IN_MONTH;
export const FAIR_KINDS = Object.freeze(['sell', 'buy', 'aid']);
const COST = {
  sell: { grain: 1800, support: 3 },
  buy: { coin: 480 },
  aid: { grain: 750, coin: 120 }
};
const BOOK_LENGTH = 4;
const QUARTER = 3 * DAYS_IN_MONTH;
// Align with the dominant palette on the map. Spring starts on 1/16.
// In early January the preceding winter has a negative serial in 184.
const quarterOf = day => Math.floor((day - DAYS_IN_MONTH / 2) / QUARTER);
const seasonOf = day => ((quarterOf(day) % 4) + 4) % 4;

export function fairStatus(state) {
  const record = state.fair?.records[0];
  const pending = record && !record.outcome ? record : null;
  const until = pending ? pending.signed + FAIR_DAYS - state.day : 0;
  const quarter = quarterOf(state.day);
  const next = (quarter + 1) * QUARTER + DAYS_IN_MONTH / 2;
  const wait = Math.max(until, record && quarterOf(record.signed) === quarter ? next - state.day : 0);
  return { record, pending, until, wait, next, season: seasonOf(state.day) };
}

// Districts correspond to local geography and named urban landmarks.
// No size, population or territory multiplier. Reaching more towns expands
// the choice of bids, not the number or size of charters.
const MARKETS = {
  court: 'aid', granary: 'buy', river: 'buy', plain: 'buy',
  frontier: 'sell', highland: 'sell', coast: 'sell', silk: 'aid'
};
function district(id) {
  if (['luoyang', 'changan', 'xuchang'].includes(id)) return 'court';
  if (id === 'chengdu') return 'silk';
  if (id === 'guangling') return 'granary';
  const traits = NODES[id].traits;
  if (traits.includes('b')) return 'frontier';
  if (traits.includes('c')) return 'coast';
  if (traits.includes('r')) return 'river';
  if (traits.includes('m')) return 'highland';
  return traits.includes('p') ? 'plain' : 'court';
}

// A local request changes every quarter. Opening the market, viewing a
// different town or reloading never consumes a campaign random draw.
function request(seed, place, quarter) {
  let h = seed >>> 0;
  for (const ch of place) h = Math.imul(31, h) + ch.charCodeAt(0);
  const index = ((h >>> 0) + quarter * (1 + ((h >>> 8) & 1))) % 3;
  return FAIR_KINDS[(index + 3) % 3];
}

function terms(state, place, kind, day, previous) {
  const season = seasonOf(day), market = district(place);
  const quarter = quarterOf(day);
  const local = MARKETS[market];
  const peak = ['sell', 'aid', 'buy', 'sell'][season];
  const wanted = request(state.seed, place, quarter);
  const repeated = previous?.kind === kind && quarterOf(previous.signed) === quarter - 1;
  const bonus = [local, peak, wanted].filter(focus => focus === kind).length * 10 - (repeated ? 25 : 0);
  const scale = base => Math.round(base * (100 + bonus) / 100);
  const goods = kind === 'sell' ? { coin: scale(320) }
    : kind === 'buy' ? { grain: scale(1350) }
      : { support: scale(12), order: scale(8) };
  return { place, kind, day, market, season, wanted, peak, local, repeated, bonus,
    cost: { ...COST[kind] }, goods, due: day + FAIR_DAYS };
}

function closed(state, place) {
  return Boolean(state.nodes[place].siege ||
    Object.values(state.armies).some(a => a.troops > 0 && a.besieging === place));
}

// The local guild offers a single season of introductions for meeting its
// request in full. Using the introduction cannot produce a new one.
function earned(state, entry) {
  return entry && !entry.route && entry.outcome === 'paid' &&
    entry.kind === request(state.seed, entry.place, quarterOf(entry.signed));
}

export function fairInvite(state) {
  const entry = state.fair?.records[0];
  if (!earned(state, entry) || state.nodes[entry.place].owner !== state.player) return null;
  const quarter = quarterOf(entry.signed) + 1;
  const start = quarter * QUARTER + DAYS_IN_MONTH / 2;
  return state.day < start + QUARTER ? { place: entry.place, start, end: start + QUARTER } : null;
}

function workshop(to) {
  const place = NODES[to];
  if (place.kind === 'port' || /[rc]/.test(place.traits)) return 'market';
  return place.traits.includes('p') ? 'farm' : 'office';
}

export function reservedWork(state, place, kind) {
  const entry = state.fair?.records[0];
  return Boolean(entry?.route && !entry.outcome && entry.place === place && workshop(entry.route.to) === kind);
}

/** Price adjacent guilds using the same works tariff. A pending local work
 * reserves one level too, so the last slot can never be sold twice. */
export function fairRoutes(state, place) {
  const invite = fairInvite(state);
  if (!invite || invite.place !== place || state.day < invite.start) return [];
  const node = state.nodes[place];
  return ADJACENT[place].map(({to, link}) => {
    const kind = workshop(to), owner = state.nodes[to].owner;
    const level = node[kind] + Number(node.work?.kind === kind);
    const fee = Math.round(workPrice(place, level) * .8);
    const foreign = owner !== null && owner !== state.player;
    const why = closed(state, to) ? 'road' : level >= caps(place)[kind] ? 'built' : null;
    return { to, owner, foreign, fee, kind, road: link.kind, why };
  });
}

/** A read-only, all-in price. The commit path asks for a fresh quote. */
export function fairQuote(state, place, kind, destination = null) {
  if (!FAIR_KINDS.includes(kind)) return { why: 'kind' };
  const node = state.nodes[place], f = state.factions[state.player];
  if (NODES[place]?.kind !== 'city' || !node || !f?.alive || node.owner !== state.player) return { why: 'town' };
  const { record, wait } = fairStatus(state);
  const q = terms(state, place, kind, state.day, record);
  if (destination !== null) {
    const route = fairRoutes(state, place).find(r => r.to === destination);
    if (!route) return { why: 'route' };
    q.route = route;
    q.cost.coin = (q.cost.coin ?? 0) + route.fee;
  }
  const why = state.over ? 'over' : wait ? 'wait' : closed(state, place) ? 'siege'
    : state.inbox.some(m => m.blocks) ? 'pending'
    : q.route?.why ? q.route.why
    : f.coin < (q.cost.coin ?? 0) ? 'coin' : f.grain < (q.cost.grain ?? 0) ? 'grain'
    : kind === 'sell' && node.support < 33 ? 'support'
    : kind === 'aid' && node.support >= 100 && node.order >= 100 ? 'full' : null;
  return { ...q, why };
}

/** Show the next season even while the current charter is in transit. */
export function fairOutlook(state, place, kind) {
  const { record, next } = fairStatus(state);
  return terms(state, place, kind, next, record);
}

export function fairPendingQuote(state) {
  const { pending } = fairStatus(state);
  if (!pending) return null;
  const q = terms(state, pending.place, pending.kind, pending.signed, state.fair.records[1]);
  if (pending.route) {
    q.route = { ...pending.route, kind: workshop(pending.route.to) };
    q.cost.coin = (q.cost.coin ?? 0) + pending.route.fee;
  }
  return q;
}

function log(state, entry, result) {
  const kind = { sell: 'fairSell', buy: 'fairBuy', aid: 'fairAid' }[entry.kind];
  note(state, 'logFair', { place: entry.place, kind, result });
}

export function signFair(state, place, kind, destination = null) {
  const q = fairQuote(state, place, kind, destination);
  if (q.why) return { why: q.why };
  const f = state.factions[state.player];
  f.coin -= q.cost.coin ?? 0;
  f.grain -= q.cost.grain ?? 0;
  state.nodes[place].support -= q.cost.support ?? 0;
  const entry = { place, kind, signed: state.day };
  if (q.route) entry.route = { to: q.route.to, owner: q.route.owner, fee: q.route.fee };
  const book = state.fair ??= { owner: state.player, records: [] };
  book.records.unshift(entry);
  book.records.length = Math.min(BOOK_LENGTH, book.records.length);
  log(state, entry, ['已立券，三十日后交割', 'Signed, due in 30 days']);
  return { ok: true, quote: q };
}

/** Called on capture as well as on a new day. Recapturing a town does not restore a lost charter. */
export function cancelLostFair(state) {
  const entry = state.fair?.records[0];
  if (!entry || entry.outcome) return;
  const owner = state.fair.owner;
  if (entry.route && entry.route.owner !== state.nodes[entry.route.to].owner) entry.disrupted = true;
  if (state.nodes[entry.place].owner === owner && state.factions[owner].alive) return;
  entry.outcome = 'lost';
  entry.settled = state.day;
  log(state, entry, ['城池易主，市券作废', 'Town lost, charter void']);
}

export function processFair(state) {
  const order = state.fair?.records[0];
  if (!order || order.outcome) return;
  cancelLostFair(state);
  if (order.outcome || state.day < order.signed + FAIR_DAYS) return;
  const q = fairPendingQuote(state);
  const entry = state.fair.records[0], node = state.nodes[q.place], f = state.factions[state.fair.owner];
  const cut = closed(state, q.place) || entry.disrupted || (q.route && closed(state, q.route.to));
  const delivered = n => cut ? Math.floor(n / 2) : n;
  entry.settled = state.day;
  entry.outcome = cut ? 'half' : 'paid';
  const amounts = {};
  for (const [key, value] of Object.entries(q.goods)) {
    const n = delivered(value);
    if (key === 'support' || key === 'order') {
      const before = node[key];
      node[key] = clamp(before + n, 0, 100);
      amounts[key] = Math.round((node[key] - before) * 10) / 10;
    } else {
      f[key] += n;
      amounts[key] = n;
    }
  }
  entry.received = amounts;
  if (q.route && !cut) {
    const { kind, owner, fee } = q.route;
    node[kind] = Math.min(caps(q.place)[kind], node[kind] + 1);
    note(state, 'logWorkDone', { place: q.place, kind });
    if (owner && owner !== f.id) {
      state.factions[owner].coin += Math.floor(fee / 2);
      shift(state, f.id, owner, 3);
    }
  }
  const zh = q.kind === 'sell' ? '金 +' + amounts.coin : q.kind === 'buy' ? '粮 +' + amounts.grain
    : '民心 +' + amounts.support + ' · 治安 +' + amounts.order;
  const en = q.kind === 'sell' ? '+' + amounts.coin + ' coin' : q.kind === 'buy' ? '+' + amounts.grain + ' grain'
    : 'Support +' + amounts.support + ' · Order +' + amounts.order;
  const invitation = earned(state, entry);
  log(state, entry, [(cut ? '商路受阻，折半 · ' : '已交割 · ') + zh + (invitation ? ' · 下季可请匠' : ''),
    (cut ? 'Road blocked, half delivery · ' : 'Delivered · ') + en + (invitation ? ' · Guilds next season' : '')]);
}

/** Version 1 saves need no migration. There is no editable reward field on
 * a live order. A corrupted date or repeated quarter cannot pay out twice. */
export function validFairSave(state) {
  if (state.fair === undefined) return true;
  const book = state.fair;
  if (!book || typeof state.player !== 'string' || book.owner !== state.player || !state.factions ||
      !Object.hasOwn(state.factions, book.owner) || !state.factions[book.owner] ||
      !Number.isSafeInteger(state.day) || !Number.isSafeInteger(state.startedDay ?? 0) ||
      !Array.isArray(book.records) || !book.records.length || book.records.length > BOOK_LENGTH) return false;
  // Check all identities first. A guild references the preceding charter
  // and must not try to quote a malformed predecessor.
  for (const entry of book.records) {
    if (!entry || typeof entry.place !== 'string' || NODES[entry.place]?.kind !== 'city' ||
      !state.nodes?.[entry.place] || !FAIR_KINDS.includes(entry.kind) || !Number.isSafeInteger(entry.signed) ||
      entry.signed < (state.startedDay ?? 0) || entry.signed > state.day) return false;
  }
  return book.records.every((entry, i, records) => {
    if (i && (quarterOf(entry.signed) >= quarterOf(records[i - 1].signed) || entry.settled > records[i - 1].signed)) return false;
    if (entry.route !== undefined) {
      const r = entry.route;
      if (!r || !ADJACENT[entry.place].some(link => link.to === r.to) || !state.nodes[r.to] ||
          (r.owner !== null && (typeof r.owner !== 'string' || !Object.hasOwn(state.factions, r.owner))) ||
          !Number.isSafeInteger(r.fee) || r.fee <= 0 ||
          r.fee > Math.round(workPrice(entry.place, caps(entry.place)[workshop(r.to)] - 1) * .8)) return false;
      const prior = records[i + 1];
      if (!prior && i < BOOK_LENGTH - 1) return false;
      if (prior && (!earned(state, prior) || prior.place !== entry.place ||
          quarterOf(prior.signed) + 1 !== quarterOf(entry.signed))) return false;
    }
    if (entry.disrupted !== undefined && (!entry.route || entry.disrupted !== true)) return false;
    const due = entry.signed + FAIR_DAYS;
    if (entry.outcome === undefined) {
      return !i && due > state.day && entry.settled === undefined && entry.received === undefined &&
        state.nodes[entry.place].owner === book.owner;
    }
    if (!Number.isSafeInteger(entry.settled) || entry.settled < entry.signed || entry.settled > state.day) return false;
    if (entry.outcome === 'lost') return entry.settled <= due && entry.received === undefined;
    if (!['paid', 'half'].includes(entry.outcome) || entry.settled !== due || !entry.received ||
        (entry.disrupted && entry.outcome === 'paid')) return false;
    const { goods } = terms(state, entry.place, entry.kind, entry.signed, records[i + 1]);
    // The oldest entry may have had a repetition discount before its
    // predecessor aged out. Its receipt can therefore be below the quote.
    return Object.keys(entry.received).length === Object.keys(goods).length &&
      Object.entries(goods).every(([key, max]) => {
        const value = entry.received[key];
        const ceiling = entry.outcome === 'half' ? Math.floor(max / 2) : max;
        if (!Number.isFinite(value) || value < 0 || value > ceiling) return false;
        if (key === 'support' || key === 'order') return true;
        if (value === ceiling) return true;
        if (i !== BOOK_LENGTH - 1) return false;
        const prior = { kind: entry.kind, signed: entry.signed - QUARTER };
        const reduced = terms(state, entry.place, entry.kind, entry.signed, prior).goods[key];
        return value === (entry.outcome === 'half' ? Math.floor(reduced / 2) : reduced);
      });
  });
}
