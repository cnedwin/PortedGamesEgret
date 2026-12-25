// Mobile regression for interrupted charging, reverse drag aiming and deliberate release.
import { launch, openPage, report, serve, until } from '../../tools/lib/browser.mjs';

const server = await serve(), browser = await launch(), checks = [];
const check = (ok, words) => checks.push([ok, words]);
let page;
try {
  page = await openPage(browser, server.url + 'SkyforgeBlitz/?seed=1&lang=zh&freeze=1', {
    width: 393, height: 852, touch: true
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
  async function deploy() {
    await until(page, () => window.egretGame?.ready && window.egretGame.screen === 'title');
    await tap('浮空');
    await until(page, () => window.egretGame.ready && window.egretGame.screen === 'setup');
    await tap('立即出击');
    await until(page, () => window.egretGame.ready && window.egretGame.app.aimPreviewState?.visible);
  }
  const state = () => page.evaluate(() => {
    const { match, aimPreviewState } = window.egretGame.app;
    const { lastPower: power, lastAngle: angle, facing } = match.actors[0];
    return { phase: match.phase, shots: match.stats.shotsFired, preview: aimPreviewState, power, angle, facing };
  });

  await deploy();
  // Measure the overlay rather than assuming a fixed CSS-to-stage pixel ratio.
  const { x, y, sx, sy, w, h } = await page.evaluate(() => {
    const { overlay, stage } = window.egretGame.app, r = overlay.canvas.getBoundingClientRect();
    return { x: r.x, y: r.y, sx: r.width / stage.width, sy: r.height / stage.height, w: stage.width, h: stage.height };
  });
  const point = (u, v) => ({ id: 1, x: x + u * sx, y: y + v * sy });
  const charge = async () => {
    await send('touchStart', point(w / 2 + 135, h - 67));
    await until(page, () => {
      const power = window.egretGame.app.aimPreviewState?.power;
      return power >= 25 && power <= 55;
    }, 5);
  };

  await charge();
  await send('touchCancel');
  await until(page, () => window.egretGame.app.aimPreviewState?.power === 62 || window.egretGame.app.match.stats.shotsFired > 0, 5);
  const cancelled = await state();
  check(cancelled.phase === 'aim' && cancelled.shots === 0 && cancelled.power === null, 'cancelled charge leaves the turn intact');

  await send('touchStart', point(w / 2, h * 0.4));
  await send('touchMove', point(w / 2 - 50, h * 0.4 + 50));
  await send('touchMove', point(w / 2 - 100, h * 0.4 + 100));
  await until(page, () => window.egretGame.app.aimPreviewState?.power === 63, 5);
  const { preview, shots } = await state();
  check(shots === 0 && preview.visible && preview.angleDeg === 45 && preview.power === 63 && preview.facing === 1,
    'drag down-left previews a 45 degree shot to the right at power 63');
  await send('touchEnd');
  await until(page, () => window.egretGame.app.match.stats.shotsFired > 0, 5);
  const drag = await state();
  check(drag.shots === 1 && drag.angle === 45 && drag.power === 63 && drag.facing === 1, 'reverse drag releases exactly one shot at the previewed power');

  await page.reload();
  await deploy();
  await charge();
  const waitFull = () => until(page, () => window.egretGame.app.aimPreviewState?.power === 100, 10);
  await waitFull();
  await page.waitForTimeout(450);
  const full = await state();
  check(full.shots === 0 && full.preview.power === 100, 'touch holds full power without rebounding or auto-fire');
  await send('touchEnd');
  await until(page, () => window.egretGame.app.match.stats.shotsFired > 0, 5);
  const held = await state();
  check(held.shots === 1 && held.power === 100, 'release after charging fires exactly once at full power');

  await page.reload();
  await deploy();
  await page.keyboard.down('Space');
  await waitFull();
  await page.waitForTimeout(450);
  const keyed = await state();
  check(keyed.shots === 0 && keyed.preview.power === 100, 'Space holds at full power too');
  await page.keyboard.up('Space');
  await until(page, () => window.egretGame.app.match.stats.shotsFired > 0, 5);
  const shot = await state();
  check(shot.shots === 1 && shot.power === 100, 'Space release fires once at full power');
} catch (error) {
  check(false, error.message.split('\n')[0]);
} finally {
  await browser.close();
  await server.close();
  report('SkyforgeBlitz touch controls', checks, page?.problems ?? []);
}
