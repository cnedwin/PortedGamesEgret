// Touch the English edition through the opening and first clear. Frame the
// remaining chapters separately to check their labels without writing a save.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, serve } from '../../tools/lib/browser.mjs';

const game = dirname(dirname(fileURLToPath(import.meta.url)));
const output = process.argv[2];
if (output) await mkdir(output, { recursive: true });
const server = await serve({ root: game });
let browser, page;
const errors = [];
const screen = name => page.waitForFunction(expected => window.mechanismCity?.screen?.name === expected, name);
async function tap(name) {
  const button = page.getByRole('button', { name, exact: true }).first();
  const box = await button.boundingBox();
  assert.ok(box?.width && box.height, 'No target for ' + name);
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}
async function inspect(name, capture = true) {
  await page.waitForTimeout(320);
  const text = await page.evaluate(() => [
    document.title, document.body.innerText, ...Array.from(document.querySelectorAll('[role]'), node => node.textContent),
    ...Array.from(document.querySelectorAll('[aria-label]'), node => node.getAttribute('aria-label'))
  ].join(' '));
  assert.doesNotMatch(text, /\p{Script=Han}/u, name + ': ' + text);
  if (output && capture) await page.screenshot({ path: join(output, name + '.png') });
  console.log('ok', name);
}

try {
  browser = await launch();
  page = await browser.newPage({ viewport: { width: 960, height: 540 }, hasTouch: true, locale: 'zh-CN' });
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(15000);
  await page.route('**/levels/terrain.png', route => route.abort('failed'));
  await page.goto(server.url + '?lang=en-GB');
  await page.getByRole('button', { name: 'Reload' }).waitFor();
  await inspect('recovery');
  await page.unroute('**/levels/terrain.png');
  await page.getByRole('button', { name: 'Reload' }).tap();
  await screen('title');
  await inspect('title');
  await tap('Settings');
  await page.getByRole('button', { name: 'Close settings' }).waitFor();
  await inspect('settings');
  await tap('Close settings');
  await page.waitForFunction(() => !window.mechanismCity.app.settingsOpen());
  await tap('Start');
  await screen('film');
  await page.waitForFunction(() => [...document.querySelectorAll('[role="status"]')]
    .some(el => (el.textContent + el.getAttribute('aria-label')).includes('Thirty years')));
  await inspect('prologue');
  await tap('Skip prologue');
  await screen('level');
  await inspect('dialogue');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !window.mechanismCity.screen.talking());
  await tap('Hint');
  await inspect('first-hint');
  await tap('Aim');
  await page.waitForFunction(() => window.mechanismCity.screen.hint?.button === 'Hide');
  await tap('Fire');
  await screen('result');
  await page.waitForTimeout(1350);
  await inspect('first-clear');
  assert.deepEqual(await page.evaluate(() => {
    const { stars, score, seal } = window.mechanismCity.app.save.data.levels[1];
    return [stars, score, seal];
  }), [3, 500, true]);
  await tap('Levels');
  await screen('select');
  await inspect('levels');
  for (let i = 1; i < 12; i++) {
    await page.evaluate(index => window.mechanismCity.app.startLevel(index), i);
    await screen('level');
    if (i === 11) {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.waitForFunction(() => document.getElementById('touch-clue').textContent.includes('Grandmaster'));
    }
    await inspect('story-' + (i + 1), i === 11);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !window.mechanismCity.screen.talking());
    if (i === 11) {
      await page.locator('[data-touch-action=hint]').tap();
      await page.waitForFunction(() => Boolean(window.mechanismCity.screen.hint));
      assert.deepEqual(await page.locator('.touch-options button').evaluateAll(buttons =>
        buttons.filter(b => b.scrollWidth > b.clientWidth || b.clientWidth < 44 || b.clientHeight < 44)
          .map(button => button.textContent)), []);
    } else await tap('Hint');
    await inspect('hint-' + (i + 1), i === 2 || i === 11);
  }
  await page.setViewportSize({ width: 960, height: 540 });
  await page.evaluate(() => window.mechanismCity.app.go('result', { index: 11, won: false, score: 0, shots: 3, change: {} }));
  await inspect('out-of-shots');
  await page.evaluate(() => window.mechanismCity.app.go('ending'));
  await inspect('ending');
  for (let i = 0; i < 8 && !(await page.getByRole('button', { name: 'Back to levels' }).count()); i++) {
    await page.touchscreen.tap(460, 445);
    await page.waitForTimeout(120);
  }
  await page.getByRole('button', { name: 'Back to levels' }).waitFor();
  await inspect('credits');
  await page.goto(server.url + '?lang=en');
  await screen('title');
  await tap('Chinese');
  await page.getByRole('button', { name: '继续' }).waitFor();
  assert.equal(await page.evaluate(() => window.mechanismCity.app.save.data.levels[1].score), 500);
  assert.deepEqual(errors, []);
  console.log('ok shared save and no uncaught errors');
} catch (error) {
  if (output && page) await page.screenshot({ path: join(output, 'error.png') });
  console.error(errors);
  throw error;
} finally {
  await browser?.close();
  await server.close();
}
