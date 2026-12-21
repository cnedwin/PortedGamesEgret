// Browser-only HUD checks. Seed a local save, then use the public controls and detached diagnostics.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { launch, openPage, serve } from '../../tools/lib/browser.mjs';
import { MAPS } from '../src/sim/data.mjs';
import { createSession, dispatch } from '../src/sim/world.mjs';
import { writeSlot } from '../src/saves.mjs';

const state = createSession(null, { profession: 'ritualist' });
const elder = MAPS.city.npcs.find(npc => npc.id === 'elder');
Object.assign(state.hero, { x: elder.x, y: elder.y });
assert(dispatch(state, { type: 'interact', id: elder.id }));
Object.assign(state.hero, MAPS.city.spawn, { hp: 44, xp: 19, anger: 100 });
const seed = {};
assert(writeSlot({ setItem(key, value) { seed[key] = value; } }, 1, state));
const server = await serve();
const browser = await launch();

try {
  const page = await openPage(browser, server.url + 'FengshenChronicle/', {
    width: 393, height: 852, touch: true, scale: 2,
    before: tab => tab.addInitScript(values => {
      for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
    }, seed)
  });
  const snapshot = () => page.evaluate(() => window.egretGame.mainUi().filter(n => !n.hidden && !n.inert));
  const wait = (fn, arg) => page.waitForFunction(fn, arg, { polling: 80, timeout: 15000 });
  const timed = seconds => wait(t => window.egretGame.inspect().state.time >= t, seconds);
  const inspect = () => page.evaluate(() => window.egretGame.inspect());
  const shot = async name => {
    if (process.env.FENGSHEN_QA_SHOTS) await page.screenshot({
      path: join(process.env.FENGSHEN_QA_SHOTS, 'hud-' + name + '.png'), scale: 'css'
    });
  };
  async function point(id) {
    const node = (await snapshot()).find(node => node.id === id);
    assert.ok(node && !node.disabled, id + ' is actionable');
    const { x, y, width, height } = node.bounds;
    return { x: x + width / 2, y: y + height / 2 };
  }

  await page.waitForFunction(() => window.egretGame?.inspect().ready || !document.querySelector('#boot-retry')?.hidden,
    null, { timeout: 45000 });
  assert.deepEqual(page.problems, []);
  await wait(() => !document.querySelector('#egret-launch'));
  const start = await point('continue-game');
  await page.touchscreen.tap(start.x, start.y);
  await wait(() => window.egretGame.inspect().phase === 'play');
  await timed(.4);
  const first = await snapshot();
  const node = id => first.find(item => item.id === id);
  const shortcuts = { journal: 'J', inventory: 'B', pause: 'Esc', potion: '1', artifact: 'Q',
    'class-skill': 'X', rage: 'R', attack: '空格' };
  for (const [name, key] of Object.entries(shortcuts)) {
    assert.equal(node(name).role, 'button');
    assert.ok(node(name).name.includes('快捷键 ' + key), name + ' exposes its shortcut');
  }
  assert.match(node('combat-hp').name, /生命 44 \/ 91/);
  assert.match(node('combat-xp').name, /经验 19 \/ 35/);
  assert.equal(node('combat-hp').value, .48);
  assert.equal(node('combat-xp').value, .54);
  assert.match(node('rage').name, /九霄雷庭.*满/);
  await shot('full-rage');

  for (const code of ['Digit1', 'KeyQ', 'KeyX', 'KeyR']) await page.keyboard.press(code);
  await wait(() => {
    const game = window.egretGame.inspect();
    return game.state.hero.potions === 4 && game.state.hero.hp === 89 && game.state.hero.anger === 0 &&
      ['artifactCast', 'classSkill', 'rage'].every(name => game.hud.history.some(event => event.type === name));
  });
  const after = await snapshot();
  for (const id of ['artifact', 'class-skill', 'rage']) {
    const current = after.find(row => row.id === id);
    assert.equal(current.semanticId, node(id).semanticId);
    assert.equal(current.disabled, true);
    assert.match(current.name, id === 'rage' ? /0%/ : /[1-9]s/);
  }
  await shot('cooldown');
  console.log('Passed real 1/Q/X/R inputs and in-place health, experience, charge and cooldown updates.');

  const transport = await page.context().newCDPSession(page);
  const contact = (type, touchPoints) => transport.send('Input.dispatchTouchEvent', { type, touchPoints });
  const movement = { ...await point('joystick'), id: 1 };
  const attack = { ...await point('attack'), id: 2 };
  const attacks = () => inspect().then(game => game.hud.history.filter(event => event.type === 'attack').length);
  const x = (await inspect()).state.hero.x;
  try {
    await contact('touchStart', [movement]);
    await contact('touchStart', [movement, attack]);
    await contact('touchMove', [{ ...movement, x: movement.x + 24 }, attack]);
    await wait(before => {
      const game = window.egretGame.inspect();
      return game.state.hero.x > before + 20 && game.hud.history.filter(event => event.type === 'attack').length >= 2;
    }, x);
    await contact('touchEnd', [movement]);
    const stopped = (await inspect()).state.hero.x;
    const held = await attacks();
    await wait(n => window.egretGame.inspect().hud.history.filter(event => event.type === 'attack').length > n, held);
    assert.equal((await inspect()).state.hero.x, stopped);
    await contact('touchCancel', []);
    const released = await attacks();
    const hero = (await inspect()).state.hero;
    await timed((await inspect()).state.time + 1.1);
    assert.equal(await attacks(), released);
    assert.equal((await inspect()).state.hero.x, hero.x);
  } finally {
    await transport.detach();
  }
  console.log('Passed simultaneous movement and repeated attack, independent release and touch cancellation.');

  for (const [width, height] of [[320, 568], [360, 740], [568, 320], [844, 390], [1024, 768]]) {
    await page.setViewportSize({ width, height });
    await wait(w => window.egretGame.mainUi().some(n => n.id === 'pause' && Math.abs(n.bounds.x + n.bounds.width - w) < 20), width);
    const nodes = (await snapshot()).filter(n => n.role === 'button' || n.id === 'joystick');
    for (const id of [...Object.keys(shortcuts), 'joystick', 'track', 'quest-toggle']) {
      assert.ok(nodes.some(n => n.id === id), id + ' remains visible after reflow');
    }
    for (const [i, { id, bounds: a }] of nodes.entries()) {
      assert.ok(a.width >= 43.9 && a.height >= 43.9, id + ' has a 44px touch target');
      assert.ok(a.x >= -.5 && a.y >= -.5 && a.x + a.width <= width + .5 && a.y + a.height <= height + .5,
        id + ' stays inside the safe area');
      for (const { id: other, bounds: b } of nodes.slice(i + 1)) {
        assert.ok(a.x + a.width <= b.x + .5 || b.x + b.width <= a.x + .5 ||
          a.y + a.height <= b.y + .5 || b.y + b.height <= a.y + .5, id + ' overlaps ' + other);
      }
    }
    await page.waitForTimeout(180);
    await shot(width + 'x' + height);
  }
  assert.deepEqual(page.problems, []);
  console.log('Passed touch targets across five viewport changes in a single game.');
} finally {
  await browser.close();
  await server.close();
}
