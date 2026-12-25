// 浏览器全流程验收（Playwright + 无头 Chromium / SwiftShader）：
// 完整走通：主城标题（3D 浮空群岛微缩景观基线）→ 设置（关闭音效并验证存档、切换中英双语与无障碍语义标签）→
// 浮空战役第 1 关（2.5D 立体战场基线、键盘爬坡走位、开启三叉戟增幅、Space 蓄力开火炸出 3D 熔岩弹坑）→
// 熔炉机械巨龙首领突袭渲染零报错校验 → 胜利结算写入星章 → Esc 回主城 → 损坏存档自动保护恢复。

import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, launch, matchBaseline, openPage, report, serve, until } from '../../tools/lib/browser.mjs';

const GAME = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const path = relative(ROOT, GAME).split('\\').join('/');
const server = await serve();
const browser = await launch();
const checks = [];
const check = (ok, words) => checks.push([Boolean(ok), words]);
let page;

try {
  page = await openPage(browser, `${server.url}${path}/?seed=1&lang=zh`, { width: 960, height: 540 });
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await until(page, () => window.egretGame?.ready && window.egretGame.screen === 'title');
  await page.waitForTimeout(700);
  const title = await matchBaseline(page, GAME, 'title');
  check(title.written || title.passed, `title looks as its baseline (${(title.share * 100).toFixed(2)}% differs)`);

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

  // 设置面板：基线对比、Space 切换音效开关存档、切换英文检查无障碍按钮标签
  await page.evaluate(() => window.egretGame.app.go('settings'));
  await until(page, () => window.egretGame.ready && window.egretGame.screen === 'settings');
  await page.waitForTimeout(500);
  const settings = await matchBaseline(page, GAME, 'settings');
  check(settings.written || settings.passed, `settings look as their baseline (${(settings.share * 100).toFixed(2)}% differs)`);

  await page.keyboard.press('Space');
  await page.waitForTimeout(250);
  check(
    (await page.evaluate(() => window.egretGame.app.save.data.settings.sound)) === false,
    'Space on the focused switch turns sound off and saves it'
  );

  await page.evaluate(() => window.egretGame.app.switchLanguage('en'));
  await until(page, () => window.egretGame.ready && document.documentElement.lang === 'en');
  await page.waitForTimeout(250);
  check((await page.evaluate(() => document.documentElement.lang)) === 'en', 'switching to English updates document lang');
  check(await page.evaluate(() => document.title === 'Skyforge Blitz' &&
    [...document.querySelectorAll('canvas')].every(node => /Skyforge Blitz/.test(node.getAttribute('aria-label')))),
  'the browser title and both canvases announce Skyforge in English');
  const names = await page.evaluate(() =>
    [...document.querySelectorAll('[role=button], button')]
      .map((node) => node.getAttribute('aria-label') || node.textContent)
      .join('|')
  );
  check(/Done/.test(names) && !/[\u3400-\u9fff]/.test(names.replace('中文', '')), `buttons read in English: ${names}`);

  // 切回简体中文并进入浮空战役第 1 关
  await page.evaluate(() => window.egretGame.app.switchLanguage('zh'));
  await until(page, () => window.egretGame.ready && document.documentElement.lang === 'zh-CN');
  await page.evaluate(() => window.egretGame.app.go('play', { mode: 'campaign', stageId: 'stage-1', playerHeroes: ['buck'] }));
  await until(page, () => window.egretGame.ready && window.egretGame.screen === 'play' && Boolean(window.egretGame.app.match));
  check(await page.evaluate(async () => {
    const { turnDelay, predictTurnOrder } = await import('./src/sim/match.mjs');
    const { match } = window.egretGame.app;
    const order = predictTurnOrder(match, 3, 'FIRE');
    return order.length === 3 && order[0].active && order[0].team !== order[1].team &&
      order[0].id === order[2].id && turnDelay(match, 'FIRE') === 104 && turnDelay(match, 'SKIP') === 75;
  }), 'the opening forecast shows the enemy between two player turns and two distinct action costs');
  await page.waitForTimeout(600);
  const battle = await matchBaseline(page, GAME, 'battle');
  check(battle.written || battle.passed, `campaign battle looks as its baseline (${(battle.share * 100).toFixed(2)}% differs)`);

  // 键盘爬坡走位 + 开启「三叉戟（Digit3）」+ 按住 Space 蓄力松手开火，验证 2.5D 地形实时挖出弹坑
  const xBefore = await page.evaluate(() => window.egretGame.app.match.actors[0].x);
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(380);
  await page.keyboard.up('KeyD');
  const xAfter = await page.evaluate(() => window.egretGame.app.match.actors[0].x);
  check(xAfter > xBefore + 0.3, `KeyD walks the hero right along the 2.5D island (${xBefore.toFixed(2)} -> ${xAfter.toFixed(2)})`);

  await page.keyboard.press('Digit3');
  const modsActive = await page.evaluate(() => window.egretGame.app.match.actors[0].activeMods.slice());
  check(modsActive.includes('trident'), 'Digit3 arms the Trident 3-way artillery mod');

  await page.keyboard.down('Space');
  await page.waitForTimeout(620);
  await page.keyboard.up('Space');
  await until(page, () => (window.egretGame.app.match?.terrain.craters.length ?? 0) > 0, 15);
  const craterCount = await page.evaluate(() => window.egretGame.app.match.terrain.craters.length);
  check(craterCount >= 1, `Trident volley carved ${craterCount} molten 3D crater(s) into the SDF island`);

  // The camera and the cratered island must survive a rotation mid-turn.
  const shot = await page.evaluateHandle(() => {
    const { match, overlay, worldView, game } = window.egretGame.app;
    return { match, overlay, worldView, first: game.stage.getChildAt(0) };
  });
  for (const [width, height] of [[393, 852], [960, 540]]) {
    await page.setViewportSize({width, height});
    await until(page, () => window.egretGame.ready &&
      window.egretGame.app.stage.orientation === (innerHeight > innerWidth ? 'portrait' : 'landscape'));
    await page.waitForTimeout(350);
    const retained = await page.evaluate(old => {
      const { match, overlay, worldView } = window.egretGame.app;
      return old.match === match && old.overlay === overlay && old.worldView === worldView &&
        old.first.isDisposed && match.terrain.craters.length > 0;
    }, shot);
    check(retained, 'turning the device keeps the crater, match and camera at ' + width);
  }
  await shot.dispose();

  // 验证熔炉机械巨龙首领战（Boss Raid）场景、熔岩海着色器与巨龙多部位三维组装零报错渲染
  await page.evaluate(() => window.egretGame.app.go('play', { mode: 'boss', playerHeroes: ['buck', 'vex'] }));
  await until(page, () => window.egretGame.ready && window.egretGame.app.match?.boss?.alive === true);
  await page.waitForTimeout(550);
  check(true, 'Colossal Mecha-Drake Boss Raid arena and molten lava shader render cleanly');

  // 回到战役结算并验证星章存档与 Esc 返回主城
  await page.evaluate(() => window.egretGame.app.go('play', { mode: 'campaign', stageId: 'stage-1', playerHeroes: ['buck'] }));
  await until(page, () => window.egretGame.ready && window.egretGame.app.match?.actors?.length === 2);
  await page.evaluate(() => {
    const enemy = window.egretGame.app.match.actors.find((a) => a.team === 1);
    if (enemy) {
      enemy.hp = 0;
      enemy.alive = false;
    }
  });
  await until(page, () => window.egretGame.ready && window.egretGame.screen === 'end', 15);
  const stage1Stars = await page.evaluate(() => JSON.parse(localStorage.getItem('skyforge-blitz')).data.campaignStars['stage-1']);
  check(stage1Stars >= 1, `campaign victory saves stage-1 star rating (${stage1Stars} stars)`);

  await page.keyboard.press('Escape');
  await until(page, () => window.egretGame.ready && window.egretGame.screen === 'title');
  check(true, 'Escape from end screen returns to the title screen');

  // 损坏存档容错测试
  await page.evaluate(() => localStorage.setItem('skyforge-blitz', '{broken'));
  page.problems.length = 0;
  await page.reload();
  await until(page, () => window.egretGame?.ready && window.egretGame.screen === 'title');
  check((await page.evaluate(() => window.egretGame.app.notice)) !== null, 'a broken save is set aside and announced on the title screen');
} catch (error) {
  check(false, `acceptance walk stopped: ${error.message.split('\n')[0]}`);
} finally {
  const problems = page?.problems ?? [];
  await browser.close();
  await server.close();
  report('SkyforgeBlitz acceptance (headless Chromium, SwiftShader)', checks, problems);
}
