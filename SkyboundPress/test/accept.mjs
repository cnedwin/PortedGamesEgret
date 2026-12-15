// 首关真实键盘验收。只读游戏状态，按键走正式入口，不写入角色位置或存档。
// Rebuild the two reviewed PC captures with node test/accept.mjs --update.
// The Playwright clock fixes presentation times, not the simulation or camera.
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, matchBaseline, openPage, report, serve } from '../../tools/lib/browser.mjs';

const gameDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const update = process.argv.includes('--update');
const checks = [], problems = [];
let server, browser, page, renderer = '';
function need(condition, description) {
  if (!condition) throw new Error(description);
  checks.push([true, description]);
}

async function read() {
  return page.evaluate(() => {
    const g = globalThis.egretGame, s = g?.game;
    return {
      error: g?.status.error, ready: g?.ready, mode: g?.mode, frame: g?.status.frames,
      level: s?.course.index, row: s?.row, standing: s?.standing, grounded: s?.grounded,
      x: s?.x, y: s?.y, z: s?.z, vy: s?.vy, speed: s?.speed, clock: s?.clock,
      beads:s?.beads, total:s?.course.beads.length, jumps: s?.jumps, falls: s?.falls, printed: s?.tiles[s.standing]?.ink,
      settings: g?.progress?.settings,language:document.documentElement.lang,title:document.title,
    };
  });
}

// Run at fixed 50 ms intervals including the menus. Each RAF still goes
// through the engine loop, the game's input queue and 60 Hz simulation.
async function frames(count = 1) {
  // The on-demand native HUD has its own presentation loop. Allow a real
  // display tick between simulated frames, even on a very fast GPU.
  for (let i = 0; i < count; i++) {
    await page.waitForTimeout(22);
    await page.clock.fastForward(50);
  }
  const view = await read();
  if (view.error || page.problems.length) throw new Error(view.error || page.problems[0]);
  return view;
}
async function ready() {
  const start = Date.now();
  while (Date.now() - start < 45000) {
    const state = await frames();
    if (state.ready) {
      need(state.mode === 'title', 'The native title opens without an error');
      return;
    }
    await page.waitForTimeout(15);
  }
  throw new Error('No playable frame after 45 seconds');
}
async function keys(...sequence) {
  for (const key of sequence) await page.keyboard.press(key);
  return frames(2);
}
async function screen(name, ...sequence) {
  const state = await keys(...sequence);
  need(state.mode === name, sequence.join(' + ') + ' opens ' + name + ' (observed ' + state.mode + ')');
  return state;
}
async function capture(name) {
  if (!update && !existsSync(join(gameDir, 'test', 'baseline', name + '.png'))) {
    throw new Error('Missing reviewed image ' + name + '.png');
  }
  const result = await matchBaseline(page, gameDir, name, { update });
  need(update ? result.written : result.passed, name + (result.written ? ' recorded' : ' differs by ' + (100 * result.share).toFixed(3) + '%'));
}

try {
  server = await serve({ root: gameDir });
  // The standard suite uses SwiftShader. Opt into a locally installed
  // accelerated Chromium with SKYBOUND_HARDWARE=1 and CHROMIUM_PATH.
  browser = process.env.SKYBOUND_HARDWARE === '1'
    ? await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--autoplay-policy=no-user-gesture-required'] })
    : await launch();
  page = await openPage(browser, server.url + '?seed=1', {
    width: 1440, height: 810, reducedMotion: true,
    before: async (tab) => {
      const epoch = Date.UTC(2026, 0, 1);
      await tab.clock.install({ time: epoch });
      await tab.clock.pauseAt(epoch + 1000);
    },
  });
  await ready();
  renderer = await page.evaluate(() => {
    const gl = document.querySelector('#stage').getContext('webgl2');
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
  });
  if (process.env.SKYBOUND_HARDWARE === '1') {
    need(!/swiftshader|software/i.test(renderer), 'Hardware rendering selected');
  }
  const fresh = await read();
  need(fresh.settings.language === 'zh' && !fresh.settings.auto && fresh.settings.sound, 'Fresh profile uses Chinese, sound and manual movement');

  // Use the menu itself for reduced motion. The media query need not be
  // wired to a saved preference. Reload to verify that the choice persisted.
  await screen('settings', 'ArrowUp', 'Enter');
  if (!fresh.settings.reducedMotion) {
    const options = await keys('ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter');
    need(options.settings.reducedMotion, 'Reduced motion enabled from the keyboard');
  }
  await screen('title', 'Escape');
  await page.reload();
  await ready();
  const cover = await frames(6);
  need(cover.settings.reducedMotion, 'Reduced motion survives a reload');
  await capture('title');
  await screen('book', 'ArrowDown', 'Enter');
  await screen('title', 'ArrowDown', 'Enter');
  await screen('play', 'Enter');
  const idle = await frames(15);
  need(idle.level === 0 && idle.standing === 0 && idle.clock === 0 && idle.speed === 0, 'First press is safe while waiting');

  await page.keyboard.down('w');
  try {
    let takeoff = await read();
    for (let i = 0; i < 40 && takeoff.z > -9.7; i++) takeoff = await frames();
    need(takeoff.row === 1 && takeoff.grounded && takeoff.jumps === 0 && takeoff.printed && takeoff.z < -9.6,
      'W crosses the first sheet and leaves an impression before the gap');
    await page.keyboard.down('Space');
    try {
      const rising = await frames(2);
      need(rising.jumps === 1 && rising.vy > 0 && !rising.grounded && rising.standing === -1, 'Space launches one jump from the first sheet');
      const air = await frames(4);
      need(air.y > takeoff.y + 1.3 && air.z < takeoff.z - 2 && air.jumps === 1, 'The held jump rises and moves forward');
      await capture('first-jump');
      const landed = await frames(8);
      need(landed.grounded && landed.standing === 2 && landed.row === 2 && landed.printed && landed.falls === 0 && landed.jumps === 1,
        'Landing prints the second tile without a fall or a repeated jump');
      need(landed.beads === 3 && landed.total > 40, 'All three drops on the first arc can be collected in one jump');
    } finally {
      await page.keyboard.up('Space');
    }
  } finally {
    await page.keyboard.up('w');
  }
  const paused = await screen('pause', 'Escape');
  const frozen = await frames(4);
  need(frozen.frame > paused.frame && frozen.clock === paused.clock && frozen.z === paused.z, 'Escape freezes play while rendering continues');
  await screen('settings', 'ArrowDown', 'ArrowDown', 'Enter');
  const muted = await keys('Space');
  need(!muted.settings.sound, 'Space toggles the focused sound control');
  const english = await keys('ArrowUp', 'ArrowUp', 'Enter');
  need(english.language==='en' && english.title==='Skybound Press' && english.settings.language === 'en' && english.mode === 'settings' && english.clock === paused.clock, 'Language switches to English while paused');
  await screen('pause', 'Escape');
  const resumed = await screen('play', 'Enter');
  need(resumed.row === 2 && resumed.clock > paused.clock, 'Resume continues the same run');
  const reset = await keys('r');
  need(reset.mode === 'play' && reset.standing === 0 && reset.falls === 1 && reset.clock >= resumed.clock,
    'R returns to the starting checkpoint without clearing the run clock');
  await screen('pause', 'Escape');
  const retry = await screen('play', 'ArrowDown', 'Enter');
  need(retry.level === 0 && retry.row === 0 && !retry.falls && !retry.jumps && !retry.clock, 'Retry starts a clean first level');
  await screen('pause', 'Escape');
  await screen('title', 'ArrowUp', 'Enter');
  await page.reload();
  await ready();
  const saved = await read();
  need(saved.settings.language === 'en' && !saved.settings.sound, 'English and sound preferences survive a reload');
  await screen('book', 'ArrowDown', 'Enter');
  await screen('title', 'Escape');
  await screen('settings', 'ArrowUp', 'Enter');
  const chinese = await keys('ArrowUp', 'ArrowUp', 'Enter');
  need(chinese.language==='zh' && chinese.title==='云上活字局' && chinese.settings.language === 'zh', 'The language switch works in both directions');
  await screen('title', 'Escape');
  const warnings = await page.evaluate(() => globalThis.egretGame.status.warnings);
  need(!warnings.length, 'No engine or save warnings' + (warnings.length ? ' ' + JSON.stringify(warnings) : ''));
} catch (error) {
  checks.push([false, String(error.stack || error.message)]);
} finally {
  for (const context of browser?.contexts() ?? []) {
    for (const tab of context.pages()) {
      problems.push(...(tab.problems ?? []));
      await tab.close().catch((error) => problems.push(error.message));
      if (!tab.isClosed()) problems.push('Test tab did not close');
    }
  }
  await browser?.close().catch((error) => problems.push(error.message));
  await server?.close().catch((error) => problems.push(error.message));
  checks.push([!!page?.isClosed() && !browser?.isConnected(), 'Test tab and isolated browser closed']);
  report('Skybound Press · 1440×810 · headless Chromium ' + browser?.version() + ' · ' + renderer, checks, problems);
}
