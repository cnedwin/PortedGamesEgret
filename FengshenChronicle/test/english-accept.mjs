import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { launch, openPage, serve } from '../../tools/lib/browser.mjs';

const server = await serve();
const browser = await launch();
const page = await openPage(browser, server.url + 'FengshenChronicle/?lang=en&backend=webgl2',
  { width: 390, height: 844, touch: true, reducedMotion: true });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const phase = name => page.waitForFunction(name => window.egretGame?.inspect().ready &&
  egretGame.inspect().phase === name, name, { timeout: 45000 });
const tap = async (key, rpg = false) => {
  const handle = await page.waitForFunction(([id, rpg]) => {
    const parts = rpg ? egretGame.ui() : egretGame.mainUi();
    return parts.find(p => p.id === id && !p.hidden && !p.inert && !p.disabled && p.bounds.width > 0);
  }, [key, rpg], {timeout:12000});
  const { bounds:b, name } = await handle.jsonValue();
  assert.doesNotMatch(name, /\p{Script=Han}/u);
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
};
async function check(screen) {
  await page.waitForTimeout(280);
  const words = await page.evaluate(() => [
    document.title, document.body.innerText,
    ...[...document.querySelectorAll('[aria-label]')].map(node => node.getAttribute('aria-label')),
    ...[...egretGame.mainUi(), ...egretGame.ui()].map(node => node.name)
  ]);
  const unlocalized = words.filter(s => /\p{Script=Han}/u.test(s));
  if (process.env.FENGSHEN_QA_SHOTS) {
    await page.screenshot({path:resolve(process.env.FENGSHEN_QA_SHOTS, 'en-' + screen + '.png')});
  }
  console.log(screen, words.slice(-8));
  assert.deepEqual(unlocalized, [], screen + ': ' + unlocalized.join(', '));
}
try {
  await phase('title');
  await check('title');
  await tap('new-game');
  await check('class');
  await tap('profession-confirm');
  await phase('play');
  await check('city');
  await tap('track');
  await page.waitForFunction(() => egretGame.mainUi().some(p => p.id === 'interact' && !p.hidden && /Jiang/.test(p.name)));
  await tap('interact');
  await phase('dialogue');
  await check('dialogue');
  await page.locator('#dialogue-next').tap();
  await check('quest');
  await page.locator('#dialogue-close').tap();
  await phase('play');
  assert( await page.evaluate(() => egretGame.inspect().state.flags.artifactOwned));
  await tap('inventory');
  await phase('inventory');
  await check('pack');
  await tap('bag-tab-stats', true);
  await check('stats');
  await tap('bag-tab-items', true);
  await check('items');
  await tap('inventory-close', true);
  await phase('play');
  await tap('journal');
  await check('journal');
  await page.locator('#oath-tab').tap();
  await check('trials');
  await page.locator('#journal-close').tap();
  await tap('pause');
  await page.locator('#save').tap();
  await check('pause');
  await page.locator('#return-title').tap();
  await phase('title');
  await check('saved');
  await tap('continue-game');
  await phase('play');
  assert.equal(await page.evaluate(() => egretGame.inspect().state.quest.stage), 'hunt');
  await check('loaded');
  // Follow the same save through landscape commerce, then return to portrait combat.
  await page.setViewportSize({ width:1280, height:720 });
  const visit = async (npc, route) => {
    await page.waitForFunction(id => {
      const p = egretGame.target(id);
      return p && p.x > 130 && p.x < innerWidth - 130 && p.y > 145 && p.y < innerHeight - 145;
    }, npc);
    const p = await page.evaluate(id => egretGame.target(id), npc);
    await page.touchscreen.tap(p.x, p.y);
    await phase('dialogue');
    await page.locator('#dialogue-next').tap();
    await check(npc);
    await page.locator('[data-choice="open-' + route + '"]').tap();
    await phase(route);
    await check(route);
  };
  await visit('apothecary', 'shop');
  const before = await page.evaluate(() => egretGame.inspect().state);
  const potion = before.shop.offers.find(offer => offer.itemId === 'potion' && offer.quantity === 1);
  await tap('offer-' + potion.id, true);
  await page.waitForFunction(n => egretGame.inspect().state.hero.potions === n, before.hero.potions + 1);
  await check('purchase');
  await tap('shop-close', true);
  await phase('play');
  await page.locator('#stage').focus();
  const move = async (key, reached) => {
    await page.keyboard.down(key);
    try { await page.waitForFunction(reached, null, {timeout: 8000}); }
    finally { await page.keyboard.up(key); }
  };
  await move('KeyA', () => egretGame.inspect().state.hero.x <= 620);
  await move('KeyS', () => egretGame.inspect().state.hero.y >= 590);
  await move('KeyD', () => egretGame.target('smith').x < innerWidth - 165);
  await visit('smith', 'forge');
  await tap('forge-picker', true);
  await check('recipes');
  await tap('forge-close', true);
  await phase('play');
  await page.setViewportSize({ width:390, height:844 });
  await page.waitForFunction(() => egretGame.mainUi().some(p => p.id === 'attack' && p.bounds.x < 390));
  await tap('track');
  await page.waitForFunction(() => egretGame.mainUi().some(p => p.id === 'interact' && !p.hidden && /Qishan/.test(p.name)));
  await tap('interact');
  await page.waitForFunction(() => egretGame.inspect().state.mapId === 'trail');
  await tap('quest-toggle');
  await tap('class-skill');
  await page.waitForFunction(() => egretGame.inspect().state.hero.classCooldown > 0);
  await check('trail');
  await tap('artifact');
  await page.waitForFunction(() => egretGame.inspect().state.artifact.cooldown > 0);
  await check('relic');
  await page.waitForFunction(() => egretGame.inspect().maps.length === 6, null, {timeout:30000});
  // Resume a non-city save before the worker can finish. A new view must not
  // flash an empty terrain or advance combat under the loading modal.
  await tap('pause');
  await page.locator('#save').tap();
  await page.locator('#return-title').tap();
  await phase('title');
  const workerUrl = /map-worker\.mjs(?:\?.*)?$/;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route(workerUrl, async route => { await gate; await route.continue(); });
  await page.reload();
  await phase('title');
  try {
    await tap('continue-game');
    await page.waitForFunction(() => egretGame.inspect().waitingForMap, null, {timeout:6000});
    const held = await page.evaluate(() => egretGame.inspect());
    assert.equal(held.phase, 'title');
    assert.deepEqual(held.maps, ['city']);
  } finally { release(); }
  await phase('play');
  const resumed = await page.evaluate(() => egretGame.inspect());
  assert.equal(resumed.state.mapId, 'trail');
  assert.ok(resumed.maps.includes('trail'));
  assert.equal(resumed.waitingForMap, false);
  await check('resumed-trail');
  assert.deepEqual(errors, []);
  console.log('English touch route passed.');
} finally {
  await browser.close();
  await server.close();
}
