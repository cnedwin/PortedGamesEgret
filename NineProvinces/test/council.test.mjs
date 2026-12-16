import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { setLanguage } = await import('../src/i18n.mjs');
const { checkView, planView } = await import('@egret/engine/web/view');
const { createGame, advance, income, upkeep, power } = await import('../src/sim/world.mjs');
const { fairQuote, signFair } = await import('../src/sim/fair.mjs');
const { dayOf } = await import('../src/sim/core.mjs');
const { buildDialog } = await import('../src/ui/native-dialog-builders.mjs');
const { councilReport, councilAdvice } = await import('../src/ui/native-council.mjs');
const { buildCampaignHeader, readCampaignHeader } = await import('../src/ui/native-topbar.mjs');
const { buildRealmSheet } = await import('../src/ui/native-realm-hud.mjs');

test('the first council forecast includes active decrees and the August harvest on the same bill as the simulation', () => {
  const s = createGame({ command: false });
  s.day = dayOf(184, 7, 30);
  const f = s.factions[s.player];
  f.talentOrder = s.day + 31;
  const report = councilReport(s);
  const expected = income(s, 'qiao'), cost = upkeep(s, s.player), town = s.nodes.qiao;
  assert.equal(report.regular.coin, expected.coin - cost.coin);
  assert.equal(report.regular.grain, expected.grain - cost.grain);
  assert.equal(report.rows[0].harvest, Math.round(town.farm * 160 * Math.sqrt(town.people / 300000)));
  assert.equal(report.rows[0].talent, 80);
  assert.equal(report.rows[1].talent, 0);
  assert.equal(report.rows[0].month, 8);
  assert.equal(report.rows.length, 12);
  assert.equal(report.rows.filter(r => r.harvest > 0).length, 1);
  assert.ok(advance(s));
  assert.equal(f.coin, report.rows[0].coin);
  assert.equal(f.grain, report.rows[0].grain);
});

test('coverage stops at the first shortfall, not the final yearly balance, and delivery remains conditional', () => {
  const s = createGame({ command: false });
  const f = s.factions[s.player];
  f.grain = 32;
  const report = councilReport(s);
  assert.equal(report.cover.grain, 1);
  assert.equal(report.rows[0].grain, 0);
  assert.ok(report.rows[1].grain < 0 && report.rows.at(-1).grain > 0);
  const pick = councilAdvice(s, report)[0];
  assert.equal(pick.target.dialog, 'fair');
  assert.equal(pick.target.args.kind, 'buy');
  assert.ok(!fairQuote(s, pick.target.args.node, 'buy').why);
  assert.ok(signFair(s, 'qiao', 'buy').ok);
  assert.equal(councilReport(s).cover.grain, 1);
  assert.ok(!councilAdvice(s).some(idea => idea.key === 'fair'));
});

test('the first town at risk is located without issuing an order, even when the realm spans forty-eight cities', () => {
  const state = createGame({ scenario: '219', faction: 'caocao', seed: 19 });
  const f = state.factions[state.player];
  const city = councilReport(state).towns.find(r => r.id !== f.capital).id;
  Object.assign(state.nodes[city], { support: 14, order: 23 });
  Object.assign(state.nodes[f.capital], { support: 14, order: 23 });
  const report = councilReport(state);
  assert.equal(report.towns.length, power(state, state.player).cities);
  assert.equal(report.towns[0].id, city);
  assert.equal(report.towns[0].revolt, true);
  assert.equal(report.towns.find(r => r.id === f.capital).revolt, false);
  const calls = [], args = {}, before = JSON.stringify(state);
  const app = { state, dialogs: { close: () => calls.push('close') },
    select: s => calls.push(s), map: { focus: id => calls.push(id) }, open: (...x) => calls.push(x) };
  const paint = () => buildDialog('council', app, args, () => {}, { width: 375, height: 812 });
  paint().bind['council-cities'].tap();
  paint().bind['council-next'].tap();
  assert.equal(args.offset, 1);
  paint().bind['council-prev'].tap();
  assert.equal(args.offset, 0);
  paint().bind['council-city-' + city].tap();
  assert.deepEqual(calls, ['close', { node: city }, city]);
  assert.equal(JSON.stringify(state), before);
});

test('three civic recommendations stay available and the actual engine plans each bilingual panel without mutation', () => {
  for (const language of ['zh', 'en']) {
    setLanguage(language);
    for (const scenario of ['184', '190', '200', '208', '219']) {
      const state = createGame({ seed: 7, scenario, faction: scenario === '208' ? 'liubei' : 'caocao' });
      const before = JSON.stringify(state);
      const advice = councilAdvice(state);
      assert.equal(advice.length, 3);
      assert.equal(new Set(advice.map(x => x.key)).size, 3);
      for (const [width, height] of [[375,812], [873,325], [1280,720]]) {
        const safe = { width, height, x: 0, y: 0 };
        for (const tab of ['budget', 'advice', 'cities']) {
          const v = buildDialog('council', { state }, { tab }, () => {}, safe);
          const fields = checkView(v.description);
          const plan = planView(v.description, { safe, screen: safe, orientation: height > width ? 'portrait' : 'landscape' });
          if (language === 'en') assert.doesNotMatch(JSON.stringify(v.description), /[㐀-鿿]/);
          for (const name of Object.keys(v.bind)) {
            assert.ok(fields.has(name));
            const r = plan.parts[plan.names.get(name)].rect;
            assert.ok(r.height >= 48 && r.width >= 44 && r.x >= 0 && r.x + r.width <= width + .001);
          }
          for (const g of v.decorations) assert.ok(g.paths.every(p => p.points.flat().every(Number.isFinite)));
        }
      }
      assert.equal(JSON.stringify(state), before);
    }
  }
  setLanguage('zh');
});

test('the topbar and own-town route open actual sheets, with no execution until a separate confirmation', () => {
  const state = createGame({ seed: 7 }), calls = [], before = JSON.stringify(state);
  const app = { state, sel: {node:'qiao'}, settings: {}, paused: true, screen: 'play', speed: 2,
    homeCity: () => 'qiao', open: (...args) => calls.push(args), map: {} };
  const header = buildCampaignHeader(app, readCampaignHeader(app), { selectSpeed() {} });
  header.bind['campaign-council'].tap();
  header.bind['campaign-fair'].tap();
  const city = buildRealmSheet(app, 'overview', { width: 350, height: 500, portrait: false }, () => {});
  city.bind['realm-fair'].tap();
  assert.deepEqual(calls, [['council'], ['fair'], ['fair', { node: 'qiao', kind: fairQuote(state,'qiao','sell').wanted }]]);
  assert.equal(JSON.stringify(state), before);
});
