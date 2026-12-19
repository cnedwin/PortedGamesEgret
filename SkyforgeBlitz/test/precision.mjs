// A complete battle via touch, including both ways to aim. No match writes.
import { launch, openPage, report, serve, until } from '../../tools/lib/browser.mjs';

const server = await serve(), browser = await launch(), checks = [];
const check = (ok, words) => checks.push([ok, words]);
let page;
try {
  page = await openPage(browser, server.url + 'SkyforgeBlitz/?seed=37&lang=zh&freeze=1', {
    width: 393, height: 674, touch: true
  });
  const cdp = await page.context().newCDPSession(page);
  const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const tap = async word => {
    const [x, y] = await page.evaluate(word => {
      const { semantics, overlay, stage } = window.egretGame.app;
      const r = overlay.canvas.getBoundingClientRect();
      const b = semantics.snapshot.nodes.find(n => n.role === 'button' && !n.hidden && n.name.includes(word)).bounds;
      return [r.x + (b.x + b.width / 2) * r.width / stage.width, r.y + (b.y + b.height / 2) * r.height / stage.height];
    }, word);
    await page.touchscreen.tap(x, y);
  };
  await until(page, () => window.egretGame?.ready && window.egretGame.screen === 'title');
  await tap('浮空');
  await until(page, () => window.egretGame.ready && window.egretGame.screen === 'setup');
  await tap('立即出击');
  await until(page, () => window.egretGame.ready && window.egretGame.app.aimPreviewState?.visible);

  const { x, y, sx, sy, w, h } = await page.evaluate(() => {
    const { overlay, stage } = window.egretGame.app, r = overlay.canvas.getBoundingClientRect();
    return { x: r.x, y: r.y, sx: r.width / stage.width, sy: r.height / stage.height, w: stage.width, h: stage.height };
  });
  const point = (u, v) => ({ id: 1, x: x + u * sx, y: y + v * sy });
  await tap('过载');
  const ax = w / 2, ay = h * 0.34, rad = 76 * Math.PI / 180;
  await send('touchStart', point(ax,ay));
  await send('touchMove', point(ax-32,ay+50));
  await send('touchMove', point(ax-Math.cos(rad)*94*2.25,ay+Math.sin(rad)*94*2.25));
  await until(page, () => window.egretGame.app.aimPreviewState?.power === 94);
  await send('touchEnd');
  await until(page, () => {
    const {match,aimPreviewState} = window.egretGame.app;
    return match.activeUnitId === 'p2' && aimPreviewState.visible;
  });
  check(await page.evaluate(() => {
    const {actors,stats} = window.egretGame.app.match;
    return actors[0].lastAngle === 76 && actors[0].lastPower === 94 && actors[1].rage === 100 && stats.precisionHits === 1;
  }), 'direct shot primes wingmate POW and fulfils the stage tactic');

  await tap('连发+2');
  await tap('过载');
  await send('touchStart', point(w/2, h-154));
  await send('touchMove', point(w/2-240+480*0.78, h-154));
  await send('touchEnd');
  for (let n = 0; n < 12; n++) await tap('▼°');
  await until(page, () => {
    const preview = window.egretGame.app.aimPreviewState;
    return preview.power === 78 && preview.angleDeg === 18;
  });
  const fire = point(w/2+135,h-67);
  await send('touchStart', fire);
  await send('touchCancel');
  await page.waitForTimeout(260);
  check(await page.evaluate(() => {
    const {match, aimPreviewState} = window.egretGame.app;
    return match.stats.shotsFired === 1 && aimPreviewState.power === 78 && aimPreviewState.angleDeg === 18;
  }), 'slider and single-degree taps hold their values through a cancelled press');
  await page.touchscreen.tap(fire.x, fire.y);
  await until(page, () => window.egretGame.ready && window.egretGame.screen === 'end');
  check(await page.evaluate(() => {
    const {match} = window.egretGame.app;
    const record = JSON.parse(localStorage.getItem('skyforge-blitz')).data.stageRecords['stage-1'];
    return match.outcome === 'victory' && match.stats.shotsFired === 2 && match.actors[1].lastPower === 78 &&
      record.bestShots === 2 && record.captain === 'buck' && record.partner === 'vex' && record.badges === 1;
  }), 'one tap fires the locked shot, wins and persists the badge and two-salvo crew record');
  await tap('换阵容');
  await until(page, () => window.egretGame.ready && window.egretGame.screen === 'setup');
  check(true, 'crew can be changed directly from the result screen');
} catch (error) {
  check(false, error.message.split('\n')[0]);
} finally {
  await browser.close();
  await server.close();
  report('SkyforgeBlitz precision and relay', checks, page?.problems ?? []);
}
