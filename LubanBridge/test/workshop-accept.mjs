// Run with node test/workshop-accept.mjs. Real pointer and key events in Chromium, including
// touch emulation and viewport rotation. The game is only queried for state and layout.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { launch, openPage, report, serve, until } from '../../tools/lib/browser.mjs';

const wide = { width: 844, height: 390, touch: true };
const tall = { width: 390, height: 844, touch: true };
const checks = [],
  problems = [];
const server = await serve({ root: fileURLToPath(new URL('../', import.meta.url)) });
let browser;
const ready = (page) => until(page, () => window.egretGame?.ready && !egretGame.busy && egretGame.screen === 'build');
const members = (page) => page.evaluate(() => egretGame.view.design.members);
const frame = (page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));

async function walk(name, query, viewport, run) {
  let page;
  try {
    page = await openPage(browser, server.url + '?lang=zh&seed=1&level=' + query, viewport);
    page.setDefaultTimeout(5000);
    await ready(page);
    await run(page);
    checks.push([true, name]);
  } catch (error) {
    checks.push([false, name + ' — ' + error.message]);
  } finally {
    if (page) {
      await page.context().close();
      problems.push(...page.problems);
    }
  }
}

async function rotate(page, { width, height }) {
  await page.setViewportSize({ width, height });
  await until(page, () => egretGame.game.width > egretGame.game.height === innerWidth > innerHeight && !egretGame.busy, 5);
  await frame(page);
}

// Read the accessible button's projected bounds, then tap the real canvas at its centre.
async function tap(page, label) {
  const box = await page.locator('button[aria-label^="' + label + '"]').boundingBox();
  assert.ok(box, label);
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await frame(page);
}

try {
  browser = await launch();
  await walk('Enter returns to the drawing after the tip, held arrows repeat', '1-1', {}, async (page) => {
    await until(page, () => egretGame.overlay === 'tip');
    await page.keyboard.press('Enter');
    await until(page, () => !egretGame.overlay, 5);
    for (const key of ['Enter', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'Enter']) {
      await page.keyboard.press(key, { delay: 60 });
      await frame(page);
    }
    assert.deepEqual(await members(page), [[0, 0, 4, 0, 'plank']]);
    // One right step would leave x at 2.5 metres. Wait for at least a second step.
    await page.keyboard.down('ArrowRight');
    try {
      await until(page, () => [...document.querySelectorAll('[role=status]')].some((n) => /^光标 [3-9]/.test(n.textContent)), 4);
    } finally {
      await page.keyboard.up('ArrowRight');
    }
  });

  await walk('Escape cancels a captured drag before the release reaches the paused board', '1-1&tips=0', {}, async (page) => {
    const [a, b] = await page.evaluate(() => [egretGame.view.pagePoint(0, 0), egretGame.view.pagePoint(4, 0)]);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(b.x, b.y, { steps: 4 });
    await page.keyboard.press('Escape');
    await until(page, () => egretGame.overlay === 'menu', 5);
    await page.mouse.up();
    await frame(page);
    assert.deepEqual(await members(page), []);
    await page.keyboard.press('Escape');
    await until(page, () => !egretGame.overlay, 5);
    assert.deepEqual(await members(page), []);
  });

  await walk('rapid shared-end taps, undo history, crossing and result survive rotations', '1-1&tips=0', wide, async (page) => {
    const points = await page.evaluate(() => [0, 4, 4, 8].map((x) => egretGame.view.pagePoint(x, 0)));
    for (const p of points) await page.touchscreen.tap(p.x, p.y);
    const deck = [
      [0, 0, 4, 0, 'plank'],
      [4, 0, 8, 0, 'plank']
    ];
    assert.deepEqual(await members(page), deck);
    await rotate(page, tall);
    await tap(page, '撤销');
    assert.deepEqual(await members(page), deck.slice(0, 1));
    await tap(page, '重做');
    assert.deepEqual(await members(page), deck);
    assert.equal(await page.locator('button[aria-label="菜单"]').count(), 1);
    const menu = await page.evaluateHandle(() => egretGame.view.focus.find(({ sprite }) => sprite.label.text === '菜单'));
    await tap(page, '试通');
    await until(page, () => egretGame.view.running?.time > 0.3, 5);
    const time = await page.evaluate(() => egretGame.view.running.time);
    await rotate(page, wide);
    assert.ok((await page.evaluate(() => egretGame.view.running?.time)) >= time, 'crossing lost or restarted');
    await until(page, () => egretGame.overlay === 'result', 60);
    // Exercise a retained activation even though the menu is no longer projected.
    await menu.evaluate((record) => record.activate());
    await menu.dispose();
    assert.equal(await page.evaluate(() => egretGame.overlay), 'result');
    const result = await page.evaluate(() => egretGame.view.running.outcome);
    await rotate(page, tall);
    assert.deepEqual(await page.evaluate(() => egretGame.view.running?.outcome), result);
    assert.equal(await page.locator('button[aria-label="菜单"]:visible').count(), 0);
    assert.equal(await page.evaluate(() => egretGame.overlay), 'result');
    await tap(page, '再改改');
    assert.ok(await page.evaluate(() => !egretGame.overlay && !egretGame.view.running));
    assert.deepEqual(await members(page), deck);
  });

  await walk('the first break returns to the drawing and the missing brace can be repaired', '1-5&tips=0&all=1&ref=1', {}, async (page) => {
    const plan = await members(page);
    const [x, y, u, v] = plan.at(-1);
    const point = (a, b) => page.evaluate(([gx, gy]) => egretGame.view.pagePoint(gx, gy), [a, b]);
    const mid = await point((x + u) / 2, (y + v) / 2);
    await page.mouse.click(mid.x, mid.y, { button: 'right' });
    assert.deepEqual(await members(page), plan.slice(0, -1));
    await page.keyboard.press('t');
    await until(page, () => egretGame.overlay === 'result');
    assert.equal(await page.evaluate(() => egretGame.view.running.outcome.won), false);
    await page.keyboard.press('Enter');
    await until(page, () => [...document.querySelectorAll('[role=status]')].some((n) => n.textContent.includes('最先断裂')), 5);
    await page.keyboard.press('h');
    await until(page, () => egretGame.view.guideStep, 5);
    const a = await point(x, y),
      b = await point(u, v);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(b.x, b.y, { steps: 4 });
    await page.mouse.up();
    assert.deepEqual(await members(page), plan);
    await page.keyboard.press('t');
    await until(page, () => egretGame.overlay === 'result', 120);
    assert.deepEqual(await page.evaluate(() => egretGame.app.data().progress['1-5'].seals), { pass: true, thrift: true, intact: true });
  });

  await walk('sandbox keeps a convoy draft on rotation and dispatches the saved order after reload', 'sandbox', tall, async (page) => {
    await tap(page, '车队');
    await tap(page, '1 · 挑夫');
    await rotate(page, wide);
    assert.equal(await page.evaluate(() => egretGame.overlay), 'convoy');
    assert.equal(await page.evaluate(() => egretGame.app.sandboxVehicles()[0]), 'porter', 'draft saved before confirmation');
    await tap(page, '确定车队');
    await page.reload();
    await ready(page);
    await tap(page, '试通');
    assert.deepEqual(await page.evaluate(() => egretGame.view.running?.carts.map((c) => c.kind)), ['barrow', 'barrow', 'ox']);
  });
} finally {
  try {
    await browser?.close();
  } finally {
    await server.close();
  }
  report('LubanBridge workshop (headless Chromium, SwiftShader, simulated touch)', checks, problems);
}
