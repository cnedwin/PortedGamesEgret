// Exercise the public keys and hit targets, without mutating the game or writing a fixture save.
import { statSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, launch, identifyGpu, matchBaseline, openPage, report, serve, until } from '../../tools/lib/browser.mjs';

const game = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const server = await serve();
const checks = [];
let page, browser;
try {
  browser = await launch({ nativeGpu: process.argv.includes('--gpu') });
  console.log(await identifyGpu(browser));
  page = await openPage(browser, server.url + relative(ROOT, game).replaceAll('\\', '/') + '/?lang=zh', {
    width: 960,
    height: 540,
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  const get = () => page.evaluate(() => window.tidewake.state);
  const hit = async (id) => {
    const b = (await get()).buttons.find((button) => button.id === id);
    if (!b) throw Error('Missing button ' + id);
    await page.mouse.click(b.x + b.w / 2, b.y + b.h / 2);
    await page.waitForTimeout(250);
  };
  await until(page, () => window.egretGame?.ready);
  await page.waitForTimeout(650);
  const shot = await matchBaseline(page, game, 'harbour');
  checks.push([shot.passed || shot.written, 'Harbour baseline ' + (shot.share * 100).toFixed(2) + '%']);
  const initial = JSON.stringify((await get()).log);
  await hit('roam');
  await until(page, () => window.tidewake.state.sea?.t > 0.1);
  await hit('anchor');
  const open = await get();
  checks.push([open.sea.roam.anchored && open.sea.goal.z < -700, 'Open sailing and manual anchoring']);
  await page.keyboard.down('KeyJ');
  await until(page, () => {
    const v = window.tidewake.state.sea;
    return v.ships[v.active].trimManual && v.ships[v.active].sailAngle < -0.2;
  }, 5);
  await page.keyboard.up('KeyJ');
  await page.waitForTimeout(100);
  const yard = async () => {
    const { sea } = await get();
    return sea.ships[sea.active];
  };
  const locked = await yard();
  await page.waitForTimeout(180);
  checks.push([locked.trimManual && (await yard()).sailAngle === locked.sailAngle, 'Yard holds its angle on release']);
  await hit('braceMode');
  checks.push([!(await yard()).trimManual, 'On-screen Auto hands sail trim back to the crew']);
  // Emulate only the browser's standard gamepad, exercising the real
  // mapping and input poller without changing the voyage.
  const stick = (x, y) => page.evaluate(([x, y]) => {
    Object.defineProperty(navigator, 'getGamepads', {
      configurable: true, value: () => [{ connected: true, mapping: 'standard', buttons: [], axes: [0, 0, x, y] }],
    });
  }, [x, y]);
  await stick(0.44, 0);
  await page.waitForTimeout(140);
  const startFine = await get();
  await page.waitForTimeout(320);
  const endFine = await get();
  const fineRate = (endFine.sea.ships[endFine.sea.active].sailAngle -
    startFine.sea.ships[startFine.sea.active].sailAngle) / (endFine.sea.t - startFine.sea.t);
  checks.push([fineRate > 0.1 && fineRate < 0.6, 'A light stick push adjusts more slowly than full throw']);
  const beforeStick = (await yard()).sailAngle;
  await stick(1, 0);
  await page.waitForTimeout(460);
  const moved = await yard();
  checks.push([moved.trimManual && moved.sailAngle > beforeStick + 0.12, 'Standard right stick braces the yard']);
  await stick(0.1, -0.92);
  await page.waitForTimeout(240);
  checks.push([(await yard()).trimManual, 'Rolling through a diagonal does not switch modes']);
  await stick(0, 0);
  await page.waitForTimeout(150);
  await stick(0, -1);
  await page.waitForTimeout(380);
  checks.push([!(await yard()).trimManual, 'Held stick up toggles trim only once']);
  await page.evaluate(() => { delete navigator.getGamepads; });
  await hit('signals');
  await hit('signal0');
  await hit('pilot');
  await until(page, () => window.tidewake.state.buttons.some((b) => b.id === 'inspectSea'), 20);
  await hit('inspectSea');
  await hit('greet');
  await hit('farewell');
  await hit('course');
  await hit('redirect');
  await hit('toPort3');
  const diverted = await get();
  checks.push([
    diverted.dest === 3 && diverted.sea.roam.silver === 12 && diverted.sea.t > open.sea.t,
    'Hail a trader, keep the gift and voyage clock after changing destination',
  ]);
  await hit('pause');
  await hit('return');
  checks.push([(await get()).page === 'pause', 'Unbanked voyage needs confirmation before abandonment']);
  await hit('return');
  checks.push([JSON.stringify((await get()).log) === initial, 'Abandonment grants no money or discoveries']);
  await hit('lookout');
  const heightLabel = async () => (await get()).buttons.find((b) => b.id === 'changeHeight')?.name;
  checks.push([(await heightLabel())?.includes('码头近景'), 'Lookout opens on the city panorama']);
  await hit('changeHeight');
  checks.push([(await heightLabel())?.includes('港城全景'), 'Quayside view keeps access to the panorama']);
  await page.keyboard.press('ArrowUp');
  await until(page, () => window.tidewake.state.buttons.some((b) => b.id === 'changeHeight' && b.name.includes('码头近景')));
  await hit('panLeft');
  const left = await get();
  checks.push([left.page === 'lookout' && !left.buttons.some((h) => h.id === 'panLeft'), 'Left waterfront stop']);
  await page.keyboard.press('ArrowRight');
  await until(page, () => window.tidewake.state.buttons.some((h) => h.id === 'panLeft'));
  await hit('panRight');
  checks.push([!(await get()).buttons.some((h) => h.id === 'panRight'), 'Right waterfront stop']);
  await page.keyboard.press('Escape');
  await until(page, () => window.tidewake.state.page === 'home');
  checks.push([JSON.stringify((await get()).log) === initial, 'Lookout leaves captain, route and cargo untouched']);
  await hit('globe');
  const panels = (await get()).buttons;
  checks.push([
    panels.filter((b) => b.id.startsWith('area')).length === 12 &&
      panels.filter((b) => b.id.startsWith('homePort')).length === 4,
    'Select 12 overseas pairs or four original ports',
  ]);
  await hit('area10');
  await hit('port25');
  await hit('plot');
  await hit('route2');
  await hit('depart');
  const crossing = await get();
  checks.push([
    crossing.sea?.plan?.path?.via.at(-1) === 25 && crossing.sea.ships.some((s) => s.raider && s.livery === 10),
    'Pacific voyage and regional raider',
  ]);
  await hit('course');
  await hit('resumeCourse');
  await hit('pause');
  await hit('return');
  await hit('globe');
  await hit('homePort1');
  await hit('close');
  await hit('fleets');
  await hit('housePrev');
  await hit('dispatches');
  await hit('close');
  checks.push([(await get()).page === 'fleets', 'Inspect fleets and return from dispatches']);
  await hit('close');
  await hit('journal');
  await hit('records');
  await hit('find15');
  await hit('foliosPrev');
  await hit('find81');
  checks.push([(await get()).log.discoveries.found.length === 82, 'Last folio opens']);
  await hit('close');
  await hit('times');
  await hit('racePrev');
  checks.push([(await get()).log.times.length === 378, 'Every port pair has a race slot']);
  checks.push([
    (await get()).buttons.filter((b) => b.id.startsWith('recordLeg')).length === 6,
    'Six cargo records per page',
  ]);
  await hit('close');
  await hit('close');
  await hit('portR');
  await hit('rig');
  await hit('clothNext');
  await hit('tailor');
  checks.push([(await get()).log.rig.fitted[0] === 1, 'Fitted new sail plan']);
  await hit('close');
  await hit('close');
  await hit('portL');
  await hit('buy0');
  checks.push([(await get()).log.cargo[0] === 1, 'Bought local cargo']);
  await hit('close');
  await hit('logR');
  await hit('assignR');
  await hit('install');
  const ship = (await get()).log.fleet[0];
  checks.push([ship.staff[0] === 0 && ship.tier[0] === 1, 'Crew stationed and sail upgraded']);
  await hit('close');
  await hit('logL');
  await hit('boardCrewR');
  checks.push([(await get()).page === 'training', 'Crew training panel opens']);
  await hit('backCrew');
  await hit('close');
  await hit('locale');
  checks.push([(await get()).log.lang === 'en', 'Changed language']);
  await hit('chart');
  await hit('chooseCaptain');
  await hit('leadNext');
  await hit('close');
  checks.push([(await get()).page === 'chart' && !(await get()).log.legacy.signed, 'Inspect free captain without signing']);
  await hit('route2');
  await hit('depart');
  await until(page, () => window.tidewake.state.sea?.t > 0.1);
  const { sea, raid } = await get();
  checks.push([sea.ships[0].draft > 0 && sea.ships[0].sailId === 1, 'Sail and cargo on commissioned ship']);
  checks.push([raid && sea.ships.find((ship) => ship.raider)?.name, 'Encountered charted pirate']);
  await page.keyboard.press('r');
  await page.keyboard.down('d');
  await until(page, () => window.tidewake.state.sea.ships[0].yaw > 0.04);
  await page.keyboard.up('d');
  checks.push([(await get()).ammo === 'chain', 'Turned and loaded chain shot']);
  await until(page, () => window.tidewake.state.sea.ships[0].impactSerial > 0, 30);
  const damaged = (await get()).sea.ships[0];
  checks.push([damaged.hp < damaged.maxHp && damaged.sailHp < 1 && damaged.impacts.length > 0,
    'Enemy cannon hit leaves damage on both hull and cloth']);
  await hit('pause');
  const t = (await get()).sea.t;
  await page.waitForTimeout(200);
  checks.push([t === (await get()).sea.t, 'Pause stops ship simulation']);
  await hit('hull');
  const { surveyHull } = await get();
  await hit('swapSide');
  checks.push([surveyHull.index === 0 && (await get()).surveyHull.side === -surveyHull.side,
    'Inspect the opposite side of the same ship']);
  await hit('nextHull');
  const other = await get();
  checks.push([other.surveyHull.index !== 0 && other.sea.active === 0 && other.sea.t === t,
    'Inspect a nearby vessel without transferring the helm or advancing shots']);
  await page.keyboard.press('Escape');
  await until(page, () => window.tidewake.state.page === 'pause' && !window.tidewake.state.surveyHull);
  await hit('resume');
  await page.waitForFunction((pausedTime) => window.tidewake.state.sea.t > pausedTime, t);
  const resumed = await get();
  checks.push([resumed.page === 'sea' && resumed.sea.ships[0].impacts[0].id === damaged.impacts[0].id,
    'Resume the damaged ship with her scars intact']);
  await hit('pause');
  await hit('return');
  // Observe only encoded lengths. No changes to unlock, decoding or output.
  await page.addInitScript(() => {
    window.decoding = [];
    const decode = BaseAudioContext.prototype.decodeAudioData;
    BaseAudioContext.prototype.decodeAudioData = function (bytes, ...rest) {
      window.decoding.push(bytes.byteLength);
      return decode.call(this, bytes, ...rest);
    };
  });
  const started = [];
  page.on('request', req => started.push(new URL(req.url()).pathname.split('/').pop()));
  await page.reload();
  await until(page, () => window.egretGame?.ready);
  const fresh = await get();
  checks.push([
    fresh.page === 'home' &&
      fresh.log.cargo[0] === 1 &&
      fresh.log.fleet[0].tier[0] === 1 &&
      fresh.log.rig.fitted[0] === 1 &&
      !fresh.log.world.day,
    'Port save survived a reload',
  ]);
  // Continue from the same port save. Orders and deck fittings belong to the
  // voyage. Neither backing out of the chart nor testing a shot saves them.
  await page.waitForTimeout(650);
  const quietHarbour = !started.includes('strait.m4a');
  const score = fresh.log.sound && page.waitForRequest('**/strait.m4a', { timeout: 5000 });
  await hit('strait');
  if (score) {
    await score;
    const size = key => statSync(resolve(game, 'assets', key + '.m4a')).size;
    const lengths = await page.evaluate(() => window.decoding);
    checks.push([lengths.includes(size(fresh.log.lang + '-post')) && lengths.includes(size('battery')) &&
      !lengths.includes(size((fresh.log.lang === 'zh' ? 'en' : 'zh') + '-post')) &&
      !started.some(name => name.endsWith('-post.m4a') || name === 'battery.m4a'),
      'First gun and selected crew order decoded locally without competing requests']);
    checks.push([quietHarbour && started.includes('strait.m4a'), 'Battle music opens in the briefing, not at the port']);
  }
  await hit('contract1');
  await hit('station2');
  await hit('close');
  checks.push([JSON.stringify((await get()).log) === JSON.stringify(fresh.log), 'Orders leave the port ledger untouched']);
  await hit('strait');
  await hit('contract0');
  await hit('station1');
  await hit('engage');
  await until(page, () => window.tidewake.state.sea?.t > 0.1);
  const passage = (await get()).sea;
  checks.push([passage.ships.filter(s => s.enemy).length === 3 && passage.strait.station === 1 &&
    passage.ships[passage.active].mods.includes('heavy'), 'Dusk Strait opens with three hostiles and the selected battery']);
  await page.mouse.move(670, 275);
  await page.mouse.down();
  await page.mouse.move(726, 275, { steps: 3 });
  await until(page, () => !!window.tidewake.state.sight, 5);
  await page.mouse.down({ button: 'right' });
  await page.mouse.up({ button: 'right' });
  await page.mouse.up();
  await page.waitForTimeout(150);
  const cancelled = await get();
  checks.push([!cancelled.sight && !cancelled.sea.strait.manual, 'Right-click cancels without firing a broadside']);
  await page.keyboard.press('Digit4', { delay: 60 });
  await until(page, () => window.tidewake.state.ammo === 'heavy', 5);
  await hit('pause');
  await hit('resume');
  checks.push([(await get()).ammo === 'heavy', 'Pause keeps the selected heavy ammunition']);
  await until(page, () => window.tidewake.state.sea?.t >= 3.1);
  checks.push([started.includes('crew.jpg') && started.includes('complexion.jpg') &&
    !started.includes('battery.m4a'), 'Full face and receipt atlases load at sea, no duplicate first gun']);
  const helm = await page.evaluate(() => tidewake.helmStatus);
  checks.push([helm.glyphs, 'Helm glyph page ready during live gunnery']);
  report('House of Sails', checks, page.problems);
} finally {
  try {
    await page?.context().close();
  } finally {
    try {
      await browser?.close();
    } finally {
      await server.close();
    }
  }
}
