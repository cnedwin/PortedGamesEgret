// Browser regression for mouse aim, compatibility mouse events and held touch controls.
import { launch, openPage, report, serve, until } from '../../tools/lib/browser.mjs';

const server = await serve(), browser = await launch(), checks = [], problems = [];
const check = (ok, words) => checks.push([ok, words]);

async function controls(touch) {
  const viewport = touch ? { width: 393, height: 852, touch } : {};
  const page = await openPage(browser, server.url + 'IroncladBlitz/?seed=1&lang=zh&freeze=1', viewport);
  const state = () => page.evaluate(() => {
    const { hero, time, ammoLeft } = window.egretGame.app.world;
    return { x: hero.x, angle: hero.turretAngle, sub: hero.subCooldownLeft, time, ammo: ammoLeft };
  });
  const advance = async seconds => page.waitForFunction(t => window.egretGame.app.world.time >= t,
    (await state()).time + seconds, { timeout: 10000 });
  const button = word => page.evaluate(word => {
    const { semantics, overlayCanvas, stage } = window.egretGame.app;
    const r = overlayCanvas.getBoundingClientRect();
    const b = semantics.snapshot.nodes.find(n => n.role === 'button' && !n.hidden && n.name.includes(word)).bounds;
    return { x: r.x + (b.x + b.width / 2) * r.width / stage.width, y: r.y + (b.y + b.height / 2) * r.height / stage.height };
  }, word);
  const tap = async word => {
    const { x, y } = await button(word);
    await page.touchscreen.tap(x, y);
  };
  try {
    await until(page, () => window.egretGame?.ready && window.egretGame.screen === 'title');
    if (touch) {
      const { x, y, step } = await page.evaluate(() => {
        const { semantics, overlayCanvas, stage } = window.egretGame.app;
        const r = overlayCanvas.getBoundingClientRect();
        const b = semantics.snapshot.nodes.find(n => n.role === 'radiogroup').bounds;
        return { x: r.left + b.x * r.width / stage.width, y: r.top + (b.y + b.height / 2) * r.height / stage.height,
          step: b.width / 4 * r.width / stage.width };
      });
      await page.touchscreen.tap(x + 1.5 * step, y);
      await until(page, () => window.egretGame.app.save.data.selectedChassis === 'mammoth', 5);
      await page.touchscreen.tap(x + 0.5 * step, y);
      await until(page, () => window.egretGame.app.save.data.selectedChassis === 'bulldog', 5);
      check(step > 0, 'the chassis row exposes usable bounds even without a focus ring');
      await tap('出击');
    } else await page.keyboard.press('Enter');
    await until(page, () => window.egretGame.ready && window.egretGame.screen === 'play');
    // Keep sector 1 enemies still and count shots without changing weapon cooldowns.
    await page.evaluate(() => Object.assign(window.egretGame.app.world, { chronoTimer: 60, ammoLeft: 20 }) && true);
    if (!touch) {
      await page.mouse.move(780, 410);
      await advance(0.8);
      const expected = await page.evaluate(() => {
        const { scene3d, world: { hero } } = window.egretGame.app;
        const hit = scene3d.screenToBattlePlane(780, 410);
        return Math.atan2(hit.z - hero.z, hit.x - hero.x);
      });
      check(Math.cos((await state()).angle - expected) > 0.99, 'desktop mouse aims at the battle plane');
      await page.mouse.down();
      await advance(1.1);
      await page.mouse.up();
      const released = await state();
      await advance(0.9);
      check(released.ammo <= 18 && (await state()).ammo === released.ammo, 'left mouse repeats only while held');
      await page.mouse.click(780, 410, { button: 'right', delay: 250 });
      check((await state()).sub > 0, 'right mouse fires the secondary weapon');
      return;
    }

    await advance(0.8);
    check(Math.sin((await state()).angle) < -0.3, 'deploy tap does not capture turret aim');
    await tap('开火');
    await advance(0.9);
    const fired = await state();
    check(fired.ammo === 19 && Math.sin(fired.angle) < -0.3, 'tap fires once and tracks the next target above the tank');
    await tap('副武');
    await advance(0.5);
    const sub = await state();
    check(sub.sub > 0 && Math.sin(sub.angle) < -0.3, 'secondary button does not become a target');

    const cdp = await page.context().newCDPSession(page);
    const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    const fire = { ...await button('开火'), id: 2 }, stick = { x: 28, y: 714, id: 1 };
    await send('touchStart', stick);
    await send('touchStart', stick, fire);
    await advance(1.1);
    const held = await state();
    await send('touchEnd');
    await advance(0.9);
    check(held.x < fired.x - 0.5 && held.ammo <= 17, 'stick and held fire work simultaneously');
    check((await state()).ammo === held.ammo, 'release stops repeated fire');
    await send('touchStart', fire);
    await advance(0.25);
    await send('touchCancel');
    const cancelled = await state();
    await advance(0.9);
    check(cancelled.ammo < held.ammo && (await state()).ammo === cancelled.ammo, 'touch cancellation clears held fire');

    await tap('暂停');
    await until(page, () => window.egretGame.app.semantics.snapshot.nodes.some(n => n.name === '继续战斗'));
    const paused = await state();
    await tap('开火');
    check((await state()).time === paused.time, 'pause freezes combat');
    await tap('继续战斗');
    await advance(0.9);
    check((await state()).ammo === paused.ammo, 'touches during pause cannot queue fire on resume');
  } finally {
    problems.push(...page.problems);
    await page.context().close();
  }
}

try {
  await controls(true);
  await controls(false);
} finally {
  await browser.close();
  await server.close();
  report('IroncladBlitz combat controls', checks, problems);
}
