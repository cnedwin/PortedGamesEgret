// Touch the actual projected hull. Aim is observed through the firing turret,
// never through a test-only targeting interface.
import { launch, openPage, report, serve } from '../../tools/lib/browser.mjs';

const server = await serve(), browser = await launch(), checks = [], problems = [];
async function play(width, height) {
  const page = await openPage(browser, server.url + 'IroncladBlitz/?screen=play&lang=en&seed=1&freeze=1', { width, height, touch: true });
  const check = (value, name) => checks.push([!!value, width + 'x' + height + ' ' + name]);
  const ready = name => page.waitForFunction(s => window.egretGame?.ready && egretGame.screen === s, name);
  const advance = async seconds => {
    const start = await page.evaluate(() => egretGame.app.world.time);
    await page.waitForFunction(t => egretGame.app.world.time >= t, start + seconds);
  };
  const button = word => page.evaluate(word => {
    const { semantics, stage, overlayCanvas } = egretGame.app;
    const r = overlayCanvas.getBoundingClientRect();
    const b = semantics.snapshot.nodes.find(n => n.role === 'button' && n.name === word).bounds;
    return { x: r.left + (b.x + b.width/2)*r.width/stage.width, y: r.top + (b.y + b.height/2)*r.height/stage.height };
  }, word);
  const enemy = () => page.evaluate(async () => {
    const { projectToViewport3D } = await import('@egret/engine/world3d');
    const { scene3d, world } = egretGame.app;
    const tank = world.tanks[3], point = {};
    projectToViewport3D(scene3d.camera, [tank.x, 0.6, tank.z], innerWidth, innerHeight, point);
    return { x: point.x, y: point.y };
  });
  const tap = ({ x, y }) => page.touchscreen.tap(x, y);
  const read = () => page.evaluate(() => {
    const { hero, tanks, ammoLeft } = egretGame.app.world;
    const angle = Math.atan2(tanks[3].z - hero.z, tanks[3].x - hero.x);
    return { tracking: Math.cos(hero.turretAngle - angle) > 0.99, x: hero.x, ammoLeft };
  });
  try {
    await ready('play');
    await page.evaluate(() => { Object.assign(egretGame.app.world, { chronoTimer: 120, ammoLeft: 50 }); });
    await advance(0.6);
    const initial = await read();
    check(!initial.tracking, 'automatic aim starts on a nearer object');
    await tap(await enemy());
    await advance(0.8);
    const locked = await read();
    check(locked.tracking && locked.ammoLeft === 50, 'a tap on a distant hull tracks without firing');
    await tap(await enemy());
    await advance(0.8);
    check(!(await read()).tracking, 'a second tap on that hull releases it');
    const cdp = await page.context().newCDPSession(page);
    const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    await send('touchStart', { id: 1, ...await enemy() });
    await send('touchCancel');
    await advance(0.55);
    check(!(await read()).tracking, 'cancelling a tap leaves auto aim active');
    await tap(await enemy());
    await advance(0.65);
    await tap({ x: width * 0.5, y: height * 0.56 });
    await advance(0.65);
    check(!(await read()).tracking, 'empty ground clears the lock');
    const stick = width < height ? { id: 1, x: 44, y: 552 } : { id: 1, x: 31, y: 190 };
    const fire = { id: 2, ...await button('FIRE') };
    await send('touchStart', stick);
    await send('touchStart', stick, { id: 2, ...await enemy() });
    await send('touchEnd');
    await advance(0.65);
    check((await read()).tracking, 'a second finger can designate while steering');
    await send('touchStart', stick);
    await send('touchStart', stick, fire);
    await advance(1.05);
    const held = await read();
    await send('touchEnd');
    // The input event can arrive a frame after the held snapshot. Count any
    // final shot before touchEnd as held, and none after the actual release.
    const released = await read();
    check(held.x < initial.x - 0.5 && held.ammoLeft <= 47 && held.tracking, 'held fire and movement keep the selected hull');
    await page.evaluate(() => { egretGame.app.world.tanks[3].alive = false; });
    await advance(0.8);
    const after = await read();
    check(!after.tracking, 'target loss returns to auto');
    check(after.ammoLeft === released.ammoLeft, 'nothing fires after release');

    // Stage only the last hostile's disappearance. Use real result controls,
    // persistence and stage navigation, separately from the campaign rule test.
    await page.evaluate(() => {
      const { world } = egretGame.app;
      world.spawnQueue.length = 0;
      for (const t of world.tanks) if (t.team === 'enemy') t.alive = false;
    });
    await ready('end');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ironclad-blitz')).data);
    check((saved.sectors[0].medals & 3) === 3 && saved.sectors[0].best > 0, 'result banks a sector record');
    await tap(await button('Replay'));
    await ready('play');
    check(await page.evaluate(() => egretGame.app.world.stageNumber === 1 && egretGame.app.world.mission.progress === 0 &&
      egretGame.app.save.data.unlockedStage === 2), 'replay starts a fresh objective and keeps unlocks');
  } finally {
    problems.push(...page.problems);
    await page.context().close();
  }
}
try {
  for (const [width, height] of [[393, 674], [873, 269]]) await play(width, height);
} catch (error) {
  checks.push([false, error.message]);
} finally {
  await browser.close();
  await server.close();
  report('IroncladBlitz target lock and replay', checks, problems);
}
