// Run from the games repository with node tools/test-blitz-retry.mjs.
import assert from 'node:assert/strict';
import { launch, serve, until } from './lib/browser.mjs';

const server = await serve(), browser = await launch();
try {
  for (const game of ['IroncladBlitz', 'SkyforgeBlitz']) {
    for (const bundled of [false, true]) {
      const page = await browser.newPage({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true });
      const url = server.url + game + '/?lang=en&seed=1&freeze=1' + (bundled ? '&bundle=1' : '') + '#launch';
      const profile = bundled ? /\/bundle\/game\.mjs(?:\?.*)?$/ : /\/createEngineForProfile\.js(?:\?.*)?$/;
      const errors = [], statuses = [];
      let documents = 0, entries = 0, attempts = 0;
      page.on('pageerror', error => errors.push(error.message));
      page.on('request', request => {
        if (request.resourceType() === 'document') documents++;
        if (new URL(request.url()).pathname.endsWith(bundled ? '/bundle/game.mjs' : '/src/main.mjs')) entries++;
      });
      page.on('response', response => {
        if (profile.test(response.url())) statuses.push(response.status());
        else if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
      });
      await page.route(profile, route => ++attempts === 1
        ? route.fulfill({ status: 503, headers: { 'cache-control': 'no-store' }, contentType: 'text/javascript', body: '' })
        : route.continue());

      await page.goto(url);
      const retry = page.getByRole('link', { name: '重新加载 / Retry', exact: true });
      await retry.waitFor({ state: 'visible', timeout: 5000 });
      assert.match(await page.locator('#loading').innerText(), /加载失败 · Load failed/);
      await page.waitForTimeout(1200);
      assert.deepEqual([documents, entries, attempts], [1, 1, 1], game + ' does not auto-retry');
      assert.deepEqual(statuses, [503]);

      await Promise.all([page.waitForEvent('domcontentloaded'), retry.tap({ timeout: 5000 })]);
      await until(page, () => window.egretGame?.ready && window.egretGame.screen === 'title', 30);
      assert.equal(page.url(), url);
      assert.equal(await page.locator('#loading').count(), 0);
      assert.deepEqual([documents, entries, attempts], [2, 2, 2], game + ' loads once per navigation');
      assert.deepEqual(statuses, [503, 200]);
      assert.deepEqual(errors, []);
      console.log(game + (bundled ? ' bundle' : ' source') + ' passed: one 503, no automatic retry, touch retry, title ready, original URL retained');
      await page.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}
