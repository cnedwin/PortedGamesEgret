// Run with node test/accept.mjs. Pass --update only to replace the first-clear baseline.
import { access } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, matchBaseline, openPage, report, serve, until } from '../../tools/lib/browser.mjs';

const game = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const server = await serve({ root: game });
const checks = [];
const check = (ok, message) => checks.push([Boolean(ok), message]);
let browser, page, step = 'launch';

// Tap through the canvas at the bounds that Egret publishes for screen readers.
// No direct activation of game callbacks or writes to the simulation or save.
async function tap(name) {
  step = 'tap ' + name;
  const button = page.getByRole('button', { name, exact: true });
  const box = await button.boundingBox();
  if (!box?.width || !box.height) throw new Error('missing projected button bounds');
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}

try {
  browser = await launch();
  page = await openPage(browser, server.url, { width: 640, height: 360, touch: true });
  await tap('开始');
  await tap('跳过开场短片');
  step = 'first dialogue';
  await until(page, () => window.mechanismCity?.screen?.name === 'level' && window.mechanismCity.screen.talking());
  check(await page.evaluate(() => {
    const { app, screen } = window.mechanismCity;
    return app.save.data.seenIntro && app.save.data.open === 1 && screen.levelTitle === app.levels[0].title &&
      screen.level.sim.state.shotsFired === 0 && screen.level.sim.locks.every(lock => !lock.open);
  }), 'Start and Skip open the first puzzle with a fresh save and closed locks');

  await page.keyboard.press('Escape');
  await until(page, () => !window.mechanismCity.screen.talking() && window.mechanismCity.screen.level.sim.ready());
  await tap('提示');
  await tap('对准');
  await until(page, () => window.mechanismCity.screen.hint?.button === '收起');
  check(await page.evaluate(() => window.mechanismCity.screen.level.sim.state.shotsFired === 0),
    'the reference aim leaves the shot to the player');
  await tap('发射');
  step = 'first clear';
  await until(page, () => window.mechanismCity.screen?.name === 'result');
  const first = await page.evaluate(() => window.mechanismCity.app.save.data.levels[1]);
  check(first?.stars === 3 && first.score === 500 && first.seal, 'first clear earns three stars, 500 points and a craft seal');

  // The third star settles at 1.18 s. Allow slow software rendering enough actual frames, too.
  step = 'first-clear baseline';
  await page.evaluate(async () => {
    let elapsed = 0, last = performance.now();
    while (elapsed < 1350) {
      const now = await new Promise(requestAnimationFrame);
      elapsed += Math.min(50, now - last);
      last = now;
    }
  });
  if (!process.argv.includes('--update')) await access(join(game, 'test/baseline/first-clear.png'));
  const shot = await matchBaseline(page, game, 'first-clear');
  check(shot.written || shot.passed, shot.written ? 'first-clear baseline written' :
    `first-clear matches its baseline (${(shot.share * 100).toFixed(2)}% differs)`);

  await tap('下一关 ›');
  await until(page, () => window.mechanismCity.screen?.levelTitle === window.mechanismCity.app.levels[1].title);
  check(true, 'Next opens the second puzzle');
  step = 'reload progress';
  await page.reload();
  await until(page, () => window.mechanismCity?.screen?.name === 'title');
  await tap('继续');
  await until(page, () => window.mechanismCity.screen?.name === 'select');
  check(await page.evaluate(() => {
    const { open, levels } = window.mechanismCity.app.save.data;
    return open === 2 && levels[1]?.stars === 3 && levels[1].score === 500 && levels[1].seal;
  }), 'Continue restores the first clear and the second unlock after reload');
} catch (error) {
  check(false, `${step}: ${error.message.split('\n')[0]}`);
} finally {
  await browser?.close();
  await server.close();
  report('Mechanism City (headless Chromium, SwiftShader, touch)', checks, page?.problems ?? []);
}
