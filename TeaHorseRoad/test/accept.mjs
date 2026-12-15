// Run with node test/accept.mjs. Review a fresh title baseline with --update.
import { fileURLToPath } from 'node:url';
import { launch, matchBaseline, openPage, report, serve } from '../../tools/lib/browser.mjs';
import { holdThrottle, tapControl, waitFor } from './play.mjs';

const game = fileURLToPath(new URL('../', import.meta.url));
const server = await serve(), checks = [];
let browser, page;
try {
  browser = await launch();
  page = await openPage(browser, server.url + 'TeaHorseRoad/?seed=1', {
    width: 640, height: 360, touch: true, reducedMotion: true
  });
  const player = { page, read: (fn, arg) => page.evaluate(fn, arg) };
  await waitFor(player, () => window.teaHorseRoad?.state === 'title' &&
    document.querySelector('#loading').classList.contains('gone'), undefined, 'playable title');
  const touch = await player.read(() => navigator.maxTouchPoints > 0 &&
    window.teaHorseRoad.ui.game.screen.orientation === 'landscape');
  if (!touch) throw new Error('A landscape touch viewport is required');
  const title = await matchBaseline(page, game, 'title');
  checks.push([title.written || title.passed, 'title ' +
    (title.written ? 'baseline written' : (title.share * 100).toFixed(3) + '% different')]);

  await tapControl(player, '出发 新的旅程');
  await waitFor(player, () => window.teaHorseRoad.state === 'opening', undefined, 'opening after departure');
  await tapControl(player, '跳过开场');
  await waitFor(player, () => {
    const g = window.teaHorseRoad;
    return g.state === 'drive' && !g.paused && g.ui.semantics.snapshot.nodes.some(n =>
      n.id === 'hud-throttle' && !n.hidden && !n.inert && !n.disabled);
  }, undefined, 'active throttle in driving HUD');
  checks.push([true, 'touch departure and skip reach driving mode']);

  const { throttle, progress, distance } = await holdThrottle(player);
  checks.push([throttle > .1 && progress > .2 && distance > .2,
    'throttle ' + throttle.toFixed(2) + ', forward ' + progress.toFixed(2) + ' m, moved ' + distance.toFixed(2) + ' m']);
  await waitFor(player, () => Math.abs(window.teaHorseRoad.convoy.lead.vehicle.throttle) < .01,
    undefined, 'throttle returns to neutral after touch release', 30000);
  checks.push([true, 'touch release clears the throttle']);
} catch (error) {
  checks.push([false, error.message]);
} finally {
  try { await browser?.close(); } finally { await server.close(); }
  report('Tea Horse Road (Chromium / SwiftShader / touch)', checks, page?.problems ?? []);
}
