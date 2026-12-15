// Full production journey, with touch controls at each stop and accelerated
// 30 Hz physics between them. No teleports, save injection or recovery calls.
// TEA_METAL=1 node test/expedition.mjs /path/to/new/output
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { launch, openPage, serve } from '../../tools/lib/browser.mjs';
import { tapControl, waitFor } from './play.mjs';
import '../vendor/node-register.mjs';

const { pointAt, directionAt } = await import('../src/world/route.mjs');
const { spurOffset } = await import('../src/world/geography.mjs');
const out = resolve(process.argv[2] ?? 'qa-expedition');
const seals = ['初行', '寻茶', '听溪', '穿峡', '飞索', '踏雪', '云巅'];
const stops = [
  { tyre: '泥地胎', tyres: 'mud', order: '驿站瓷器', contract: 'silk', seals: 3 },
  { tyre: '雪地胎', tyres: 'snow', order: '加急药材', contract: 'rush', seals: 5 }
];

// Keep source imports outside the browser. The right fork needs its own
// steering target because the built-in autopilot follows the main road.
const trail = Array.from({ length: 510 }, (_, i) => {
  const s = i + 320, [x, , z] = pointAt(s), [dx, dz] = directionAt(s);
  return [x - dz * spurOffset(s), z + dx * spurOffset(s)];
});

// Executed in the page. Limit each burst to 32 ticks and yield to the tile workers.
function steer(trail) {
  const game = window.teaHorseRoad, { convoy } = game, { lead } = convoy;
  const [x, , z] = lead.chassis.position;
  if (game.state === 'drive' && !game.land.readyAround(x, z, 90)) return null;
  // End of speed zone in metres, target speed in m/s. Brake before each seal.
  const zones = [
    [360, 11.5], [795, 10.5], [910, 7.7], [1810, 14.5], [2070, 12.4],
    [2450, 14.5], [2630, 9.5], [3340, 14.5], [3580, 10.8],
    [3995, 14.5], [4230, 9.8], [Infinity, 14.5]
  ];
  let upset = false, depth = 0;
  for (let i = 0; i < 8 && game.state === 'drive'; i++) {
    const speed = lead.vehicle.speed, s = lead.s;
    const [, target] = zones.find(([end]) => s < end);
    const throttle = Math.min(1, Math.max(0, (target - speed) * 0.86));
    const brake = Math.min(0.7, Math.max(0, (speed - target - 0.2) * 0.35));
    if (trail && s >= 366 && s < 775) {
      const [x, , z] = lead.chassis.position;
      const [a, b] = trail[Math.round(s + Math.max(8, speed * 0.9)) - 320];
      const delta = Math.atan2(x - a, z - b) - convoy.heading();
      const steer = Math.max(-1, Math.min(1, 2.25 * Math.atan2(Math.sin(delta), Math.cos(delta))));
      game.sim(4 / 30, { throttle, brake, steer });
    } else {
      game.sim(4 / 30, { throttle, brake }, true);
    }
    upset ||= convoy.leadUpset;
    depth = Math.max(depth, lead.driveState.depth);
  }
  return { state: game.state, s: lead.s, speed: lead.vehicle.speed, surface: lead.driveState.surface,
    cargo: convoy.cargo, seals: game.dispatch.seals, depth, upset };
}

const report = { status: 'starting', checkpoints: [], log: [], errors: [] };
const dump = () => writeFile(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');

function visible(player, name) {
  return waitFor(player, name => window.teaHorseRoad.ui.semantics.snapshot.nodes
    .some(n => n.name === name && !n.hidden && !n.inert), name, name, 15000);
}

async function capture(player, name) {
  const data = await player.read(() => {
    const g = window.teaHorseRoad, t = g.convoy.trucks;
    return { state: g.state, locations: t.map(w => w.s), cargo: t.map(w => w.cargo),
      resets: t.map(w => w.resets), tyres: t.map(w => w.driveState.tyres), dispatch: g.dispatch,
      save: JSON.parse(localStorage.getItem('tea-horse-road'))?.data,
      names: g.ui.semantics.snapshot.nodes.filter(n => !n.hidden && !n.inert).map(n => n.name) };
  });
  await player.page.screenshot({ path: join(out, name + '.jpg'), quality: 92 });
  report.checkpoints.push({ name, ...data });
  console.log(name, data.state, data.locations.map(Math.round), data.cargo, data.dispatch.seals);
  await dump();
  return data;
}

async function drive(player, leg) {
  await waitFor(player, () => window.teaHorseRoad.state === 'drive', null, 'leg ' + leg);
  await visible(player, '暂停 Pause');
  const pictures = new Set();
  let last = 0, stuck = 0;
  for (let i = 0; i < 320; i++) {
    const sample = await player.read(steer, leg === 1 && last > 320 && last < 809 ? trail : null);
    if (!sample) {
      await player.page.waitForTimeout(50);
      continue;
    }
    report.log.push(sample);
    assert.ok(!sample.upset, 'Rollover at ' + sample.s);
    if (sample.state !== 'drive') return;
    const place = sample.s > 560 && sample.s < 610 ? 'tea-spur' : sample.surface;
    if (['tea-spur', 'ford', 'bridge', 'snow'].includes(place) && !pictures.has(place) &&
        (place !== 'snow' || sample.s > 3990)) {
      pictures.add(place);
      await capture(player, 'pass-' + place);
    }
    stuck = sample.s < last + 0.5 ? stuck + 1 : 0;
    assert.ok(stuck < 8, 'Stuck at ' + sample.s);
    last = sample.s;
  }
  throw new Error('Leg ' + leg + ' did not end. Last position ' + last);
}

async function workshop(player, leg) {
  const stop = stops[leg - 1];
  await visible(player, '继续上路');
  const post = await capture(player, 'station-' + leg);
  assert.equal(post.state, 'station');
  assert.equal(post.save.journey.station, leg);
  assert.deepEqual(post.save.fleet.seals, seals.slice(0, stop.seals));
  await tapControl(player, '整备与接单');
  await visible(player, '返回驿站');
  const panel = await capture(player, 'workshop-' + leg);
  const repair = panel.names.find(name => name.startsWith('加固货箱'));
  if (repair) {
    await tapControl(player, repair);
    await waitFor(player, spent => window.teaHorseRoad.dispatch.spent === spent + 16,
      panel.dispatch.spent, 'repair charge');
    await visible(player, '返回驿站');
    const repaired = await capture(player, 'repair-' + leg);
    assert.equal(repaired.save.fleet.tickets, post.save.fleet.tickets - 16);
    assert.equal(repaired.dispatch.condition, Math.min(100, panel.dispatch.condition + 12));
    assert.equal(repaired.save.journey.stage.condition, repaired.dispatch.condition);
  }
  await tapControl(player, stop.tyre);
  await visible(player, '✓ ' + stop.tyre);
  await tapControl(player, stop.order);
  await visible(player, '✓ ' + stop.order);
  const chosen = await capture(player, 'chosen-' + leg);
  for (const stage of [chosen.dispatch, chosen.save.journey.stage]) {
    assert.equal(stage.tyres, stop.tyres);
    assert.equal(stage.contract, stop.contract);
  }
  assert.deepEqual(chosen.tyres, Array(3).fill(stop.tyres));
  await tapControl(player, '返回驿站');
  await tapControl(player, '继续上路');
}

async function finish(player) {
  await waitFor(player, () => window.teaHorseRoad.state === 'film', null, 'closing film', 15000);
  await player.page.waitForTimeout(1000);
  await capture(player, 'film');
  await waitFor(player, () => window.teaHorseRoad.state === 'end', null, 'final card', 60000);
  await visible(player, '回到标题');
  const { save, cargo, resets } = await capture(player, 'end');
  assert.deepEqual(resets, [1, 1, 1], 'Each truck should only reset at departure');
  assert.deepEqual(cargo, [24, 24, 24]);
  assert.equal(save.best.delivered, 72);
  assert.deepEqual(save.fleet.seals, seals);
  assert.ok(save.journey == null);
  assert.ok(report.log.some(sample => sample.depth > 0), 'No water crossing');
  assert.ok(report.log.some(sample => sample.surface === 'bridge'), 'No bridge crossing');
  await tapControl(player, '回到标题');
  await waitFor(player, () => window.teaHorseRoad.state === 'title', null, 'return to title');
  await visible(player, '出发 新的旅程');
  await capture(player, 'returned');
  await tapControl(player, '出发 新的旅程');
  await waitFor(player, () => window.teaHorseRoad.state === 'drive', null, 'new journey');
  await visible(player, '暂停 Pause');
  const fresh = await capture(player, 'again');
  assert.ok(fresh.locations[0] < 80);
  assert.equal(fresh.dispatch.tyres, 'trail');
  assert.equal(fresh.dispatch.contract, 'tea');
  assert.deepEqual(fresh.dispatch.seals, []);
  assert.equal(fresh.save.journey.station, 0);
  assert.deepEqual(fresh.save.best, save.best);
  assert.deepEqual(fresh.save.fleet, save.fleet);
}

await mkdir(out);
const server = await serve();
let browser, page;
try {
  browser = process.env.TEA_METAL === '1' ? await chromium.launch({ channel: 'msedge',
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }) : await launch();
  report.browser = browser.version();
  page = await openPage(browser, server.url + 'TeaHorseRoad/?quiet', {
    width: 1024, height: 560, touch: true, reducedMotion: false,
    before(p) {
      p.on('requestfailed', request => {
        const cause = request.failure()?.errorText;
        // Switching video sources or stopping the closing film may cancel a range request.
        if (request.resourceType() === 'media' && cause === 'net::ERR_ABORTED') return;
        p.problems.push(cause + ' ' + request.url());
      });
    }
  });
  report.errors = page.problems;
  const player = { page, read: (fn, arg) => page.evaluate(fn, arg) };
  await waitFor(player, () => window.teaHorseRoad?.state === 'title' &&
    document.querySelector('#loading').classList.contains('gone'), null, 'production title');
  report.resources = await player.read(() => performance.getEntriesByType('resource')
    .map(entry => new URL(entry.name).pathname).filter(path => path.includes('/game-') || path.includes('/src/')));
  assert.ok(report.resources.some(path => path.startsWith('/TeaHorseRoad/bundle/game-')), 'Missing production bundle');
  assert.ok(!report.resources.includes('/TeaHorseRoad/src/main.mjs'), 'Source entry loaded');
  await capture(player, 'depart');
  await tapControl(player, '出发 新的旅程');
  for (let leg = 1; leg <= 3; leg++) {
    report.status = 'driving-' + leg;
    await drive(player, leg);
    if (leg < 3) await workshop(player, leg);
  }
  await finish(player);
  assert.deepEqual(report.errors, []);
  report.status = 'passed';
  await dump();
} catch (error) {
  report.status = 'failed';
  report.failure = error.stack;
  await dump();
  await page?.screenshot({ path: join(out, 'failure.jpg'), timeout: 5000 }).catch(() => {});
  throw error;
} finally {
  try { await browser?.close(); } finally { await server.close(); }
}
