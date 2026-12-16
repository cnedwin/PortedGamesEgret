import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { createGame, advance, caps, startWork, workQuote } = await import('../src/sim/world.mjs');
const { CITIES } = await import('../src/data/map.mjs');
const { seasonOf } = await import('../src/view3d/seasons.mjs');
const { FAIR_DAYS, fairStatus, fairQuote, fairInvite, fairRoutes, signFair, processFair,
  fairPendingQuote, validFairSave } = await import('../src/sim/fair.mjs');
const { importText, exportText, openSlot, writeSlot } = await import('../src/saves.mjs');
const { fairReceipt, fairMapInfo } = await import('../src/ui/native-fair.mjs');
const { setLanguage } = await import('../src/i18n.mjs');
const { logLine } = await import('../src/ui/text.mjs');
const { buildDialog } = await import('../src/ui/native-dialog-builders.mjs');
const { checkView, planView } = await import('@egret/engine/web/view');

const game = () => createGame({ seed: 7, command: false });
function guildOpening() {
  const s = game();
  const { wanted } = fairQuote(s, 'qiao', 'sell');
  assert.ok(signFair(s, 'qiao', wanted).ok);
  s.day += FAIR_DAYS;
  processFair(s);
  const invite = fairInvite(s);
  assert.deepEqual(fairRoutes(s, 'qiao'), []);
  s.day = invite.start;
  return s;
}
function forbidden(s, town, kind, why, route) {
  const before = JSON.stringify(s);
  assert.deepEqual(signFair(s, town, kind, route), { why });
  assert.equal(JSON.stringify(s), before);
}

test('old saves, fair prices and city previews have no side effects, every district has a two-way spread', () => {
  const s = game();
  const before = JSON.stringify(s);
  assert.deepEqual(importText(exportText(s)), s);
  assert.equal(s.fair, undefined);
  assert.equal(fairMapInfo(s, 'chen'), null);
  assert.equal(fairMapInfo(s, 'qiao').active, false);
  assert.equal(JSON.stringify(s), before);
  for (let day = 0; day < 720; day++) {
    s.day = day;
    assert.equal(fairStatus(s).season, ['spring', 'summer', 'autumn', 'winter'].indexOf(seasonOf(day).name));
  }
  const rng = s.rng;
  const districts = new Set();
  for (const { id } of CITIES) {
    s.nodes[id].owner = s.player;
    for (let day = 30; day < 1110; day += 90) {
      s.day = day;
      const sale = fairQuote(s, id, 'sell'), buy = fairQuote(s, id, 'buy');
      districts.add(sale.market);
      assert.ok(sale.goods.coin < buy.cost.coin);
      assert.ok(buy.goods.grain < sale.cost.grain);
    }
  }
  assert.equal(districts.size, 8);
  assert.equal(s.rng, rng);
});

test('an accepted charter is charged once and the same town or a second town cannot double-spend the season', () => {
  const s = game(), town = s.nodes.qiao, f = s.factions[s.player];
  const before = structuredClone(f);
  forbidden(s, 'qiao', '__proto__', 'kind');
  forbidden(s, 'chen', 'buy', 'town');
  forbidden(s, 'qiao', 'buy', 'route', 'chen');
  town.siege = {};
  forbidden(s, 'qiao', 'buy', 'siege');
  town.siege = null;
  s.inbox.push({blocks:true});
  forbidden(s, 'qiao', 'buy', 'pending');
  s.inbox.pop();
  f.coin = 119;
  forbidden(s, 'qiao', 'aid', 'coin');
  f.coin = before.coin;
  f.grain = 1799;
  forbidden(s, 'qiao', 'sell', 'grain');
  f.grain = before.grain;
  town.support = 32.9;
  forbidden(s, 'qiao', 'sell', 'support');
  town.support = 33;
  const sale = signFair(s, 'qiao', 'sell');
  assert.ok(sale.ok);
  assert.equal(f.grain, before.grain - 1800);
  assert.equal(f.coin, before.coin);
  assert.equal(town.support, 30);
  s.nodes.chen.owner = s.player;
  forbidden(s, 'chen', 'buy', 'wait');
  s.day += 29;
  processFair(s);
  assert.equal(f.coin, before.coin);
  s.day++;
  processFair(s);
  processFair(s);
  assert.equal(f.coin, before.coin + sale.quote.goods.coin);
  assert.equal(s.fair.records[0].outcome, 'paid');
  forbidden(s, 'qiao', 'sell', 'wait');
  s.day = fairStatus(s).next;
  assert.equal(fairQuote(s, 'qiao', 'sell').repeated, true);
  const fresh = structuredClone(s);
  delete fresh.fair;
  assert.equal(fairQuote(fresh, 'qiao', 'sell').bonus - fairQuote(s, 'qiao', 'sell').bonus, 25);
  s.day += 90;
  assert.equal(fairQuote(s, 'qiao', 'sell').repeated, false);
});

test('a late order remains outstanding at rollover and settles before hunger, saves preserve delivery exactly', () => {
  const s = game();
  s.day = 90;
  s.factions.caocao.grain = 0;
  const q = signFair(s, 'qiao', 'buy').quote;
  for (let i = 0; i < 16; i++) assert.equal(advance(s), true);
  assert.equal(fairStatus(s).wait, 14);
  forbidden(s, 'qiao', 'sell', 'wait');
  const data = new Map(), storage = { getItem: key => data.get(key) ?? null,
    setItem: (key, text) => data.set(key, text), removeItem: key => data.delete(key) };
  assert.ok(writeSlot(openSlot(storage, '1'), s, 1));
  const loaded = openSlot(storage, '1').data.game;
  assert.deepEqual(importText(exportText(loaded)), s);
  for (const state of [s, loaded]) {
    for (let i = 0; i < 14; i++) assert.equal(advance(state), true);
    assert.equal(fairStatus(state).wait, 0);
    assert.equal(fairPendingQuote(state), null);
    assert.deepEqual(state.fair.records[0].received, q.goods);
    assert.ok(!state.log.some(e => e.key === 'logHunger'));
    assert.ok(state.factions.caocao.grain > 0);
  }
  assert.deepEqual(loaded, s);
});

test('relief respects both caps, loss voids an order, and interrupted delivery halves the actual return', () => {
  const s = game();
  const node = s.nodes.qiao;
  Object.assign(node, { support: 98, order: 96 });
  signFair(s, 'qiao', 'aid');
  s.day += 30;
  processFair(s);
  assert.deepEqual(s.fair.records[0].received, { support: 2, order: 4 });
  s.day = fairStatus(s).next;
  forbidden(s, 'qiao', 'aid', 'full');
  const q = signFair(s, 'qiao', 'buy').quote;
  s.armies.fake = { besieging: 'qiao', troops: 1 };
  s.day += 30;
  processFair(s);
  assert.equal(s.fair.records[0].received.grain, Math.floor(q.goods.grain / 2));
  assert.equal(fairInvite(s), null);
  delete s.armies.fake;
  s.day = fairStatus(s).next;
  signFair(s, 'qiao', 'sell');
  const cash = s.factions.caocao.coin;
  node.owner = null;
  processFair(s);
  node.owner = 'caocao';
  s.day += 30;
  processFair(s);
  assert.equal(s.fair.records[0].outcome, 'lost');
  assert.equal(s.factions.caocao.coin, cash);
  assert.equal(validFairSave(s), true);
});

test('an earned guild invitation follows real neighbours, pays the foreign partner, and cannot chain', () => {
  const s = guildOpening(), town = s.nodes.qiao, f = s.factions.caocao;
  const options = fairRoutes(s, 'qiao');
  assert.equal(options.find(r => r.to === 'shouchun').kind, 'market');
  const partner = options.find(r => r.to === 'pengcheng');
  assert.equal(partner.kind, 'farm');
  const before = structuredClone(s);
  forbidden(s, 'qiao', 'sell', 'route', 'luoyang');
  const result = signFair(s, 'qiao', fairQuote(s, 'qiao', 'buy').wanted, partner.to);
  assert.ok(result.ok);
  assert.equal(f.coin, before.factions.caocao.coin - result.quote.cost.coin);
  assert.equal(partner.fee, Math.round(.8 * workQuote(before, 'qiao', 'farm').coin));
  const saved = importText(exportText(s));
  assert.ok(saved);
  s.day += 30;
  saved.day += 30;
  processFair(s);
  processFair(saved);
  assert.deepEqual(saved, s);
  assert.equal(town.farm, before.nodes.qiao.farm + 1);
  assert.equal(s.factions.taoqian.coin, before.factions.taoqian.coin + Math.floor(partner.fee / 2));
  assert.equal(f.relations.taoqian, before.factions.caocao.relations.taoqian + 3);
  assert.equal(s.factions.taoqian.relations.caocao, before.factions.taoqian.relations.caocao + 3);
  assert.equal(fairInvite(s), null);
  assert.equal(validFairSave(s), true);
  const expired = guildOpening();
  expired.day = fairInvite(expired).end;
  assert.deepEqual(fairRoutes(expired, 'qiao'), []);
});

test('normal works and guilds share the last upgrade slot in both directions, destination changes interrupt trade', () => {
  for (const first of ['guild', 'normal']) {
    const s = guildOpening();
    s.nodes.qiao.farm = caps('qiao').farm - 1;
    if (first === 'normal') {
      assert.ok(startWork(s, s.player, 'qiao', 'farm').ok);
      forbidden(s, 'qiao', 'sell', 'built', 'pengcheng');
    } else {
      const r = signFair(s, 'qiao', 'buy', 'pengcheng');
      assert.ok(r.ok);
      assert.equal(startWork(s, s.player, 'qiao', 'farm').why, 'full');
      s.nodes.pengcheng.owner = 'liubei';
      processFair(s);
      s.nodes.pengcheng.owner = 'taoqian';
      s.day += 30;
      processFair(s);
      assert.equal(s.fair.records[0].outcome, 'half');
      assert.equal(s.nodes.qiao.farm, caps('qiao').farm - 1);
      assert.ok(startWork(s, s.player, 'qiao', 'farm').ok);
    }
  }
});

test('invalid charter data is refused at the save boundary, long games keep just four receipts', () => {
  const s = guildOpening();
  assert.ok(signFair(s, 'qiao', 'buy', 'pengcheng').ok);
  for (const mutate of [
    b => { b.owner = 'other'; }, b => { b.records[0].kind = 'bad'; }, b => { b.records[0].place = 'constructor'; },
    b => { b.records[0].signed++; }, b => { b.records[0].signed -= 30; },
    b => { b.records[0].received = { coin: 999999 }; }, b => { b.records[1].received = { grain: 888888 }; },
    b => { b.records[1].place = 37; }, b => { b.records[0].route.to = 'ye'; }, b => { b.records[0].route.fee = 888888; }, b => { b.records.length = 1; }
  ]) {
    const forged = structuredClone(s);
    mutate(forged.fair);
    assert.equal(validFairSave(forged), false);
    assert.equal(importText(exportText(forged)), null);
  }
  for (let i = 0; i < 8; i++) {
    s.day += 30;
    processFair(s);
    s.day = fairStatus(s).next;
    assert.ok(validFairSave(s));
    assert.ok(signFair(s, 'qiao', 'sell').ok);
  }
  assert.equal(s.fair.records.length, 4);
  assert.deepEqual(importText(exportText(s)), s);
});

test('native prices, guild selection and receipts stay bilingual, fit the viewport and issue exactly one business command', () => {
  for (const language of ['zh', 'en']) for (const [width, height] of [[375, 812], [873, 325], [1280, 720]]) {
    setLanguage(language);
    const state = guildOpening(), calls = [], args = {};
    const safe = { x: 0, y: 0, width, height }, before = JSON.stringify(state);
    const app = { state, act: (...x) => calls.push(x), dialogs: { close() {} } };
    function paint() {
      const view = buildDialog('fair', app, args, () => {}, safe), names = checkView(view.description);
      for (const key of Object.keys(view.bind)) assert.ok(names.has(key), key);
      const plan = planView(view.description, { safe, screen: safe, orientation: width > height ? 'landscape' : 'portrait' });
      for (const name of Object.keys(view.bind)) {
        const rect = plan.parts[plan.names.get(name)].rect;
        assert.ok(rect.height >= 48 && rect.width >= 44 && rect.x >= 0 && rect.x + rect.width <= width + .001, name);
      }
      if (language === 'en') assert.doesNotMatch(JSON.stringify(view.description), /[㐀-鿿]/);
      return view;
    }
    paint().bind['fair-ledger'].tap();
    paint().bind['fair-back'].tap();
    paint().bind['fair-guild'].tap();
    paint().bind['fair-route-pengcheng'].tap();
    paint().bind['fair-aid'].tap();
    assert.equal(JSON.stringify(state), before);
    paint().bind['fair-sign'].tap();
    assert.deepEqual(calls, [['fair', 'qiao', 'aid', 'pengcheng']]);
    const result = signFair(state, ...calls[0].slice(1));
    assert.ok(result.ok);
    assert.ok(fairReceipt(result).length > 5);
    assert.equal(fairMapInfo(state, 'qiao').active, true);
    assert.ok(!paint().bind['fair-sign']);
    state.day += 30;
    processFair(state);
    assert.ok(!paint().bind['fair-sign']);
    const words = logLine(state, state.log.find(entry => entry.key === 'logFair'));
    assert.equal(/[㐀-鿿]/.test(words), language === 'zh');
  }
  setLanguage('zh');
});

test('price comparison pages reach every owned town and never sign a charter on the player’s behalf', () => {
  const state = createGame({ scenario: '219', faction: 'caocao' }), args = {};
  const app = { state, dialogs: { close() {} }, act: () => assert.fail('browse only') };
  const pre = JSON.stringify(state);
  const paint = () => {
    const view = buildDialog('fair', app, args, () => {}, {width: 375, height: 812});
    const fields = checkView(view.description);
    for (const key of Object.keys(view.bind)) assert.ok(fields.has(key));
    return view.bind;
  };
  paint()['fair-towns'].tap();
  paint()['fair-aid'].tap();
  const seen = new Set();
  let choice;
  for (;;) {
    const page = paint();
    for (const key of Object.keys(page).filter(k => k.startsWith('fair-town-'))) {
      choice = key;
      seen.add(key.slice('fair-town-'.length));
    }
    if (page['fair-next'].disabled()) break;
    page['fair-next'].tap();
  }
  assert.equal(seen.size, CITIES.filter(c => state.nodes[c.id].owner === state.player).length);
  paint()[choice].tap();
  assert.equal(args.node, choice.slice('fair-town-'.length));
  assert.equal(args.kind, 'aid');
  assert.equal(JSON.stringify(state), pre);
});
