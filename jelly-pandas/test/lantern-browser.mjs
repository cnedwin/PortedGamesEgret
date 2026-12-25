// node test/lantern-browser.mjs
// Edge on macOS, WebGL2 via ANGLE Metal. Playwright creates a fresh profile.
// Physical pointer / keyboard input opens the run and lights the first five.
// Between screens we skip drawing, advancing only via normal rules and picks.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { openPage, serve } from '../../tools/lib/browser.mjs';
import { names, tap } from './screen-route.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const server = await serve({ root });
let browser, page;

// Keep the human in control. Collect the trail, circle and jump-slam during
// cooldown. Clear only the transient event queue between unrendered steps,
// leaving events from the last step for the next actual frame.
function advance(untilChoice) {
  const { game: g } = window.__jellyPandas, p = g.pandas[0];
  let picks = 0, steps = 0;
  while (g.state === 'play' && steps < 181 * 60) {
    if (g.waitingForChoice() && untilChoice) break;
    while (g.waitingForChoice()) {
      if (!g.choose(p.index, 0) || ++picks > 100) throw Error('Unable to take offered card');
    }
    const a = g.lantern.trail[0], t = g.t;
    const dx = (a?.x ?? 10 * Math.sin(t * .65)) - p.x;
    const dz = (a?.z ?? 10 * Math.cos(t * .65)) - p.z;
    const size = Math.max(1, Math.hypot(dx, dz));
    g.update(1 / 60, {
      moveX: dx / size, moveZ: dz / size, roll: !!a,
      jump: !a && t % 1.61 < .13, slam: !a && t % 1.61 > .5 && t % 1.61 < .58,
    });
    steps++;
    if (g.state === 'play' && !(untilChoice && g.waitingForChoice())) g.events.length = 0;
  }
  return { state: g.state, t: g.t, score: g.lantern.score, chains: g.lantern.chains,
    level: g.level, kills: g.kills, picks, steps, choice: g.waitingForChoice() };
}

try {
  browser = await chromium.launch({ channel: 'msedge', headless: true,
    args: ['--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
  page = await openPage(browser, server.url + '?seed=7&lang=en&ratio=1', { width: 844, height: 390, reducedMotion: false });
  const player = { page, read: (fn, arg) => page.evaluate(fn, arg) };
  const wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 15000 });
  const menu = async id => {
    await wait(id => window.__jellyPandas?.ui?.semantics?.snapshot?.nodes?.some(n =>
      n.id === id && !n.hidden && !n.disabled && !n.inert), id);
  };
  const records = () => page.evaluate(() => [1,2,3,4].map(size =>
    localStorage.getItem('jelly-pandas-lantern-v1-' + size)));
  const pauseAndQuit = async () => {
    await page.keyboard.press('KeyP');
    await menu('menu-pause-quit');
    await tap(player, { id: 'menu-pause-quit' });
    await menu('menu-title-rush');
  };

  await menu('menu-title-rush');
  const renderer = await page.evaluate(() => {
    const gl = document.querySelector('#stage').getContext('webgl2');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
  });
  assert.match(renderer, /Metal/i, 'this check requires hardware-backed Metal on the game canvas');
  assert.deepEqual(await records(), [null, null, null, null]);
  // The first native layout can publish before the launch layer releases input.
  await page.locator('#egret-launch').waitFor({state:'hidden'});
  await page.mouse.move(155,188);
  await page.mouse.down();
  try {
    await wait(() => window.__jellyPandas.game.pandas[0].charge === .75);
    await page.waitForTimeout(320);
    assert.equal(await page.evaluate(()=>window.__jellyPandas.game.t),0);
  } finally { await page.mouse.up(); }
  await wait(() => window.__jellyPandas.game.pandas[0].charge === 0);
  await tap(player, { id: 'menu-title-rush' });
  await wait(() => window.__jellyPandas.mode === 'play' && !!window.__jellyPandas.game.lantern);
  await wait(() => window.__jellyPandas.ui.semantics.snapshot.nodes.some(n =>
    n.id==='jelly-lesson' && !n.hidden && n.name.includes('WASD')));
  await page.keyboard.down('KeyW');
  await page.keyboard.down('ShiftLeft');
  try {
    await wait(() => window.__jellyPandas.game.lantern.chains === 1);
  } finally {
    await page.keyboard.up('ShiftLeft');
    await page.keyboard.up('KeyW');
  }
  const first = await page.evaluate(() => {
    const { game: g } = window.__jellyPandas, r = g.lantern;
    return { t: g.t, z: g.pandas[0].z, chains: r.chains, streak: r.maxStreak,
      bonus: r.bonus, left: r.trail.length, active: r.until > g.t };
  });
  assert.ok(first.z < -10 && first.active);
  assert.deepEqual([first.chains, first.streak, first.bonus, first.left], [1, 5, 650, 0]);

  // Exercise the actual native upgrade picker before continuing the replay.
  const offer = await page.evaluate(advance, true);
  assert.equal(offer.choice, true);
  await menu('menu-cards-offer-1');
  await page.keyboard.press('Digit1');
  await wait(() => !window.__jellyPandas.game.waitingForChoice());
  assert.deepEqual(await records(), [null, null, null, null], 'no score saved mid-run');

  const result = await page.evaluate(advance, false);
  assert.ok(['lost', 'won'].includes(result.state) && result.score >= first.bonus);
  if (result.state === 'won') assert.equal(result.t, 180);
  await menu('menu-end-again');
  const stats = (await names(player)).find(n => n.id === 'menu-end-stats')?.name;
  assert.ok(stats?.includes('Lantern bursts: ' + result.chains), stats);
  assert.match(stats, new RegExp('New best!?: ' + result.score + '\\b'));
  assert.ok(stats.includes('Squad best: ' + result.score), stats);
  const saved = [String(result.score), null, null, null];
  assert.deepEqual(await records(), saved, 'only the solo leaderboard was updated');

  const previous = await page.evaluateHandle(() => window.__jellyPandas.game);
  await tap(player, { id: 'menu-end-again' });
  await wait(old => {
    const { mode, game: g } = window.__jellyPandas;
    return mode === 'play' && g !== old && g.t > 0;
  }, previous);
  const restarted = await page.evaluate(old => {
    const { game: g } = window.__jellyPandas, r = g.lantern;
    return { fresh: !!r && r !== old.lantern && r.trail !== old.lantern.trail, t: g.t,
      state: g.state, level: g.level, kills: g.kills, score: r?.score, bonus: r?.bonus,
      chains: r?.chains, count: r?.count, streak: r?.maxStreak, until: r?.until, left: r?.trail.length };
  }, previous);
  await previous.dispose();
  const { t: restartTime, ...reset } = restarted;
  assert.ok(restartTime > 0 && restartTime < 2);
  assert.deepEqual(reset, { fresh: true, state: 'play', level: 1,
    kills: 0, score: 0, bonus: 0, chains: 0, count: 0, streak: 0, until: 0, left: 5 });
  await pauseAndQuit();
  assert.deepEqual(await records(), saved);

  await tap(player, { id: 'menu-title-play' });
  await wait(() => window.__jellyPandas.mode === 'play' && window.__jellyPandas.game.t > 0);
  const classic = await page.evaluate(() => {
    const { game: g } = window.__jellyPandas;
    return { lantern: g.lantern, bossTimes: g.bossTimes };
  });
  assert.equal(classic.lantern, null);
  assert.deepEqual(classic.bossTimes, [300, 600, 900]);
  await pauseAndQuit();
  await page.reload();
  await menu('menu-title-rush');
  assert.deepEqual(await records(), saved, 'record persists through restart, classic and reload');
  assert.deepEqual(page.problems, []);
  console.log(JSON.stringify({ edge: browser.version(), renderer, first, offer, result, stats, restarted, classic, saved }, null, 2));
} catch (error) {
  if (page && !page.isClosed()) {
    console.error(page.problems, await page.evaluate(() => {
      const s = window.__jellyPandas, g = s?.game;
      return { error: s?.error, mode: s?.mode, t: g?.t, state: g?.state, run: g?.lantern,
        controls: s?.ui?.semantics?.snapshot?.nodes?.map(n => n.id) };
    }).catch(() => 'page unavailable'));
  }
  throw error;
} finally {
  try { await browser?.close(); } finally { await server.close(); }
}
