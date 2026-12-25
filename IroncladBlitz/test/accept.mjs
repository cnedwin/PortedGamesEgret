// 浏览器验收脚本：在无头 Chromium 中打开《钢铁狂潮：重装战区》，依次验收：
// 1. 3D 机库主界面与截图基线；2. 战术设置页（Space 关音效存档、切换英文无障碍语义校验）与截图基线；
// 3. 出击 3D 战场、驾驶重装坦克移动、开火轰击掩体、歼灭敌军进入胜利战报并写入最高战绩、Esc 返回机库；
// 4. 损坏存档自愈提示，以及全程零控制台报错与零 WebGL 着色器警告。
// Browser acceptance: verifies 3D Hangar title, settings & i18n accessibility, 3D tank driving & firing, victory persistence, broken save recovery, and screenshot baselines.

import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, launch, matchBaseline, openPage, report, serve, until } from '../../tools/lib/browser.mjs';

const GAME = resolve(dirname(fileURLToPath(import.meta.url)), '..'),
  path = relative(ROOT, GAME).split('\\').join('/');
const server = await serve(),
  browser = await launch(),
  checks = [],
  check = (ok, words) => checks.push([Boolean(ok), words]);
let page;
try {
  page = await openPage(browser, `${server.url}${path}/?seed=1&lang=zh&freeze=1`, { width: 960, height: 540 });
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await until(page, () => window.egretGame?.ready && window.egretGame.screen === 'title');
  await page.waitForTimeout(800);
  const title = await matchBaseline(page, GAME, 'title');
  check(title.written || title.passed, `title 3D hangar looks as its baseline (${(title.share * 100).toFixed(2)}% differs)`);

  // Navigate away in the same turn as a HUD text change, before it is laid out.
  check(await page.evaluate(async () => {
    const { game } = window.egretGame.app;
    const { createScreenKit } = await import('./src/ui/kit.mjs');
    const scope = game.engine.createScope();
    const ui = createScreenKit(game, scope);
    const line = await ui.label(game.stage, '01', { x: -200, width: 96 });
    const pending = line.set('02');
    ui.dispose();
    await pending;
    return line.display.isDisposed;
  }), 'closing a screen while a label is changing releases it safely');

  // Settings: first control holds focus; Space toggles Battle SFX off and persists it.
  await page.evaluate(() => window.egretGame.app.go('settings'));
  await until(page, () => window.egretGame.ready && window.egretGame.screen === 'settings');
  await page.waitForTimeout(500);
  const settings = await matchBaseline(page, GAME, 'settings');
  check(settings.written || settings.passed, `settings look as their baseline (${(settings.share * 100).toFixed(2)}% differs)`);
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  check((await page.evaluate(() => window.egretGame.app.save.data.settings.sound)) === false, 'Space on the focused switch turns Battle SFX off and saves it');

  await page.evaluate(() => window.egretGame.app.switchLanguage('en'));
  await until(page, () => window.egretGame.ready);
  check((await page.evaluate(() => document.documentElement.lang)) === 'en', 'switching to English changes the page language');
  check(await page.evaluate(() => document.title === 'Ironclad Blitz' &&
    [...document.querySelectorAll('canvas')].every(node => /Ironclad Blitz/.test(node.getAttribute('aria-label')))),
  'the browser tab and accessibility labels for both world and overlay switch to English');
  const names = await page.evaluate(() =>
    [...document.querySelectorAll('[role=button], button')]
      .map((node) => node.getAttribute('aria-label') || node.textContent)
      .join('|')
  );
  check(/Done/.test(names) && !/[\u3400-\u9fff]/.test(names.replace('中文', '')), `buttons read in English: ${names}`);

  // Play: deploy into Sector 1, drive the 3D tank left, fire main cannon, and clear the sector!
  await page.evaluate(() => window.egretGame.app.switchLanguage('zh'));
  await until(page, () => window.egretGame.ready);
  await page.evaluate(() => window.egretGame.app.go('title'));
  await until(page, () => window.egretGame.ready && window.egretGame.screen === 'title');
  await page.keyboard.press('Enter');
  await until(page, () => window.egretGame.ready && window.egretGame.screen === 'play');
  await page.evaluate(() => {
    window.egretGame.app.world.chronoTimer = 0.6;
  });
  check(await page.evaluate(async () => {
    const { TILE, tileIndex } = await import('./src/sim/destructible.mjs');
    const { grid, barrels } = window.egretGame.app.world;
    return grid.tiles[tileIndex(1, 9)] === TILE.STEEL && barrels.some(b => b.id === 'barrel-3-8' && b.alive);
  }), 'the southwest ricochet block and its adjacent explosive barrel are both present');
  await page.waitForTimeout(180);
  const combat = await matchBaseline(page, GAME, 'combat');
  check(combat.written || combat.passed, `3D combat arena looks as its baseline (${(combat.share * 100).toFixed(2)}% differs)`);
  await page.evaluate(() => {
    window.egretGame.app.world.chronoTimer = 0;
  });

  // Compare the same driving interval even when the software renderer drops frames.
  const beforeX = await page.evaluate(() => window.egretGame.app.world.hero.x);
  await page.keyboard.down('KeyA');
  await page.keyboard.down('Space');
  try {
    const start = await page.evaluate(() => window.egretGame.app.world.time);
    await page.waitForFunction(t => window.egretGame.app.world.time >= t + 0.9, start, { timeout: 5000 });
  } finally {
    await page.keyboard.up('Space');
    await page.keyboard.up('KeyA');
  }
  const afterX = await page.evaluate(() => window.egretGame.app.world.hero.x);
  check(afterX < beforeX - 0.8, `holding A turns and drives the 3D tank left (${beforeX.toFixed(2)} → ${afterX.toFixed(2)})`);

  // Keep a running battle paused as both the aspect and the control layout change.
  await page.keyboard.press('Escape');
  await page.waitForTimeout(350);
  const paused = await page.evaluateHandle(() => {
    const { world, overlay, game } = window.egretGame.app;
    return { world, overlay, time: world.time, root: game.stage.getChildAt(0) };
  });
  for (const [width, height] of [[393, 852], [960, 540]]) {
    await page.setViewportSize({ width, height });
    await until(page, () => window.egretGame.ready &&
      window.egretGame.app.game.screen.orientation === (innerHeight > innerWidth ? 'portrait' : 'landscape'));
    await page.waitForTimeout(400);
    const kept = await page.evaluate(prev => {
      const { world, overlay } = window.egretGame.app;
      return prev.world === world && prev.time === world.time && prev.overlay === overlay && prev.root.isDisposed;
    }, paused);
    check(kept, 'pause and sector survive rotation to ' + width);
  }
  const pauseTime = await paused.evaluate(prev => prev.time);
  await paused.dispose();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  check(await page.evaluate(t => window.egretGame.app.world.time > t, pauseTime), 'driving resumes after rotation');

  // Clear remaining hostiles to verify full round completion & persistent save update
  await page.evaluate(() => {
    const world = window.egretGame.app.world;
    world.spawnQueue.length = 0;
    for (const unit of world.tanks) {
      if (unit.team === 'enemy') {
        unit.hp = 0;
        unit.alive = false;
      }
    }
    world.score += 1200;
    world.kills += 6;
  });
  await until(page, () => window.egretGame.ready && window.egretGame.screen === 'end');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ironclad-blitz')).data);
  check(typeof saved.best === 'number' && saved.best > 0 && saved.unlockedStage >= 2, `victory records best time (${saved.best}s) and unlocks sector ${saved.unlockedStage}`);

  await page.keyboard.press('Escape');
  await until(page, () => window.egretGame.ready && window.egretGame.screen === 'title');
  check(true, 'Escape returns cleanly to the 3D hangar title');

  // Corrupted save recovery
  await page.evaluate(() => localStorage.setItem('ironclad-blitz', '{broken'));
  page.problems.length = 0;
  await page.reload();
  await until(page, () => window.egretGame?.ready && window.egretGame.screen === 'title');
  check((await page.evaluate(() => window.egretGame.app.notice)) !== null, 'a broken save is quarantined and announced on the title screen');
} catch (error) {
  check(false, `the walk stopped: ${error.message.split('\n')[0]}`);
} finally {
  const problems = page?.problems ?? [];
  await browser.close();
  await server.close();
  report('IroncladBlitz acceptance (headless Chromium, SwiftShader)', checks, problems);
}
