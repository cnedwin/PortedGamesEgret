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
async function tap(name, target = page) {
  step = 'tap ' + name;
  const button = target.getByRole('button', { name, exact: true });
  const box = await button.boundingBox();
  if (!box?.width || !box.height) throw new Error('missing projected button bounds');
  await target.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}

try {
  browser = await launch();
  step = 'art failure and touch target layout';
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const uncaught = [];
  phone.on('pageerror', error => uncaught.push(error.message));
  await phone.route('**/levels/terrain.png', route => route.abort('failed'));
  await phone.goto(server.url);
  await phone.getByRole('button', { name: '重新加载' }).waitFor();
  await phone.unroute('**/levels/terrain.png');
  await phone.getByRole('button', { name: '重新加载' }).tap();
  await until(phone, () => window.mechanismCity?.screen?.name === 'title');
  const stage = await phone.evaluateHandle(() => window.mechanismCity.app.game);
  for (const [width, height] of [[390, 844], [844, 390], [320, 640]]) {
    await phone.setViewportSize({ width, height });
    await phone.waitForFunction(tall => {
      const { width, height } = window.mechanismCity.app.game.screen;
      if (tall !== (height > width)) return false;
      const controls = [...document.querySelectorAll('[role="button"], button')].map(el => el.getBoundingClientRect()).filter(b => b.width && b.height);
      return controls.length === 5 && controls.every((b, i) =>
        b.width >= 43.5 && b.height >= 43.5 && b.left >= 0 && b.right <= innerWidth + 0.5 &&
        b.top >= 0 && b.bottom <= innerHeight + 0.5 && controls.slice(i + 1).every(c =>
          b.right <= c.left || c.right <= b.left || b.bottom <= c.top || c.bottom <= b.top));
    }, height > width);
    check(await phone.evaluate(saved => saved === window.mechanismCity.app.game, stage), 'Same title, five reachable actions at ' + width);
  }
  await tap('设置', phone);
  await phone.getByRole('button', { name: '关闭设置' }).waitFor();
  await tap('关闭设置', phone);
  await until(phone, () => !window.mechanismCity.app.settingsOpen());
  await tap('开始', phone);
  await tap('跳过开场短片', phone);
  await until(phone, () => window.mechanismCity.screen?.name === 'level' && window.mechanismCity.app.game.screen.width === 960);
  check(await phone.evaluate(() => {
    const { width, height } = document.querySelector('#stage').getBoundingClientRect();
    const tray = document.querySelector('#portrait-controls').getBoundingClientRect();
    return Math.abs(width / height - 16 / 9) < 0.01 && tray.height > 0 && tray.bottom <= innerHeight + 1;
  }), 'Portrait settings, prologue and puzzle share the projected touch coordinates');
  check(!uncaught.length, 'Missing terrain recovers without an unhandled load error');
  await phone.close();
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
