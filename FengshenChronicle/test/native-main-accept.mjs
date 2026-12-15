// Exercise the public game route using real browser input. The detached native
// semantic snapshot is used only to find and measure canvas controls.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { launch, openPage, report, serve } from '../../tools/lib/browser.mjs';
import { writeSlot } from '../src/saves.mjs';
import { createSession } from '../src/sim/world.mjs';

const server = await serve();
const browser = await launch();
const checks = [];
const pass = description => checks.push([true, description]);
const waitOptions = { timeout: 15000, polling: 100 };
const saved = createSession(null, { profession: 'ritualist' });
saved.hero.gold = 314;
let oldSaveKey, oldSave;
assert.ok(writeSlot({ setItem(key, value) { oldSaveKey = key; oldSave = value; } }, 2, saved, 1760000000000));

let page;
async function part(id, predicate = () => true) {
  const deadline = Date.now() + waitOptions.timeout;
  do {
    const nodes = await page.evaluate(() => window.egretGame.mainUi());
    const node = nodes.find(item => item.id === id && predicate(item));
    if (node) return node;
    await page.waitForTimeout(50);
  } while (Date.now() < deadline);
  throw new Error(`Expected native control ${id}`);
}

const actionable = node => !node.hidden && !node.inert && !node.disabled && node.bounds.width > 0 && node.bounds.height > 0;
const state = () => page.evaluate(() => window.egretGame.inspect());
const waitGame = (phase, profession) => page.waitForFunction(({ phase, profession }) => {
  const game = window.egretGame?.inspect();
  return game?.ready && game.phase === phase && (!profession || game.state.profession === profession);
}, { phase, profession }, { ...waitOptions, timeout: 45000 });

async function touchTarget(id) {
  const node = await part(id, actionable);
  const { x, y, width, height } = node.bounds;
  const viewport = page.viewportSize();
  assert.ok(node.semanticId, `${id} must have a native semantic identity`);
  assert.ok(width >= 43.9 && height >= 43.9, `${id} must be at least 44 × 44 CSS px, received ${width} × ${height}`);
  assert.ok(x >= -.5 && y >= -.5 && x + width <= viewport.width + .5 && y + height <= viewport.height + .5,
    `${id} must stay inside the viewport: ${JSON.stringify(node.bounds)}`);
  return { node, x: x + width / 2, y: y + height / 2 };
}

async function touch(id) {
  const { node, x, y } = await touchTarget(id);
  await page.touchscreen.tap(x, y);
  return node;
}

async function dragJoystick() {
  const { node, x, y } = await touchTarget('joystick');
  const before = (await state()).state.hero.x;
  const transport = await page.context().newCDPSession(page);
  const send = (type, touchPoints) => transport.send('Input.dispatchTouchEvent', { type, touchPoints });
  try {
    await send('touchStart', [{ x, y, id: 1 }]);
    await send('touchMove', [{ x: x + node.bounds.width * .34, y, id: 1 }]);
    await page.waitForFunction(before => window.egretGame.inspect().state.hero.x >= before + 24, before, waitOptions);
  } finally {
    await send('touchEnd', []);
    await transport.detach();
  }
  const released = (await state()).state.hero.x;
  await page.waitForTimeout(200);
  assert.ok(Math.abs((await state()).state.hero.x - released) < 8, 'The hero stops once the native joystick contact is released');
}

try {
  page = await openPage(browser, `${server.url}FengshenChronicle/`, {
    width: 430, height: 775, touch: true, reducedMotion: true,
    before: tab => tab.addInitScript(({ key, value }) => localStorage.setItem(key, value), { key: oldSaveKey, value: oldSave })
  });
  await waitGame('title');
  assert.equal(await page.evaluate(() => typeof window.egretGame.mainUi), 'function', 'Title must publish its native canvas controls');
  assert.equal(await page.locator('button#new-game').count(), 0, 'The playable title action is drawn on the engine canvas');
  assert.equal((await part('new-game', actionable)).role, 'button');
  await touch('slot-2');
  await part('continue-game', actionable);
  assert.equal((await state()).slot, 2);
  pass('The portrait title publishes actionable native controls and selects an existing slot by touch.');

  await touch('new-game');
  await touch('new-cancel');
  await part('new-game', node => actionable(node) && node.focused);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), oldSaveKey), oldSave);
  await touch('new-game');
  await touch('new-overwrite');
  await touch('profession-cancel');
  await part('new-game', actionable);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), oldSaveKey), oldSave);
  pass('Cancelling native overwrite or profession selection preserves the saved slot and restores title controls.');

  await touch('slot-3');
  await touch('new-game');
  await part('profession-confirm', actionable);
  const sharedSaveKey = oldSaveKey.replace(/2$/, '3');
  const otherTab = await page.context().newPage();
  try {
    const fixture = server.url + 'save-in-another-tab';
    await otherTab.route(fixture, route => route.fulfill({ contentType: 'text/html', body: '<title>Save fixture</title>' }));
    await otherTab.goto(fixture);
    await otherTab.evaluate(({ key, value }) => localStorage.setItem(key, value), { key: sharedSaveKey, value: oldSave });
  } finally {
    await otherTab.close();
  }
  await touch('profession-confirm');
  await part('new-overwrite', actionable);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), sharedSaveKey), oldSave);
  await touch('new-cancel');
  pass('A save written by another tab during profession selection still requires explicit overwrite confirmation.');

  await touch('slot-1');
  await touch('new-game');
  await touch('profession-ranger');
  await part('profession-confirm', node => actionable(node) && /弓/.test(node.name));
  await touch('profession-confirm');
  await waitGame('play', 'ranger');
  assert.equal((await state()).state.mapId, 'city');
  pass('Selecting the native archer card and confirming enters the ordinary initial city.');

  assert.equal(await page.locator('button#attack').count(), 0, 'Combat actions are drawn on the engine canvas');
  const beforeAttack = await state();
  assert.equal(beforeAttack.hud.history.some(event => event.type === 'attack'), false);
  assert.equal((await touch('attack')).role, 'button');
  await page.waitForFunction(() => window.egretGame.inspect().hud.history.some(event =>
    event.type === 'attack' && event.profession === 'ranger' && event.attackKind === 'arrow'), null, waitOptions);
  await touch('quest-toggle');
  await part('quest-toggle', node => actionable(node) && /收起/.test(node.name));
  await dragJoystick();
  pass('The portrait HUD accepts a real attack touch, expands the quest and moves and stops the hero through the native joystick.');

  await page.setViewportSize({ width: 932, height: 366 });
  await waitGame('play', 'ranger');
  await page.waitForFunction(() => {
    const pause = window.egretGame.mainUi().find(node => node.id === 'pause');
    return innerWidth > innerHeight && pause?.bounds.x > innerWidth * .7;
  }, null, waitOptions);
  await touch('pause');
  await waitGame('pause');
  await page.locator('#return-title').click();
  await waitGame('title');
  await touch('slot-2');
  await touch('continue-game');
  await waitGame('play', 'ritualist');
  assert.equal((await state()).state.hero.gold, 314);
  pass('Landscape touch remains usable and Continue restores the existing slot, profession and gold.');

  await page.locator('#stage').focus();
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.egretGame.inspect().hud.history.some(event =>
    event.type === 'attack' && event.profession === 'ritualist'), null, waitOptions);
  const attackCount = (await state()).hud.history.filter(event => event.type === 'attack').length;
  for (let step = 0; step < 24; step++) {
    const focused = await page.evaluate(() => window.egretGame.mainUi().find(node => node.focused)?.id);
    if (focused === 'pause') break;
    await page.keyboard.press('Tab');
  }
  await part('pause', node => actionable(node) && node.focused);
  await page.keyboard.press('Space');
  await waitGame('pause');
  assert.equal((await state()).hud.history.filter(event => event.type === 'attack').length, attackCount);
  pass('Space attacks from the world and activates the native Pause action when it owns keyboard focus.');
  assert.deepEqual(page.problems, []);
} catch (error) {
  checks.push([false, error.stack ?? error.message]);
  if (page) {
    const folder = new URL('./baseline/diff/', import.meta.url);
    await mkdir(folder, { recursive: true }).then(() =>
      page.screenshot({ path: fileURLToPath(new URL('native-main-failure.png', folder)) })
    ).catch(() => {});
  }
} finally {
  report('Fengshen Chronicle — native title and HUD', checks, page?.problems ?? []);
  await browser.close();
  await server.close();
}
