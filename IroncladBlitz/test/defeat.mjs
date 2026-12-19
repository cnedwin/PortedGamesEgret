// A real touch sequence across combat, a fatal projectile and the result screen.
// A mobile browser toolbar can also scroll the visual viewport without changing layout.
import { launch, openPage, report, serve, until } from '../../tools/lib/browser.mjs';

const server = await serve(), browser = await launch(), checks = [];
const check = (ok, message) => checks.push([Boolean(ok), message]);
let page;
try {
  page = await openPage(browser, server.url + 'IroncladBlitz/?lang=zh&seed=1&freeze=1', {
    width: 393, height: 674, scale: 1.5, touch: true
  });
  const cdp = await page.context().newCDPSession(page);
  const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const ready = name => page.waitForFunction(name => window.egretGame?.ready && window.egretGame.screen === name, name, { timeout: 15000 });
  const button = async (word, id = 1) => page.evaluate(({ word, id }) => {
    const { semantics, stage, overlayCanvas } = window.egretGame.app;
    const rect = overlayCanvas.getBoundingClientRect();
    const { bounds: b } = semantics.snapshot.nodes.find(n => n.role === 'button' && !n.hidden && !n.disabled && n.name.includes(word));
    return { id, x: rect.x + (b.x + b.width / 2) * rect.width / stage.width, y: rect.y + (b.y + b.height / 2) * rect.height / stage.height };
  }, { word, id });
  const tap = async word => {
    const { x, y } = await button(word);
    await page.touchscreen.tap(x, y);
  };
  const scroll = () => page.evaluate(() => window.visualViewport.dispatchEvent(new Event('scroll')));
  const state = () => page.evaluate(() => {
    const { hero, time, ammoLeft } = window.egretGame.app.world;
    return { x: hero.x, time, ammo: ammoLeft };
  });
  const advance = async seconds => page.waitForFunction(t => window.egretGame.app.world.time >= t,
    (await state()).time + seconds, { timeout: 10000 });

  await ready('title');
  await tap('出击');
  await ready('play');
  await page.evaluate(() => {
    Object.assign(window.egretGame.app.world, { chronoTimer: 60, ammoLeft: 20 });
  });
  const fire = await button('开火', 2), stick = { id: 1, x: 44, y: 552 };
  const initial = await state();
  await send('touchStart', stick);
  await send('touchStart', stick, fire);
  await advance(0.18);
  await scroll();
  await advance(0.98);
  const held = await state();
  await send('touchEnd');
  check(held.x < initial.x - 0.5, 'the stick still drives while a second finger fires');
  check(held.ammo <= initial.ammo - 3, 'held fire continues through visual viewport scroll at the native reload rate');
  const released = await state();
  await advance(0.8);
  check((await state()).ammo === released.ammo, 'releasing both fingers stops fire');
  await send('touchStart', fire);
  await advance(0.2);
  await send('touchCancel');
  const cancelled = await state();
  await advance(0.8);
  check(cancelled.ammo < released.ammo && (await state()).ammo === cancelled.ammo, 'touch cancellation clears held fire');

  async function defeat() {
    // Leave the last hit, destruction, result recording and navigation to the game.
    const counter = await page.evaluateHandle(() => {
      const { world, scene3d: { vfx } } = window.egretGame.app;
      const { hero } = world, enemy = world.tanks.find(t => t.team === 'enemy');
      Object.assign(world, { playerLives: 0, score: 710, kills: 4, ricochetHits: 0, bricksDestroyed: 87, time: 27.975 });
      Object.assign(hero, { hp: 1, shieldTimer: 0, vx: 0, vz: 0 });
      let destroyed = 0;
      const original = vfx.consumeEvent;
      vfx.consumeEvent = function (event, ...args) {
        if (event.kind === 'tankDestroy' && event.tankId === hero.id) destroyed++;
        return original.call(this, event, ...args);
      };
      world.shells.push({
        id: 'fatal', ownerId: enemy.id, team: 'enemy', chassis: enemy.archetype,
        x: hero.x, z: hero.z - hero.radius - 0.28, vx: 0, vz: 24, damage: 150,
        bouncesLeft: 0, bouncedCount: 0, splash: 1, armorBreak: 4, pierceLeft: 0,
        firePool: false, hitIds: new Set(), color: 0xffb74d, ttl: 3, alive: true
      });
      return () => { vfx.consumeEvent = original; return destroyed; };
    });
    try {
      await ready('end');
      await page.evaluate(async () => {
        for (let n = 0; n < 4; n++) await new Promise(requestAnimationFrame);
      });
    } finally {
      const count = await counter.evaluate(read => read());
      await counter.dispose();
      check(count === 1, 'the final tank destruction is consumed exactly once (observed ' + count + ')');
    }
  }
  async function resultTap(word, destination, adjustViewport) {
    await send('touchStart', await button(word));
    await adjustViewport();
    await send('touchEnd');
    try {
      await until(page, () => window.egretGame.screen !== 'end', 3);
      check(true, word + ' activates despite the toolbar change');
    } catch {
      check(false, word + ' ignored the tap during the toolbar change');
      await tap(word);
    }
    await ready(destination);
    check(await page.evaluate(() => window.egretGame.app.game.pointer.state === 'active'), destination + ' keeps active input');
  }

  const retryAfterCancel = (await state()).ammo;
  await tap('开火');
  await advance(0.55);
  check((await state()).ammo === retryAfterCancel - 1, 'a new tap fires immediately after cancellation');
  await send('touchStart', fire);
  await defeat();
  await send('touchCancel');
  await send('touchStart', await button('返回机库'));
  await send('touchCancel');
  await page.waitForTimeout(180);
  check(await page.evaluate(() => window.egretGame.screen === 'end'), 'cancelled result press never navigates');
  await resultTap('再次出击', 'play', scroll);
  await defeat();
  await resultTap('返回机库', 'title', async () => {
    await page.setViewportSize({ width: 393, height: 763 });
    await page.waitForTimeout(350);
  });
  await tap('出击');
  await ready('play');
  check(await page.evaluate(() => window.egretGame.app.world.outcome === 'playing'), 'fresh deployment works after returning to the hangar');
} catch (error) {
  check(false, error.message.split('\n')[0]);
} finally {
  await browser.close();
  await server.close();
  report('IroncladBlitz touch and defeat', checks, page?.problems ?? []);
}
