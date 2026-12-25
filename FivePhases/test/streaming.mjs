// Keep real browser requests pending across title and reward transitions.
// Corrupt only the responses in this context, never the authored assets.
import assert from 'node:assert/strict';
import { launch, openPage, serve, until } from '../../tools/lib/browser.mjs';

const server = await serve();
const source = process.argv.includes('--source');
const url = server.url + 'FivePhases/?spine-check' + (source ? '&source=1' : '');
const first = Promise.withResolvers(), second = Promise.withResolvers(), third = Promise.withResolvers();
const requests = [];
const restore = Promise.withResolvers();
let wordmarks = 0;
let browser, page;

async function tap(name) {
  const rect = await page.evaluate(key => fivephases.ui.clientRect(key), name);
  assert.ok(rect, 'Missing ' + name);
  await page.mouse.click(rect.x + rect.width / 2, rect.y + rect.height / 2);
}
const idle = () => until(page, () => fivephases.lock === null && !fivephases.busy, 25);
const state = () => page.evaluate(() => {
  const g = fivephases, b = g.battle;
  return {
    active:g.ui.active, enemy:b?.enemy.id, hp:b?.hero.hp, mastery:b?.mastery,
    deck:b && [...b.hand,...b.deck,...b.discard].map(c => c.id).sort(),
    faults:g.stats().updateFaults,
  };
});
async function win() {
  // Same deterministic settlement fixture used by the native UI acceptance.
  await page.evaluate(async () => {
    const { cardById } = await import(new URL('src/core/cards.mjs', location.href));
    const b = fivephases.battle;
    b.enemy.hp = 1;
    b.enemy.shield = 0;
    b.hero.hp = 731;
    b.hand = [{ ...cardById('fire-slash'), uid:'stream-slash' }];
    b.energy.fire = 10;
    fivephases.play('stream-slash');
  });
  await until(page, () => fivephases.lock === 'reward', 25);
}

try {
  browser = await launch();
  page = await openPage(browser, url, {
    width:405, height:800, reducedMotion:true,
    before: async target => {
      await target.addInitScript(() => {
        Date.now = () => 7;
        localStorage.setItem('fivephases.audio.muted', '1');
      });
      await target.route('**/assets/art/ui/lettering.webp', async route => {
        if (++wordmarks === 1) return route.fulfill({status:200,contentType:'image/webp',body:'invalid'});
        await restore.promise;
        return route.continue();
      });
      await target.route('**/assets/portraits/*/atlas.webp', async route => {
        const id = new URL(route.request().url()).pathname.split('/').at(-2);
        requests.push(id);
        const attempt = requests.filter(name => name === id).length;
        if (id === 'shanjiao' && attempt === 1) {
          await first.promise;
          return route.fulfill({status:200, contentType:'image/webp', body:'invalid image'});
        }
        if (id === 'chijiao' && attempt === 1) {
          await second.promise;
          return route.fulfill({status:200, contentType:'image/webp', body:'invalid image'});
        }
        if (id === 'hundun') await third.promise;
        return route.continue();
      });
    },
  });
  await until(page, () => window.fivephases?.ready && fivephases.ui.active === 'title', 35);
  assert.ok(await page.evaluate(() => window.__spine43?.snapshot().state));
  await tap('retry-art');
  await tap('guide');
  await until(page, () => fivephases.ui.modalOpen, 8);
  restore.resolve();
  await page.waitForTimeout(350);
  assert.equal(wordmarks,2);
  assert.ok(await page.evaluate(()=>fivephases.ui.modalOpen));
  await tap('close');
  await until(page, () => !fivephases.ui.modalOpen, 8);
  await until(page, () => !fivephases.ui.clientRect('retry-art'), 10);
  await tap('start');
  await until(page, () => fivephases.ui.active === 'loading' && /80%/.test(fivephases.ui.tester.outline()), 20);
  assert.deepEqual([...requests].sort(), ['fire','shanjiao']);
  first.resolve();
  await until(page, () => fivephases.ui.active === 'error', 10);
  await tap('retry');
  await idle();
  const initial = await state();
  assert.equal(initial.enemy,'shanjiao');
  assert.equal(initial.faults,0);
  await until(page, () => window.__spine43.snapshot().renderer === 'spine', 30);
  assert.equal(requests.at(-1),'chijiao');
  assert.equal(requests.filter(id => id === 'fire').length,1);
  assert.equal(requests.filter(id => id === 'shanjiao').length,2);

  // The next opponent can fail in the background without interrupting a fight.
  second.resolve();
  await win();
  assert.equal(requests.at(-1),'hundun');
  const reward = await page.evaluate(() => fivephases.ui.buttons().find(b => b.name === 'reward-0').card);
  await tap('reward-0');
  await until(page, () => fivephases.ui.active === 'error', 10);
  assert.equal((await state()).enemy,'shanjiao');
  await tap('retry');
  await idle();
  const next = await state();
  assert.equal(next.hp,731);
  assert.equal(next.enemy,'chijiao');
  assert.deepEqual(next.deck,[...initial.deck,reward.id].sort());
  assert.equal(next.mastery,reward.mastery);
  assert.equal(requests.filter(id => id === 'chijiao').length,2);
  await win();
  await tap('skip-reward');
  await until(page, () => fivephases.ui.active === 'loading', 10);
  assert.equal((await state()).enemy,'chijiao');
  third.resolve();
  await idle();
  const last = await state();
  assert.equal(last.enemy,'hundun');
  assert.equal(last.hp,731);
  assert.deepEqual(last.deck,next.deck);
  assert.equal(requests.filter(id => id === 'hundun').length,1);
  await page.evaluate(() => fivephases.stage(0));
  assert.equal((await state()).enemy,'shanjiao');
  assert.equal((await state()).faults,0);
  assert.deepEqual(page.problems,[]);
  console.log('FivePhases title, progress, retries, reward transfer, deferred opponents and debug stage passed');
} catch (error) {
  if (page) console.error(requests, page.problems, await page.evaluate(() => window.fivephases?.ui.tester.outline()));
  throw error;
} finally {
  restore.resolve();
  first.resolve();
  second.resolve();
  third.resolve();
  await browser?.close();
  await server.close();
}
